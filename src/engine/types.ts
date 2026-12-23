import type { CardDef, DifficultyId, FactionId } from "@factions/types";

export type Side = "player" | "ai";

/** Fase do turno ativo: principal (cartas/poder) ou ataques (só ataques). */
export type TurnPhase = "main" | "attacks";

/** Abertura de partida normal: mulligan dos dois lados antes do 1º turno. */
export type OpeningPhase = "heroSelect" | "mulligan" | "playing";

export type TimePhase = "midnight" | "predawn" | "dawn" | "day" | "dusk" | "twilight";

export type StructureKind = "tower" | "forge" | "ballista";

export type Rng = () => number;

export interface TempMoonBuff {
  atk: number;
  def: number;
  hp: number;
  cycle: number;
}

export interface TempDoubleBuff {
  atk: number;
  def: number;
  hp: number;
}

export interface TempTurnBuff {
  atk: number;
  def: number;
  hp: number;
}

export interface MinionInstance {
  uid: number;
  defId: string;
  name: string;
  race: FactionId;
  cost: number;
  atk: number;
  def: number;
  hp: number;
  maxHp: number;
  baseAtk: number;
  baseDef: number;
  baseHp: number;
  isSoul: boolean;
  taunt: boolean;
  counter: boolean;
  spellImmune: boolean;
  shieldNext: boolean;
  painMirror: boolean;
  generator: boolean;
  infiltratorTurns: number;
  angelGuard: boolean;
  feedsOnDeath: boolean;
  deathSummon: string | null;
  oracleWatch: boolean;
  titanWard: boolean;
  /** Falso Desertor (Ricardo, 2026-12-20): ao morrer, 4 de dano em todos os capangas inimigos. */
  deathBlast?: boolean;
  structKeeper: boolean;
  /** Sentinela da Mina (Ricardo, 2026-12-20): ganha +2 DEF quando a estrutura aliada ativa. */
  structDefGain?: boolean;
  structRepairEnd: boolean;
  tempTurn: TempTurnBuff[] | null;
  canAttack: boolean;
  playedTurnStamp: number;
  deathGain: boolean;
  deathWatchTurn: number;
  diesAtEndOfTurn: boolean;
  isAlpha: boolean;
  doubleAttack: boolean;
  usedExtraAttack: boolean;
  tempDouble: TempDoubleBuff | null;
  lastMidnightDay: number;
  moonBuffed: boolean;
  tempMoon: TempMoonBuff | null;
  lunarAmbushDay?: number;
  lunarAmbushAtk?: number;
  tempMidnightDef?: number;
  tempMidnightPlus?: { atk: number; def: number; hp: number };
}

export interface StructureState {
  kind: StructureKind;
  name: string;
  durability: number;
  maxDurability: number;
  bonusDmg: number;
  doubleNext: boolean;
  freeActivations: number;
}

export interface BattlecryRecord {
  defId: string;
  stamp: number;
}

export interface PlayerState {
  side: Side;
  race: FactionId;
  isAI: boolean;
  hp: number;
  maxHp: number;
  elixir: number;
  shield: number;
  heroId: string;
  deckList: string[];
  deck: CardDef[];
  hand: CardDef[];
  board: MinionInstance[];
  bcThisTurn: number;
  heroPowerUsed: boolean;
  bcEvents: BattlecryRecord[];
  bcBlocked: boolean;
  attackBlockNext: boolean;
  bypassMinionsTurn?: number;
  noCounterTurn?: number;
  attackBlockedTurn: number;
  bcBlockNext: boolean;
  hasteAura: boolean;
  hasteAuraUid: number | null;
  pendingDrain: number;
  pendingZero: boolean;
  pendingHalve: boolean;
  pendingBonusElixir: number;
  pendingWeaveCut: number;
  turnsTaken: number;
  skipNextElixirGrant: boolean;
  sunPaidOpening: boolean;
  eclipseNext: boolean;
  isSecond: boolean;
  /** Mulligan da abertura já confirmado (ausente em snapshots antigos). */
  mulliganDone?: boolean;
  /** Herói da abertura já escolhido (ausente em snapshots antigos). */
  heroChoiceDone?: boolean;
  pvpRole: "host" | "guest" | null;
  endsRound: boolean;
  isRemote: boolean;
  cardsRescued: number;
  fatigue: number;
  structure: StructureState | null;
  graveyard: CardDef[];
  attackStartedStamp?: number;
}

