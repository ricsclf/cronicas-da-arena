import {
  ALL_CARDS as RAW_ALL_CARDS,
  CARDS_BY_FACTION as RAW_CARDS_BY_FACTION,
  CARDS_BY_ID as RAW_CARDS_BY_ID,
  FACTION_IDS,
  HEROES_BY_ID as RAW_HEROES_BY_ID,
  KEYWORDS as RAW_KEYWORDS,
  ORIGINAL_HERO_BY_FACTION,
  SECOND_HERO_BY_FACTION,
} from "@factions/index";
import type { CardDef, FactionId, HeroDef } from "@factions/types";
import type { MinionInstance } from "@engine/types";
import { COIN_CARD_ID, createCoinCard } from "@engine/opening";
import type { StorageLike } from "@services/audio";
import {
  BASE_FACTION_ENCYCLOPEDIA,
  CARD_EDITORIAL_BY_ID,
  EDITORIAL_CLOCK_PERIODS,
  EDITORIAL_KEYWORDS_PATCH,
  EDITORIAL_OPEN_QUESTIONS,
  EDITORIAL_TIMELINE_EVENTS,
  EDITORIAL_TRADITIONS,
  EDITORIAL_TUTORIAL_PHASES,
  EDITORIAL_WORLD_META,
  FACTION_EDITORIAL,
  HERO_EDITORIAL,
  INVENTORY_135_BY_ID,
  INVENTORY_135_CARDS,
  MIGRACAO_54_RECORDS,
  type EditorialClockPeriod,
  type EditorialTutorialPhase,
} from "./catalog";
import { getCodexVerbeteUrl } from "./codex";
import type {
  CardAuditEntry,
  CardEditorialMeta,
  EditorialCardDef,
  EditorialHeroDef,
  EditorialTimelineEvent,
  EditorialTraditionEntry,
  EditorialVersion,
  FactionEditorialMeta,
  HeroEditorialMeta,
} from "./types";

export const EDITORIAL_VERSION_KEY = "g5c_editorial_version";

const LEGACY_FACTION_LABELS: Record<FactionId, string> = {
  human: "Humanos",
  elf: "Elfos",
  vampire: "Vampiros",
  werewolf: "Lobisomens",
  dwarf: "Anões",
};

const LEGACY_FRAG_NAMES: Record<FactionId, string> = {
  human: "Fragmentos Humanos",
  elf: "Fragmentos Élficos",
  vampire: "Fragmentos Vampíricos",
  werewolf: "Fragmentos Lobisomens",
  dwarf: "Fragmentos Anões",
};

const LEGACY_TOKEN_NAMES = new Map<string, string>([
  ["Morto-Vivo", "Eco Astral"],
  ["Eco Astral", "Eco Astral"],
]);

const CARD_NAME_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ...MIGRACAO_54_RECORDS.map((r) => [r.old, r.name] as const),
].sort((a, b) => b[0].length - a[0].length);

const EXACT_PHRASE_PAIRS: ReadonlyArray<readonly [string, string]> = [
  [
    "A meia-noite se aproxima! Às 00h os lobisomens ficam mais fortes.",
    "A meia-noite se aproxima! Às 00h os orcs ficam mais fortes.",
  ],
  [
    "⚠ 21h! No próximo turno será MEIA-NOITE (00h) — janela dos Lobisomens: 00h–06h!",
    "⚠ 21h! No próximo turno será MEIA-NOITE (00h) — janela dos Orcs: 00h–06h!",
  ],
  ["e os bônus dos Lobisomens despertam.", "e os bônus dos Orcs despertam."],
  ["A passiva dos Lobisomens fortalece a alcateia", "A passiva dos Orcs fortalece o clã"],
  ["TRAIÇÃO DO LOBO EM PELE DE CORDEIRO", "TRAIÇÃO DO FALSO DESERTOR"],
  ["Nenhum capanga aliado elegível para Emboscada Lunar.", "Nenhum capanga aliado elegível para Emboscada da Noite."],
  ["ativou Emboscada Lunar em", "ativou Emboscada da Noite em"],
  ["ativou Apressar a Lua", "ativou Apressar a Noite"],
  ["Sacrifício Sanguinário", "Ruptura de Essência"],
  ["Apressar a Lua", "Apressar a Noite"],
  ["Emboscada Lunar", "Emboscada da Noite"],
  ["Conde Noctis", "Arconte Noctis"],
  ["Drácula", "Vesperion, Portador da Brecha"],
  ["Fenris, o Alfa", "Korgath, Arauto da Noite"],
  ["Luna, a Vigia", "Zara, Sentinela do Eclipse"],
  ["mumificado pelo Senhor das Múmias", "transmutado pelo Arquiteto de Ecos"],
  ["nenhum outro aliado para mumificar", "nenhum outro aliado para transmutar"],
  ["Mumificação:", "Transmutação Astral:"],
  [" — Alma", " — Eco"],
  ["Morto-Vivo", "Eco Astral"],
  ["🩸 Confessor Carmesim:", "✦ Executor do Eclipse:"],
  ["🩸 Pacto de Sangue:", "✦ Tributo do Culto Lunar:"],
  ["Passiva vampírica:", "Passiva eteriana:"],
  ["seu herói vampiro perdeu 5 de vida para o sol.", "seu herói eteriano perdeu 5 de vida pelo desgaste solar."],
  ["herói vampiro", "herói eteriano"],
  ["herói ETERIANO", "herói eteriano"],
  ["outro lobo aliado", "outro orc aliado"],
  ["não há outro lobo aliado em campo", "não há outro orc aliado em campo"],
  ["nenhum outro lobo em campo", "nenhum outro orc em campo"],
  ["outro(s) lobo(s)", "outro(s) orc(s)"],
  ["lobo(s)", "orc(s)"],
  ["Vampiros", "Eterianos"],
  ["vampiros", "eterianos"],
  ["Vampiro", "Eteriano"],
  ["vampiro", "eteriano"],
  ["Lobisomens", "Orcs"],
  ["lobisomens", "orcs"],
  ["Lobisomem", "Orc"],
  ["lobisomem", "orc"],
  ["🧛 ", "🌙 "],
  ["🐺 ", "⚔️ "],
  ["🦇 ", "✦ "],
];

