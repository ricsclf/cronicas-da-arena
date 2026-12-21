import { defaultDeckIds } from "@engine/deck";
import {
  CARDS_BY_FACTION,
  CARDS_BY_ID,
  FACTION_LABELS,
  HEROES_BY_ID,
  ORIGINAL_HERO_BY_FACTION,
  SECOND_HERO_BY_FACTION,
} from "@factions/index";
import type { CardDef, DifficultyId, FactionId } from "@factions/types";
import type { StorageLike } from "@services/audio";
import { editorialService } from "@editorial/service";

export const PROG_KEY = "cronicas-da-arena-progresso-v1";
export const DECKS_KEY = "cronicas-da-arena-decks-v1";
export const DECKS_META_KEY = "cronicas-da-arena-decks-meta-v1";

export type CardRarity = "comum" | "incomum" | "rara" | "epica" | "lendaria";
export type ItemRarity = CardRarity | "heroica";

export const RACE_ORDER: readonly FactionId[] = ["elf", "human", "vampire", "werewolf", "dwarf"];

export const RACE_UNLOCK_PHASE: Record<FactionId, number> = {
  elf: 0,
  human: 1,
  vampire: 2,
  werewolf: 3,
  dwarf: 4,
};

export const FRAG_NAME: Record<FactionId, string> = {
  elf: "Fragmentos Élficos",
  human: "Fragmentos Humanos",
  vampire: "Fragmentos Eterianos",
  werewolf: "Fragmentos Orcs",
  dwarf: "Fragmentos Anões",
};

export const RARITY_ORDER: readonly CardRarity[] = ["comum", "incomum", "rara", "epica", "lendaria"];

export const RARITY_INFO: Record<ItemRarity, { name: string; chance: number; dup: number; color: string }> = {
  comum: { name: "Comum", chance: 50, dup: 1, color: "#B9C8DC" },
  incomum: { name: "Incomum", chance: 35, dup: 2, color: "#58C88A" },
  rara: { name: "Rara", chance: 10, dup: 3, color: "#5288C7" },
  epica: { name: "Épica", chance: 4, dup: 5, color: "#B875E3" },
  lendaria: { name: "Lendária", chance: 0.8, dup: 10, color: "#EAD296" },
  heroica: { name: "Heroica", chance: 0.2, dup: 10, color: "#54e0ff" },
};

export const CARD_RARITY: Record<string, CardRarity> = {
  e1: "comum", e2: "comum", e10: "comum", e13: "comum", es1: "comum", es10: "comum", es5: "comum", es6: "comum", es7: "comum",
  h1: "comum", h2: "comum", h4: "comum", h13: "comum", hs1: "comum", hs10: "comum", hs4: "comum", hs5: "comum", hs8: "comum",
  v1: "comum", v3: "comum", v10: "comum", v13: "comum", vs1: "comum", vs10: "comum", vs3: "comum", vs5: "comum", vs7: "comum",
  w1: "comum", w2: "comum", w13: "comum", w15: "comum", ws1: "comum", ws10: "comum", ws4: "comum", ws5: "comum", ws7: "comum",
  d1: "comum", d2: "comum", d3: "comum", d4: "comum", d5: "comum", d8: "comum", ds1: "comum", ds10: "comum", ds2: "comum",

  e3: "incomum", e5: "incomum", e7: "incomum", e15: "incomum", e16: "incomum", e17: "incomum", es2: "incomum", es8: "incomum", es11: "incomum", es12: "incomum",
  h3: "incomum", h14: "incomum", h15: "incomum", h16: "incomum", h17: "incomum", hs2: "incomum", hs3: "incomum", hs7: "incomum", hs11: "incomum", hs12: "incomum",
  v5: "incomum", v6: "incomum", v14: "incomum", v15: "incomum", v16: "incomum", vs2: "incomum", vs8: "incomum", vs9: "incomum", vs11: "incomum", vs12: "incomum",
  w3: "incomum", w4: "incomum", w12: "incomum", w14: "incomum", w16: "incomum", w17: "incomum", ws6: "incomum", ws8: "incomum", ws11: "incomum", ws12: "incomum",
  d6: "incomum", d7: "incomum", d11: "incomum", ds3: "incomum", ds4: "incomum", ds5: "incomum", ds6: "incomum", ds7: "incomum", ds11: "incomum", ds12: "incomum",

  e4: "rara", e6: "rara", e9: "rara", e14: "rara", es3: "rara", es9: "rara",
  h5: "rara", h7: "rara", h10: "rara", h11: "rara", hs6: "rara", hs9: "rara",
  v2: "rara", v7: "rara", v17: "rara", v18: "rara", vs4: "rara", vs6: "rara",
  w5: "rara", w6: "rara", w18: "rara", ws2: "rara", ws3: "rara", ws9: "rara",
  d9: "rara", d10: "rara", d13: "rara", d14: "rara", d15: "rara", ds8: "rara",

  e11: "epica", e18: "epica", es4: "epica",
  h6: "epica", h12: "epica", h18: "epica",
  v4: "epica", v8: "epica", v11: "epica",
  w7: "epica", w8: "epica", w10: "epica",
  d16: "epica", d17: "epica", ds9: "epica",

  e8: "lendaria", e12: "lendaria",
  h8: "lendaria", h9: "lendaria",
  v9: "lendaria", v12: "lendaria",
  w9: "lendaria", w11: "lendaria",
  d12: "lendaria", d18: "lendaria",
};

export interface MissionProgress {
  key: string;
  counts: Record<string, number> & { races?: Record<string, number> };
  claimed: Record<string, number>;
  xpDone: number;
}

export interface AchievementsState {
  wins: number;
  pvpWins: number;
  minions: number;
  spells: number;
  powers: number;
  races: Record<string, number>;
  heroDmg: number;
  dailyDays: number;
  pulls: number;
  streak: number;
  bestStreak: number;
  done: Record<string, number>;
}

export interface PlayerProgress {
  v: 1;
  gold: number;
  frag: Record<FactionId, number>;
  freePulls: Record<FactionId, number>;
  dwarfGrant: 0 | 1;
  owned: Record<string, 1>;
  heroes: Record<string, 1>;
  tut: Record<string, 1>;
  veteran: 0 | 1;
  daily: MissionProgress;
  weekly: MissionProgress;
  pass: {
    start: string;
    xp: number;
    claimed: Record<string, 1>;
    ach: AchievementsState;
  };
  login: { day: number; last: string };
  newbie: { day: number; last: string; done: 0 | 1 };
  stats: { missions: number };
  lastPvpEnd: string;
}

