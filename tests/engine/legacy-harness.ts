import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import type { DifficultyId, FactionId } from "@factions/types";
import type { GameState } from "@engine/types";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const LEGACY_HTML = path.join(ROOT, "index.html");

export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ComparableMinion {
  uid: number;
  defId: string;
  atk: number;
  def: number;
  hp: number;
  maxHp: number;
  taunt: boolean;
  spellImmune: boolean;
  shieldNext: boolean;
  canAttack: boolean;
  isAlpha: boolean;
  doubleAttack: boolean;
  infiltratorTurns: number;
}

export interface ComparablePlayer {
  race: FactionId;
  heroId: string;
  hp: number;
  maxHp: number;
  elixir: number;
  shield: number;
  turnsTaken: number;
  cardsRescued: number;
  fatigue: number;
  pendingDrain: number;
  pendingZero: boolean;
  pendingBonusElixir: number;
  bcBlocked: boolean;
  bcBlockNext: boolean;
  attackBlockNext: boolean;
  attackBlockedTurn: number;
  heroPowerUsed: boolean;
  handIds: string[];
  deckIds: string[];
  graveyardIds: string[];
  board: ComparableMinion[];
  structure: {
    kind: string;
    durability: number;
    maxDurability: number;
    bonusDmg: number;
    doubleNext: boolean;
    freeActivations: number;
  } | null;
}

export interface ComparableState {
  day: number;
  hour: number;
  turnCount: number;
  turnStamp: number;
  activeSide: "player" | "ai";
  over: boolean;
  player: ComparablePlayer;
  ai: ComparablePlayer;
}

function normalizePlayer(raw: any): ComparablePlayer {
  return {
    race: raw.race,
    heroId: raw.heroId,
    hp: raw.hp,
    maxHp: raw.maxHp,
    elixir: raw.elixir,
    shield: raw.shield || 0,
    turnsTaken: raw.turnsTaken || 0,
    cardsRescued: raw.cardsRescued || 0,
    fatigue: raw.fatigue || 0,
    pendingDrain: raw.pendingDrain || 0,
    pendingZero: !!raw.pendingZero,
    pendingBonusElixir: raw.pendingBonusElixir || 0,
    bcBlocked: !!raw.bcBlocked,
    bcBlockNext: !!raw.bcBlockNext,
    attackBlockNext: !!raw.attackBlockNext,
    attackBlockedTurn: raw.attackBlockedTurn ?? -1,
    heroPowerUsed: !!raw.heroPowerUsed,
    handIds: (raw.hand || []).map((c: any) => c.id),
    deckIds: (raw.deck || []).map((c: any) => c.id),
    graveyardIds: (raw.graveyard || []).map((c: any) => c.id),
    board: (raw.board || []).map((m: any) => ({
      uid: m.uid,
      defId: m.defId,
      atk: m.atk,
      def: m.def,
      hp: m.hp,
      maxHp: m.maxHp,
      taunt: !!m.taunt,
      spellImmune: !!m.spellImmune,
      shieldNext: !!m.shieldNext,
      canAttack: !!m.canAttack,
      isAlpha: !!m.isAlpha,
      doubleAttack: !!m.doubleAttack,
      infiltratorTurns: m.infiltratorTurns || 0,
    })),
    structure: raw.structure
      ? {
          kind: raw.structure.kind,
          durability: raw.structure.durability,
          maxDurability: raw.structure.maxDurability,
          bonusDmg: raw.structure.bonusDmg || 0,
          doubleNext: !!raw.structure.doubleNext,
          freeActivations: raw.structure.freeActivations || 0,
        }
      : null,
  };
}

export function extractComparableState(state: GameState | any): ComparableState {
  return {
    day: state.day,
    hour: state.hour,
    turnCount: state.turnCount,
    turnStamp: state.turnStamp,
    activeSide: state.activeSide,
    over: !!state.over,
    player: normalizePlayer(state.player),
    ai: normalizePlayer(state.ai),
  };
}

let cachedSlices: { dataAndState: string; coreLogic: string } | null = null;

function loadLegacySlices() {
  if (cachedSlices) return cachedSlices;
  const html = fs.readFileSync(LEGACY_HTML, "utf8");

  const kwStart = html.indexOf("var KEYWORDS = {");
  const audioStart = html.indexOf("/* ================= ÁUDIO", kwStart);
  const otherRaceStart = html.indexOf("function otherRace(r){", audioStart);
  const animStart = html.indexOf("/* ================= BATTLE ANIMATIONS", otherRaceStart);

  if (kwStart === -1 || audioStart === -1 || otherRaceStart === -1 || animStart === -1) {
    throw new Error("Marcadores esperados do motor legado não encontrados em index.html");
  }

  cachedSlices = {
    dataAndState: html.slice(kwStart, audioStart),
    coreLogic: html.slice(otherRaceStart, animStart),
  };
  return cachedSlices;
}