const TOKEN_REPLACEMENTS = [...EXACT_PHRASE_PAIRS, ...CARD_NAME_PAIRS].sort(
  (a, b) => b[0].length - a[0].length,
);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const SINGLE_PASS_REGEX = new RegExp(
  TOKEN_REPLACEMENTS.map(([from]) => escapeRegex(from)).join("|"),
  "g",
);
const REPLACEMENT_BY_EXACT = new Map<string, string>(TOKEN_REPLACEMENTS);

function defaultStorage(): StorageLike | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

function detectInitialVersion(storage: StorageLike | null): EditorialVersion {
  try {
    if (typeof window !== "undefined" && window.location?.search) {
      const params = new URLSearchParams(window.location.search);
      const q = params.get("editorial");
      if (q === "legacy-v1" || q === "canon-v2") return q;
    }
  } catch {
    // ignore location access failures
  }
  try {
    const saved = storage?.getItem(EDITORIAL_VERSION_KEY);
    if (saved === "legacy-v1" || saved === "canon-v2") return saved;
  } catch {
    // ignore storage access failures
  }
  return "canon-v2";
}

function buildDefaultCardEditorial(card: CardDef): CardEditorialMeta {
  const override = CARD_EDITORIAL_BY_ID[card.id];
  if (override) return override;
  const baseEnc = BASE_FACTION_ENCYCLOPEDIA[card.race];
  const inv = INVENTORY_135_BY_ID[card.id];
  return {
    id: card.id,
    legacyName: card.name,
    name: card.name,
    role: inv?.taxonomy.institution ?? (card.kind === "spell" ? "Feitiço" : "Capanga"),
    text: card.text,
    detail: card.detail,
    artCode: card.id,
    artPath: card.artPath ?? `/previa/art/race-${card.race}.webp`,
    artStatus: inv?.artStatus ?? "Aprovada",
    encyclopedia: {
      ...baseEnc,
      canonId: inv?.codexId ?? baseEnc.canonId,
      people: inv?.taxonomy.speciesOrigin ?? baseEnc.people,
      affinity: inv?.taxonomy.cosmicAffinity ?? baseEnc.affinity,
      institution: inv?.taxonomy.institution ?? baseEnc.institution,
      era: inv?.taxonomy.era ?? baseEnc.era,
    },
  };
}

function buildLegacyHeroNarrative(heroId: string): HeroEditorialMeta {
  const raw = RAW_HEROES_BY_ID[heroId];
  const race = raw?.race ?? "human";
  const canon = HERO_EDITORIAL[heroId];
  const baseEnc = BASE_FACTION_ENCYCLOPEDIA[race];
  return {
    id: heroId,
    race,
    tier: canon?.tier ?? (SECOND_HERO_BY_FACTION[race] === heroId ? "heroic" : "base"),
    legacyName: raw?.name ?? heroId,
    name: raw?.name ?? heroId,
    org: canon?.org ?? LEGACY_FACTION_LABELS[race],
    passive: raw?.passive ?? "",
    powerName: raw?.powerName ?? "",
    powerText: raw?.powerText ?? "",
    fullBodySrc: `/previa/heroes-full/${heroId}.webp`,
    thumbSrc:
      SECOND_HERO_BY_FACTION[race] === heroId
        ? `/previa/art/hero-${heroId}.webp`
        : `/previa/art/race-${race}.webp`,
    portraitSrc: raw?.img ?? `/assets/extracted/heroes/${heroId}.webp`,
    artStatus: "Aprovada",
    artNote: "Modo editorial legado (legacy-v1).",
    encyclopedia: canon?.encyclopedia ?? baseEnc,
  };
}

