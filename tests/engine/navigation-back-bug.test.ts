import { describe, expect, it } from "vitest";
import { createAudioService, type StorageLike } from "../../src/services/audio";
import { createBattleController } from "../../src/services/battle";
import { createNavigationService } from "../../src/services/navigation";
import { createProgressionService } from "../../src/services/progression";

class MemoryStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function makeNav() {
  const audio = createAudioService({
    storage: new MemoryStorage(),
    createAudioElement: () => null,
    createAudioContext: () => null,
    bindGlobalEvents: false,
  });
  const prog = createProgressionService({ storage: new MemoryStorage() });
  const nav = createNavigationService({ audio, progression: prog, bindBrowserEvents: false });
  return { audio, nav };
}

describe("Navegação Voltar & velocidade de batalha", () => {
  it("não retorna para 'match' vazio ao clicar em Voltar depois de abandonar uma partida", () => {
    const { audio, nav } = makeNav();

    nav.navigate("modes");
    expect(nav.startMatch({ mode: "ai", faction: "elf", heroId: "sylvaris", difficulty: "medio" })).toBe(true);
    expect(nav.getSnapshot().history).toContain("match");

    nav.requestAbandon("home");
    nav.confirmAbandon();

    expect(nav.getSnapshot().activeMatch).toBeNull();
    expect(nav.getSnapshot().screen).toBe("home");
    expect(nav.getSnapshot().history).not.toContain("match");

    nav.navigate("modes");
    nav.goBack();

    expect(nav.getSnapshot().screen).toBe("home");
    expect(nav.getSnapshot().history).toEqual(["home"]);

    nav.destroy();
    audio.destroy();
  });

  it("limpa 'match' mesmo quando confirmAbandon redireciona para outra tela e em múltiplos goBack()", () => {
    const { audio, nav } = makeNav();

    nav.navigate("heroes");
    nav.startMatch({ mode: "ai", faction: "elf", heroId: "sylvaris", difficulty: "facil" });
    nav.requestAbandon("modes");
    nav.confirmAbandon();

    expect(nav.getSnapshot().screen).toBe("modes");
    expect(nav.getSnapshot().history).not.toContain("match");

    nav.navigate("collection");
    nav.goBack();
    expect(nav.getSnapshot().screen).toBe("modes");
    nav.goBack();
    expect(nav.getSnapshot().screen).toBe("home");
    nav.goBack();
    expect(nav.getSnapshot().screen).toBe("home");

    nav.destroy();
    audio.destroy();
  });

  it("togglePlaybackSpeed alterna entre 1x e 2x", () => {
    const audio = createAudioService({
      storage: new MemoryStorage(),
      createAudioElement: () => null,
      createAudioContext: () => null,
      bindGlobalEvents: false,
    });
    const battle = createBattleController({ audio });
    expect(battle.getSnapshot().playbackSpeed).toBe(1);

    battle.togglePlaybackSpeed();
    expect(battle.getSnapshot().playbackSpeed).toBe(2);

    battle.togglePlaybackSpeed();
    expect(battle.getSnapshot().playbackSpeed).toBe(1);

    battle.setPlaybackSpeed(2);
    expect(battle.getSnapshot().playbackSpeed).toBe(2);

    audio.destroy();
  });
});