export interface DeckSlotValue {
  minions: Record<string, 0 | 1>;
  spells: Record<string, 0 | 1>;
}

/**
 * 3 slots de deck por raça (Ricardo, 2026-12-19). O topo (minions/spells)
 * espelha o slot ativo para clientes antigos/nuvem continuarem lendo o deck
 * em uso; `slots` é a fonte da verdade quando presente.
 */
export interface CustomDeckMapValue extends DeckSlotValue {
  slots?: (DeckSlotValue | null)[];
  activeSlot?: number;
}

export const DECK_SLOTS_PER_RACE = 3;

export type CustomDecksMap = Partial<Record<FactionId, CustomDeckMapValue>>;

export interface GachaRevealItem {
  id: string;
  heroId?: string;
  race: FactionId;
  rarity: ItemRarity;
  isNew: boolean;
  frag: number;
}

export const DAILY_MISSIONS = [
  { id: "win", label: "Vença 1 partida", goal: 1 },
  { id: "play", label: "Jogue 3 partidas", goal: 3 },
  { id: "power", label: "Use poder de herói 3 vezes", goal: 3 },
  { id: "minions", label: "Jogue 10 capangas", goal: 10 },
] as const;

export const WEEKLY_MISSIONS = [
  { id: "win", label: "Vença 10 partidas", goal: 10 },
  { id: "play", label: "Jogue 20 partidas", goal: 20 },
  { id: "power", label: "Use poder de herói 15 vezes", goal: 15 },
  { id: "races", label: "Vença com 3 raças diferentes", goal: 3 },
  { id: "minions", label: "Jogue 50 capangas", goal: 50 },
] as const;

export const ACHIEVEMENTS = [
  { id: "wins", label: "Vença 25 partidas", goal: 25 },
  { id: "pvpWins", label: "Vença 10 partidas PvP (ou contra a IA no Difícil)", goal: 10 },
  { id: "minions", label: "Jogue 100 capangas", goal: 100 },
  { id: "spells", label: "Jogue 50 feitiços", goal: 50 },
  { id: "powers", label: "Use poder de herói 30 vezes", goal: 30 },
  { id: "races", label: "Vença com cada uma das 5 raças", goal: 5 },
  { id: "heroDmg", label: "Cause 300 de dano a heróis inimigos", goal: 300 },
  { id: "dailyDays", label: "Complete todas as missões diárias em 20 dias", goal: 20 },
  { id: "pulls", label: "Faça 50 invocações", goal: 50 },
  { id: "streak", label: "Vença 5 partidas seguidas", goal: 5 },
] as const;

export const DAILY_MISSION_XP = 50;
export const WEEKLY_MISSION_XP = 100;

export const PASS_SEASON_DAYS = 49;

export function cardRarity(card: Pick<CardDef, "id"> | string): CardRarity {
  const id = typeof card === "string" ? card : card.id;
  return CARD_RARITY[id] ?? "comum";
}

export function progDateKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function progMondayKey(d = new Date()): string {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return progDateKey(x);
}

function achDefault(): AchievementsState {
  return {
    wins: 0,
    pvpWins: 0,
    minions: 0,
    spells: 0,
    powers: 0,
    races: {},
    heroDmg: 0,
    dailyDays: 0,
    pulls: 0,
    streak: 0,
    bestStreak: 0,
    done: {},
  };
}

export function progDefault(now = new Date()): PlayerProgress {
  const owned: Record<string, 1> = {};
  defaultDeckIds("elf").forEach((id) => {
    owned[id] = 1;
  });
  return {
    v: 1,
    gold: 0,
    frag: { elf: 0, human: 0, vampire: 0, werewolf: 0, dwarf: 0 },
    freePulls: { elf: 0, human: 0, vampire: 0, werewolf: 0, dwarf: 0 },
    dwarfGrant: 0,
    owned,
    heroes: {},
    tut: {},
    veteran: 0,
    daily: { key: progDateKey(now), counts: {}, claimed: {}, xpDone: 0 },
    weekly: { key: progMondayKey(now), counts: {}, claimed: {}, xpDone: 0 },
    pass: { start: progDateKey(now), xp: 0, claimed: {}, ach: achDefault() },
    login: { day: 0, last: "" },
    newbie: { day: 0, last: "", done: 0 },
    stats: { missions: 0 },
    lastPvpEnd: "",
  };
}

function toNonNegInt(v: unknown): number {
  const n = parseInt(String(v), 10);
  return Number.isNaN(n) || n < 0 ? 0 : n;
}

