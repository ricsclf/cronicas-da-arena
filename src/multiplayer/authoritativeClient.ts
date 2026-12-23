import type { OpeningPhase, TurnPhase } from "@engine/types";
import type { FactionId } from "@factions/types";
import type { PvpRole } from "@multiplayer/pvp";
import type {
  AuthoritativeLastAction,
  AuthoritativePrivateHandView,
  AuthoritativePublicView,
  MatchIntent,
  PublicPlayerView,
  ServerEconomyRecord,
} from "@server/types";
import { isLocalEmulatorAllowed, parseLocalOrigin } from "@services/localEmulator";

export interface AuthoritativeClientConfig {
  baseUrl: string;
  getIdToken: () => Promise<string | null>;
  requireLocalDev?: boolean;
}

export interface MergedMatchView {
  matchId: string;
  matchNumber: number;
  v: number;
  status: "waiting" | "playing" | "finished";
  myRole: PvpRole;
  isMyTurn: boolean;
  day: number;
  hour: number;
  turnCount: number;
  turnPhase: TurnPhase;
  openingPhase: OpeningPhase;
  over: boolean;
  winnerUid: string | null;
  rematch: { host: boolean; guest: boolean };
  log: string[];
  me: PublicPlayerView;
  opponent: PublicPlayerView;
  myHand: AuthoritativePrivateHandView["hand"];
  myPendingTarget: AuthoritativePrivateHandView["pendingTarget"];
  lastAction: AuthoritativeLastAction | null;
}

export function resolveAuthoritativeServerUrl(): string | null {
  const metaEnv = (import.meta as { env?: Record<string, string | undefined>; dev?: boolean }).env;
  const envUrl = metaEnv?.VITE_PVP_AUTHORITATIVE_URL?.trim();
  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === "https:") return parsed.origin;
      if (isLocalEmulatorAllowed({ isDev: Boolean(metaEnv?.DEV) })) {
        return parseLocalOrigin(envUrl);
      }
    } catch {
      return null;
    }
  }
  if (typeof window !== "undefined" && isLocalEmulatorAllowed({ isDev: Boolean(metaEnv?.DEV) })) {
    try {
      const param = new URLSearchParams(window.location.search).get("authServer");
      if (param) return parseLocalOrigin(param);
    } catch {
      return null;
    }
  }
  return null;
}

function normalizePublicPlayer(raw: unknown): PublicPlayerView | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Partial<PublicPlayerView>;
  if (!p.race || !p.heroId) return null;
  return {
    race: p.race,
    heroId: p.heroId,
    hp: typeof p.hp === "number" ? p.hp : 30,
    maxHp: typeof p.maxHp === "number" ? p.maxHp : 30,
    shield: typeof p.shield === "number" ? p.shield : 0,
    elixir: typeof p.elixir === "number" ? p.elixir : 0,
    board: Array.isArray(p.board) ? p.board : [],
    structure: p.structure ?? null,
    handCount: typeof p.handCount === "number" ? p.handCount : 0,
    deckCount: typeof p.deckCount === "number" ? p.deckCount : 0,
    graveyardCount: typeof p.graveyardCount === "number" ? p.graveyardCount : 0,
    heroPowerUsed: Boolean(p.heroPowerUsed),
    cardsRescued: typeof p.cardsRescued === "number" ? p.cardsRescued : 0,
    mulliganDone: Boolean(p.mulliganDone),
    heroChoiceDone: Boolean(p.heroChoiceDone),
  };
}

export function normalizePublicView(raw: unknown): AuthoritativePublicView | null {
  if (!raw || typeof raw !== "object") return null;
  const pub = raw as Partial<AuthoritativePublicView>;
  if (!pub.matchId || !pub.hostUid) return null;
  return {
    matchId: pub.matchId,
    matchNumber: typeof pub.matchNumber === "number" ? pub.matchNumber : 1,
    v: typeof pub.v === "number" ? pub.v : 0,
    status: pub.status ?? "waiting",
    hostUid: pub.hostUid,
    guestUid: pub.guestUid ?? null,
    activeRole: pub.activeRole ?? "host",
    activeUid: pub.activeUid ?? null,
    day: typeof pub.day === "number" ? pub.day : 1,
    hour: typeof pub.hour === "number" ? pub.hour : 6,
    turnCount: typeof pub.turnCount === "number" ? pub.turnCount : 1,
    turnPhase: pub.turnPhase === "attacks" ? "attacks" : "main",
    openingPhase: pub.openingPhase === "heroSelect" || pub.openingPhase === "mulligan" ? pub.openingPhase : "playing",
    over: Boolean(pub.over),
    winnerUid: pub.winnerUid ?? null,
    rematch: {
      host: Boolean(pub.rematch?.host),
      guest: Boolean(pub.rematch?.guest),
    },
    log: Array.isArray(pub.log) ? pub.log : [],
    lastAction: pub.lastAction ?? null,
    host: normalizePublicPlayer(pub.host),
    guest: normalizePublicPlayer(pub.guest),
  };
}

