import type { FactionId } from "@factions/types";
import { EDITORIAL_TUTORIAL_PHASES, FACTION_EDITORIAL } from "@editorial/catalog";
import {
  DAILY_MISSIONS,
  DAILY_MISSION_XP,
  WEEKLY_MISSIONS,
  WEEKLY_MISSION_XP,
  type PlayerProgress,
} from "@services/progression";

/**
 * Quadro de missões atrelado ao mapa esquemático de Asterion.
 *
 * As missões diárias e semanais continuam valendo em qualquer arena (a regra
 * está em progression.ts). O mapa apenas agrupa cada uma em um lugar temático
 * para o jogador encontrar o que fazer sem procurar na tela do Passe.
 *
 * Nenhum nome de lugar é criado aqui: os rótulos saem da camada editorial
 * vigente (FACTION_EDITORIAL[faction].realm). Posições e rotas do mapa são
 * ilustrativas, não geografia canônica.
 */
export type MissionPeriod = "daily" | "weekly" | "story";

export type MissionPlaceId = "velaria" | "verdemora" | "santuarios" | "terras-livres" | "ferrolume";

export interface MissionPlaceDef {
  id: MissionPlaceId;
  faction: FactionId;
  /** Posição (%) no mapa esquemático. */
  x: number;
  y: number;
}

export const MISSION_PLACES: readonly MissionPlaceDef[] = [
  { id: "verdemora", faction: "elf", x: 26, y: 18 },
  { id: "santuarios", faction: "vampire", x: 74, y: 18 },
  { id: "ferrolume", faction: "dwarf", x: 50, y: 45 },
  { id: "velaria", faction: "human", x: 26, y: 78 },
  { id: "terras-livres", faction: "werewolf", x: 74, y: 78 },
];

const PLACE_BY_FACTION: Record<FactionId, MissionPlaceId> = {
  human: "velaria",
  elf: "verdemora",
  vampire: "santuarios",
  werewolf: "terras-livres",
  dwarf: "ferrolume",
};

/** Chave `periodo:id` → lugar temático da missão. */
export const MISSION_PLACE_BY_KEY: Readonly<Record<string, MissionPlaceId>> = {
  "daily:win": "velaria",
  "daily:play": "verdemora",
  "daily:power": "santuarios",
  "daily:minions": "ferrolume",
  "weekly:win": "velaria",
  "weekly:play": "velaria",
  "weekly:power": "santuarios",
  "weekly:races": "verdemora",
  "weekly:minions": "terras-livres",
};

export function placeForMission(period: "daily" | "weekly", id: string): MissionPlaceId {
  return MISSION_PLACE_BY_KEY[`${period}:${id}`] ?? "velaria";
}

export function placeForStoryPhase(phase: number): MissionPlaceId {
  const def = EDITORIAL_TUTORIAL_PHASES.find((p) => p.n === phase);
  return def ? PLACE_BY_FACTION[def.race] : "velaria";
}

