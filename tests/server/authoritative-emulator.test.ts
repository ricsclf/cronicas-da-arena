import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { defaultDeckIds } from "../../src/engine/deck";
import { createAuthoritativePvpClient } from "../../src/multiplayer/authoritativeClient";
import { createRtdbBridgeServer } from "../../src/server/rtdbBridgeServer";
import type { AuthoritativePrivateHandView, AuthoritativePublicView } from "../../src/server/types";

const AUTH_HOST = process.env.FIREBASE_V2_AUTH_EMULATOR || "";
const RTDB_HOST = process.env.FIREBASE_V2_RTDB_EMULATOR || "";
const NAMESPACE = "jogo-de-cartas-pvp-default-rtdb";
const EMULATOR_READY = Boolean(AUTH_HOST && RTDB_HOST);

function rtdbUrl(path: string, authToken?: string): string {
  const clean = path.replace(/^\/+/, "");
  const query = new URLSearchParams({ ns: NAMESPACE });
  if (authToken) query.set("auth", authToken);
  return `http://${RTDB_HOST}/${clean}.json?${query.toString()}`;
}

async function createTestUser(email: string, password: string): Promise<{ uid: string; idToken: string }> {
  const res = await fetch(
    `http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  );
  if (!res.ok) {
    throw new Error(`Falha ao criar usuário no Auth Emulator: ${res.status}`);
  }
  const data = (await res.json()) as { localId: string; idToken: string };
  return { uid: data.localId, idToken: data.idToken };
}

describe.skipIf(!EMULATOR_READY)(
  "P2.5 Emulador Oficial Firebase (Auth + RTDB Regras v2 Autoritativas)",
  () => {
    let bridge: ReturnType<typeof createRtdbBridgeServer>;
    let bridgeUrl = "";

    beforeAll(async () => {
      bridge = createRtdbBridgeServer({
        authEmulatorHost: AUTH_HOST,
        rtdbEmulatorHost: RTDB_HOST,
        namespace: NAMESPACE,
      });
      bridgeUrl = await bridge.listen();
    });

    afterAll(async () => {
      if (bridge) await bridge.close();
    });

    it("garante privacidade de mãos/decks, regras v2 por participante, economia no servidor e revanche", async () => {
      const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      const hostUser = await createTestUser(`p25-host-${suffix}@example.test`, "Senha123!");
      const guestUser = await createTestUser(`p25-guest-${suffix}@example.test`, "Senha123!");
      const attackerUser = await createTestUser(`p25-attacker-${suffix}@example.test`, "Senha123!");

      const hostClient = createAuthoritativePvpClient({
        baseUrl: bridgeUrl,
        getIdToken: async () => hostUser.idToken,
      });
      const guestClient = createAuthoritativePvpClient({
        baseUrl: bridgeUrl,
        getIdToken: async () => guestUser.idToken,
      });
      const attackerClient = createAuthoritativePvpClient({
        baseUrl: bridgeUrl,
        getIdToken: async () => attackerUser.idToken,
      });

      // 1. Cliente não consegue adulterar users/$uid/economy diretamente; config permanece editável
      const cheatEcoRes = await fetch(rtdbUrl(`users/${hostUser.uid}/economy/gold`, hostUser.idToken), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(999999),
      });
      expect(cheatEcoRes.status).toBe(401);

      const validCfgRes = await fetch(rtdbUrl(`users/${hostUser.uid}/config`, hostUser.idToken), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audio: { music: 0.25 } }),
      });
      expect(validCfgRes.status).toBe(200);

      // 2. Bootstrap + Pacote Veterano idempotente via servidor
      await hostClient.bootstrapEconomy();
      const vetHost = await hostClient.redeemVeteranPack();
      expect(vetHost.economy.gold).toBe(10000);
      await expect(hostClient.redeemVeteranPack()).rejects.toThrow(/já resgatado/);

      await guestClient.bootstrapEconomy();
      await guestClient.redeemVeteranPack();
      await attackerClient.bootstrapEconomy();

      // 3. Host cria partida -> Guest entra -> Atacante bloqueado (409)
      const created = await hostClient.createMatch({
        race: "elf",
        heroId: "sylvaris",
        deckIds: defaultDeckIds("elf"),
      });
      const matchId = created.matchId;

      await guestClient.joinMatch(matchId, {
        race: "human",
        heroId: "aldric",
        deckIds: defaultDeckIds("human"),
      });

      await expect(
        attackerClient.joinMatch(matchId, {
          race: "elf",
          heroId: "sylvaris",
          deckIds: defaultDeckIds("elf"),
        }),
      ).rejects.toThrow(/cheia/);

      // 4. Auditoria nas regras v2 no RTDB Emulator oficial
      // 4a. Anônimo bloqueado em tudo (401)
      expect((await fetch(rtdbUrl(`matches_public/${matchId}`))).status).toBe(401);
      expect((await fetch(rtdbUrl(`matches_private/${matchId}`))).status).toBe(401);
      expect((await fetch(rtdbUrl(`matches_hands/${matchId}/${hostUser.uid}`))).status).toBe(401);

      // 4b. Atacante autenticado bloqueado em matches_public, matches_private e matches_hands (401)
      expect((await fetch(rtdbUrl(`matches_public/${matchId}`, attackerUser.idToken))).status).toBe(401);
      expect((await fetch(rtdbUrl(`matches_private/${matchId}`, attackerUser.idToken))).status).toBe(401);
      expect(
        (await fetch(rtdbUrl(`matches_hands/${matchId}/${hostUser.uid}`, attackerUser.idToken))).status,
      ).toBe(401);

      // 4c. Host lê matches_public (sem hand/deck) e própria mão, mas NÃO lê mão do Guest nem matches_private nem sobrescreve over
      const pubRes = await fetch(rtdbUrl(`matches_public/${matchId}`, hostUser.idToken));
      expect(pubRes.status).toBe(200);
      const pubJson = (await pubRes.json()) as AuthoritativePublicView;
      expect(pubJson.openingPhase).toBe("mulligan");
      expect(pubJson.host?.handCount).toBe(3);
      expect(pubJson.guest?.handCount).toBe(5); // 4 cartas + Moeda
      expect((pubJson.host as unknown as Record<string, unknown>).hand).toBeUndefined();
      expect((pubJson.guest as unknown as Record<string, unknown>).deck).toBeUndefined();

      const hostHandRes = await fetch(rtdbUrl(`matches_hands/${matchId}/${hostUser.uid}`, hostUser.idToken));
      expect(hostHandRes.status).toBe(200);
      const hostHandJson = (await hostHandRes.json()) as AuthoritativePrivateHandView;
      expect(hostHandJson.hand).toHaveLength(3);

      const snoopGuestHandRes = await fetch(
        rtdbUrl(`matches_hands/${matchId}/${guestUser.uid}`, hostUser.idToken),
      );
      expect(snoopGuestHandRes.status).toBe(401);

      expect((await fetch(rtdbUrl(`matches_private/${matchId}`, hostUser.idToken))).status).toBe(401);

      const forgeWinRes = await fetch(rtdbUrl(`matches_public/${matchId}/over`, hostUser.idToken), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(true),
      });
      expect(forgeWinRes.status).toBe(401);

      // 5. Mulligan autoritativo: ninguém joga antes dos dois confirmarem.
      await expect(guestClient.sendIntent(matchId, { type: "passTurn" })).rejects.toThrow(/mulligan/);
      await guestClient.sendIntent(matchId, { type: "mulligan", replaceIndices: [] });
      const afterMulligan = await hostClient.sendIntent(matchId, {
        type: "mulligan",
        replaceIndices: [],
      });
      expect(afterMulligan.publicView.openingPhase).toBe("playing");
      expect(afterMulligan.publicView.host?.handCount).toBe(4);
      expect(afterMulligan.publicView.guest?.handCount).toBe(5);
      expect(afterMulligan.privateHand?.hand).toHaveLength(4);

      // Integridade de turno e relógio via servidor
      await expect(guestClient.sendIntent(matchId, { type: "passTurn" })).rejects.toThrow(/turno/);

      const playableHostIdx = (afterMulligan.privateHand?.hand ?? []).findIndex(
        (c) => c.kind === "minion" && c.cost <= (afterMulligan.publicView.host?.elixir ?? 0) && !c.bc,
      );
      if (playableHostIdx >= 0) {
        await hostClient.sendIntent(matchId, { type: "playCard", handIndex: playableHostIdx });
      }

      await hostClient.sendIntent(matchId, { type: "passTurn" });

      const guestHandAfterTurnRes = await fetch(
        rtdbUrl(`matches_hands/${matchId}/${guestUser.uid}`, guestUser.idToken),
      );
      expect(guestHandAfterTurnRes.status).toBe(200);
      const guestHandAfterTurn = (await guestHandAfterTurnRes.json()) as AuthoritativePrivateHandView;
      expect(guestHandAfterTurn.hand).toHaveLength(6);

      // Host continua impedido de ler mão atualizada do Guest
      expect(
        (await fetch(rtdbUrl(`matches_hands/${matchId}/${guestUser.uid}`, hostUser.idToken))).status,
      ).toBe(401);

      const afterGuestTurn = await guestClient.sendIntent(matchId, { type: "passTurn" });
      expect(afterGuestTurn.publicView.hour).toBe(9);
      expect(afterGuestTurn.publicView.activeRole).toBe("host");

      // 6. Abandono -> Liquidação autoritativa no servidor + idempotência + Revanche
      const afterAbandon = await guestClient.sendIntent(matchId, { type: "abandon" });
      expect(afterAbandon.publicView.over).toBe(true);
      expect(afterAbandon.publicView.winnerUid).toBe(hostUser.uid);

      const hostEco1Res = await fetch(rtdbUrl(`users/${hostUser.uid}/economy`, hostUser.idToken));
      expect(hostEco1Res.status).toBe(200);
      const hostEco1 = (await hostEco1Res.json()) as {
        gold: number;
        pass: { pvpWins: number };
        processedMatches: Record<string, boolean>;
      };
      expect(hostEco1.gold).toBe(10050);
      expect(hostEco1.pass.pvpWins).toBe(1);
      expect(hostEco1.processedMatches[`${matchId}:1`]).toBe(true);

      // Tentativa de replay de abandon não funciona após encerramento
      await expect(guestClient.sendIntent(matchId, { type: "abandon" })).rejects.toThrow(/andamento/);

      // Revanche -> Partida 2 -> nova liquidação sem interferir na Partida 1
      await hostClient.sendIntent(matchId, { type: "requestRematch" });
      const rematchStarted = await guestClient.sendIntent(matchId, { type: "requestRematch" });
      expect(rematchStarted.publicView.status).toBe("playing");
      expect(rematchStarted.publicView.openingPhase).toBe("mulligan");
      expect(rematchStarted.publicView.host?.handCount).toBe(3);
      expect(rematchStarted.publicView.guest?.handCount).toBe(5);
      expect(rematchStarted.publicView.matchNumber).toBe(2);
      expect(rematchStarted.publicView.v).toBeGreaterThan(afterAbandon.publicView.v);

      await guestClient.sendIntent(matchId, { type: "abandon" });
      const hostEco2Res = await fetch(rtdbUrl(`users/${hostUser.uid}/economy`, hostUser.idToken));
      const hostEco2 = (await hostEco2Res.json()) as {
        gold: number;
        pass: { pvpWins: number };
        processedMatches: Record<string, boolean>;
      };
      expect(hostEco2.gold).toBe(10100);
      expect(hostEco2.pass.pvpWins).toBe(2);
      expect(hostEco2.processedMatches[`${matchId}:2`]).toBe(true);
    });
  },
);