export function normalizePrivateHand(raw: unknown): AuthoritativePrivateHandView | null {
  if (!raw || typeof raw !== "object") return null;
  const h = raw as Partial<AuthoritativePrivateHandView>;
  if (!h.matchId || (h.role !== "host" && h.role !== "guest")) return null;
  return {
    matchId: h.matchId,
    matchNumber: typeof h.matchNumber === "number" ? h.matchNumber : 1,
    v: typeof h.v === "number" ? h.v : 0,
    role: h.role,
    hand: Array.isArray(h.hand) ? h.hand : [],
    pendingTarget: h.pendingTarget ?? null,
    heroId: typeof h.heroId === "string" ? h.heroId : undefined,
    heroChoiceDone: Boolean(h.heroChoiceDone),
  };
}

export function resolveAuthoritativeBridgeUrl(
  rawUrl: string,
  requireLocalDev = true,
): string {
  const trimmed = rawUrl.trim();
  if (!requireLocalDev) {
    return new URL(trimmed).origin;
  }
  if (!isLocalEmulatorAllowed({ isDev: true })) {
    throw new Error("Servidor autoritativo local permitido somente em ambiente localhost.");
  }
  const safeOrigin = parseLocalOrigin(trimmed);
  if (!safeOrigin) {
    throw new Error("URL do servidor autoritativo local deve usar 127.0.0.1 ou localhost.");
  }
  return safeOrigin;
}

export function mergePublicAndPrivateView(
  pub: AuthoritativePublicView,
  privHand: AuthoritativePrivateHandView,
  myUid: string,
): MergedMatchView | null {
  if (!pub.host || !pub.guest) return null;
  const myRole = privHand.role;
  const me = {
    ...(myRole === "host" ? pub.host : pub.guest),
    // Minha escolha real vem da visão privada; a pública mascara os dois.
    heroId: privHand.heroId ?? (myRole === "host" ? pub.host : pub.guest).heroId,
    heroChoiceDone: privHand.heroChoiceDone ?? (myRole === "host" ? pub.host : pub.guest).heroChoiceDone,
  };
  const opponent = myRole === "host" ? pub.guest : pub.host;
  return {
    matchId: pub.matchId,
    matchNumber: pub.matchNumber,
    v: pub.v,
    status: pub.status,
    myRole,
    isMyTurn: pub.status === "playing" && pub.activeUid === myUid && !pub.over,
    day: pub.day,
    hour: pub.hour,
    turnCount: pub.turnCount,
    turnPhase: pub.turnPhase,
    openingPhase: pub.openingPhase ?? "playing",
    over: pub.over,
    winnerUid: pub.winnerUid,
    rematch: pub.rematch,
    log: pub.log,
    me,
    opponent,
    myHand: privHand.hand,
    myPendingTarget: privHand.pendingTarget,
    lastAction: pub.lastAction ?? null,
  };
}

export function createAuthoritativePvpClient(config: AuthoritativeClientConfig) {
  const origin = resolveAuthoritativeBridgeUrl(config.baseUrl, config.requireLocalDev ?? true);

  async function postJson<T>(path: string, body: unknown): Promise<T> {
    const token = await config.getIdToken();
    if (!token) {
      throw new Error("Autenticação Firebase necessária para partidas autoritativas.");
    }
    const res = await fetch(`${origin}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
    const parsed = (await res.json()) as T & { error?: string };
    if (!res.ok) {
      throw new Error(parsed.error || `Erro HTTP ${res.status}`);
    }
    return parsed;
  }

  return {
    async bootstrapEconomy(): Promise<{ economy: ServerEconomyRecord }> {
      return postJson("/api/economy/bootstrap", {});
    },

    async redeemVeteranPack(): Promise<{ economy: ServerEconomyRecord }> {
      return postJson("/api/economy/veteran-pack", {});
    },

    async createMatch(opts: {
      race: FactionId;
      heroId: string;
      deckIds: string[];
    }): Promise<{ matchId: string; publicView: AuthoritativePublicView }> {
      return postJson("/api/matches", opts);
    },

    async joinMatch(
      matchId: string,
      opts: { race: FactionId; heroId: string; deckIds: string[] },
    ): Promise<{
      matchId: string;
      publicView: AuthoritativePublicView;
      privateHand: AuthoritativePrivateHandView | null;
    }> {
      return postJson(`/api/matches/${encodeURIComponent(matchId)}/join`, opts);
    },

    async sendIntent(
      matchId: string,
      intent: MatchIntent,
    ): Promise<{
      matchId: string;
      publicView: AuthoritativePublicView;
      privateHand: AuthoritativePrivateHandView | null;
    }> {
      return postJson(`/api/matches/${encodeURIComponent(matchId)}/intent`, { intent });
    },
  };
}