/** "Reino de Solária (capital Velária)" → "Solária". Usa só texto já existente. */
export function shortRealmLabel(realm: string): string {
  return realm
    .replace(/^(Reino|Florestas|Cidadelas) de /, "")
    .replace(/\s*\(.*$/, "")
    .trim();
}

export interface MissionCardView {
  key: string;
  period: MissionPeriod;
  title: string;
  detail: string | null;
  current: number;
  goal: number;
  done: boolean;
  locked: boolean;
  reward: string;
  missing: string;
  storyPhase: 1 | 2 | 3 | 4 | 5 | null;
}

export interface MissionPlaceView extends MissionPlaceDef {
  label: string;
  realm: string;
  people: string;
  accent: string;
  scenarioSrc: string;
  doneCount: number;
  missionCount: number;
  missions: MissionCardView[];
}

const MISSING_UNITS: Record<string, { one: string; many: string }> = {
  win: { one: "vitória", many: "vitórias" },
  play: { one: "partida", many: "partidas" },
  power: { one: "uso do poder de herói", many: "usos do poder de herói" },
  minions: { one: "capanga", many: "capangas" },
  races: { one: "raça diferente", many: "raças diferentes" },
};

export function missingMissionLabel(id: string, remaining: number): string {
  const unit = MISSING_UNITS[id] ?? { one: "etapa", many: "etapas" };
  return remaining === 1 ? `Falta 1 ${unit.one}` : `Faltam ${remaining} ${unit.many}`;
}

function periodProgress(prog: PlayerProgress, period: "daily" | "weekly", id: string) {
  const data = period === "daily" ? prog.daily : prog.weekly;
  const goal = (period === "daily" ? DAILY_MISSIONS : WEEKLY_MISSIONS).find((m) => m.id === id)?.goal ?? 0;
  const raw = id === "races" ? Object.keys(data.counts.races ?? {}).length : data.counts[id] ?? 0;
  return {
    current: Math.max(0, Math.min(goal, raw)),
    goal,
    done: raw >= goal,
  };
}

function periodMissionCards(prog: PlayerProgress, period: "daily" | "weekly"): MissionCardView[] {
  const defs = period === "daily" ? DAILY_MISSIONS : WEEKLY_MISSIONS;
  const xp = period === "daily" ? DAILY_MISSION_XP : WEEKLY_MISSION_XP;
  return defs.map((def) => {
    const { current, goal, done } = periodProgress(prog, period, def.id);
    return {
      key: `${period}:${def.id}`,
      period,
      title: def.label,
      detail: null,
      current,
      goal,
      done,
      locked: false,
      reward: `+${xp} XP do passe`,
      missing: done ? "Concluída — recompensa creditada" : missingMissionLabel(def.id, goal - current),
      storyPhase: null,
    };
  });
}

function storyMissionCards(prog: PlayerProgress): MissionCardView[] {
  return EDITORIAL_TUTORIAL_PHASES.map((phase) => {
    const done = Boolean(prog.tut[`p${phase.n}`]);
    const locked = !done && phase.n > 1 && !prog.tut[`p${phase.n - 1}`];
    return {
      key: `story:${phase.n}`,
      period: "story" as const,
      title: phase.title,
      detail: phase.focus,
      current: done ? 1 : 0,
      goal: 1,
      done,
      locked,
      reward: phase.rewardSummary,
      missing: done
        ? "Concluída"
        : locked
          ? `Conclua a Fase ${phase.n - 1} primeiro`
          : `Jogue a Fase ${phase.n} para concluir`,
      storyPhase: phase.n,
    };
  });
}

/**
 * Monta os cinco lugares do mapa com suas missões (diárias, semanais e a
 * fase de história daquele povo). Função pura: recebe o progresso e devolve
 * tudo pronto para a tela e para os testes.
 */
export function buildMissionBoard(prog: PlayerProgress): MissionPlaceView[] {
  const daily = periodMissionCards(prog, "daily");
  const weekly = periodMissionCards(prog, "weekly");
  const story = storyMissionCards(prog);

  return MISSION_PLACES.map((place) => {
    const meta = FACTION_EDITORIAL[place.faction];
    const missions = [
      ...story.filter((m) => m.storyPhase !== null && placeForStoryPhase(m.storyPhase) === place.id),
      ...daily.filter((m) => placeForMission("daily", m.key.slice("daily:".length)) === place.id),
      ...weekly.filter((m) => placeForMission("weekly", m.key.slice("weekly:".length)) === place.id),
    ];
    return {
      ...place,
      label: shortRealmLabel(meta.realm),
      realm: meta.realm,
      people: meta.name,
      accent: meta.accent,
      scenarioSrc: meta.scenarioSrc,
      doneCount: missions.filter((m) => m.done).length,
      missionCount: missions.length,
      missions,
    };
  });
}

export interface MissionBoardSummary {
  dailyDone: number;
  dailyTotal: number;
  weeklyDone: number;
  weeklyTotal: number;
  storyDone: number;
  storyTotal: number;
}

export function summarizeMissionBoard(places: MissionPlaceView[]): MissionBoardSummary {
  const all = places.flatMap((p) => p.missions);
  const count = (period: MissionPeriod) => {
    const list = all.filter((m) => m.period === period);
    return { done: list.filter((m) => m.done).length, total: list.length };
  };
  const d = count("daily");
  const w = count("weekly");
  const s = count("story");
  return {
    dailyDone: d.done,
    dailyTotal: d.total,
    weeklyDone: w.done,
    weeklyTotal: w.total,
    storyDone: s.done,
    storyTotal: s.total,
  };
}
