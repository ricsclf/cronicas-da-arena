import { FACTION_IDS, FACTION_LABELS, HEROES_BY_ID, SECOND_HERO_BY_FACTION } from "@factions/index";
import type { FactionId } from "@factions/types";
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
  n: 1 | 2 | 3 | 4;
  race: FactionId;
  org: string;
  title: string;
  focus: string;
  statusLabel: string;
  rewardSummary: string;
}

export const WORLD_META = {
  title: "Guerra das Cinco Coroas",
  tagline: "A coroa caiu. A guerra permaneceu.",
  era: "Ano 137 após a Queda",
  kicker: "A coroa caiu. A guerra permaneceu. · Ano 137",
  summary:
    "A Coroa Primordial unificou o mundo conhecido antes de ruir sem sucessor. Hoje, cinco povos disputam suas estradas, fortalezas e o pulso do relógio compartilhado.",
} as const;

export const TIMELINE_EVENTS = [
  {
    period: "Antes da Queda",
    fact: "A Coroa Primordial unificou boa parte do mundo conhecido; os cinco povos compartilhavam cidades, rotas e instituições.",
    tension: "Cada corte ensina uma versão da unificação, mas tratados preservados na fronteira contradizem todas.",
  },
  {
    period: "Ano 0 após a Queda",
    fact: "O último soberano morreu sem sucessão reconhecida e cinco potências reivindicaram seu legado.",
    tension: "A causa da morte e a intenção final do soberano permanecem em aberto.",
  },
  {
    period: "Ano 137 · Presente",
    fact: "A guerra organiza a economia, o ensino e a vida cívica; os reinos seguem dependendo dos povos que combatem.",
    tension: "Quem perderia poder se a paz durasse uma geração?",
  },
] as const;

export const CLOCK_PERIODS: readonly ClockPeriodNarrative[] = [
  {
    id: "dawn",
    hour: 6,
    label: "06H · ALVORADA",
    shortLabel: "06h Alvorada",
    phase: "Dia (06h–17:59)",
    isDay: true,
    ruleNote:
      "Alvorada inicia o dia: bônus diurnos dos Elfos (+1 elixir/rodada) e da Legião (+2 em Gritos numéricos) despertam; Vampiros sofrem 5 de dano do sol no início do turno.",
  },
  {
    id: "day",
    hour: 12,
    label: "12H · DIA",
    shortLabel: "12h Dia",
    phase: "Dia (06h–17:59)",
    isDay: true,
    ruleNote:
      "Pleno sol na arena: Elfos mantêm +1 de elixir por rodada e a Legião da Coroa conserva força máxima em Gritos de Guerra.",
  },
  {
    id: "dusk",
    hour: 18,
    label: "18H · CREPÚSCULO",
    shortLabel: "18h Crepúsculo",
    phase: "Noite (18h–05:59)",
    isDay: false,
    ruleNote:
      "A noite cai às 18h: o sol cessa de queimar os Vampiros da Casa Véspera, enquanto Gritos numéricos Humanos recuam para +1.",
  },
  {
    id: "night",
    hour: 21,
    label: "21H · NOITE",
    shortLabel: "21h Noite",
    phase: "Noite (18h–05:59)",
    isDay: false,
    ruleNote:
      "Vigília noturna: às 21h os sinos do Vau anunciam a proximidade da meia-noite. Um único Apressar a Lua traz as 00h.",
  },
  {
    id: "midnight",
    hour: 0,
    label: "00H · MEIA-NOITE",
    shortLabel: "00h Meia-Noite",
    phase: "Janela da Meia-Noite (00h–05:59)",
    isDay: false,
    ruleNote:
      "Vigília da Lua (00h–05:59): lobos aliados da Vigília do Vau recebem +3/+3/+3 temporário nas rodadas das 00h e das 03h até às 06h.",
  },
];