export interface EditorialService {
  subscribe(listener: () => void): () => void;
  getVersion(): EditorialVersion;
  setVersion(next: EditorialVersion): void;
  getFactionLabel(id: FactionId): string;
  getFactionLabels(): Record<FactionId, string>;
  getFragName(id: FactionId): string;
  getFactionNarrative(id: FactionId): FactionEditorialMeta;
  getAllFactionNarratives(): Record<FactionId, FactionEditorialMeta>;
  getCardPresentation(cardOrId: CardDef | string): EditorialCardDef | null;
  getCardsByFaction(id: FactionId): EditorialCardDef[];
  getAllCards(): EditorialCardDef[];
  getHeroPresentationDef(heroId: string): EditorialHeroDef | null;
  getHeroNarrative(heroId: string): HeroEditorialMeta;
  getKeywords(): Record<string, string>;
  getClockPeriods(): readonly EditorialClockPeriod[];
  getTutorialPhases(): readonly EditorialTutorialPhase[];
  getTimelineEvents(): readonly EditorialTimelineEvent[];
  getTraditions(): readonly EditorialTraditionEntry[];
  getOpenQuestions(): readonly string[];
  getWorldMeta(): typeof EDITORIAL_WORLD_META;
  getCodexUrl(canonId: string): string;
  getCardAuditEntry(cardId: string): CardAuditEntry | null;
  getAllCardAuditEntries(): readonly CardAuditEntry[];
  getUnitDisplayName(minion: Pick<MinionInstance, "defId" | "name" | "isSoul">): string;
  getUnitArtPath(minion: Pick<MinionInstance, "defId" | "race">): string;
  translateCombatText(raw: string): string;
}