export type PendingTargetAction =
  | "archerShot"
  | "smithShot"
  | "leafBounce"
  | "dawnShot"
  | "chronicleBlast"
  | "elderEliminate"
  | "blessingBlast"
  | "thornWebShot"
  | "bloodMoonShot"
  | "reaperDestroy"
  | "artilleryShot"
  | "huntressShot"
  | "vampBite"
  | "bloodPact"
  | "wildBite"
  | "lunaAmbush"
  | "guardianAlpha"
  | "confessorExecute"
  | "snipe4"
  | "charm"
  | "draculaDrain"
  | "vampSacrifice"
  | "piercingShot";

export interface PendingTarget {
  kind: "bc" | "spell" | "power";
  action: PendingTargetAction;
  uid: number | null;
  side: "enemy" | "ally";
  label: string;
  logMsg?: string;
  hint?: string;
  ownerSide: Side;
}

export type GameResult = "win" | "lose" | "draw";

/** Alvo atingido por uma habilidade, usado para ligar origem→alvo no VFX. */
export type AbilityTargetRef =
  | { kind: "minion"; uid: number }
  | { kind: "hero"; side: "player" | "enemy" };

export type GameEvent =
  | { type: "log"; text: string }
  | { type: "toast"; text: string }
  | { type: "dmgMinion"; uid: number; amount: number; blocked: number }
  | { type: "dmgHero"; side: "player" | "enemy"; amount: number }
  | { type: "sunHero"; side: "player" | "enemy"; amount: number }
  | { type: "healHero"; side: "player" | "enemy"; amount: number }
  | { type: "buffMinion"; uid: number; amount: number }
  | { type: "statBuff"; uid: number; text: string }
  | { type: "death"; uid: number; name: string }
  /** Animação de combate: atacante avança; counter=true é o revide do defensor vivo. */
  | {
      type: "attack";
      attackerUid: number;
      attackerName: string;
      attackerSide: "player" | "enemy";
      targetUid: number | null;
      targetName: string;
      counter: boolean;
    }
  /** Feitiço conjurado: efeito visível na tela (não só log). */
  | { type: "spellCast"; side: "player" | "enemy"; name: string; cardId?: string }
  /** Grito de Guerra ativado pelo capanga uid. */
  | { type: "battlecry"; uid: number; name: string }
  /** Poder de herói / habilidade com alvo resolvida. `targets` são os
      alvos efetivos do poder (capangas e/ou herói), para o VFX origem→alvo. */
  | { type: "ability"; side: "player" | "enemy"; uid: number | null; name: string; targets?: AbilityTargetRef[] }
  | { type: "summon"; side: "player" | "enemy"; uid: number; name: string; cardId?: string }
  /** Estrutura anã: kind diz qual figura/animação; activation=true só na
      ativação de verdade (laser da Torre, brasas da Forja) — reparo,
      Fundação Sólida e Terremoto usam structAct sem activation. */
  | { type: "structSummon"; side: "player" | "enemy"; kind: StructureKind; name: string; text: string }
  | { type: "structAct"; side: "player" | "enemy"; kind: StructureKind; name: string; text: string; activation?: boolean }
  | { type: "structGone"; side: "player" | "enemy"; kind: StructureKind; name: string; text: string }
  | { type: "clock"; day: number; hour: number; phase: TimePhase; source: string }
  | { type: "midnightWarning"; day: number }
  | { type: "gameOver"; result: GameResult };

export interface GameState {
  uidCounter: number;
  player: PlayerState;
  ai: PlayerState;
  day: number;
  hour: number;
  turnCount: number;
  over: boolean;
  started: boolean;
  turnStamp: number;
  activeSide: Side;
  turnPhase: TurnPhase;
  /** Ausente em snapshots antigos: tratar como partida já em andamento. */
  openingPhase?: OpeningPhase;
  difficulty: DifficultyId;
  tutorial: boolean;
  tutorialPhase?: 1 | 2 | 3 | 4 | 5;
  pvp: boolean;
  midnightWarnedDay: number;
  pendingTarget: PendingTarget | null;
  lastSummonedUid: number | null;
  aiTurnLosses: string[];
  events: GameEvent[];
  _spellDmg: boolean;
  _mirroring: boolean;
  _replayingBC: boolean;
}

export type AttackTarget = { type: "hero" } | { type: "minion"; minionUid: number };

export interface EngineOptions {
  rng?: Rng;
  autoPickTargets?: boolean;
}

export interface CreateGameOptions {
  playerRace: FactionId;
  aiRace?: FactionId;
  playerHeroId?: string;
  aiHeroId?: string;
  /** Heróis desbloqueados disponíveis na seleção simultânea da abertura. */
  playerHeroOptions?: string[];
  aiHeroOptions?: string[];
  playerDeckIds?: string[];
  aiDeckIds?: string[];
  difficulty?: DifficultyId;
  startingHour?: number;
  tutorialPhase?: 1 | 2 | 3 | 4 | 5;
  pvp?: boolean;
  rng?: Rng;
}