export const FACTION_NARRATIVE: Record<FactionId, FactionNarrative> = {
  human: {
    id: "human",
    name: "Humanos",
    realm: "Velária e Estradas Reais",
    militaryOrg: "Legião da Coroa",
    civilOrg: "Conselho Solar",
    dissidentOrg: "Irmandade dos Sem-Coroa",
    visualFamily: "Aço uniforme, bronze e heráldica imperial",
    conflict: "A paz prometida exige mobilização permanente.",
    quote: "Sob o Conselho Solar, a Legião sustenta as estradas que restaram da Coroa Primordial.",
    accent: "#D4B25A",
    scenarioSrc: "/previa/scenarios/scenario-human.webp",
    crownArtSrc: "/previa/art/race-human.webp",
    badgeSrc: "/previa/art/race-human.webp",
    passiveTitle: "Disciplina da Legião",
    passiveText: "Gritos de Guerra numéricos ganham +2 de dia e +1 à noite.",
    fragName: "Fragmentos Humanos",
    unlockPhase: 1,
  },
  elf: {
    id: "elf",
    name: "Elfos",
    realm: "Florestas de Verdemora",
    militaryOrg: "Sentinelas de Verdemora",
    civilOrg: "Círculo Alquímico",
    dissidentOrg: "Ordem da Raiz Partida",
    visualFamily: "Vidro soprado, fibras vegetais e selos botânicos",
    conflict: "Quem protege os recursos naturais decide a quem eles chegam.",
    quote: "O Elixir de Verdemora sustenta pactos e cercos em toda a fronteira conhecida.",
    accent: "#3D8A58",
    scenarioSrc: "/previa/scenarios/scenario-elf.webp",
    crownArtSrc: "/previa/art/coroa-elf.webp",
    badgeSrc: "/previa/art/race-elf.webp",
    passiveTitle: "Seiva Alquímica",
    passiveText: "+1 de elixir extra por rodada, só de dia.",
    fragName: "Fragmentos Élficos",
    unlockPhase: 0,
  },
  vampire: {
    id: "vampire",
    name: "Vampiros",
    realm: "Domínios da Casa Véspera",
    militaryOrg: "Guarda Carmesim",
    civilOrg: "Casa Véspera",
    dissidentOrg: "Filhos do Crepúsculo",
    visualFamily: "Prata envelhecida e tecido carmesim",
    conflict: "As mesmas famílias que guardam a memória controlam a sucessão.",
    quote: "A Guarda Carmesim cobra o tributo de sangue quando o crepúsculo encerra a marcha solar.",
    accent: "#8A2E3F",
    scenarioSrc: "/previa/scenarios/scenario-vampire.webp",
    crownArtSrc: "/previa/art/coroa-vampire.webp",
    badgeSrc: "/previa/art/race-vampire.webp",
    passiveTitle: "Pacto de Sangue & Sol",
    passiveText:
      "Aliado morto cura você pelo custo dele; de dia (06h–17:59), perde 5 de vida no início do turno; à noite, o sol não queima, mas não há cura.",
    fragName: "Fragmentos Vampíricos",
    unlockPhase: 2,
  },
  werewolf: {
    id: "werewolf",
    name: "Lobisomens",
    realm: "Vau da Lua",
    militaryOrg: "Vigília do Vau",
    civilOrg: "Conselho das Alcateias",
    dissidentOrg: "Lobos sem Lua",
    visualFamily: "Couro oleado, lã escura e fivela com meia-lua",
    conflict: "A defesa da autonomia exige obediência de quem guarda o vau.",
    quote: "Na travessia entre Verdemora e Velária, o sino dita quem passa antes da meia-noite.",
    accent: "#4A7AA6",
    scenarioSrc: "/previa/scenarios/scenario-werewolf.webp",
    crownArtSrc: "/previa/art/coroa-werewolf.webp",
    badgeSrc: "/previa/art/race-werewolf.webp",
    passiveTitle: "Vigília da Meia-Noite",
    passiveText: "À meia-noite, lobos aliados em campo ganham +3/+3/+3 temporário — até às 06h.",
    fragName: "Fragmentos Lobisomens",
    unlockPhase: 3,
  },
  dwarf: {
    id: "dwarf",
    name: "Anões",
    realm: "Cidadelas de Ferrolume",
    militaryOrg: "Guarda de Ferrolume",
    civilOrg: "Guilda das Nove Forjas",
    dissidentOrg: "Irmandade das Correntes Quebradas",
    visualFamily: "Bronze, pedra e mecanismos rúnicos",
    conflict: "A reconstrução das cidades financia oficinas que vivem da guerra.",
    quote: "A Guilda das Nove Forjas ergue bastiões rúnicos que disparam ao passar o turno antes dos ataques.",
    accent: "#B66B2E",
    scenarioSrc: "/previa/scenarios/scenario-dwarf.webp",
    crownArtSrc: "/previa/art/coroa-dwarf.webp",
    badgeSrc: "/previa/art/race-dwarf.webp",
    passiveTitle: "Engenharia Ancestral",
    passiveText:
      "Espaço exclusivo em campo para uma estrutura (durabilidade 3), invocada pelo poder de herói e ativada ao passar o turno.",
    fragName: "Fragmentos Anões",
    unlockPhase: 4,
  },
};

export interface HeroNarrativeMeta {
  id: string;
  tier: "base" | "heroic";
  org: string;
  fullBodySrc: string;
  thumbSrc: string;
}

