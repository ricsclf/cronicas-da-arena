import http from "node:http";
import type { AddressInfo } from "node:net";
import type { FactionId } from "@factions/types";
import {
  applyMatchIntent,
  createAuthoritativeMatch,
  createDefaultServerEconomy,
  joinAuthoritativeMatch,
  redeemVeteranPackOnEconomy,
  settleMatchEconomy,
} from "./authoritativeEngine";
import { projectPlayerHand, projectPublicView } from "./projection";
import {
  ServerActionError,
  type AuthoritativePrivateMatch,
  type MatchIntent,
  type ServerEconomyRecord,
} from "./types";

export interface RtdbBridgeConfig {
  authEmulatorHost: string;
  rtdbEmulatorHost: string;
  namespace?: string;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v);
}

function normalizeServerPlayer(raw: AuthoritativePrivateMatch["state"] extends infer S ? S extends { player: infer P } ? P : never : never) {
  return {
    ...raw,
    deckList: Array.isArray(raw.deckList) ? raw.deckList : [],
    deck: Array.isArray(raw.deck) ? raw.deck : [],
    hand: Array.isArray(raw.hand) ? raw.hand : [],
    board: Array.isArray(raw.board) ? raw.board : [],
    bcEvents: Array.isArray(raw.bcEvents) ? raw.bcEvents : [],
    graveyard: Array.isArray(raw.graveyard) ? raw.graveyard : [],
    hasteAuraUid: raw.hasteAuraUid ?? null,
    pvpRole: raw.pvpRole ?? null,
    structure: raw.structure ?? null,
  };
}

function normalizePrivateMatch(raw: AuthoritativePrivateMatch): AuthoritativePrivateMatch {
  const st = raw.state
    ? {
        ...raw.state,
        pendingTarget: raw.state.pendingTarget ?? null,
        lastSummonedUid: raw.state.lastSummonedUid ?? null,
        aiTurnLosses: Array.isArray(raw.state.aiTurnLosses) ? raw.state.aiTurnLosses : [],
        events: Array.isArray(raw.state.events) ? raw.state.events : [],
        player: normalizeServerPlayer(raw.state.player),
        ai: normalizeServerPlayer(raw.state.ai),
      }
    : null;

  return {
    ...raw,
    guestUid: raw.guestUid ?? null,
    guestRace: raw.guestRace ?? null,
    guestHeroId: raw.guestHeroId ?? null,
    guestDeckIds: Array.isArray(raw.guestDeckIds) ? raw.guestDeckIds : null,
    winnerUid: raw.winnerUid ?? null,
    pendingTargetRole: raw.pendingTargetRole ?? null,
    rematch: {
      host: Boolean(raw.rematch?.host),
      guest: Boolean(raw.rematch?.guest),
    },
    log: Array.isArray(raw.log) ? raw.log : [],
    lastAction: raw.lastAction ?? null,
    state: st,
  };
}

function normalizeServerEconomy(raw: unknown): ServerEconomyRecord {
  const def = createDefaultServerEconomy();
  if (!isRecord(raw)) return def;
  const owned = isRecord(raw.owned) ? (raw.owned as Record<string, 1>) : def.owned;
  const heroes = isRecord(raw.heroes) ? (raw.heroes as Record<string, 1>) : {};
  const tut = isRecord(raw.tut) ? (raw.tut as Record<string, 1>) : {};
  const passRaw = isRecord(raw.pass) ? raw.pass : {};
  const statsRaw = isRecord(raw.stats) ? raw.stats : {};
  const processed = isRecord(raw.processedMatches)
    ? (raw.processedMatches as Record<string, true>)
    : {};

  return {
    v: 1,
    gold: typeof raw.gold === "number" ? raw.gold : 0,
    owned: { ...def.owned, ...owned },
    heroes: { ...heroes },
    tut: { ...tut },
    veteran: raw.veteran ? 1 : 0,
    pass: {
      xp: typeof passRaw.xp === "number" ? passRaw.xp : 0,
      pvpWins: typeof passRaw.pvpWins === "number" ? passRaw.pvpWins : 0,
      wins: typeof passRaw.wins === "number" ? passRaw.wins : 0,
    },
    stats: {
      missions: typeof statsRaw.missions === "number" ? statsRaw.missions : 0,
      pvpMatches: typeof statsRaw.pvpMatches === "number" ? statsRaw.pvpMatches : 0,
    },
    processedMatches: { ...processed },
  };
}