export function progSanitize(raw: unknown, now = new Date()): PlayerProgress {
  const d = progDefault(now);
  if (!raw || typeof raw !== "object") return d;
  const rObj = raw as Record<string, unknown>;

  d.gold = toNonNegInt(rObj.gold);

  const fragRaw = (rObj.frag as Record<string, unknown>) || {};
  const freeRaw = (rObj.freePulls as Record<string, unknown>) || {};
  RACE_ORDER.forEach((race) => {
    d.frag[race] = toNonNegInt(fragRaw[race]);
    d.freePulls[race] = toNonNegInt(freeRaw[race]);
  });

  if (rObj.owned && typeof rObj.owned === "object") {
    d.owned = {};
    Object.entries(rObj.owned as Record<string, unknown>).forEach(([id, val]) => {
      if (val && CARDS_BY_ID[id]) d.owned[id] = 1;
    });
  }

  if (rObj.heroes && typeof rObj.heroes === "object") {
    const hObj = rObj.heroes as Record<string, unknown>;
    RACE_ORDER.forEach((race) => {
      const hid = SECOND_HERO_BY_FACTION[race];
      if (hid && hObj[hid]) d.heroes[hid] = 1;
    });
  }

  if (rObj.tut && typeof rObj.tut === "object") {
    const tObj = rObj.tut as Record<string, unknown>;
    [1, 2, 3, 4].forEach((n) => {
      if (tObj[`p${n}`]) d.tut[`p${n}`] = 1;
    });
  }

  if (rObj.veteran) {
    d.veteran = 1;
    [1, 2, 3, 4].forEach((n) => {
      d.tut[`p${n}`] = 1;
    });
  }

  RACE_ORDER.forEach((race) => {
    if (race === "elf" || d.tut[`p${RACE_UNLOCK_PHASE[race]}`]) {
      defaultDeckIds(race).forEach((id) => {
        d.owned[id] = 1;
      });
    }
  });

  d.dwarfGrant = rObj.dwarfGrant ? 1 : 0;
  if ((d.veteran || d.tut.p4) && !d.dwarfGrant) {
    d.dwarfGrant = 1;
    defaultDeckIds("dwarf").forEach((id) => {
      d.owned[id] = 1;
    });
    d.freePulls.dwarf += 10;
  }

  (["daily", "weekly"] as const).forEach((per) => {
    const src = rObj[per] as Record<string, unknown> | undefined;
    if (src && typeof src === "object") {
      if (typeof src.key === "string") d[per].key = src.key;
      if (src.counts && typeof src.counts === "object") {
        d[per].counts = src.counts as MissionProgress["counts"];
      }
      if (src.claimed && typeof src.claimed === "object") {
        d[per].claimed = src.claimed as Record<string, number>;
      }
      if (src.xpDone) d[per].xpDone = 1;
    }
  });

  if (rObj.pass && typeof rObj.pass === "object") {
    const rp = rObj.pass as Record<string, unknown>;
    if (typeof rp.start === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rp.start)) {
      d.pass.start = rp.start;
    }
    d.pass.xp = toNonNegInt(rp.xp);
    if (rp.claimed && typeof rp.claimed === "object") {
      Object.entries(rp.claimed as Record<string, unknown>).forEach(([k, val]) => {
        if (/^\d+$/.test(k) && val) d.pass.claimed[k] = 1;
      });
    }
    if (rp.ach && typeof rp.ach === "object") {
      const ra = rp.ach as Record<string, unknown>;
      const numKeys = ["wins", "pvpWins", "minions", "spells", "powers", "heroDmg", "dailyDays", "pulls", "streak", "bestStreak"] as const;
      numKeys.forEach((k) => {
        d.pass.ach[k] = toNonNegInt(ra[k]);
      });
      if (ra.races && typeof ra.races === "object") {
        const rr = ra.races as Record<string, unknown>;
        RACE_ORDER.forEach((race) => {
          if (rr[race]) d.pass.ach.races[race] = 1;
        });
      }
      if (ra.done && typeof ra.done === "object") {
        Object.entries(ra.done as Record<string, unknown>).forEach(([k, val]) => {
          if (val) d.pass.ach.done[k] = 1;
        });
      }
    }
  }

  if (rObj.login && typeof rObj.login === "object") {
    const rl = rObj.login as Record<string, unknown>;
    d.login.day = Math.min(30, toNonNegInt(rl.day));
    if (typeof rl.last === "string") d.login.last = rl.last;
  }

  if (rObj.newbie && typeof rObj.newbie === "object") {
    const rn = rObj.newbie as Record<string, unknown>;
    d.newbie.day = Math.min(7, toNonNegInt(rn.day));
    if (typeof rn.last === "string") d.newbie.last = rn.last;
    d.newbie.done = rn.done || d.newbie.day >= 7 ? 1 : 0;
  } else {
    const ownedCount = rObj.owned && typeof rObj.owned === "object" ? Object.keys(rObj.owned).length : 0;
    const heroesCount = rObj.heroes && typeof rObj.heroes === "object" ? Object.keys(rObj.heroes).length : 0;
    const tutCount = rObj.tut && typeof rObj.tut === "object" ? Object.keys(rObj.tut).length : 0;
    const statsMissions = rObj.stats && typeof rObj.stats === "object" ? toNonNegInt((rObj.stats as Record<string, unknown>).missions) : 0;
    if (rObj.veteran || tutCount > 0 || d.gold > 0 || ownedCount > 12 || heroesCount > 0 || statsMissions > 0) {
      d.newbie.done = 1;
    }
  }

  if (rObj.stats && typeof rObj.stats === "object") {
    d.stats.missions = toNonNegInt((rObj.stats as Record<string, unknown>).missions);
  }
  if (typeof rObj.lastPvpEnd === "string") {
    d.lastPvpEnd = rObj.lastPvpEnd;
  }
  return d;
}

export function passLevelCost(level: number): number {
  return level <= 10 ? 100 : level <= 20 ? 200 : level <= 30 ? 300 : level <= 40 ? 400 : 500;
}

export function passXpForLevel(level: number): number {
  if (level <= 0) return 0;
  if (level > 50) return 15000 + (level - 50) * 1000;
  let sum = 0;
  for (let i = 1; i <= level; i++) sum += passLevelCost(i);
  return sum;
}

export function passLevel(xp: number): number {
  let lv = 0;
  while (xp >= passXpForLevel(lv + 1)) lv += 1;
  return lv;
}

export function passReward(level: number) {
  if (level === 50) return { type: "lendaria" as const, amount: 500, label: "Carta lendária à escolha", icon: "👑" };
  if (level % 10 === 0) return { type: "epica" as const, amount: 200, label: "Carta épica à escolha", icon: "◆" };
  if (level % 10 === 5) return { type: "gold" as const, amount: 200, label: "200 moedas", icon: "🪙" };
  return { type: "gold" as const, amount: 50, label: "50 moedas", icon: "🪙" };
}

export function loginReward(day: number) {
  if (day === 10 || day === 20) return { type: "pulls" as const, amount: 100, label: "10 giros", icon: "🎲" };
  if (day === 30) return { type: "hero" as const, amount: 200, label: "Herói heroico à escolha", icon: "👑" };
  return { type: "gold" as const, amount: 50, label: "50 moedas", icon: "🪙" };
}

export function validateDeckSelection(race: FactionId, cardIds: string[], owned: Record<string, 1>): {
  valid: boolean;
  minions: number;
  spells: number;
  error?: string;
} {
  const unique = new Set<string>();
  let minions = 0;
  let spells = 0;
  for (const id of cardIds) {
    const def = CARDS_BY_ID[id];
    if (!def || def.race !== race) {
      return { valid: false, minions, spells, error: `Carta inválida para ${editorialService.getFactionLabel(race)}: ${id}.` };
    }
    // Pool completo da raça disponível no montador (Ricardo, 2026-12-18): posse/gacha não bloqueia deck.
    void owned;
    if (unique.has(id)) {
      return { valid: false, minions, spells, error: `Carta duplicada no deck: ${def.name}.` };
    }
    unique.add(id);
    if (def.kind === "minion") minions += 1;
    else spells += 1;
  }

  if (minions !== 8 || spells !== 4) {
    return {
      valid: false,
      minions,
      spells,
      error: `O deck exige exatamente 8 capangas e 4 feitiços (atual: ${minions} capangas, ${spells} feitiços).`,
    };
  }
  return { valid: true, minions, spells };
}

