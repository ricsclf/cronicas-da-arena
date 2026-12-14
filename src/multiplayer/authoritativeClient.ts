import type { FactionId } from "@factions/types";
import type { PvpRole } from "@multiplayer/pvp";
import type {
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
  over: boolean;
  winnerUid: string | null;
  rematch: { host: boolean; guest: boolean };
  log: string[];
  me: PublicPlayerView;
  opponent: PublicPlayerView;
  myHand: AuthoritativePrivateHandView["hand"];
  myPendingTarget: AuthoritativePrivateHandView["pendingTarget"];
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
  const me = myRole === "host" ? pub.host : pub.guest;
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
    over: pub.over,
    winnerUid: pub.winnerUid,
    rematch: pub.rematch,
    log: pub.log,
    me,
    opponent,
    myHand: privHand.hand,
    myPendingTarget: privHand.pendingTarget,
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
