import { describe, expect, it, vi } from "vitest";
import {
  AUDIO_PREFS_KEY,
  createAudioService,
  DEFAULT_AUDIO_PREFS,
  type AudioElementLike,
  type StorageLike,
} from "../../src/services/audio";

class MemoryStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

class MockAudioElement implements AudioElementLike {
  src = "";
  loop = false;
  volume = 0;
  muted = false;
  paused = true;
  currentTime = 0;
  preload = "auto";
  crossOrigin: string | null = null;
  playsInline = false;
  attrs: Record<string, string> = {};
  listeners: Record<string, Array<() => void>> = {};
  playCalls = 0;
  pauseCalls = 0;
  rejectPlayWith: Error | null = null;

  setAttribute(name: string, value: string): void {
    this.attrs[name] = value;
  }

  addEventListener(type: string, cb: () => void): void {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(cb);
  }

  play(): Promise<void> {
    this.playCalls += 1;
    if (this.rejectPlayWith) {
      return Promise.reject(this.rejectPlayWith);
    }
    this.paused = false;
    return Promise.resolve();
  }

  pause(): void {
    this.pauseCalls += 1;
    this.paused = true;
  }
}

function createFakeAudioContext() {
  const createGain = () => ({
    gain: {
      value: 1,
      setValueAtTime: vi.fn(),
      setTargetAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
    disconnect: vi.fn(),
  });

  const createFilter = () => ({
    type: "lowpass",
    frequency: { value: 400, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    Q: { value: 1 },
    connect: vi.fn(),
  });

  const oscs: Array<{ start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }> = [];
  const createOscillator = () => {
    const osc = {
      type: "sine",
      frequency: { value: 440, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      detune: { value: 0 },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    oscs.push(osc);
    return osc;
  };

  const ctx = {
    state: "running" as AudioContextState,
    currentTime: 10,
    sampleRate: 22050,
    destination: {},
    resume: vi.fn(() => Promise.resolve()),
    suspend: vi.fn(() => Promise.resolve()),
    createGain,
    createBiquadFilter: createFilter,
    createOscillator,
    createDynamicsCompressor: () => ({
      threshold: { value: -14 },
      knee: { value: 14 },
      ratio: { value: 3.5 },
      attack: { value: 0.008 },
      release: { value: 0.22 },
      connect: vi.fn(),
    }),
    createBuffer: (_ch: number, len: number) => ({
      getChannelData: () => new Float32Array(len),
    }),
    createBufferSource: () => ({
      buffer: null,
      loop: false,
      playbackRate: { value: 1 },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }),
    createMediaElementSource: vi.fn(() => ({ connect: vi.fn() })),
  };

  return { ctx: ctx as unknown as AudioContext, oscs };
}

async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
}

describe("P1.2 AudioService", () => {
  it("inicializa com mixagem padrão (música 25%) e persiste alterações com clamping", () => {
    const storage = new MemoryStorage();
    const audio = createAudioService({ storage, bindGlobalEvents: false });

    expect(audio.getPrefs()).toEqual(DEFAULT_AUDIO_PREFS);
    expect(audio.getPrefs().music).toBe(0.25);

    const listener = vi.fn();
    const unsub = audio.subscribe(listener);

    const updated = audio.setVolume("music", 1.7);
    expect(updated.music).toBe(1);
    audio.setVolume("sfx", -0.4);
    expect(audio.getPrefs().sfx).toBe(0);
    expect(listener).toHaveBeenCalled();

    const saved = JSON.parse(storage.getItem(AUDIO_PREFS_KEY) || "{}");
    expect(saved.music).toBe(1);
    expect(saved.sfx).toBe(0);

    const reset = audio.resetDefaults();
    expect(reset).toEqual(DEFAULT_AUDIO_PREFS);
    unsub();
    audio.destroy();
  });

  it("migra preferência legada bgmVol quando g5c_audio_prefs ainda não existe", () => {
    const storage = new MemoryStorage();
    storage.setItem("bgmVol", "0.42");

    const audio = createAudioService({ storage, bindGlobalEvents: false });
    expect(audio.getPrefs().music).toBe(0.42);
    expect(audio.getPrefs().master).toBe(0.8);
    expect(storage.getItem(AUDIO_PREFS_KEY)).toContain("0.42");
    audio.destroy();
  });

  it("garante crossfade de 2 canais, playsinline no iOS e apenas 1 faixa ativa após concluir transição", async () => {
    vi.useFakeTimers();
    try {
      const storage = new MemoryStorage();
      const created: MockAudioElement[] = [];
      const { ctx } = createFakeAudioContext();

      const audio = createAudioService({
        storage,
        createAudioElement: () => {
          const el = new MockAudioElement();
          created.push(el);
          return el;
        },
        createAudioContext: () => ctx,
        now: () => Date.now(),
        bindGlobalEvents: false,
      });

      expect(created).toHaveLength(2);
      expect(created[0].playsInline).toBe(true);
      expect(created[0].attrs.playsinline).toBe("");

      audio.unlock();
      expect(audio.getSnapshot().iosGainRouted).toBe(true);

      audio.playTrack("coroas", { fadeMs: 10 });
      await flushMicrotasks();
      expect(audio.getSnapshot().currentTrackId).toBe("coroas");
      expect(audio.getSnapshot().isPlaying).toBe(true);

      audio.setContext("combat");
      await flushMicrotasks();
      vi.advanceTimersByTime(1000);

      const snap = audio.getSnapshot();
      expect(snap.context).toBe("combat");
      expect(snap.currentTrackId).toBeTruthy();
      expect(["duelo", "tita"]).toContain(snap.currentTrackId);

      const playingSlots = created.filter((el) => !el.paused);
      expect(playingSlots.length).toBe(1);

      audio.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("aplica duckMusic e restaura após duração configurada", async () => {
    vi.useFakeTimers();
    try {
      const storage = new MemoryStorage();
      const created: MockAudioElement[] = [];
      const audio = createAudioService({
        storage,
        createAudioElement: () => {
          const el = new MockAudioElement();
          created.push(el);
          return el;
        },
        bindGlobalEvents: false,
      });

      audio.playTrack("coroas", { fadeMs: 0 });
      await flushMicrotasks();

      audio.duckMusic(0.3, 400);
      vi.advanceTimersByTime(120);
      expect(audio.getSnapshot().ducking).toBe(true);

      vi.advanceTimersByTime(900);
      expect(audio.getSnapshot().ducking).toBe(false);
      audio.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("respeita anti-spam de cues e não falha em ambiente headless sem WebAudio", () => {
    let now = 100;
    const { ctx, oscs } = createFakeAudioContext();
    const audio = createAudioService({
      storage: new MemoryStorage(),
      createAudioElement: () => null,
      createAudioContext: () => ctx,
      now: () => now,
      bindGlobalEvents: false,
    });

    expect(audio.playCue("click")).toBe(true);
    expect(oscs.length).toBeGreaterThan(0);

    // Dentro da janela anti-spam (35ms para click) deve ignorar
    now = 110;
    expect(audio.playCue("click")).toBe(false);

    // Após janela anti-spam dispara novamente
    now = 170;
    expect(audio.playCue("click")).toBe(true);

    // Quando mutado, não dispara cue
    audio.toggleMute();
    now = 300;
    expect(audio.playCue("click")).toBe(false);
    audio.destroy();

    // Sem AudioContext disponível também não lança exceção
    const silent = createAudioService({
      storage: null,
      createAudioElement: () => null,
      createAudioContext: () => null,
      bindGlobalEvents: false,
    });
    expect(() => silent.playCue("summon")).not.toThrow();
    expect(silent.playCue("summon")).toBe(false);
    silent.destroy();
  });

  it("trata NotAllowedError no Safari/iOS e retoma faixa pendente ao chamar unlock()", async () => {
    const elements: MockAudioElement[] = [];
    const { ctx } = createFakeAudioContext();

    const audio = createAudioService({
      storage: new MemoryStorage(),
      createAudioElement: () => {
        const el = new MockAudioElement();
        el.rejectPlayWith = Object.assign(new Error("autoplay blocked"), { name: "NotAllowedError" });
        elements.push(el);
        return el;
      },
      createAudioContext: () => ctx,
      bindGlobalEvents: false,
    });

    audio.playTrack("alvorada", { fadeMs: 10 });
    await flushMicrotasks();
    expect(audio.getSnapshot().isPlaying).toBe(false);

    // Libera autoplay no gesto do usuário
    elements.forEach((el) => {
      el.rejectPlayWith = null;
    });
    audio.unlock();
    await flushMicrotasks();

    expect(audio.getSnapshot().unlocked).toBe(true);
    expect(audio.getSnapshot().currentTrackId).toBe("alvorada");
    expect(audio.getSnapshot().isPlaying).toBe(true);
    audio.destroy();
  });
});
