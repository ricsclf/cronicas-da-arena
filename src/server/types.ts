import type { CardDef, FactionId } from "@factions/types";
import type {
  GameState,
  MinionInstance,
  OpeningPhase,
  PendingTarget,
  StructureState,
  TurnPhase,
} from "@engine/types";
import type { PvpRole } from "@multiplayer/pvp";

export type MatchIntent =
  | { type: "chooseHero"; heroId: string }
  | { type: "mulligan"; replaceIndices: number[] }
  | { type: "playCard"; handIndex: number; targetUid?: number }
  | { type: "selectTarget"; side: "ally" | "enemy"; uid: number }
  | { type: "attack"; attackerUid: number; target: { type: "hero" } | { type: "minion"; minionUid: number } }
  | { type: "useHeroPower"; targetUid?: number }
  | { type: "startAttackPhase" }
  | { type: "concludeAttacks" }
  /** Compatibilidade: mesmo botão da UI — encerrar (auto-passa sem prontos) ou passar o turno na fase de ataque. */
  | { type: "passTurn" }
  | { type: "abandon" }
  | { type: "requestRematch" };

export interface ServerEconomyRecord {
  v: 1;
  gold: number;
  owned: Record<string, 1>;
  heroes: Record<string, 1>;
  tut: Record<string, 1>;
  veteran: 0 | 1;
  pass: {
    xp: number;
    pvpWins: number;
    wins: number;
  };
  stats: {
    missions: number;
    pvpMatches: number;
  };
  processedMatches: Record<string, true>;
}

export interface AuthoritativeLastAction {
  kind: string;
  detail: string;
  actorRole: PvpRole;
}

export interface AuthoritativePrivateMatch {
  matchId: string;
  matchNumber: number;
  v: number;
  status: "waiting" | "playing" | "finished";
  createdAt: number;
  seed: number;
  rngStep: number;
  hostUid: string;
  guestUid: string | null;
  hostRace: FactionId;
  guestRace: FactionId | null;
  hostHeroId: string;
  guestHeroId: string | null;
  hostDeckIds: string[];
  guestDeckIds: string[] | null;
  activeRole: PvpRole;
  winnerUid: string | null;
  rematch: { host: boolean; guest: boolean };
  pendingTargetRole: PvpRole | null;
  log: string[];
  lastAction: AuthoritativeLastAction | null;
  state: GameState | null;
}

export interface PublicPlayerView {
  race: FactionId;
  heroId: string;
  hp: number;
  maxHp: number;
  shield: number;
  elixir: number;
  board: MinionInstance[];
  structure: StructureState | null;
  handCount: number;
  deckCount: number;
  graveyardCount: number;
  heroPowerUsed: boolean;
  cardsRescued: number;
  mulliganDone?: boolean;
  heroChoiceDone?: boolean;
}

export interface AuthoritativePublicView {
  matchId: string;
  matchNumber: number;
  v: number;
  status: "waiting" | "playing" | "finished";
  hostUid: string;
  guestUid: string | null;
  activeRole: PvpRole;
  activeUid: string | null;
  day: number;
  hour: number;
  turnCount: number;
  turnPhase: TurnPhase;
  openingPhase?: OpeningPhase;
  over: boolean;
  winnerUid: string | null;
  rematch: { host: boolean; guest: boolean };
  log: string[];
  lastAction: AuthoritativeLastAction | null;
  host: PublicPlayerView | null;
  guest: PublicPlayerView | null;
}

export interface AuthoritativePrivateHandView {
  matchId: string;
  matchNumber: number;
  v: number;
  role: PvpRole;
  hand: CardDef[];
  pendingTarget: PendingTarget | null;
  /** Herói real do dono da mão (a visão pública mascara até revelar). */
  heroId?: string;
  heroChoiceDone?: boolean;
}

export class ServerActionError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.name = "ServerActionError";
  }
}