export interface LegacySandbox {
  run: (code: string) => any;
  snapshot: () => ComparableState;
  getRaw: () => any;
  setRng: (rng: () => number) => void;
}

export function createLegacySandbox(seed = 12345): LegacySandbox {
  const { dataAndState, coreLogic } = loadLegacySlices();
  let currentRng = createSeededRng(seed);

  const mathProxy = Object.create(Math, {
    random: {
      value: () => currentRng(),
      configurable: true,
    },
  });

  const noop = () => {};
  const sandbox: Record<string, any> = {
    Math: mathProxy,
    console,
    JSON,
    Object,
    Array,
    Number,
    String,
    Boolean,
    Promise,
    Set,
    Map,
    Error,
    setTimeout: (fn: any) => {
      if (typeof fn === "function") fn();
      return 0;
    },
    clearTimeout: noop,
    requestAnimationFrame: noop,
    window: {
      matchMedia: () => ({ matches: false }),
      localStorage: { getItem: () => null, setItem: noop },
    },
    document: {
      getElementById: () => ({
        classList: { add: noop, remove: noop, toggle: noop },
        textContent: "",
        innerHTML: "",
      }),
      querySelector: () => null,
    },
    ART: {},
    prog: { heroes: {}, tut: {}, owned: {}, gold: 0, lastPvpEnd: "" },
    tutorial: null,
    tutDone: {},
    tutSwarmDone: false,
    tutSwarm2Done: false,
    tutBCFired: false,
    tutChampPlayed: false,
    tutMoonCubPlayed: false,
    tutAreaSpellCast: false,
    tutSacrificeDone: false,
    tutMoonPowerDone: false,
    pvpRoomCode: null,
    pvpMatchId: 0,
    pvpAdopting: false,
    raceUnlocked: () => true,
    heroUnlocked: () => true,
    padHour: (h: number) => (h < 10 ? "0" : "") + h + ":00",
    audioSetRace: noop,
    audioSetMode: noop,
    updateAmbience: noop,
    sfx: noop,
    render: noop,
    logClear: noop,
    logMsg: noop,
    toast: noop,
    missionEvent: noop,
    progTutorialReward: () => "",
    hideTutCoach: noop,
    snapshotPositions: () => ({}),
    flushFx: () => 0,
    hasSunOrMoonFx: () => false,
    playPendingSunBurn: async () => {},
    disarmHandCard: noop,
    selectedHero: { human: "aldric", elf: "sylvaris", vampire: "noctis", werewolf: "fenris", dwarf: "thorgar" },
  };

  vm.createContext(sandbox);
  vm.runInContext(dataAndState, sandbox, { filename: "legacy-data.js" });
  vm.runInContext(
    `
    function playerDeckIds(race){ return defaultDeckIds(race); }
    `,
    sandbox
  );
  vm.runInContext(coreLogic, sandbox, { filename: "legacy-core.js" });
  // Sobrescrever wrappers assíncronos de animação para execução síncrona nos testes de paridade
  vm.runInContext(
    `
    function animatedPlayCard(p, handIndex){ return Promise.resolve(playCard(p, handIndex)); }
    function animatedHeroPower(p){ return Promise.resolve(useHeroPower(p)); }
    function animatedAttack(attSide, attacker, target){ return Promise.resolve(performAttack(attSide, attacker, target)); }
    guardianAutoPick = true;
    confessorAutoPick = true;
    snipeAutoPick = true;
    charmAutoPick = true;
    bcAutoPickAll = true;
    `,
    sandbox
  );

  return {
    run: (code: string) => vm.runInContext(code, sandbox),
    snapshot: () => extractComparableState(sandbox.G),
    getRaw: () => sandbox.G,
    setRng: (rng: () => number) => {
      currentRng = rng;
    },
  };
}

export function initLegacyGame(
  sb: LegacySandbox,
  opts: {
    playerRace: FactionId;
    aiRace: FactionId;
    playerHeroId?: string;
    aiHeroId?: string;
    aiDeckIds?: string[];
    difficulty?: DifficultyId;
  }
) {
  const { playerRace, aiRace, playerHeroId, aiHeroId, aiDeckIds, difficulty = "medio" } = opts;
  sb.run(`
    aiDifficulty = ${JSON.stringify(difficulty)};
    ${playerHeroId ? `selectedHero[${JSON.stringify(playerRace)}] = ${JSON.stringify(playerHeroId)};` : ""}
    otherRace = function(){ return ${JSON.stringify(aiRace)}; };
    randomHeroId = function(){ return ${JSON.stringify(aiHeroId ?? "")} || ORIGINAL_HERO[${JSON.stringify(aiRace)}]; };
    ${aiDeckIds ? `aiDeckIds = function(){ return ${JSON.stringify(aiDeckIds)}; };` : ""}
    newGame(${JSON.stringify(playerRace)});
  `);
}
