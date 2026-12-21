import { describe, expect, it, vi } from "vitest";
import { createAudioService, type StorageLike } from "../../src/services/audio";
import { createNavigationService } from "../../src/services/navigation";
import { createProgressionService, progDefault, DAILY_MISSIONS, WEEKLY_MISSIONS } from "../../src/services/progression";
import {
  MISSION_PLACES,
  MISSION_PLACE_BY_KEY,
  buildMissionBoard,
  missingMissionLabel,
  placeForMission,
  placeForStoryPhase,
  shortRealmLabel,
  summarizeMissionBoard,
} from "../../src/services/missionBoard";

class MemoryStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

const NOW = new Date("2026-12-20T12:00:00Z");
const allMissions = (board: ReturnType<typeof buildMissionBoard>) => board.flatMap((p) => p.missions);

describe("Mapa de Missões (#67, #74)", () => {
  it("distribui todas as missões atuais em cinco lugares editoriais, sem duplicar nem sumir", () => {
    const board = buildMissionBoard(progDefault(NOW));
    expect(board).toHaveLength(5);
    expect(new Set(board.map((p) => p.id)).size).toBe(5);

    const keys = allMissions(board).map((m) => m.key);
    const expected = [
      ...DAILY_MISSIONS.map((m) => `daily:${m.id}`),
      ...WEEKLY_MISSIONS.map((m) => `weekly:${m.id}`),
      "story:1",
      "story:2",
      "story:3",
      "story:4",
      "story:5",
    ];
    expect(new Set(keys)).toEqual(new Set(expected));
    expect(new Set(keys).size).toBe(keys.length);

    // Os rótulos saem do realm editorial; posições são percentuais válidos do mapa.
    expect(board.find((p) => p.id === "velaria")?.label).toBe("Solária");
    expect(board.find((p) => p.id === "verdemora")?.label).toBe("Verdemora");
    expect(board.find((p) => p.id === "ferrolume")?.label).toBe("Ferrolume");
    for (const place of board) {
      expect(place.label.length).toBeGreaterThan(0);
      expect(place.realm).toContain(place.label === "Solária" ? "Solária" : place.label);
      expect(place.scenarioSrc).toMatch(/^\/previa\/scenarios\//);
      expect(place.missions.length).toBeGreaterThanOrEqual(2);
      expect(place.x).toBeGreaterThan(0);
      expect(place.x).toBeLessThan(100);
      expect(place.y).toBeGreaterThan(0);
      expect(place.y).toBeLessThan(100);
      expect(place.missionCount).toBe(place.missions.length);
    }

    // Toda missão diária/semanal tem um lugar explícito no mapa.
    for (const m of DAILY_MISSIONS) expect(MISSION_PLACE_BY_KEY[`daily:${m.id}`]).toBeTruthy();
    for (const m of WEEKLY_MISSIONS) expect(MISSION_PLACE_BY_KEY[`weekly:${m.id}`]).toBeTruthy();
    expect(placeForMission("daily", "win")).toBe("velaria");
    expect(placeForMission("weekly", "races")).toBe("verdemora");
    expect(placeForMission("daily", "id-desconhecido")).toBe("velaria");
  });

  it("mostra progresso, o que falta e a recompensa; concluir credita e fecha o resumo", () => {
    const prog = progDefault(NOW);
    const before = buildMissionBoard(prog);
    const dailyPlay = allMissions(before).find((m) => m.key === "daily:play")!;
    expect(dailyPlay.current).toBe(0);
    expect(dailyPlay.goal).toBe(3);
    expect(dailyPlay.done).toBe(false);
    expect(dailyPlay.reward).toBe("+50 XP do passe");
    expect(dailyPlay.missing).toBe("Faltam 3 partidas");
    expect(missingMissionLabel("win", 1)).toBe("Falta 1 vitória");
    expect(missingMissionLabel("minions", 2)).toBe("Faltam 2 capangas");
    expect(summarizeMissionBoard(before)).toMatchObject({
      dailyDone: 0,
      dailyTotal: 4,
      weeklyDone: 0,
      weeklyTotal: 5,
      storyDone: 0,
      storyTotal: 5,
    });

    prog.daily.counts = { win: 1, play: 2, power: 3, minions: 10 };
    const during = allMissions(buildMissionBoard(prog));
    expect(during.find((m) => m.key === "daily:win")?.done).toBe(true);
    expect(during.find((m) => m.key === "daily:win")?.missing).toContain("creditada");
    expect(during.find((m) => m.key === "daily:play")?.missing).toBe("Falta 1 partida");
    expect(summarizeMissionBoard(buildMissionBoard(prog)).dailyDone).toBe(3);

    prog.daily.counts = { win: 99, play: 999, power: 99, minions: 999 };
    prog.weekly.counts.win = 10;
    prog.weekly.counts.play = 20;
    prog.weekly.counts.power = 15;
    prog.weekly.counts.minions = 50;
    prog.weekly.counts.races = { human: 1, elf: 1, dwarf: 1 };
    const after = buildMissionBoard(prog);
    expect(allMissions(after).find((m) => m.key === "daily:play")?.current).toBe(3);
    expect(allMissions(after).find((m) => m.key === "weekly:races")?.done).toBe(true);
    expect(allMissions(after).find((m) => m.key === "weekly:win")?.reward).toBe("+100 XP do passe");
    expect(summarizeMissionBoard(after)).toMatchObject({
      dailyDone: 4,
      dailyTotal: 4,
      weeklyDone: 5,
      weeklyTotal: 5,
    });
    expect(
      after.every((p) => p.missions.filter((m) => m.period !== "story").every((m) => m.done)),
    ).toBe(true);
  });

  it("liga a história às fases do tutorial: bloqueio sequencial, desbloqueio e lugares", () => {
    const prog = progDefault(NOW);
    expect(placeForStoryPhase(1)).toBe("verdemora");
    expect(placeForStoryPhase(2)).toBe("velaria");
    expect(placeForStoryPhase(3)).toBe("santuarios");
    expect(placeForStoryPhase(4)).toBe("terras-livres");
    expect(placeForStoryPhase(5)).toBe("ferrolume");

    let board = buildMissionBoard(prog);
    expect(allMissions(board).find((m) => m.key === "story:1")?.locked).toBe(false);
    expect(allMissions(board).find((m) => m.key === "story:2")?.locked).toBe(true);
    expect(allMissions(board).find((m) => m.key === "story:2")?.missing).toBe("Conclua a Fase 1 primeiro");
    expect(summarizeMissionBoard(board).storyDone).toBe(0);

    prog.tut = { p1: 1 };
    board = buildMissionBoard(prog);
    expect(allMissions(board).find((m) => m.key === "story:1")?.done).toBe(true);
    expect(allMissions(board).find((m) => m.key === "story:2")?.locked).toBe(false);
    expect(allMissions(board).find((m) => m.key === "story:3")?.locked).toBe(true);

    prog.tut = { p1: 1, p2: 1, p3: 1, p4: 1, p5: 1 };
    board = buildMissionBoard(prog);
    expect(summarizeMissionBoard(board).storyDone).toBe(5);
    expect(board.find((p) => p.id === "ferrolume")?.missions.find((m) => m.key === "story:5")?.done).toBe(true);
  });

  it("abre a rota missions na navegação normal", () => {
    const audio = createAudioService({
      storage: new MemoryStorage(),
      createAudioElement: () => null,
      createAudioContext: () => null,
      bindGlobalEvents: false,
    });
    const prog = createProgressionService({ storage: new MemoryStorage() });
    const nav = createNavigationService({ audio, progression: prog, bindBrowserEvents: false });
    expect(nav.navigate("missions")).toBe(true);
    expect(nav.getSnapshot().screen).toBe("missions");
    nav.goBack();
    expect(nav.getSnapshot().screen).toBe("home");
    nav.destroy();
    audio.destroy();
  });

  it("encurta apenas textos editoriais existentes para o rótulo do mapa", () => {
    expect(shortRealmLabel("Reino de Solária (capital Velária)")).toBe("Solária");
    expect(shortRealmLabel("Florestas de Verdemora")).toBe("Verdemora");
    expect(shortRealmLabel("Cidadelas de Ferrolume")).toBe("Ferrolume");
    expect(shortRealmLabel("Santuários do Culto Lunar")).toBe("Santuários do Culto Lunar");
    expect(shortRealmLabel("Terras Livres e Fronteiras")).toBe("Terras Livres e Fronteiras");
    expect(MISSION_PLACES).toHaveLength(5);
  });
});
