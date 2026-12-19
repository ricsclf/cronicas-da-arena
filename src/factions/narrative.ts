import { FACTION_IDS } from "@factions/index";
import type { FactionId } from "@factions/types";
import {
  EDITORIAL_CLOCK_PERIODS,
  EDITORIAL_TIMELINE_EVENTS,
  EDITORIAL_TUTORIAL_PHASES,
  EDITORIAL_WORLD_META,
  FACTION_EDITORIAL,
  HERO_EDITORIAL,
} from "@editorial/catalog";
import { editorialService } from "@editorial/service";
import type { AmbiencePeriod } from "@services/audio";

export interface FactionNarrative {
  id: FactionId;
  name: string;
  realm: string;
  militaryOrg: string;
  civilOrg: string;
  dissidentOrg: string;
  visualFamily: string;
  conflict: string;
  quote: string;
  accent: string;
  scenarioSrc: string;
  crownArtSrc: string;
  badgeSrc: string;
  passiveTitle: string;
  passiveText: string;
  fragName: string;
  unlockPhase: number;
}

export interface ClockPeriodNarrative {
  id: AmbiencePeriod;
  hour: number;
  label: string;
  shortLabel: string;
  phase: string;
  isDay: boolean;
  ruleNote: string;
}

export interface TutorialPhaseDef {
  n: 1 | 2 | 3 | 4 | 5;
  race: FactionId;
  org: string;
  title: string;
  focus: string;
  statusLabel: string;
  rewardSummary: string;
}

export const WORLD_META = EDITORIAL_WORLD_META;

export const TIMELINE_EVENTS = EDITORIAL_TIMELINE_EVENTS;

export const CLOCK_PERIODS: readonly ClockPeriodNarrative[] = EDITORIAL_CLOCK_PERIODS;

export const FACTION_NARRATIVE: Record<FactionId, FactionNarrative> = FACTION_EDITORIAL;

export interface HeroNarrativeMeta {
  id: string;
  tier: "base" | "heroic";
  org: string;
  fullBodySrc: string;
  thumbSrc: string;
}

export const HERO_NARRATIVE: Record<string, HeroNarrativeMeta> = Object.fromEntries(
  Object.entries(HERO_EDITORIAL).map(([id, h]) => [
    id,
    {
      id: h.id,
      tier: h.tier,
      org: h.org,
      fullBodySrc: h.fullBodySrc,
      thumbSrc: h.thumbSrc,
    },
  ]),
);

export const TUTORIAL_PHASES: readonly TutorialPhaseDef[] = EDITORIAL_TUTORIAL_PHASES;

export const MODE_CARD_ART = {
  ai: "/previa/art/mode-ai.webp",
  tutorial: "/previa/art/mode-tut.webp",
  pvp: "/previa/art/mode-pvp.webp",
  decks: "/previa/art/mode-deck.webp",
  gacha: "/previa/art/mode-gacha.webp",
  missions: "/previa/art/mode-missions.webp",
} as const;

export const PAUSE_CONTEXT_INFO = {
  ai: {
    id: "ai",
    label: "Batalha vs IA",
    badge: "IA pausada",
    statusText: "Processamento da inteligência artificial pausado. O relógio da partida aguarda seu retorno.",
    abandonTitle: "Abandonar batalha?",
    abandonBody: "Você está prestes a deixar o campo de batalha. O progresso desta partida será perdido.",
    abandonDetail: "Contexto Batalha vs IA: a partida atual será encerrada e não contará progresso no Passe de Batalha.",
  },
  pvp: {
    id: "pvp",
    label: "PvP Online",
    badge: "Tempo real · Sem pausa externa",
    statusText: "Atenção: o menu de pausa local não interrompe o turno nem o cronômetro do adversário no PvP Online.",
    abandonTitle: "Abandonar batalha?",
    abandonBody: "Você está prestes a deixar o campo de batalha. O progresso desta partida será perdido.",
    abandonDetail: "Contexto PvP Online: deixar a sala agora encerra o duelo imediatamente e concede a vitória ao oponente.",
  },
  tutorial: {
    id: "tutorial",
    label: "Tutorial",
    badge: "Treinamento pausado",
    statusText: "Lição guiada pausada. Retome para continuar os passos ou abandone para voltar ao menu principal.",
    abandonTitle: "Abandonar batalha?",
    abandonBody: "Você está prestes a deixar o campo de batalha. O progresso desta partida será perdido.",
    abandonDetail: "Contexto Tutorial: o progresso desta fase não será salvo e você retornará ao menu principal.",
  },
} as const;

export const ARENA_HOURS_MANIFEST = [
  { id: "00h", label: "00H · Meia-Noite", period: "midnight" as AmbiencePeriod, src: "/assets/arena/cycle-00h.webp" },
  { id: "03h", label: "03H · Madrugada", period: "midnight" as AmbiencePeriod, src: "/assets/arena/cycle-03h.webp" },
  { id: "06h", label: "06H · Alvorada", period: "dawn" as AmbiencePeriod, src: "/assets/arena/cycle-06h.webp" },
  { id: "09h", label: "09H · Manhã", period: "day" as AmbiencePeriod, src: "/assets/arena/cycle-09h.webp" },
  { id: "12h", label: "12H · Dia", period: "day" as AmbiencePeriod, src: "/assets/arena/cycle-12h.webp" },
  { id: "15h", label: "15H · Tarde", period: "day" as AmbiencePeriod, src: "/assets/arena/cycle-15h.webp" },
  { id: "18h", label: "18H · Crepúsculo", period: "dusk" as AmbiencePeriod, src: "/assets/arena/cycle-18h.webp" },
  { id: "21h", label: "21H · Noite", period: "night" as AmbiencePeriod, src: "/assets/arena/cycle-21h.webp" },
] as const;

export function getHeroPresentation(heroId: string) {
  const def = editorialService.getHeroPresentationDef(heroId);
  const heroNarr = editorialService.getHeroNarrative(heroId);
  const race = def?.race ?? heroNarr.race ?? "human";
  return {
    def,
    meta: heroNarr,
    faction: editorialService.getFactionNarrative(race),
    factionLabel: editorialService.getFactionLabel(race),
    isSecondHero: heroNarr.tier === "heroic",
  };
}

export function orderedFactions(): FactionId[] {
  return [...FACTION_IDS];
}
