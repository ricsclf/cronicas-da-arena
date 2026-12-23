import type { GameState, PendingTarget, PlayerState } from "@engine/types";
import { ORIGINAL_HERO_BY_FACTION } from "@factions/index";
import type { PvpRole } from "@multiplayer/pvp";
import type {
  AuthoritativePrivateHandView,
  AuthoritativePrivateMatch,
  AuthoritativePublicView,
  PublicPlayerView,
} from "./types";

function cloneJson<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function projectPlayer(player: PlayerState | undefined, hideHero = false): PublicPlayerView | null {
  if (!player) return null;
  return {
    race: player.race,
    // Seleção simultânea: a visão pública não revela o herói escolhido
    // até os dois confirmarem (mostra o herói base da raça).
    heroId: hideHero ? ORIGINAL_HERO_BY_FACTION[player.race] : player.heroId,
    hp: player.hp,
    maxHp: player.maxHp,
    shield: player.shield,
    elixir: player.elixir,
    board: Array.isArray(player.board) ? cloneJson(player.board) : [],
    structure: player.structure ? cloneJson(player.structure) : null,
    handCount: Array.isArray(player.hand) ? player.hand.length : 0,
    deckCount: Array.isArray(player.deck) ? player.deck.length : 0,
    graveyardCount: Array.isArray(player.graveyard) ? player.graveyard.length : 0,
    heroPowerUsed: Boolean(player.heroPowerUsed),
    cardsRescued: player.cardsRescued ?? 0,
    mulliganDone: Boolean(player.mulliganDone),
    heroChoiceDone: Boolean(player.heroChoiceDone),
  };
}

function roleForUid(priv: AuthoritativePrivateMatch, uid: string): PvpRole | null {
  if (priv.hostUid === uid) return "host";
  if (priv.guestUid === uid) return "guest";
  return null;
}

export function projectPublicView(priv: AuthoritativePrivateMatch): AuthoritativePublicView {
  const st: GameState | null = priv.state;
  const activeUid =
    priv.status === "playing"
      ? priv.activeRole === "host"
        ? priv.hostUid
        : priv.guestUid
      : null;

  return {
    matchId: priv.matchId,
    matchNumber: priv.matchNumber,
    v: priv.v,
    status: priv.status,
    hostUid: priv.hostUid,
    guestUid: priv.guestUid,
    activeRole: priv.activeRole,
    activeUid,
    day: st ? st.day : 1,
    hour: st ? st.hour : 6,
    turnCount: st ? st.turnCount : 1,
    turnPhase: st?.turnPhase === "attacks" ? "attacks" : "main",
    openingPhase: st?.openingPhase ?? "playing",
    over: Boolean(st?.over),
    winnerUid: priv.winnerUid,
    rematch: {
      host: Boolean(priv.rematch?.host),
      guest: Boolean(priv.rematch?.guest),
    },
    log: Array.isArray(priv.log) ? priv.log.slice(-60) : [],
    lastAction: priv.lastAction ? cloneJson(priv.lastAction) : null,
    host: projectPlayer(st?.player, st?.openingPhase === "heroSelect"),
    guest: projectPlayer(st?.ai, st?.openingPhase === "heroSelect"),
  };
}

export function projectPlayerHand(
  priv: AuthoritativePrivateMatch,
  uid: string,
): AuthoritativePrivateHandView | null {
  const role = roleForUid(priv, uid);
  if (!role || !priv.state) return null;

  const targetPlayer = role === "host" ? priv.state.player : priv.state.ai;
  const pendingTarget: PendingTarget | null =
    priv.pendingTargetRole === role && priv.state.pendingTarget
      ? cloneJson(priv.state.pendingTarget)
      : null;

  return {
    matchId: priv.matchId,
    matchNumber: priv.matchNumber,
    v: priv.v,
    role,
    hand: Array.isArray(targetPlayer.hand) ? cloneJson(targetPlayer.hand) : [],
    pendingTarget,
    heroId: targetPlayer.heroId,
    heroChoiceDone: Boolean(targetPlayer.heroChoiceDone),
  };
}
