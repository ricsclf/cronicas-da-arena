import { describe, expect, it, vi } from "vitest";
import { createAudioService, type StorageLike } from "../../src/services/audio";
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

describe("P1.3 NavigationService", () => {
  it("gerencia histórico, seleção de povo/herói e contexto de áudio menu <-> combat", () => {
    const audio = createAudioService({
      storage: new MemoryStorage(),
      createAudioElement: () => null,
      createAudioContext: () => null,
      bindGlobalEvents: false,
    });
    const setCtxSpy = vi.spyOn(audio, "setContext");
    const prog = createProgressionService({ storage: new MemoryStorage() });
    const nav = createNavigationService({ audio, progression: prog, bindBrowserEvents: false });

    expect(nav.getSnapshot().screen).toBe("home");
    expect(nav.navigate("modes")).toBe(true);
    expect(nav.getSnapshot().screen).toBe("modes");

    nav.goBack();
    expect(nav.getSnapshot().screen).toBe("home");

    nav.selectFaction("elf");
    expect(nav.getSnapshot().selectedFaction).toBe("elf");
    expect(nav.getSnapshot().selectedHeroByFaction.elf).toBe("sylvaris");

    // Não permite navegar direto para match sem partida ativa
    expect(nav.navigate("match")).toBe(false);

    // Iniciar partida muda contexto de áudio para combat
    const started = nav.startMatch({
      mode: "ai",
      faction: "elf",
      heroId: "sylvaris",
      difficulty: "medio",
    });
    expect(started).toBe(true);
    expect(nav.getSnapshot().screen).toBe("match");
    expect(setCtxSpy).toHaveBeenCalledWith("combat");

    nav.destroy();
    audio.destroy();
  });

  it("bloqueia saída durante partida ativa e exige confirmação no modal de abandono", () => {
    const audio = createAudioService({
      storage: new MemoryStorage(),
      createAudioElement: () => null,
      createAudioContext: () => null,
      bindGlobalEvents: false,
    });
    const prog = createProgressionService({ storage: new MemoryStorage() });
    const nav = createNavigationService({ audio, progression: prog, bindBrowserEvents: false });

    nav.startMatch({
      mode: "ai",
      faction: "elf",
      heroId: "sylvaris",
      difficulty: "facil",
    });

    // Tentar sair direto abre modal de confirmação em vez de encerrar
    expect(nav.navigate("home")).toBe(false);
    expect(nav.getSnapshot().abandonModalOpen).toBe(true);
    expect(nav.getSnapshot().screen).toBe("match");

    // Cancelar mantém na partida
    nav.cancelAbandon();
    expect(nav.getSnapshot().abandonModalOpen).toBe(false);
    expect(nav.getSnapshot().activeMatch).not.toBeNull();

    // Pausa abre e fecha corretamente
    nav.togglePause(true);
    expect(nav.getSnapshot().pauseOpen).toBe(true);

    // Pedir abandono pela pausa abre modal e confirmar limpa partida e volta para Home
    nav.requestAbandon("home");
    expect(nav.getSnapshot().pauseOpen).toBe(false);
    expect(nav.getSnapshot().abandonModalOpen).toBe(true);

    nav.confirmAbandon();
    expect(nav.getSnapshot().activeMatch).toBeNull();
    expect(nav.getSnapshot().screen).toBe("home");
    expect(nav.getSnapshot().abandonModalOpen).toBe(false);

    nav.destroy();
    audio.destroy();
  });
});