export function createEditorialService(opts: {
  storage?: StorageLike | null;
  initialVersion?: EditorialVersion;
} = {}): EditorialService {
  const storage = opts.storage === undefined ? defaultStorage() : opts.storage;
  let version: EditorialVersion = opts.initialVersion ?? detectInitialVersion(storage);
  const listeners = new Set<() => void>();

  function emit() {
    listeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // isolate subscriber errors
      }
    });
  }

  function applyCard(raw: CardDef): EditorialCardDef {
    const canonMeta = buildDefaultCardEditorial(raw);
    const audit = INVENTORY_135_BY_ID[raw.id];
    if (version === "legacy-v1") {
      return {
        ...raw,
        audit,
        editorial: {
          ...canonMeta,
          name: raw.name,
          text: raw.text,
          detail: raw.detail ?? raw.text,
          artPath: raw.artPath ?? `/previa/art/race-${raw.race}.webp`,
          artStatus: "Aprovada",
        },
      };
    }

    return {
      ...raw,
      name: canonMeta.name,
      text: canonMeta.text,
      detail: canonMeta.detail ?? raw.detail ?? canonMeta.text,
      artPath: canonMeta.artPath,
      editorial: canonMeta,
      audit,
    };
  }

  function applyHero(raw: HeroDef): EditorialHeroDef {
    const meta = version === "legacy-v1" ? buildLegacyHeroNarrative(raw.id) : HERO_EDITORIAL[raw.id];
    if (!meta) {
      const fallback = buildLegacyHeroNarrative(raw.id);
      return { ...raw, editorial: fallback };
    }
    if (version === "legacy-v1") {
      return { ...raw, editorial: meta };
    }
    return {
      ...raw,
      name: meta.name,
      img: meta.portraitSrc,
      passive: meta.passive,
      powerName: meta.powerName,
      powerText: meta.powerText,
      editorial: meta,
    };
  }

  const service: EditorialService = {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    getVersion() {
      return version;
    },

    setVersion(next) {
      if (next === version) return;
      version = next;
      try {
        storage?.setItem(EDITORIAL_VERSION_KEY, next);
      } catch {
        // ignore storage errors
      }
      emit();
    },

    getFactionLabel(id) {
      if (version === "legacy-v1") return LEGACY_FACTION_LABELS[id];
      return FACTION_EDITORIAL[id].name;
    },

    getFactionLabels() {
      return Object.fromEntries(
        FACTION_IDS.map((fid) => [fid, service.getFactionLabel(fid)]),
      ) as Record<FactionId, string>;
    },

    getFragName(id) {
      if (version === "legacy-v1") return LEGACY_FRAG_NAMES[id];
      return FACTION_EDITORIAL[id].fragName;
    },

    getFactionNarrative(id) {
      const base = FACTION_EDITORIAL[id];
      if (version === "legacy-v1") {
        return {
          ...base,
          name: LEGACY_FACTION_LABELS[id],
          fragName: LEGACY_FRAG_NAMES[id],
          artStatus: "Aprovada",
        };
      }
      return base;
    },

    getAllFactionNarratives() {
      return Object.fromEntries(
        FACTION_IDS.map((fid) => [fid, service.getFactionNarrative(fid)]),
      ) as Record<FactionId, FactionEditorialMeta>;
    },

    getCardPresentation(cardOrId) {
      const raw =
        typeof cardOrId === "string"
          ? cardOrId === COIN_CARD_ID
            ? createCoinCard("human")
            : RAW_CARDS_BY_ID[cardOrId]
          : cardOrId;
      if (!raw) return null;
      return applyCard(raw);
    },

    getCardsByFaction(id) {
      return RAW_CARDS_BY_FACTION[id].map(applyCard);
    },

    getAllCards() {
      return RAW_ALL_CARDS.map(applyCard);
    },

    getHeroPresentationDef(heroId) {
      const raw = RAW_HEROES_BY_ID[heroId];
      if (!raw) return null;
      return applyHero(raw);
    },

    getHeroNarrative(heroId) {
      if (version === "legacy-v1") {
        return buildLegacyHeroNarrative(heroId);
      }
      return HERO_EDITORIAL[heroId] ?? buildLegacyHeroNarrative(heroId);
    },

    getKeywords() {
      if (version === "legacy-v1") {
        return { ...RAW_KEYWORDS };
      }
      return { ...RAW_KEYWORDS, ...EDITORIAL_KEYWORDS_PATCH };
    },

    getClockPeriods() {
      return EDITORIAL_CLOCK_PERIODS;
    },

    getTutorialPhases() {
      return EDITORIAL_TUTORIAL_PHASES;
    },

    getTimelineEvents() {
      return EDITORIAL_TIMELINE_EVENTS;
    },

    getTraditions() {
      return EDITORIAL_TRADITIONS;
    },

    getOpenQuestions() {
      return EDITORIAL_OPEN_QUESTIONS;
    },

    getWorldMeta() {
      return EDITORIAL_WORLD_META;
    },

    getCodexUrl(canonId) {
      return getCodexVerbeteUrl(canonId);
    },

    getCardAuditEntry(cardId) {
      return INVENTORY_135_BY_ID[cardId] ?? null;
    },

    getAllCardAuditEntries() {
      return INVENTORY_135_CARDS;
    },

    getUnitDisplayName(minion) {
      if (version === "legacy-v1") return minion.name;
      if (minion.defId === "undead") {
        return LEGACY_TOKEN_NAMES.get("Morto-Vivo") ?? "Eco Astral";
      }
      const cardMeta = CARD_EDITORIAL_BY_ID[minion.defId];
      if (cardMeta) {
        return minion.isSoul ? `${cardMeta.name} — Eco` : cardMeta.name;
      }
      const fallbackCard = RAW_CARDS_BY_ID[minion.defId];
      if (fallbackCard) {
        return minion.isSoul ? `${fallbackCard.name} — Eco` : fallbackCard.name;
      }
      return service.translateCombatText(minion.name);
    },

    getUnitArtPath(minion) {
      if (version === "legacy-v1") {
        const raw = RAW_CARDS_BY_ID[minion.defId];
        return raw?.artPath ?? `/previa/art/race-${minion.race}.webp`;
      }
      if (minion.defId === "undead") {
        return CARD_EDITORIAL_BY_ID.v2?.artPath ?? "/previa/scenarios/scenario-vampire.webp";
      }
      const cardMeta = CARD_EDITORIAL_BY_ID[minion.defId];
      if (cardMeta) return cardMeta.artPath;
      const raw = RAW_CARDS_BY_ID[minion.defId];
      return raw?.artPath ?? FACTION_EDITORIAL[minion.race].scenarioSrc;
    },

    translateCombatText(raw) {
      if (!raw || version === "legacy-v1") return raw;
      return raw.replace(SINGLE_PASS_REGEX, (match) => REPLACEMENT_BY_EXACT.get(match) ?? match);
    },
  };

  return service;
}

export const editorialService = createEditorialService();
export { ORIGINAL_HERO_BY_FACTION, SECOND_HERO_BY_FACTION };