function customDeckValueToIds(race: FactionId, val: DeckSlotValue): string[] {
  const out: string[] = [];
  CARDS_BY_FACTION[race].forEach((c) => {
    if (c.kind === "minion" && val.minions[c.id]) out.push(c.id);
    if (c.kind === "spell" && val.spells[c.id]) out.push(c.id);
  });
  return out;
}

function idsToCustomDeckValue(race: FactionId, cardIds: string[]): DeckSlotValue {
  const set = new Set(cardIds);
  const minions: Record<string, 0 | 1> = {};
  const spells: Record<string, 0 | 1> = {};
  CARDS_BY_FACTION[race].forEach((c) => {
    if (c.kind === "minion") minions[c.id] = set.has(c.id) ? 1 : 0;
    else spells[c.id] = set.has(c.id) ? 1 : 0;
  });
  return { minions, spells };
}

export function clampDeckSlot(slot: number | undefined): number {
  if (slot === undefined || Number.isNaN(slot)) return 0;
  return Math.min(DECK_SLOTS_PER_RACE - 1, Math.max(0, Math.floor(slot)));
}

function extractSlotValue(raw: unknown): DeckSlotValue | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Partial<DeckSlotValue>;
  const hasMinions = !!obj.minions && typeof obj.minions === "object";
  const hasSpells = !!obj.spells && typeof obj.spells === "object";
  if (!hasMinions && !hasSpells) return null;
  return {
    minions: hasMinions ? { ...obj.minions } : {},
    spells: hasSpells ? { ...obj.spells } : {},
  };
}

function finalizeDeckValue(
  slots: (DeckSlotValue | null)[],
  activeSlot: number,
): CustomDeckMapValue | null {
  const norm = [0, 1, 2].map((i) => slots[i] ?? null);
  if (norm.every((slot) => !slot)) return null;
  let active = clampDeckSlot(activeSlot);
  if (!norm[active]) active = norm.findIndex(Boolean);
  const mirror = norm[active]!;
  return {
    minions: { ...mirror.minions },
    spells: { ...mirror.spells },
    slots: norm,
    activeSlot: active,
  };
}

/** Migra o formato antigo (1 deck por raça) para o slot 1 dos 3 slots. */
function normalizeDeckValue(raw: unknown): CustomDeckMapValue | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Partial<CustomDeckMapValue>;
  // Firebase RTDB devolve arrays com buracos (null) como objeto {0:..., 2:...}.
  const rawSlots = obj.slots as unknown;
  const slots =
    Array.isArray(rawSlots) || (rawSlots && typeof rawSlots === "object")
      ? [0, 1, 2].map((i) => extractSlotValue((rawSlots as Record<number, unknown>)[i]))
      : [extractSlotValue(obj), null, null];
  return finalizeDeckValue(slots, clampDeckSlot(obj.activeSlot));
}

function deckSlotsOf(val: CustomDeckMapValue | undefined): (DeckSlotValue | null)[] {
  if (!val) return [null, null, null];
  if (Array.isArray(val.slots)) return [0, 1, 2].map((i) => val.slots![i] ?? null);
  return [{ minions: val.minions, spells: val.spells }, null, null];
}

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export interface ProgressionSnapshot {
  prog: PlayerProgress;
  customDecks: CustomDecksMap;
  /** Última edição local/nuvem dos decks (ms). Decide quem vence no sync. */
  decksUpdatedAt: number;
  lastReveal: GachaRevealItem[];
}