export function createRtdbBridgeServer(config: RtdbBridgeConfig) {
  const namespace = config.namespace ?? "jogo-de-cartas-pvp-default-rtdb";

  function rtdbAdminUrl(path: string): string {
    const clean = path.replace(/^\/+/, "");
    return `http://${config.rtdbEmulatorHost}/${clean}.json?ns=${encodeURIComponent(namespace)}`;
  }

  async function adminGet<T>(path: string): Promise<T | null> {
    const res = await fetch(rtdbAdminUrl(path), {
      headers: { Authorization: "Bearer owner" },
    });
    if (!res.ok) {
      throw new ServerActionError(502, `Falha Admin GET em ${path}: HTTP ${res.status}`);
    }
    return (await res.json()) as T | null;
  }

  async function adminPut(path: string, value: unknown): Promise<void> {
    const res = await fetch(rtdbAdminUrl(path), {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer owner",
      },
      body: JSON.stringify(value),
    });
    if (!res.ok) {
      throw new ServerActionError(502, `Falha Admin PUT em ${path}: HTTP ${res.status}`);
    }
  }

  async function adminPatch(path: string, patch: Record<string, unknown>): Promise<void> {
    const res = await fetch(rtdbAdminUrl(path), {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer owner",
      },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      throw new ServerActionError(502, `Falha Admin PATCH em ${path}: HTTP ${res.status}`);
    }
  }

  async function verifyIdToken(authHeader: string | undefined): Promise<string> {
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ServerActionError(401, "Token Firebase Auth ausente.");
    }
    const idToken = authHeader.slice("Bearer ".length).trim();
    if (!idToken) {
      throw new ServerActionError(401, "Token Firebase Auth vazio.");
    }

    const res = await fetch(
      `http://${config.authEmulatorHost}/identitytoolkit.googleapis.com/v1/accounts:lookup?key=fake-api-key`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!res.ok) {
      throw new ServerActionError(401, "Token Firebase Auth inválido ou expirado.");
    }
    const data = (await res.json()) as { users?: Array<{ localId?: string }> };
    const uid = data.users?.[0]?.localId;
    if (!uid) {
      throw new ServerActionError(401, "Identidade Firebase Auth não encontrada.");
    }
    return uid;
  }

  async function loadOrBootstrapEconomy(uid: string): Promise<ServerEconomyRecord> {
    const existing = await adminGet<unknown>(`users/${uid}/economy`);
    if (existing) {
      return normalizeServerEconomy(existing);
    }
    const fresh = createDefaultServerEconomy();
    await adminPut(`users/${uid}/economy`, fresh);
    return fresh;
  }

  async function persistMatchAndProjections(
    priv: AuthoritativePrivateMatch,
    extraPatch: Record<string, unknown> = {},
  ): Promise<void> {
    const patch: Record<string, unknown> = {
      ...extraPatch,
      [`matches_private/${priv.matchId}`]: priv,
      [`matches_public/${priv.matchId}`]: projectPublicView(priv),
    };
    const hostHand = projectPlayerHand(priv, priv.hostUid);
    if (hostHand) {
      patch[`matches_hands/${priv.matchId}/${priv.hostUid}`] = hostHand;
    }
    if (priv.guestUid) {
      const guestHand = projectPlayerHand(priv, priv.guestUid);
      if (guestHand) {
        patch[`matches_hands/${priv.matchId}/${priv.guestUid}`] = guestHand;
      }
    }
    await adminPatch("", patch);
  }

  const server = http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const sendJson = (statusCode: number, payload: unknown) => {
      res.writeHead(statusCode, { "Content-Type": "application/json" });
      res.end(JSON.stringify(payload));
    };

    if (req.method !== "POST") {
      sendJson(405, { error: "Método não suportado." });
      return;
    }

    const url = new URL(req.url || "/", "http://127.0.0.1");
    const pathname = url.pathname;

    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => {
      void (async () => {
        try {
          const uid = await verifyIdToken(req.headers.authorization);
          const rawText = Buffer.concat(chunks).toString("utf8");
          let body: Record<string, unknown> = {};
          if (rawText.trim().length > 0) {
            const parsed = JSON.parse(rawText) as unknown;
            if (!isRecord(parsed)) {
              throw new ServerActionError(400, "Corpo JSON inválido.");
            }
            body = parsed;
          }

          if (pathname === "/api/economy/bootstrap") {
            const economy = await loadOrBootstrapEconomy(uid);
            sendJson(200, { economy });
            return;
          }

          if (pathname === "/api/economy/veteran-pack") {
            const eco = await loadOrBootstrapEconomy(uid);
            const { next } = redeemVeteranPackOnEconomy(eco);
            await adminPut(`users/${uid}/economy`, next);
            sendJson(200, { economy: next });
            return;
          }

          if (pathname === "/api/matches") {
            const eco = await loadOrBootstrapEconomy(uid);
            const race = body.race as FactionId;
            const heroId = String(body.heroId || "");
            const deckIds = Array.isArray(body.deckIds) ? (body.deckIds as string[]) : [];

            const priv = createAuthoritativeMatch({
              hostUid: uid,
              race,
              heroId,
              deckIds,
              economy: eco,
            });
            await persistMatchAndProjections(priv);
            sendJson(200, {
              matchId: priv.matchId,
              publicView: projectPublicView(priv),
            });
            return;
          }

          const joinMatch = pathname.match(/^\/api\/matches\/([A-Z0-9]{6})\/join$/);
          if (joinMatch) {
            const matchId = joinMatch[1];
            const rawPriv = await adminGet<AuthoritativePrivateMatch>(`matches_private/${matchId}`);
            if (!rawPriv) {
              throw new ServerActionError(404, `Partida ${matchId} não encontrada.`);
            }
            const hydratedPriv = normalizePrivateMatch(rawPriv);
            if (
              hydratedPriv.status !== "waiting" &&
              (hydratedPriv.hostUid === uid || hydratedPriv.guestUid === uid)
            ) {
              sendJson(200, {
                matchId: hydratedPriv.matchId,
                publicView: projectPublicView(hydratedPriv),
                privateHand: projectPlayerHand(hydratedPriv, uid),
              });
              return;
            }
            const eco = await loadOrBootstrapEconomy(uid);
            const race = body.race as FactionId;
            const heroId = String(body.heroId || "");
            const deckIds = Array.isArray(body.deckIds) ? (body.deckIds as string[]) : [];

            const nextPriv = joinAuthoritativeMatch(hydratedPriv, {
              guestUid: uid,
              race,
              heroId,
              deckIds,
              economy: eco,
            });
            await persistMatchAndProjections(nextPriv);
            sendJson(200, {
              matchId: nextPriv.matchId,
              publicView: projectPublicView(nextPriv),
              privateHand: projectPlayerHand(nextPriv, uid),
            });
            return;
          }

          const intentMatch = pathname.match(/^\/api\/matches\/([A-Z0-9]{6})\/intent$/);
          if (intentMatch) {
            const matchId = intentMatch[1];
            const rawPriv = await adminGet<AuthoritativePrivateMatch>(`matches_private/${matchId}`);
            if (!rawPriv) {
              throw new ServerActionError(404, `Partida ${matchId} não encontrada.`);
            }
            const hydratedPriv = normalizePrivateMatch(rawPriv);
            const intent = body.intent as MatchIntent;
            if (!isRecord(intent) || typeof intent.type !== "string") {
              throw new ServerActionError(400, "Intenção inválida.");
            }

            const callerEconomy =
              intent.type === "chooseHero" ? await loadOrBootstrapEconomy(uid) : undefined;
            const nextPriv = applyMatchIntent(hydratedPriv, uid, intent, callerEconomy);
            const economyPatch: Record<string, unknown> = {};

            if (nextPriv.status === "finished" && nextPriv.guestUid) {
              const hostEco = await loadOrBootstrapEconomy(nextPriv.hostUid);
              const guestEco = await loadOrBootstrapEconomy(nextPriv.guestUid);
              const settled = settleMatchEconomy(nextPriv, hostEco, guestEco);
              if (settled.changed) {
                economyPatch[`users/${nextPriv.hostUid}/economy`] = settled.hostEconomy;
                economyPatch[`users/${nextPriv.guestUid}/economy`] = settled.guestEconomy;
              }
            }

            await persistMatchAndProjections(nextPriv, economyPatch);

            sendJson(200, {
              matchId: nextPriv.matchId,
              publicView: projectPublicView(nextPriv),
              privateHand: projectPlayerHand(nextPriv, uid),
            });
            return;
          }

          throw new ServerActionError(404, "Endpoint não encontrado.");
        } catch (err) {
          if (err instanceof ServerActionError) {
            sendJson(err.statusCode, { error: err.message });
            return;
          }
          sendJson(500, {
            error: err instanceof Error ? err.message : "Erro interno no servidor autoritativo.",
          });
        }
      })();
    });
  });

  return {
    async listen(): Promise<string> {
      await new Promise<void>((resolve) => {
        server.listen(0, "127.0.0.1", () => resolve());
      });
      const addr = server.address() as AddressInfo;
      return `http://127.0.0.1:${addr.port}`;
    },
    async close(): Promise<void> {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    },
  };
}