export const HERO_NARRATIVE: Record<string, HeroNarrativeMeta> = {
  aldric: {
    id: "aldric",
    tier: "base",
    org: "Legião da Coroa",
    fullBodySrc: "/previa/heroes-full/aldric.webp",
    thumbSrc: "/previa/art/race-human.webp",
  },
  helena: {
    id: "helena",
    tier: "heroic",
    org: "Conselho Solar",
    fullBodySrc: "/previa/heroes-full/helena.webp",
    thumbSrc: "/previa/art/hero-helena.webp",
  },
  sylvaris: {
    id: "sylvaris",
    tier: "base",
    org: "Sentinelas de Verdemora",
    fullBodySrc: "/previa/heroes-full/sylvaris.webp",
    thumbSrc: "/previa/art/race-elf.webp",
  },
  kaelith: {
    id: "kaelith",
    tier: "heroic",
    org: "Círculo Alquímico",
    fullBodySrc: "/previa/heroes-full/kaelith.webp",
    thumbSrc: "/previa/art/hero-kaelith.webp",
  },
  noctis: {
    id: "noctis",
    tier: "base",
    org: "Casa Véspera",
    fullBodySrc: "/previa/heroes-full/noctis.webp",
    thumbSrc: "/previa/art/race-vampire.webp",
  },
  dracula: {
    id: "dracula",
    tier: "heroic",
    org: "Guarda Carmesim",
    fullBodySrc: "/previa/heroes-full/dracula.webp",
    thumbSrc: "/previa/art/hero-dracula.webp",
  },
  fenris: {
    id: "fenris",
    tier: "base",
    org: "Conselho das Alcateias",
    fullBodySrc: "/previa/heroes-full/fenris.webp",
    thumbSrc: "/previa/art/race-werewolf.webp",
  },
  luna: {
    id: "luna",
    tier: "heroic",
    org: "Vigília do Vau",
    fullBodySrc: "/previa/heroes-full/luna.webp",
    thumbSrc: "/previa/art/hero-luna.webp",
  },
  thorgar: {
    id: "thorgar",
    tier: "base",
    org: "Guarda de Ferrolume",
    fullBodySrc: "/previa/heroes-full/thorgar.webp",
    thumbSrc: "/previa/art/race-dwarf.webp",
  },
  brunhilda: {
    id: "brunhilda",
    tier: "heroic",
    org: "Guilda das Nove Forjas",
    fullBodySrc: "/previa/heroes-full/brunhilda.webp",
    thumbSrc: "/previa/art/hero-brunhilda.webp",
  },
};

export const TUTORIAL_PHASES: readonly TutorialPhaseDef[] = [
  {
    n: 1,
    race: "elf",
    org: "Sentinelas de Verdemora · Círculo Alquímico",
    title: "Elfos — Elixir e cartas",
    focus: "Gestão de elixir, invocação de capangas, feitiços imediatos e fase de ataques.",
    statusLabel: "Fase 1 · Fundamentos",
    rewardSummary: "Desbloqueia Humanos + 10 invocações grátis humanas",
  },
  {
    n: 2,
    race: "human",
    org: "Legião da Coroa · Conselho Solar",
    title: "Humanos — Grito de Guerra",
    focus: "Efeitos de entrada ao jogar capangas e sinergias da Legião da Coroa.",
    statusLabel: "Fase 2 · Sinergia",
    rewardSummary: "Desbloqueia Vampiros + 10 invocações grátis vampíricas",
  },
  {
    n: 3,
    race: "vampire",
    org: "Guarda Carmesim · Casa Véspera",
    title: "Vampiros — O relógio e a noite",
    focus: "Avanço de 3h por rodada, sol diurno, cura por aliado caído e Sacrifício Sanguinário.",
    statusLabel: "Fase 3 · Ciclo Solar",
    rewardSummary: "Desbloqueia Lobisomens + 10 invocações grátis lobisomens",
  },
  {
    n: 4,
    race: "werewolf",
    org: "Vigília do Vau · Vau da Lua",
    title: "Lobisomens — A meia-noite",
    focus: "Às 21h no Vau da Lua: travessia lunar e preparação para o comboio da meia-noite (00h–05:59).",
    statusLabel: "Fase 4 · Vau da Lua",
    rewardSummary: "Desbloqueia Anões + 10 invocações grátis anãs + 100 ouro",
  },
];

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
  const def = HEROES_BY_ID[heroId];
  const meta = HERO_NARRATIVE[heroId] ?? HERO_NARRATIVE.aldric;
  const race = def?.race ?? "human";
  return {
    def,
    meta,
    faction: FACTION_NARRATIVE[race],
    factionLabel: FACTION_LABELS[race],
    isSecondHero: SECOND_HERO_BY_FACTION[race] === heroId,
  };
}

export function orderedFactions(): FactionId[] {
  return [...FACTION_IDS];
}
