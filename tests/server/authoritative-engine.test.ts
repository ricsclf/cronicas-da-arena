import { describe, expect, it } from "vitest";
import { createMinionFromCard, defaultDeckIds } from "../../src/engine/index";
import { CARDS_BY_FACTION, CARDS_BY_ID } from "../../src/factions/index";
import {
  applyMatchIntent,
  createAuthoritativeMatch,
  createDefaultServerEconomy,
  joinAuthoritativeMatch,
  redeemVeteranPackOnEconomy,
  settleMatchEconomy,
} from "../../src/server/authoritativeEngine";
import { projectPlayerHand, projectPublicView } from "../../src/server/projection";
import { ServerActionError } from "../../src/server/types";

function makeEcoWithAllRaces() {
  return redeemVeteranPackOnEconomy(createDefaultServerEconomy()).next;
}

describe("P2.5 Servidor Autoritativo Puro (src/server/)", () => {
  it("rejeita deck com carta não possuída ou raça bloqueada e impede 3º jogador", () => {
    const basicEco = createDefaultServerEconomy();
    const unownedElf = CARDS_BY_FACTION.elf.find((c) => !basicEco.owned[c.id])!;
    const badDeck = [...defaultDeckIds("elf").slice(0, 11), unownedElf.id];

    expect(() =>
      createAuthoritativeMatch({
        hostUid: "host-1",
        race: "elf",
        heroId: "sylvaris",
        deckIds: badDeck,
        economy: basicEco,
      }),
    ).toThrowError(ServerActionError);

    expect(() =>
      createAuthoritativeMatch({
        hostUid: "host-1",
        race: "human",
        heroId: "aldric",
        deckIds: defaultDeckIds("human"),
        economy: basicEco,
      }),
    ).toThrowError(ServerActionError);

    const vetEco = makeEcoWithAllRaces();
    const priv0 = createAuthoritativeMatch({
      hostUid: "host-1",
      race: "elf",
      heroId: "sylvaris",
      deckIds: defaultDeckIds("elf"),
      economy: vetEco,
    });

    expect(() =>
      joinAuthoritativeMatch(priv0, {
        guestUid: "host-1",
        race: "human",
        heroId: "aldric",
        deckIds: defaultDeckIds("human"),
        economy: vetEco,
      }),
    ).toThrowError(/anfitrião/);

    const priv1 = joinAuthoritativeMatch(priv0, {
      guestUid: "guest-1",
      race: "human",
      heroId: "aldric",
      deckIds: defaultDeckIds("human"),
      economy: vetEco,
    });

    expect(() =>
      joinAuthoritativeMatch(priv1, {
        guestUid: "attacker-1",
        race: "dwarf",
        heroId: "thorgar",
        deckIds: defaultDeckIds("dwarf"),
        economy: vetEco,
      }),
    ).toThrowError(/cheia/);
  });

  it("projeção pública nunca vaza cartas das mãos nem dos decks", () => {
    const vetEco = makeEcoWithAllRaces();
    const waiting = createAuthoritativeMatch({
      hostUid: "u-host",
      race: "elf",
      heroId: "sylvaris",
      deckIds: defaultDeckIds("elf"),
      economy: vetEco,
    });
    const active = joinAuthoritativeMatch(waiting, {
      guestUid: "u-guest",
      race: "human",
      heroId: "aldric",
      deckIds: defaultDeckIds("human"),
      economy: vetEco,
    });

    const heroPub = projectPublicView(active);
    expect(heroPub.openingPhase).toBe("heroSelect");
    expect(heroPub.host?.handCount).toBe(0);
    const chosen = applyMatchIntent(
      applyMatchIntent(active, "u-guest", { type: "chooseHero", heroId: "aldric" }),
      "u-host",
      { type: "chooseHero", heroId: "sylvaris" },
    );
    const pub = projectPublicView(chosen);
    const serialized = JSON.stringify(pub);

    expect(pub.openingPhase).toBe("mulligan");
    expect(pub.host?.handCount).toBe(3);
    expect(pub.guest?.handCount).toBe(5); // 4 cartas + Moeda
    expect(pub.host?.deckCount).toBe(9);
    expect(pub.guest?.deckCount).toBe(8);
    expect((pub.host as unknown as Record<string, unknown>).hand).toBeUndefined();
    expect((pub.host as unknown as Record<string, unknown>).deck).toBeUndefined();
    expect((pub.guest as unknown as Record<string, unknown>).hand).toBeUndefined();
    expect((pub.guest as unknown as Record<string, unknown>).deck).toBeUndefined();

    for (const card of chosen.state!.player.hand) {
      expect(serialized).not.toContain(card.name);
    }
    for (const card of chosen.state!.ai.hand) {
      // A palavra Moeda aparece no log público da abertura; a carta em si
      // não vaza na projeção (só handCount).
      if (card.id !== "__coin") expect(serialized).not.toContain(card.name);
    }

    expect(projectPlayerHand(chosen, "u-host")?.hand).toHaveLength(3);
    expect(projectPlayerHand(chosen, "u-guest")?.hand).toHaveLength(5);
    expect(projectPlayerHand(chosen, "u-intruder")).toBeNull();
  });

  it("valida turno autoritativo, perspectiva do convidado (com carta + relógio) e idempotência econômica + revanche", () => {
    let hostEco = makeEcoWithAllRaces();
    let guestEco = makeEcoWithAllRaces();

    let match = joinAuthoritativeMatch(
      createAuthoritativeMatch({
        hostUid: "host-a",
        race: "elf",
        heroId: "sylvaris",
        deckIds: defaultDeckIds("elf"),
        economy: hostEco,
        matchId: "AUTH25",
      }),
      {
        guestUid: "guest-b",
        race: "human",
        heroId: "aldric",
        deckIds: defaultDeckIds("human"),
        economy: guestEco,
      },
    );

    // Abertura: ninguém joga antes dos heróis e do mulligan.
    expect(() =>
      applyMatchIntent(match, "guest-b", { type: "passTurn" }),
    ).toThrowError(/herói/);
    match = applyMatchIntent(match, "guest-b", { type: "chooseHero", heroId: "aldric" });
    match = applyMatchIntent(match, "host-a", { type: "chooseHero", heroId: "sylvaris" });
    expect(() =>
      applyMatchIntent(match, "guest-b", { type: "passTurn" }),
    ).toThrowError(/mulligan/);
    match = applyMatchIntent(match, "guest-b", { type: "mulligan", replaceIndices: [] });
    match = applyMatchIntent(match, "host-a", { type: "mulligan", replaceIndices: [] });
    expect(match.state?.openingPhase).toBe("playing");
    expect(match.state?.player.hand).toHaveLength(4);
    expect(match.state?.ai.hand).toHaveLength(5); // 4 + Moeda, compra no turno dele

    // Convidado não pode agir fora do próprio turno
    expect(() =>
      applyMatchIntent(match, "guest-b", { type: "passTurn" }),
    ).toThrowError(/turno/);

    // Host não conclui sem encerrar: ataque/concluir na fase principal é rejeitado
    expect(() =>
      applyMatchIntent(match, "host-a", { type: "concludeAttacks" }),
    ).toThrowError(/fase de ataque/);
    expect(() =>
      applyMatchIntent(match, "host-a", {
        type: "attack",
        attackerUid: 1,
        target: { type: "hero" },
      }),
    ).toThrowError(/fase de ataque/);

    // Host com capanga pronto encerra -> fase de ataque (turno continua
    // do host, cartas travadas; sem prontos passaria direto).
    const hostReady = createMinionFromCard(match.state!, CARDS_BY_ID["e1"]);
    hostReady.canAttack = true;
    match.state!.player.board.push(hostReady);
    match = applyMatchIntent(match, "host-a", { type: "startAttackPhase" });
    expect(match.activeRole).toBe("host");
    expect(match.state?.turnPhase).toBe("attacks");
    expect(projectPublicView(match).turnPhase).toBe("attacks");
    expect(() =>
      applyMatchIntent(match, "host-a", { type: "playCard", handIndex: 0 }),
    ).toThrowError(/Fase de ataque/);
    expect(() =>
      applyMatchIntent(match, "host-a", { type: "useHeroPower" }),
    ).toThrowError(/Fase de ataque/);

    // Host conclui -> Convidado começa em Dia 1 · 06:00 com 6 cartas
    match = applyMatchIntent(match, "host-a", { type: "concludeAttacks" });
    expect(match.state?.turnPhase).toBe("main");
    expect(match.activeRole).toBe("guest");
    expect(match.state?.hour).toBe(6);
    expect(match.state?.ai.hand).toHaveLength(6);

    // Convidado joga um capanga acessível (se existir na mão sem alvo obrigatório) usando withActivePerspective
    const gHand = projectPlayerHand(match, "guest-b")!;
    const gElixir = match.state!.ai.elixir;
    const idx = gHand.hand.findIndex(
      (c) => c.kind === "minion" && c.cost <= gElixir && !c.bc,
    );
    if (idx >= 0) {
      match = applyMatchIntent(match, "guest-b", { type: "playCard", handIndex: idx });
      expect(match.state!.ai.board.length).toBeGreaterThanOrEqual(1);
    }

    // Convidado com capanga pronto encerra e passa -> endsRound avança
    // relógio 06h -> 09h e Host compra
    const guestReady = createMinionFromCard(match.state!, CARDS_BY_ID["h1"]);
    guestReady.canAttack = true;
    match.state!.ai.board.push(guestReady);
    match = applyMatchIntent(match, "guest-b", { type: "startAttackPhase" });
    match = applyMatchIntent(match, "guest-b", { type: "concludeAttacks" });
    expect(match.activeRole).toBe("host");
    expect(match.state?.hour).toBe(9);

    // Convidado abandona -> Host vence + economia liquidada exatamente 1x
    match = applyMatchIntent(match, "guest-b", { type: "abandon" });
    expect(match.status).toBe("finished");
    expect(match.winnerUid).toBe("host-a");

    const s1 = settleMatchEconomy(match, hostEco, guestEco);
    expect(s1.changed).toBe(true);
    expect(s1.hostEconomy.gold).toBe(10050);
    expect(s1.hostEconomy.pass.pvpWins).toBe(1);
    expect(s1.hostEconomy.processedMatches["AUTH25:1"]).toBe(true);
    expect(s1.guestEconomy.gold).toBe(10015);
    hostEco = s1.hostEconomy;
    guestEco = s1.guestEconomy;

    // Replay não duplica recompensas
    const sDup = settleMatchEconomy(match, hostEco, guestEco);
    expect(sDup.changed).toBe(false);
    expect(sDup.hostEconomy.gold).toBe(10050);

    // Revanche exige ambos -> matchNumber=2 -> nova recompensa contabilizada separadamente
    match = applyMatchIntent(match, "host-a", { type: "requestRematch" });
    expect(match.status).toBe("finished");
    match = applyMatchIntent(match, "guest-b", { type: "requestRematch" });
    expect(match.status).toBe("playing");
    expect(match.matchNumber).toBe(2);
    expect(match.activeRole).toBe("host");
    expect(match.rematch).toEqual({ host: false, guest: false });

    match = applyMatchIntent(match, "guest-b", { type: "abandon" });
    const s2 = settleMatchEconomy(match, hostEco, guestEco);
    expect(s2.changed).toBe(true);
    expect(s2.hostEconomy.gold).toBe(10100);
    expect(s2.hostEconomy.pass.pvpWins).toBe(2);
    expect(s2.hostEconomy.processedMatches["AUTH25:2"]).toBe(true);
  });
});