export function createProgressionService(deps: { storage?: StorageLike | null; now?: () => Date; rng?: () => number } = {}) {
  const storage = deps.storage === undefined ? defaultStorage() : deps.storage;
  const nowFn = deps.now ?? (() => new Date());
  const rngFn = deps.rng ?? (() => Math.random());

  function loadProg(): PlayerProgress {
    if (!storage) return progDefault(nowFn());
    try {
      const raw = storage.getItem(PROG_KEY);
      if (raw) return progSanitize(JSON.parse(raw), nowFn());
    } catch {
      // ignore corrupted storage
    }
    return progDefault(nowFn());
  }

  function loadDecks(): CustomDecksMap {
    if (!storage) return {};
    try {
      const raw = storage.getItem(DECKS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (!parsed || typeof parsed !== "object") return {};
      const out: CustomDecksMap = {};
      RACE_ORDER.forEach((race) => {
        const normalized = normalizeDeckValue(parsed[race]);
        if (normalized) out[race] = normalized;
      });
      return out;
    } catch {
      return {};
    }
  }

  function loadDecksUpdatedAt(): number {
    if (!storage) return 0;
    try {
      const raw = storage.getItem(DECKS_META_KEY);
      const parsed = raw ? (JSON.parse(raw) as { updatedAt?: unknown }) : null;
      return typeof parsed?.updatedAt === "number" ? parsed.updatedAt : 0;
    } catch {
      return 0;
    }
  }

  let prog = loadProg();
  let customDecks = loadDecks();
  let decksUpdatedAt = loadDecksUpdatedAt();
  let lastReveal: GachaRevealItem[] = [];
  const listeners = new Set<() => void>();

  function sanitizeDecksAgainstOwned() {
    let changed = false;
    (Object.keys(customDecks) as FactionId[]).forEach((race) => {
      const val = customDecks[race];
      if (!val) return;
      const slots = deckSlotsOf(val).map((slot) => {
        if (!slot) return null;
        const ids = customDeckValueToIds(race, slot);
        return validateDeckSelection(race, ids, prog.owned).valid ? slot : null;
      });
      const finalized = finalizeDeckValue(slots, clampDeckSlot(val.activeSlot));
      if (JSON.stringify(finalized) !== JSON.stringify(val)) changed = true;
      if (finalized) customDecks[race] = finalized;
      else delete customDecks[race];
    });
    if (changed && storage) {
      try {
        storage.setItem(DECKS_KEY, JSON.stringify(customDecks));
      } catch {
        // ignore
      }
    }
  }

  sanitizeDecksAgainstOwned();

  function persistProg() {
    if (!storage) return;
    try {
      storage.setItem(PROG_KEY, JSON.stringify(prog));
    } catch {
      // ignore
    }
  }

  function persistDecks() {
    if (!storage) return;
    try {
      storage.setItem(DECKS_KEY, JSON.stringify(customDecks));
      storage.setItem(DECKS_META_KEY, JSON.stringify({ updatedAt: decksUpdatedAt }));
    } catch {
      // ignore
    }
  }

  /** Edição feita neste aparelho: carimba para vencer a nuvem antiga no sync. */
  function touchDecks() {
    decksUpdatedAt = Math.max(nowFn().getTime(), decksUpdatedAt + 1);
    persistDecks();
  }

  let snapshot: ProgressionSnapshot = { prog, customDecks, decksUpdatedAt, lastReveal };

  function emit() {
    snapshot = {
      prog: {
        ...prog,
        frag: { ...prog.frag },
        freePulls: { ...prog.freePulls },
        owned: { ...prog.owned },
        heroes: { ...prog.heroes },
        tut: { ...prog.tut },
        pass: {
          ...prog.pass,
          claimed: { ...prog.pass.claimed },
          ach: { ...prog.pass.ach, races: { ...prog.pass.ach.races }, done: { ...prog.pass.ach.done } },
        },
        login: { ...prog.login },
        newbie: { ...prog.newbie },
        stats: { ...prog.stats },
      },
      customDecks: { ...customDecks },
      decksUpdatedAt,
      lastReveal: [...lastReveal],
    };
    listeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // isolate subscriber errors
      }
    });
  }

  function isRaceUnlocked(race: FactionId): boolean {
    const ph = RACE_UNLOCK_PHASE[race];
    return ph === 0 || Boolean(prog.tut[`p${ph}`]);
  }

  function isHeroUnlocked(heroId: string): boolean {
    const def = HEROES_BY_ID[heroId];
    if (!def) return false;
    if (!isRaceUnlocked(def.race)) return false;
    if (ORIGINAL_HERO_BY_FACTION[def.race] === heroId) return true;
    return Boolean(prog.heroes[heroId]);
  }

  function checkDailyAndSeasonResets(): boolean {
    const now = nowFn();
    const dk = progDateKey(now);
    const wk = progMondayKey(now);
    let changed = false;

    if (prog.daily.key !== dk) {
      prog.daily = { key: dk, counts: {}, claimed: {}, xpDone: 0 };
      changed = true;
    }
    if (prog.weekly.key !== wk) {
      prog.weekly = { key: wk, counts: {}, claimed: {}, xpDone: 0 };
      changed = true;
    }

    const parts = prog.pass.start.split("-");
    const start = new Date(Number(parts[0]), (Number(parts[1]) || 1) - 1, Number(parts[2]) || 1);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const elapsed = Math.floor((today.getTime() - start.getTime()) / 86400000);
    if (Number.isNaN(elapsed) || elapsed < 0) {
      prog.pass.start = dk;
      changed = true;
    } else if (elapsed >= PASS_SEASON_DAYS) {
      start.setDate(start.getDate() + PASS_SEASON_DAYS * Math.floor(elapsed / PASS_SEASON_DAYS));
      prog.pass = { start: progDateKey(start), xp: 0, claimed: {}, ach: achDefault() };
      changed = true;
    }

    if (changed) {
      persistProg();
      emit();
    }
    return changed;
  }

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    getSnapshot(): ProgressionSnapshot {
      return snapshot;
    },

    isRaceUnlocked,
    isHeroUnlocked,

    ownedTotal(): number {
      return Object.keys(prog.owned).length;
    },

    ownedInRace(race: FactionId): number {
      return CARDS_BY_FACTION[race].filter((c) => Boolean(prog.owned[c.id])).length;
    },

    /** Deck em batalha: o slot ativo da raça (ou o padrão, sem slot salvo). */
    getDeckIds(race: FactionId): string[] {
      const custom = customDecks[race];
      if (!custom) return defaultDeckIds(race);
      const slot = deckSlotsOf(custom)[clampDeckSlot(custom.activeSlot)];
      if (!slot) return defaultDeckIds(race);
      const ids = customDeckValueToIds(race, slot);
      return validateDeckSelection(race, ids, prog.owned).valid ? ids : defaultDeckIds(race);
    },

    getDeckSlots(race: FactionId): { activeSlot: number; slots: (string[] | null)[] } {
      const custom = customDecks[race];
      const slots = deckSlotsOf(custom).map((slot) => {
        if (!slot) return null;
        const ids = customDeckValueToIds(race, slot);
        return validateDeckSelection(race, ids, prog.owned).valid ? ids : null;
      });
      return { activeSlot: clampDeckSlot(custom?.activeSlot), slots };
    },

    /** Ativa um slot salvo como deck em uso e devolve as cartas dele. */
    selectDeckSlot(race: FactionId, slot: number): { ok: boolean; ids: string[] | null; error?: string } {
      if (!isRaceUnlocked(race)) {
        return { ok: false, ids: null, error: `Desbloqueie os ${editorialService.getFactionLabel(race)} no tutorial primeiro.` };
      }
      const idx = clampDeckSlot(slot);
      const slots = deckSlotsOf(customDecks[race]);
      const value = slots[idx];
      if (!value) return { ok: false, ids: null, error: `Deck ${idx + 1} ainda está vazio.` };
      const ids = customDeckValueToIds(race, value);
      if (!validateDeckSelection(race, ids, prog.owned).valid) {
        return { ok: false, ids: null, error: `Deck ${idx + 1} inválido.` };
      }
      customDecks[race] = finalizeDeckValue(slots, idx)!;
      touchDecks();
      emit();
      return { ok: true, ids };
    },

    saveDeck(race: FactionId, cardIds: string[], slot?: number): { ok: boolean; error?: string } {
      if (!isRaceUnlocked(race)) {
        return { ok: false, error: `Desbloqueie os ${editorialService.getFactionLabel(race)} no tutorial primeiro.` };
      }
      const validation = validateDeckSelection(race, cardIds, prog.owned);
      if (!validation.valid) {
        return { ok: false, error: validation.error };
      }
      const idx = clampDeckSlot(slot ?? customDecks[race]?.activeSlot);
      const slots = deckSlotsOf(customDecks[race]);
      slots[idx] = idsToCustomDeckValue(race, cardIds);
      customDecks[race] = finalizeDeckValue(slots, idx)!;
      touchDecks();
      emit();
      return { ok: true };
    },

    resetDeckToDefault(race: FactionId, slot?: number): string[] {
      if (slot === undefined) {
        delete customDecks[race];
      } else {
        const slots = deckSlotsOf(customDecks[race]);
        slots[clampDeckSlot(slot)] = null;
        const finalized = finalizeDeckValue(slots, clampDeckSlot(customDecks[race]?.activeSlot));
        if (finalized) customDecks[race] = finalized;
        else delete customDecks[race];
      }
      touchDecks();
      emit();
      return defaultDeckIds(race);
    },

    dailyLoginClaimable(): boolean {
      return prog.login.last !== progDateKey(nowFn());
    },

    newbieClaimable(): boolean {
      return !prog.newbie.done && prog.newbie.day < 7 && prog.newbie.last !== progDateKey(nowFn());
    },

    claimDailyLogin(chosenHeroId?: string): { ok: boolean; message: string } {
      if (!this.dailyLoginClaimable()) {
        return { ok: false, message: "Recompensa diária de hoje já foi resgatada." };
      }
      const day = (prog.login.day % 30) + 1;
      const reward = loginReward(day);

      if (reward.type === "hero") {
        const locked = RACE_ORDER.map((r) => SECOND_HERO_BY_FACTION[r]).filter((hid) => !prog.heroes[hid]);
        if (locked.length > 0) {
          const picked = chosenHeroId && locked.includes(chosenHeroId) ? chosenHeroId : locked[0];
          prog.heroes[picked] = 1;
          prog.login.day = day;
          prog.login.last = progDateKey(nowFn());
          persistProg();
          emit();
          return {
            ok: true,
            message: `Dia 30 do login: ${editorialService.getHeroPresentationDef(picked)?.name ?? HEROES_BY_ID[picked]?.name ?? picked} desbloqueado!`,
          };
        }
        prog.gold += 200;
        prog.login.day = day;
        prog.login.last = progDateKey(nowFn());
        persistProg();
        emit();
        return { ok: true, message: "Dia 30 do login: todos os heróis já desbloqueados — +200 moedas!" };
      }

      prog.gold += reward.amount;
      prog.login.day = day;
      prog.login.last = progDateKey(nowFn());
      persistProg();
      emit();
      return {
        ok: true,
        message:
          reward.type === "pulls"
            ? `Dia ${day} do login: 10 giros creditados como +100 de ouro!`
            : `Dia ${day} do login: +${reward.amount} moedas!`,
      };
    },

    claimNewbieLogin(): { ok: boolean; message: string } {
      if (!this.newbieClaimable()) {
        return { ok: false, message: "Login de novato indisponível hoje." };
      }
      const day = prog.newbie.day + 1;
      const amount = day === 7 ? 200 : 100;
      prog.newbie.day = day;
      prog.newbie.last = progDateKey(nowFn());
      if (day >= 7) prog.newbie.done = 1;
      prog.gold += amount;
      persistProg();
      emit();
      return { ok: true, message: `Boas-vindas Dia ${day} de 7: +${amount} moedas!` };
    },

    claimPassReward(level: number, chosenCardId?: string): { ok: boolean; message: string } {
      checkDailyAndSeasonResets();
      if (level <= 0 || level > passLevel(prog.pass.xp) || prog.pass.claimed[String(level)]) {
        return { ok: false, message: "Nível ainda não alcançado ou recompensa já resgatada." };
      }
      const reward = passReward(level);
      if (reward.type === "gold") {
        prog.pass.claimed[String(level)] = 1;
        prog.gold += reward.amount;
        persistProg();
        emit();
        return { ok: true, message: `Nível ${level} resgatado: +${reward.amount} moedas!` };
      }

      const candidates = RACE_ORDER.filter((r) => isRaceUnlocked(r)).flatMap((r) =>
        CARDS_BY_FACTION[r].filter((c) => cardRarity(c.id) === reward.type && !prog.owned[c.id]),
      );

      if (!candidates.length) {
        prog.pass.claimed[String(level)] = 1;
        prog.gold += reward.amount;
        persistProg();
        emit();
        return {
          ok: true,
          message: `Você já possui todas as cartas ${reward.type === "lendaria" ? "lendárias" : "épicas"} desbloqueadas — +${reward.amount} moedas!`,
        };
      }

      const selected =
        (chosenCardId ? candidates.find((c) => c.id === chosenCardId) : undefined) ?? candidates[0];
      prog.owned[selected.id] = 1;
      prog.pass.claimed[String(level)] = 1;
      persistProg();
      emit();
      return {
        ok: true,
        message: `Nível ${level} resgatado: ${editorialService.getCardPresentation(selected)?.name ?? selected.name} entrou na coleção!`,
      };
    },

    pullGacha(race: FactionId, count: 1 | 10): { ok: boolean; items: GachaRevealItem[]; message: string } {
      if (!isRaceUnlocked(race)) {
        return {
          ok: false,
          items: [],
          message: `Conclua a Fase ${RACE_UNLOCK_PHASE[race]} do tutorial para desbloquear ${editorialService.getFactionLabel(race)}.`,
        };
      }

      const free = prog.freePulls[race] || 0;
      const freeUsed = Math.min(free, count);
      const cost = (count - freeUsed) * 10;
      if (prog.gold < cost) {
        return {
          ok: false,
          items: [],
          message: `Ouro insuficiente: precisa de ${cost} e você tem ${prog.gold}.`,
        };
      }

      prog.freePulls[race] = free - freeUsed;
      prog.gold -= cost;

      const heroId = SECOND_HERO_BY_FACTION[race];
      const poolForRarity = (rarity: CardRarity): Array<{ kind: "card"; card: CardDef } | { kind: "hero"; heroId: string }> => {
        const entries: Array<{ kind: "card"; card: CardDef } | { kind: "hero"; heroId: string }> = CARDS_BY_FACTION[race]
          .filter((c) => cardRarity(c.id) === rarity)
          .map((card) => ({ kind: "card", card }));
        return entries;
      };

      const pickOne = (rarity: CardRarity) => {
        const pool = poolForRarity(rarity);
        if (!pool.length) {
          const allCards = CARDS_BY_FACTION[race];
          return { kind: "card" as const, card: allCards[Math.floor(rngFn() * allCards.length)] };
        }
        return pool[Math.floor(rngFn() * pool.length)];
      };

      const rolled: Array<{ kind: "card"; card: CardDef } | { kind: "hero"; heroId: string }> = [];
      for (let i = 0; i < count; i++) {
        const roll = rngFn() * 100;
        let acc = 0;
        let chosen: CardRarity = "comum";
        for (const r of RARITY_ORDER) {
          acc += RARITY_INFO[r].chance;
          if (roll < acc) {
            chosen = r;
            break;
          }
        }
        // Carta herói: faixa própria de 0,2% (lendária 0,8%) — Ricardo, 2026-12-17.
        if (heroId && roll >= 100 - RARITY_INFO.heroica.chance) {
          rolled.push({ kind: "hero", heroId });
        } else {
          rolled.push(pickOne(chosen));
        }
      }

      // Garantia de pacote de 10: pelo menos 1 épica, lendária ou herói heroico
      if (count === 10) {
        const hasHigh = rolled.some((entry) => {
          if (entry.kind === "hero") return true;
          const r = cardRarity(entry.card.id);
          return r === "epica" || r === "lendaria";
        });
        if (!hasHigh) {
          rolled[rolled.length - 1] = pickOne("epica");
        }
      }

      let newCount = 0;
      let fragGain = 0;
      const reveals: GachaRevealItem[] = rolled.map((entry) => {
        if (entry.kind === "hero") {
          const r: ItemRarity = "heroica";
          if (prog.heroes[entry.heroId]) {
            const gain = RARITY_INFO[r].dup;
            prog.frag[race] += gain;
            fragGain += gain;
            return { id: `hero:${entry.heroId}`, heroId: entry.heroId, race, rarity: r, isNew: false, frag: gain };
          }
          prog.heroes[entry.heroId] = 1;
          newCount += 1;
          return { id: `hero:${entry.heroId}`, heroId: entry.heroId, race, rarity: r, isNew: true, frag: 0 };
        }
        const r = cardRarity(entry.card.id);
        if (prog.owned[entry.card.id]) {
          const gain = RARITY_INFO[r].dup;
          prog.frag[race] += gain;
          fragGain += gain;
          return { id: entry.card.id, race, rarity: r, isNew: false, frag: gain };
        }
        prog.owned[entry.card.id] = 1;
        newCount += 1;
        return { id: entry.card.id, race, rarity: r, isNew: true, frag: 0 };
      });

      prog.pass.ach.pulls += count;
      if (prog.pass.ach.pulls >= 50 && !prog.pass.ach.done.pulls) {
        prog.pass.ach.done.pulls = 1;
        prog.stats.missions += 1;
        prog.pass.xp += 500;
      }
      lastReveal = reveals;
      persistProg();
      emit();
      return {
        ok: true,
        items: reveals,
        message:
          count === 1
            ? `Invocação em ${editorialService.getFactionLabel(race)} concluída!`
            : `10 invocações: ${newCount} item(ns) novo(s) e +${fragGain} ${editorialService.getFragName(race)}.`,
      };
    },

    exchangeFragments(
      race: FactionId,
      target: { kind: "card"; cardId: string } | { kind: "hero"; heroId: string },
    ): { ok: boolean; message: string } {
      if (!isRaceUnlocked(race)) {
        return { ok: false, message: `Raça ${editorialService.getFactionLabel(race)} ainda bloqueada.` };
      }

      if (target.kind === "hero") {
        const hero = editorialService.getHeroPresentationDef(target.heroId) ?? HEROES_BY_ID[target.heroId];
        if (!hero || hero.race !== race) return { ok: false, message: "Herói inválido para esta facção." };
        if (prog.heroes[hero.id]) return { ok: false, message: `${hero.name} já está desbloqueado.` };
        const cost = 100;
        const fragLabel = editorialService.getFragName(race);
        if (prog.frag[race] < cost) {
          return { ok: false, message: `Faltam ${fragLabel}: custa ${cost} e você tem ${prog.frag[race]}.` };
        }
        prog.frag[race] -= cost;
        prog.heroes[hero.id] = 1;
        persistProg();
        emit();
        return { ok: true, message: `${hero.name} desbloqueado por ${cost} ${fragLabel}!` };
      }

      const card = editorialService.getCardPresentation(target.cardId) ?? CARDS_BY_ID[target.cardId];
      if (!card || card.race !== race) return { ok: false, message: "Carta inválida." };
      if (prog.owned[card.id]) return { ok: false, message: `${card.name} já está na coleção.` };
      const r = cardRarity(card.id);
      if (r !== "epica" && r !== "lendaria") {
        return { ok: false, message: "Apenas cartas épicas e lendárias ficam na loja de fragmentos." };
      }
      const cost = r === "epica" ? 50 : 100;
      const fragLabel = editorialService.getFragName(race);
      if (prog.frag[race] < cost) {
        return { ok: false, message: `Faltam ${fragLabel}: custa ${cost} e você tem ${prog.frag[race]}.` };
      }
      prog.frag[race] -= cost;
      prog.owned[card.id] = 1;
      persistProg();
      emit();
      return { ok: true, message: `${card.name} desbloqueada por ${cost} ${fragLabel}!` };
    },

    redeemVeteranPack(): { ok: boolean; message: string } {
      if (prog.veteran) {
        return { ok: false, message: "Pacote veterano já resgatado neste perfil." };
      }
      prog.veteran = 1;
      [1, 2, 3, 4].forEach((n) => {
        prog.tut[`p${n}`] = 1;
      });
      RACE_ORDER.forEach((race) => {
        defaultDeckIds(race).forEach((id) => {
          prog.owned[id] = 1;
        });
      });
      if (!prog.dwarfGrant) {
        prog.dwarfGrant = 1;
        prog.freePulls.dwarf += 10;
      }
      prog.gold += 10000;
      persistProg();
      emit();
      return {
        ok: true,
        message:
          "Pacote veterano resgatado: 5 povos desbloqueados + 10 invocações grátis dos Anões + 10.000 de ouro!",
      };
    },

    applyCloudProgress(remoteRaw: unknown): PlayerProgress {
      prog = progSanitize(remoteRaw, nowFn());
      sanitizeDecksAgainstOwned();
      persistProg();
      emit();
      return prog;
    },

    applyCloudDecks(remoteDecks: unknown, remoteUpdatedAt = 0): CustomDecksMap {
      const nextDecks: CustomDecksMap = {};
      if (remoteDecks && typeof remoteDecks === "object") {
        const rawMap = remoteDecks as Record<string, unknown>;
        RACE_ORDER.forEach((race) => {
          const normalized = normalizeDeckValue(rawMap[race]);
          if (!normalized) return;
          const slots = deckSlotsOf(normalized).map((slot) => {
            if (!slot) return null;
            const ids = customDeckValueToIds(race, slot);
            return validateDeckSelection(race, ids, prog.owned).valid ? slot : null;
          });
          const finalized = finalizeDeckValue(slots, clampDeckSlot(normalized.activeSlot));
          if (finalized) nextDecks[race] = finalized;
        });
      }
      customDecks = nextDecks;
      decksUpdatedAt = remoteUpdatedAt;
      persistDecks();
      emit();
      return { ...customDecks };
    },

    recordMatchResult(input: {
      mode: "ai" | "tutorial" | "pvp";
      race: FactionId;
      won: boolean;
      difficulty?: DifficultyId;
      tutorialPhase?: 1 | 2 | 3 | 4 | 5;
      pvpMatchKey?: string;
      minionsPlayed: number;
      spellsPlayed: number;
      powersUsed: number;
      heroDamageDealt: number;
    }): { rewardsText: string[]; duplicate: boolean } {
      const rewardsText: string[] = [];

      if (input.mode === "pvp" && input.pvpMatchKey) {
        if (prog.lastPvpEnd === input.pvpMatchKey) {
          return { rewardsText, duplicate: true };
        }
        prog.lastPvpEnd = input.pvpMatchKey;
      }

      if (input.mode === "tutorial") {
        const phase = input.tutorialPhase;
        if (input.won && phase && !prog.tut[`p${phase}`]) {
          prog.tut[`p${phase}`] = 1;
          if (phase < 4) {
            const unlockedRace = RACE_ORDER[phase];
            defaultDeckIds(unlockedRace).forEach((id) => {
              prog.owned[id] = 1;
            });
            prog.freePulls[unlockedRace] = (prog.freePulls[unlockedRace] || 0) + 10;
            rewardsText.push(
              `Fase ${phase} concluída: ${editorialService.getFactionLabel(unlockedRace)} desbloqueados + 10 invocações grátis.`,
            );
          } else if (phase === 4) {
            prog.gold += 100;
            defaultDeckIds("dwarf").forEach((id) => {
              prog.owned[id] = 1;
            });
            if (!prog.dwarfGrant) {
              prog.dwarfGrant = 1;
              prog.freePulls.dwarf = (prog.freePulls.dwarf || 0) + 10;
            }
            rewardsText.push(
              "Fase 4 concluída: +100 de ouro e Anões desbloqueados com 10 invocações grátis.",
            );
          } else {
            prog.gold += 100;
            rewardsText.push("Fase 5 concluída: +100 de ouro. Tutorial completo!");
          }
          persistProg();
          emit();
        }
        return { rewardsText, duplicate: false };
      }

      checkDailyAndSeasonResets();

      const bumpMission = (period: "daily" | "weekly", id: string, amount: number) => {
        if (amount <= 0) return;
        const counts = prog[period].counts;
        counts[id] = (counts[id] || 0) + amount;
      };

      const checkAch = (id: (typeof ACHIEVEMENTS)[number]["id"]) => {
        if (prog.pass.ach.done[id]) return;
        const def = ACHIEVEMENTS.find((a) => a.id === id);
        if (!def) return;
        const cur =
          id === "races"
            ? Object.keys(prog.pass.ach.races).length
            : id === "streak"
              ? prog.pass.ach.bestStreak
              : prog.pass.ach[id] || 0;
        if (cur >= def.goal) {
          prog.pass.ach.done[id] = 1;
          prog.stats.missions += 1;
          prog.pass.xp += 500;
          rewardsText.push(`Conquista concluída: ${def.label} (+500 XP).`);
        }
      };

      const bumpAch = (
        id: "wins" | "pvpWins" | "minions" | "spells" | "powers" | "heroDmg" | "dailyDays",
        amount: number,
      ) => {
        if (amount <= 0) return;
        prog.pass.ach[id] = (prog.pass.ach[id] || 0) + amount;
        checkAch(id);
      };

      bumpMission("daily", "minions", input.minionsPlayed);
      bumpMission("weekly", "minions", input.minionsPlayed);
      bumpAch("minions", input.minionsPlayed);

      bumpAch("spells", input.spellsPlayed);

      bumpMission("daily", "power", input.powersUsed);
      bumpMission("weekly", "power", input.powersUsed);
      bumpAch("powers", input.powersUsed);

      bumpAch("heroDmg", input.heroDamageDealt);

      bumpMission("daily", "play", 1);
      bumpMission("weekly", "play", 1);

      if (input.won) {
        bumpMission("daily", "win", 1);
        bumpMission("weekly", "win", 1);
        if (!prog.weekly.counts.races) prog.weekly.counts.races = {};
        prog.weekly.counts.races[input.race] = 1;

        bumpAch("wins", 1);
        if (input.mode === "pvp" || input.difficulty === "dificil") {
          bumpAch("pvpWins", 1);
        }
        if (!prog.pass.ach.races[input.race]) {
          prog.pass.ach.races[input.race] = 1;
          checkAch("races");
        }
        prog.pass.ach.streak = (prog.pass.ach.streak || 0) + 1;
        if (prog.pass.ach.streak > prog.pass.ach.bestStreak) {
          prog.pass.ach.bestStreak = prog.pass.ach.streak;
        }
        checkAch("streak");
      } else {
        prog.pass.ach.streak = 0;
      }

      (["daily", "weekly"] as const).forEach((period) => {
        const data = prog[period];
        if (data.xpDone) return;
        const defs = period === "daily" ? DAILY_MISSIONS : WEEKLY_MISSIONS;
        const xpEach = period === "daily" ? DAILY_MISSION_XP : WEEKLY_MISSION_XP;
        const getVal = (id: string) =>
          id === "races" ? Object.keys(data.counts.races || {}).length : data.counts[id] || 0;

        defs.forEach((def) => {
          const key = `passXp_${def.id}`;
          if (getVal(def.id) >= def.goal && !data.claimed[key]) {
            data.claimed[key] = 1;
            prog.stats.missions += 1;
            prog.pass.xp += xpEach;
            rewardsText.push(`Missão: ${def.label} (+${xpEach} XP).`);
          }
        });

        if (defs.every((def) => getVal(def.id) >= def.goal)) {
          data.xpDone = 1;
          if (period === "daily") bumpAch("dailyDays", 1);
        }
      });

      persistProg();
      emit();
      return { rewardsText, duplicate: false };
    },

    resetProgress(): void {
      prog = progDefault(nowFn());
      customDecks = {};
      decksUpdatedAt = nowFn().getTime();
      lastReveal = [];
      persistProg();
      persistDecks();
      emit();
    },

    checkResets: checkDailyAndSeasonResets,
  };
}

export const progressionService = createProgressionService();
export type ProgressionService = ReturnType<typeof createProgressionService>;
