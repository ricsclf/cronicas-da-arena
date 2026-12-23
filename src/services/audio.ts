import type { FactionId } from "@factions/types";

export type AudioChannel = "master" | "music" | "sfx" | "ambient" | "ui";
export type TrackId = "coroas" | "alvorada" | "duelo" | "tita";
export type TrackPreference = TrackId | "auto";
export type AudioContextMode = "menu" | "combat";
export type AmbiencePeriod = "dawn" | "day" | "dusk" | "night" | "midnight";
export type CueName =
  | "hover"
  | "click"
  | "heroSelect"
  | "cardDraw"
  | "summon"
  | "attack"
  | "spell"
  | "elixir"
  | "power"
  | "turnPass"
  | "timeShift"
  | "victory"
  | "defeat";

export interface AudioPrefs {
  master: number;
  music: number;
  sfx: number;
  ambient: number;
  ui: number;
  muted: boolean;
  trackId: TrackPreference;
}

export interface AudioTrackDef {
  id: TrackId;
  name: string;
  src: string;
  contexts: readonly AudioContextMode[];
  combatPriority?: boolean;
}

export interface AmbienceState {
  period: AmbiencePeriod;
  faction: FactionId;
  active: boolean;
  stemKey: string | null;
}

export interface AudioSnapshot {
  prefs: AudioPrefs;
  unlocked: boolean;
  context: AudioContextMode;
  currentTrackId: TrackId | null;
  currentTrackName: string | null;
  isPlaying: boolean;
  ducking: boolean;
  ambience: AmbienceState;
  iosGainRouted: boolean;
  failedTracks: TrackId[];
}

export const AUDIO_PREFS_KEY = "g5c_audio_prefs";
const LEGACY_PREFS_KEYS = ["cronicas-da-arena-audio-v1", "bgmVol"] as const;

export const DEFAULT_AUDIO_PREFS: Readonly<AudioPrefs> = {
  master: 0.8,
  music: 0.25,
  sfx: 0.6,
  ambient: 0.35,
  ui: 0.4,
  muted: false,
  trackId: "auto",
};

export const AUDIO_TRACKS: readonly AudioTrackDef[] = [
  {
    id: "coroas",
    name: "The Fall of Asterian (Tema)",
    src: "/assets/trilha-cinco-coroas.mp3",
    contexts: ["menu", "combat"],
  },
  {
    id: "alvorada",
    name: "Coroas da Alvorada",
    src: "/assets/trilha-coroas-alvorada.mp3",
    contexts: ["menu", "combat"],
  },
  {
    id: "duelo",
    name: "Duelo Tático",
    src: "/assets/trilha-duelo-tatico.mp3",
    contexts: ["combat"],
    combatPriority: true,
  },
  {
    id: "tita",
    name: "Fúria dos Titãs",
    src: "/assets/trilha-furia-tita.mp3",
    contexts: ["combat"],
    combatPriority: true,
  },
];

const CUE_META: Record<CueName, { channel: "ui" | "sfx"; minGapMs: number }> = {
  hover: { channel: "ui", minGapMs: 55 },
  click: { channel: "ui", minGapMs: 35 },
  heroSelect: { channel: "ui", minGapMs: 110 },
  cardDraw: { channel: "sfx", minGapMs: 70 },
  summon: { channel: "sfx", minGapMs: 110 },
  attack: { channel: "sfx", minGapMs: 85 },
  spell: { channel: "sfx", minGapMs: 110 },
  elixir: { channel: "sfx", minGapMs: 75 },
  power: { channel: "sfx", minGapMs: 120 },
  turnPass: { channel: "sfx", minGapMs: 140 },
  timeShift: { channel: "sfx", minGapMs: 220 },
  victory: { channel: "sfx", minGapMs: 500 },
  defeat: { channel: "sfx", minGapMs: 500 },
};

interface FactionBedSpec {
  notes: readonly number[];
  type: OscillatorType;
  lp: number;
  gain: number;
  sparkle?: boolean;
  forge?: boolean;
}

const FACTION_BEDS: Record<FactionId, FactionBedSpec> = {
  human: { notes: [146.83, 220.0], type: "triangle", lp: 380, gain: 0.013 },
  elf: { notes: [196.0, 293.66], type: "sine", lp: 540, gain: 0.011, sparkle: true },
  vampire: { notes: [110.0, 164.81], type: "sine", lp: 310, gain: 0.014 },
  werewolf: { notes: [98.0, 146.83], type: "triangle", lp: 280, gain: 0.014 },
  dwarf: { notes: [82.41, 123.47], type: "triangle", lp: 240, gain: 0.016, forge: true },
};

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface AudioElementLike {
  src: string;
  loop: boolean;
  volume: number;
  muted: boolean;
  paused: boolean;
  currentTime: number;
  preload: string;
  crossOrigin: string | null;
  playsInline?: boolean;
  setAttribute?(name: string, value: string): void;
  addEventListener(type: string, cb: () => void): void;
  play(): Promise<void> | void;
  pause(): void;
  load?(): void;
}

export interface AudioServiceDeps {
  storage?: StorageLike | null;
  createAudioElement?: () => AudioElementLike | null;
  createAudioContext?: () => AudioContext | null;
  now?: () => number;
  random?: () => number;
  bindGlobalEvents?: boolean;
}

interface MusicSlot {
  id: "A" | "B";
  el: AudioElementLike | null;
  trackId: TrackId | null;
  epoch: number;
  playing: boolean;
  fadeFactor: number;
  fadeTimer: ReturnType<typeof setInterval> | null;
  routedToWebAudio: boolean;
  mediaSource: MediaElementAudioSourceNode | null;
  gainNode: GainNode | null;
  eventsBound: boolean;
}

interface WebAudioRig {
  ctx: AudioContext | null;
  limiter: DynamicsCompressorNode | null;
  masterGain: GainNode | null;
  musicBus: GainNode | null;
  sfxBus: GainNode | null;
  uiBus: GainNode | null;
  ambientBus: GainNode | null;
  reverbSend: GainNode | null;
  noiseBuf: AudioBuffer | null;
  ambientNoiseBuf: AudioBuffer | null;
  ambTimer: ReturnType<typeof setInterval> | null;
  ambNodes: {
    windSrc: AudioBufferSourceNode;
    windGain: GainNode;
    windLfo: OscillatorNode;
    foliageSrc: AudioBufferSourceNode;
    foliageGain: GainNode;
    foliageLfo: OscillatorNode;
    hearthSrc: AudioBufferSourceNode;
    hearthGain: GainNode;
    bedGain: GainNode | null;
    bedOscs: OscillatorNode[];
    bedFaction: FactionId | null;
    nextCrackleAt: number;
    nextBioAt: number;
    nextSparkleAt: number;
  } | null;
  stemRegistry: Record<string, string>;
  activeStemEl: AudioElementLike | null;
  activeStemGain: GainNode | null;
}

function clamp01(val: unknown, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, Math.round(n * 1000) / 1000));
}

function smoothCurve(t: number): number {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
}

function isValidTrackId(id: unknown): id is TrackId {
  return id === "coroas" || id === "alvorada" || id === "duelo" || id === "tita";
}

function sanitizePrefs(raw: unknown): AudioPrefs {
  const base: AudioPrefs = { ...DEFAULT_AUDIO_PREFS };
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;
  base.master = clamp01(obj.master, DEFAULT_AUDIO_PREFS.master);
  base.music = clamp01(obj.music, DEFAULT_AUDIO_PREFS.music);
  base.sfx = clamp01(obj.sfx, DEFAULT_AUDIO_PREFS.sfx);
  base.ambient = clamp01(obj.ambient, DEFAULT_AUDIO_PREFS.ambient);
  base.ui = clamp01(obj.ui, DEFAULT_AUDIO_PREFS.ui);
  if (typeof obj.muted === "boolean") base.muted = obj.muted;
  if (obj.trackId === "auto" || isValidTrackId(obj.trackId)) {
    base.trackId = obj.trackId;
  }
  return base;
}

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function defaultAudioElement(): AudioElementLike | null {
  try {
    if (typeof Audio === "undefined") return null;
    return new Audio() as unknown as AudioElementLike;
  } catch {
    return null;
  }
}

function defaultAudioContext(): AudioContext | null {
  try {
    if (typeof window === "undefined") return null;
    const win = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const Ctor = win.AudioContext || win.webkitAudioContext;
    return Ctor ? new Ctor() : null;
  } catch {
    return null;
  }
}

export function createAudioService(deps: AudioServiceDeps = {}) {
  const storage = deps.storage === undefined ? defaultStorage() : deps.storage;
  const makeAudioEl = deps.createAudioElement ?? defaultAudioElement;
  const makeAudioCtx = deps.createAudioContext ?? defaultAudioContext;
  const nowFn = deps.now ?? (() => (typeof performance !== "undefined" ? performance.now() : Date.now()));
  const randomFn = deps.random ?? (() => Math.random());
  const shouldBindGlobal = deps.bindGlobalEvents ?? true;

  function loadPrefs(): AudioPrefs {
    if (!storage) return { ...DEFAULT_AUDIO_PREFS };
    try {
      const primary = storage.getItem(AUDIO_PREFS_KEY);
      if (primary) {
        return sanitizePrefs(JSON.parse(primary));
      }
      for (const legacyKey of LEGACY_PREFS_KEYS) {
        const legacy = storage.getItem(legacyKey);
        if (!legacy) continue;
        if (legacyKey === "bgmVol") {
          const vol = Number(legacy);
          if (Number.isFinite(vol)) {
            const migrated: AudioPrefs = {
              ...DEFAULT_AUDIO_PREFS,
              music: clamp01(vol, DEFAULT_AUDIO_PREFS.music),
            };
            storage.setItem(AUDIO_PREFS_KEY, JSON.stringify(migrated));
            return migrated;
          }
        } else {
          const parsed = JSON.parse(legacy) as Record<string, unknown>;
          const migrated = sanitizePrefs({
            ...DEFAULT_AUDIO_PREFS,
            ...parsed,
            music: parsed.music ?? parsed.bgm ?? DEFAULT_AUDIO_PREFS.music,
          });
          storage.setItem(AUDIO_PREFS_KEY, JSON.stringify(migrated));
          return migrated;
        }
      }
    } catch {
      // ignore corrupted storage
    }
    return { ...DEFAULT_AUDIO_PREFS };
  }

  function savePrefs(prefs: AudioPrefs) {
    if (!storage) return;
    try {
      storage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore quota/private mode errors
    }
  }

  function createSlot(id: "A" | "B"): MusicSlot {
    const el = makeAudioEl();
    if (el) {
      el.preload = "auto";
      el.loop = false;
      el.volume = 0;
      el.playsInline = true;
      el.crossOrigin = "anonymous";
      el.setAttribute?.("playsinline", "");
    }
    return {
      id,
      el,
      trackId: null,
      epoch: 0,
      playing: false,
      fadeFactor: 0,
      fadeTimer: null,
      routedToWebAudio: false,
      mediaSource: null,
      gainNode: null,
      eventsBound: false,
    };
  }

  let prefs = loadPrefs();
  let context: AudioContextMode = "menu";
  let unlocked = false;
  let currentTrackId: TrackId | null = null;
  let lastCombatTrackId: TrackId | null = null;
  let transitionEpoch = 0;
  let duckRatio = 1;
  let duckTimer: ReturnType<typeof setInterval> | null = null;
  let duckRestoreTimer: ReturnType<typeof setTimeout> | null = null;
  let pendingPlay: { trackId: TrackId; fadeMs: number } | null = null;
  let pausedByVisibility = false;
  let activeSlotIdx: 0 | 1 = 0;

  const ambience: AmbienceState = {
    period: "night",
    faction: "human",
    active: false,
    stemKey: null,
  };

  const failedTracks = new Set<TrackId>();
  const lastCueTime: Partial<Record<CueName, number>> = {};
  const listeners = new Set<() => void>();
  const slots: [MusicSlot, MusicSlot] = [createSlot("A"), createSlot("B")];

  const wa: WebAudioRig = {
    ctx: null,
    limiter: null,
    masterGain: null,
    musicBus: null,
    sfxBus: null,
    uiBus: null,
    ambientBus: null,
    reverbSend: null,
    noiseBuf: null,
    ambientNoiseBuf: null,
    ambTimer: null,
    ambNodes: null,
    stemRegistry: {},
    activeStemEl: null,
    activeStemGain: null,
  };

  function getActiveSlot(): MusicSlot {
    return slots[activeSlotIdx];
  }

  function getStandbySlot(): MusicSlot {
    return slots[activeSlotIdx === 0 ? 1 : 0];
  }

  function findTrack(id: TrackId | null): AudioTrackDef | null {
    if (!id) return null;
    return AUDIO_TRACKS.find((t) => t.id === id) ?? null;
  }

  function buildSnapshot(): AudioSnapshot {
    const active = getActiveSlot();
    const track = findTrack(currentTrackId);
    return {
      prefs: { ...prefs },
      unlocked,
      context,
      currentTrackId,
      currentTrackName: track ? track.name : null,
      isPlaying: Boolean(active.playing && !prefs.muted),
      ducking: duckRatio < 0.99,
      ambience: { ...ambience },
      iosGainRouted: slots.some((s) => s.routedToWebAudio),
      failedTracks: Array.from(failedTracks),
    };
  }

  let cachedSnapshot: AudioSnapshot = buildSnapshot();

  function emitChange() {
    cachedSnapshot = buildSnapshot();
    listeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // isolate subscriber errors
      }
    });
  }

  function computeEffectiveMusicGain(): number {
    if (prefs.muted) return 0;
    const ctxScale = context === "combat" ? 0.92 : 1.0;
    return clamp01(prefs.master * prefs.music * ctxScale * duckRatio, 0);
  }

  function applySlotVolume(slot: MusicSlot) {
    const level = Math.max(0, Math.min(1, slot.fadeFactor * computeEffectiveMusicGain()));
    if (slot.routedToWebAudio && slot.gainNode && wa.ctx) {
      try {
        slot.gainNode.gain.setTargetAtTime(Math.max(0.0001, slot.fadeFactor), wa.ctx.currentTime, 0.025);
        if (slot.el) {
          // On iOS Safari HTMLMediaElement.volume is read-only 1; keep muted only when muted=true
          slot.el.muted = prefs.muted;
        }
      } catch {
        if (slot.el) slot.el.volume = level;
      }
    } else if (slot.el) {
      try {
        slot.el.muted = prefs.muted;
        slot.el.volume = level;
      } catch {
        // ignore read-only volume implementations
      }
    }
  }

  function syncWebAudioGains(rampSec = 0.03) {
    if (!wa.ctx) return;
    const t = wa.ctx.currentTime;
    const mutedMult = prefs.muted ? 0.0001 : 1;
    try {
      wa.masterGain?.gain.setTargetAtTime(Math.max(0.0001, prefs.master * mutedMult), t, rampSec);
      wa.musicBus?.gain.setTargetAtTime(
        Math.max(0.0001, prefs.music * (context === "combat" ? 0.92 : 1.0) * duckRatio),
        t,
        rampSec,
      );
      wa.sfxBus?.gain.setTargetAtTime(Math.max(0.0001, prefs.sfx), t, rampSec);
      wa.uiBus?.gain.setTargetAtTime(Math.max(0.0001, prefs.ui), t, rampSec);
      wa.ambientBus?.gain.setTargetAtTime(Math.max(0.0001, prefs.ambient), t, rampSec);
    } catch {
      // ignore AudioParam edge cases
    }
  }

  function syncAllMusicVolumes() {
    applySlotVolume(slots[0]);
    applySlotVolume(slots[1]);
    syncWebAudioGains(0.03);
  }

  function clearSlotFade(slot: MusicSlot) {
    if (slot.fadeTimer !== null) {
      clearInterval(slot.fadeTimer);
      slot.fadeTimer = null;
    }
  }

  function hardStopSlot(slot: MusicSlot) {
    clearSlotFade(slot);
    slot.playing = false;
    slot.fadeFactor = 0;
    slot.trackId = null;
    if (slot.gainNode && wa.ctx) {
      try {
        slot.gainNode.gain.setValueAtTime(0.0001, wa.ctx.currentTime);
      } catch {
        // ignore
      }
    }
    if (slot.el) {
      try {
        slot.el.pause();
        slot.el.volume = 0;
        slot.el.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  function fadeSlot(slot: MusicSlot, targetFactor: number, durationMs: number, stopOnZero: boolean, epoch: number) {
    clearSlotFade(slot);
    if (!slot.el || durationMs <= 20) {
      slot.fadeFactor = targetFactor;
      if (stopOnZero && targetFactor <= 0.001) {
        hardStopSlot(slot);
      } else {
        applySlotVolume(slot);
      }
      return;
    }

    const startFactor = slot.fadeFactor;
    const startAt = nowFn();

    slot.fadeTimer = setInterval(() => {
      if (slot.epoch !== epoch && !stopOnZero) {
        clearSlotFade(slot);
        return;
      }
      const p = Math.min(1, (nowFn() - startAt) / durationMs);
      slot.fadeFactor = clamp01(startFactor + (targetFactor - startFactor) * smoothCurve(p), targetFactor);
      applySlotVolume(slot);

      if (p >= 1) {
        clearSlotFade(slot);
        if (stopOnZero && targetFactor <= 0.001) {
          hardStopSlot(slot);
        }
        emitChange();
      }
    }, 25);
  }

  function getHealthyTracks(ctxName: AudioContextMode | "all"): AudioTrackDef[] {
    const healthy = AUDIO_TRACKS.filter((t) => !failedTracks.has(t.id));
    if (ctxName === "all") return healthy;
    const filtered = healthy.filter((t) => t.contexts.includes(ctxName));
    return filtered.length ? filtered : healthy;
  }

  function pickTrackForContext(ctxName: AudioContextMode, excludeId: TrackId | null): AudioTrackDef | null {
    if (prefs.trackId !== "auto") {
      const preferred = findTrack(prefs.trackId);
      if (preferred && !failedTracks.has(preferred.id)) return preferred;
    }

    const pool = getHealthyTracks(ctxName);
    if (!pool.length) return null;

    if (ctxName === "combat") {
      let prios = pool.filter((t) => t.combatPriority && t.id !== excludeId && t.id !== lastCombatTrackId);
      if (!prios.length) {
        prios = pool.filter((t) => t.combatPriority && t.id !== excludeId);
      }
      if (prios.length) {
        const chosen = prios[Math.floor(randomFn() * prios.length)] ?? prios[0];
        lastCombatTrackId = chosen.id;
        return chosen;
      }
    }

    if (ctxName === "menu" && !excludeId) {
      const coroas = findTrack("coroas");
      if (coroas && !failedTracks.has(coroas.id)) return coroas;
    }

    const cands = pool.filter((t) => t.id !== excludeId);
    const list = cands.length ? cands : pool;
    return list[Math.floor(randomFn() * list.length)] ?? list[0] ?? null;
  }

  function routeSlotThroughWebAudio(slot: MusicSlot) {
    if (!wa.ctx || !wa.musicBus || !slot.el || slot.routedToWebAudio) return;
    if (typeof wa.ctx.createMediaElementSource !== "function") return;
    try {
      const source = wa.ctx.createMediaElementSource(slot.el as unknown as HTMLMediaElement);
      const gain = wa.ctx.createGain();
      gain.gain.value = Math.max(0.0001, slot.fadeFactor || 0.0001);
      source.connect(gain);
      gain.connect(wa.musicBus);
      slot.mediaSource = source;
      slot.gainNode = gain;
      slot.routedToWebAudio = true;
    } catch {
      slot.routedToWebAudio = false;
    }
  }

  function buildNoiseBuffers(ctx: AudioContext) {
    if (typeof ctx.createBuffer !== "function") return;
    const sfxLen = Math.floor(ctx.sampleRate * 1.2);
    const sfxBuf = ctx.createBuffer(1, sfxLen, ctx.sampleRate);
    const sd = sfxBuf.getChannelData(0);
    for (let i = 0; i < sfxLen; i++) {
      sd[i] = randomFn() * 2 - 1;
    }
    wa.noiseBuf = sfxBuf;

    const ambLen = Math.floor(ctx.sampleRate * 5.0);
    const ambBuf = ctx.createBuffer(2, ambLen, ctx.sampleRate);
    const xf = Math.floor(ctx.sampleRate * 0.2);
    for (let ch = 0; ch < 2; ch++) {
      const data = ambBuf.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let s = 0; s < ambLen; s++) {
        const white = randomFn() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[s] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
      for (let k = 0; k < xf; k++) {
        const t = k / xf;
        data[k] = data[k] * t + data[ambLen - xf + k] * (1 - t);
      }
    }
    wa.ambientNoiseBuf = ambBuf;
  }

  function ensureWebAudio(): boolean {
    try {
      if (!wa.ctx) {
        const ctx = makeAudioCtx();
        if (!ctx) return false;
        wa.ctx = ctx;

        wa.limiter = ctx.createDynamicsCompressor();
        wa.limiter.threshold.value = -14;
        wa.limiter.knee.value = 14;
        wa.limiter.ratio.value = 3.5;
        wa.limiter.attack.value = 0.008;
        wa.limiter.release.value = 0.22;
        wa.limiter.connect(ctx.destination);

        wa.masterGain = ctx.createGain();
        wa.masterGain.gain.value = prefs.muted ? 0.0001 : Math.max(0.0001, prefs.master);
        wa.masterGain.connect(wa.limiter);

        wa.musicBus = ctx.createGain();
        wa.musicBus.gain.value = Math.max(0.0001, prefs.music);
        wa.musicBus.connect(wa.masterGain);

        wa.sfxBus = ctx.createGain();
        wa.sfxBus.gain.value = Math.max(0.0001, prefs.sfx);
        wa.sfxBus.connect(wa.masterGain);

        wa.uiBus = ctx.createGain();
        wa.uiBus.gain.value = Math.max(0.0001, prefs.ui);
        wa.uiBus.connect(wa.masterGain);

        wa.ambientBus = ctx.createGain();
        wa.ambientBus.gain.value = Math.max(0.0001, prefs.ambient);
        wa.ambientBus.connect(wa.masterGain);

        buildNoiseBuffers(ctx);
        routeSlotThroughWebAudio(slots[0]);
        routeSlotThroughWebAudio(slots[1]);
      }

      if (wa.ctx.state === "suspended" && typeof wa.ctx.resume === "function") {
        void wa.ctx
          .resume()
          .then(() => {
            if (wa.ctx && wa.ctx.state === "running") {
              unlocked = true;
              if (ambience.active && !wa.ambNodes) {
                startAmbienceNodes();
              }
              emitChange();
            }
          })
          .catch(() => {});
      }

      if (wa.ctx.state === "running") {
        unlocked = true;
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  function kickSilentIosBuffer() {
    if (!wa.ctx || typeof wa.ctx.createBuffer !== "function") return;
    try {
      const buf = wa.ctx.createBuffer(1, 1, 22050);
      const src = wa.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(wa.ctx.destination);
      src.start(0);
    } catch {
      // ignore
    }
  }

  function waTone(
    bus: GainNode | null,
    o: {
      f: number;
      f2?: number;
      type?: OscillatorType;
      dur: number;
      vol: number;
      a?: number;
      t0?: number;
      lp?: number;
      lp2?: number;
      q?: number;
    },
  ) {
    if (!wa.ctx || !bus) return;
    const ctx = wa.ctx;
    const t = ctx.currentTime + (o.t0 ?? 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type ?? "sine";
    osc.frequency.setValueAtTime(Math.max(20, o.f), t);
    if (o.f2) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + o.dur);
    }

    let head: AudioNode = osc;
    if (o.lp) {
      const fl = ctx.createBiquadFilter();
      fl.type = "lowpass";
      fl.frequency.setValueAtTime(o.lp, t);
      if (o.lp2) fl.frequency.exponentialRampToValueAtTime(Math.max(60, o.lp2), t + o.dur);
      fl.Q.value = o.q ?? 0.7;
      osc.connect(fl);
      head = fl;
    }

    head.connect(g);
    g.connect(bus);

    const vol = Math.max(0.0002, o.vol);
    const atk = Math.min(o.dur * 0.4, o.a ?? 0.008);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);

    osc.start(t);
    osc.stop(t + o.dur + 0.05);
  }

  function waNoise(
    bus: GainNode | null,
    o: {
      ft?: BiquadFilterType;
      f?: number;
      f2?: number;
      q?: number;
      dur: number;
      vol: number;
      a?: number;
      rate?: number;
    },
  ) {
    if (!wa.ctx || !bus || !wa.noiseBuf) return;
    const ctx = wa.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = wa.noiseBuf;
    src.playbackRate.value = o.rate ?? 1;

    const fl = ctx.createBiquadFilter();
    fl.type = o.ft ?? "bandpass";
    fl.frequency.setValueAtTime(o.f ?? 1000, t);
    if (o.f2) {
      fl.frequency.exponentialRampToValueAtTime(Math.max(40, o.f2), t + o.dur);
    }
    fl.Q.value = o.q ?? 1.0;

    const g = ctx.createGain();
    const vol = Math.max(0.0002, o.vol);
    const atk = Math.min(o.dur * 0.4, o.a ?? 0.008);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);

    src.connect(fl);
    fl.connect(g);
    g.connect(bus);

    src.start(t, randomFn() * 0.5);
    src.stop(t + o.dur + 0.05);
  }

  function jitter(base: number, spread: number): number {
    return base * (1 + (randomFn() * 2 - 1) * spread);
  }

  function getPeriodWeights(period: AmbiencePeriod) {
    switch (period) {
      case "dawn":
        return { wind: 0.042, foliage: 0.024, hearth: 0.024, birds: 1.0, crickets: 0 };
      case "day":
        return { wind: 0.036, foliage: 0.022, hearth: 0.015, birds: 0.65, crickets: 0 };
      case "dusk":
        return { wind: 0.044, foliage: 0.024, hearth: 0.032, birds: 0, crickets: 0.45 };
      case "midnight":
        return { wind: 0.038, foliage: 0.016, hearth: 0.038, birds: 0, crickets: 0.85 };
      case "night":
      default:
        return { wind: 0.036, foliage: 0.018, hearth: 0.036, birds: 0, crickets: 1.0 };
    }
  }

  function rebuildFactionBed(faction: FactionId) {
    if (!wa.ctx || !wa.ambientBus || !wa.ambNodes) return;
    const ctx = wa.ctx;
    const t = ctx.currentTime;
    const oldBed = wa.ambNodes.bedGain;
    const oldOscs = wa.ambNodes.bedOscs.slice();
    if (oldBed) {
      try {
        oldBed.gain.setTargetAtTime(0.0001, t, 0.35);
      } catch {
        // ignore
      }
      setTimeout(() => {
        oldOscs.forEach((o) => {
          try {
            o.stop();
          } catch {
            // ignore
          }
        });
        try {
          oldBed.disconnect();
        } catch {
          // ignore
        }
      }, 1400);
    }

    const spec = FACTION_BEDS[faction] ?? FACTION_BEDS.human;
    const bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.0001, t);
    bedGain.gain.setTargetAtTime(spec.gain, t, 0.75);

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = spec.lp;
    lp.Q.value = 0.6;
    lp.connect(bedGain);
    bedGain.connect(wa.ambientBus);

    const newOscs: OscillatorNode[] = [];
    spec.notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = spec.type;
      osc.frequency.value = freq;
      osc.detune.value = idx % 2 === 0 ? -3 : 4;
      const subG = ctx.createGain();
      subG.gain.value = 1 / (idx + 1);
      osc.connect(subG);
      subG.connect(lp);
      osc.start(t);
      newOscs.push(osc);
    });

    wa.ambNodes.bedGain = bedGain;
    wa.ambNodes.bedOscs = newOscs;
    wa.ambNodes.bedFaction = faction;
  }

  function updateAmbienceTargets() {
    if (!wa.ctx || !wa.ambNodes) return;
    const t = wa.ctx.currentTime;
    const w = getPeriodWeights(ambience.period);
    const isElf = ambience.faction === "elf";
    try {
      wa.ambNodes.windGain.gain.setTargetAtTime(w.wind, t, 0.7);
      wa.ambNodes.foliageGain.gain.setTargetAtTime(w.foliage * (isElf ? 1.25 : 1), t, 0.7);
      wa.ambNodes.hearthGain.gain.setTargetAtTime(w.hearth, t, 0.7);
    } catch {
      // ignore
    }
    if (wa.ambNodes.bedFaction !== ambience.faction) {
      rebuildFactionBed(ambience.faction);
    }
  }

  function startAmbienceNodes() {
    if (!wa.ctx || !wa.ambientBus || !wa.ambientNoiseBuf || wa.ctx.state !== "running") return;
    if (wa.ambNodes) {
      updateAmbienceTargets();
      return;
    }
    const ctx = wa.ctx;
    const t = ctx.currentTime;
    const w = getPeriodWeights(ambience.period);

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = wa.ambientNoiseBuf;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 260;
    windFilter.Q.value = 0.9;
    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.0001, t);
    windGain.gain.setTargetAtTime(w.wind, t, 0.8);
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.062;
    const windDepth = ctx.createGain();
    windDepth.gain.value = 95;
    windLfo.connect(windDepth);
    windDepth.connect(windFilter.frequency);
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(wa.ambientBus);
    windSrc.start(t);
    windLfo.start(t);

    const foliageSrc = ctx.createBufferSource();
    foliageSrc.buffer = wa.ambientNoiseBuf;
    foliageSrc.loop = true;
    const foliageFilter = ctx.createBiquadFilter();
    foliageFilter.type = "bandpass";
    foliageFilter.frequency.value = 1280;
    foliageFilter.Q.value = 1.4;
    const foliageGain = ctx.createGain();
    foliageGain.gain.setValueAtTime(0.0001, t);
    foliageGain.gain.setTargetAtTime(w.foliage, t, 0.8);
    const foliageLfo = ctx.createOscillator();
    foliageLfo.frequency.value = 0.097;
    const foliageDepth = ctx.createGain();
    foliageDepth.gain.value = 260;
    foliageLfo.connect(foliageDepth);
    foliageDepth.connect(foliageFilter.frequency);
    foliageSrc.connect(foliageFilter);
    foliageFilter.connect(foliageGain);
    foliageGain.connect(wa.ambientBus);
    foliageSrc.start(t, 1.5);
    foliageLfo.start(t);

    const hearthSrc = ctx.createBufferSource();
    hearthSrc.buffer = wa.ambientNoiseBuf;
    hearthSrc.loop = true;
    const hearthFilter = ctx.createBiquadFilter();
    hearthFilter.type = "lowpass";
    hearthFilter.frequency.value = 175;
    const hearthGain = ctx.createGain();
    hearthGain.gain.setValueAtTime(0.0001, t);
    hearthGain.gain.setTargetAtTime(w.hearth, t, 0.8);
    hearthSrc.connect(hearthFilter);
    hearthFilter.connect(hearthGain);
    hearthGain.connect(wa.ambientBus);
    hearthSrc.start(t, 2.8);

    const baseMs = nowFn();
    wa.ambNodes = {
      windSrc,
      windGain,
      windLfo,
      foliageSrc,
      foliageGain,
      foliageLfo,
      hearthSrc,
      hearthGain,
      bedGain: null,
      bedOscs: [],
      bedFaction: null,
      nextCrackleAt: baseMs + 600,
      nextBioAt: baseMs + 1800,
      nextSparkleAt: baseMs + 3500,
    };

    rebuildFactionBed(ambience.faction);

    wa.ambTimer = setInterval(() => {
      if (!wa.ctx || wa.ctx.state !== "running" || !ambience.active || prefs.muted || !wa.ambNodes) return;
      if (prefs.ambient <= 0.001 || prefs.master <= 0.001) return;

      const curMs = nowFn();
      const pw = getPeriodWeights(ambience.period);

      if (curMs >= wa.ambNodes.nextCrackleAt) {
        wa.ambNodes.nextCrackleAt = curMs + 600 + randomFn() * 1400;
        waNoise(wa.ambientBus, {
          ft: "bandpass",
          f: 1800 + randomFn() * 1600,
          q: 2.8,
          dur: 0.02 + randomFn() * 0.02,
          vol: (0.016 + randomFn() * 0.02) * (pw.hearth / 0.036),
          a: 0.002,
        });
      }

      if (curMs >= wa.ambNodes.nextBioAt) {
        if (pw.birds > 0) {
          wa.ambNodes.nextBioAt = curMs + 4200 + randomFn() * 4400;
          const base = 1850 + randomFn() * 900;
          for (let i = 0; i < 2; i++) {
            waTone(wa.ambientBus, {
              f: base + i * 160,
              f2: base + 320,
              dur: 0.085,
              vol: 0.011 * pw.birds,
              a: 0.018,
              t0: i * 0.13,
            });
          }
        } else if (pw.crickets > 0) {
          wa.ambNodes.nextBioAt = curMs + 3000 + randomFn() * 3500;
          const f = 3850 + randomFn() * 380;
          for (let i = 0; i < 3; i++) {
            waTone(wa.ambientBus, {
              f,
              lp: 4500,
              dur: 0.032,
              vol: 0.008 * pw.crickets,
              a: 0.006,
              t0: i * 0.055,
            });
          }
        } else {
          wa.ambNodes.nextBioAt = curMs + 4000;
        }
      }

      if (curMs >= wa.ambNodes.nextSparkleAt) {
        wa.ambNodes.nextSparkleAt = curMs + 5500 + randomFn() * 6000;
        const spec = FACTION_BEDS[ambience.faction];
        if (spec?.sparkle) {
          const notes = [880, 1174.66, 1318.51];
          const nf = notes[Math.floor(randomFn() * notes.length)] ?? 880;
          waTone(wa.ambientBus, { f: nf, dur: 0.85, vol: 0.009, a: 0.08 });
        } else if (spec?.forge) {
          waNoise(wa.ambientBus, { ft: "lowpass", f: 240, f2: 120, dur: 0.6, vol: 0.02, a: 0.16 });
        }
      }
    }, 320);
  }

  function syncStemHook() {
    const exact = `${ambience.faction}:${ambience.period}`;
    const key = wa.stemRegistry[exact]
      ? exact
      : wa.stemRegistry[ambience.faction]
        ? ambience.faction
        : wa.stemRegistry[ambience.period]
          ? ambience.period
          : null;
    ambience.stemKey = key;
    if (!key || !wa.ctx) {
      if (wa.activeStemEl) {
        try {
          wa.activeStemEl.pause();
        } catch {
          // ignore
        }
        wa.activeStemEl = null;
      }
      return;
    }

    const url = wa.stemRegistry[key];
    try {
      if (!wa.activeStemEl) {
        const el = makeAudioEl();
        if (!el) return;
        el.src = url;
        el.loop = true;
        el.crossOrigin = "anonymous";
        if (typeof wa.ctx.createMediaElementSource === "function" && wa.ambientBus) {
          const src = wa.ctx.createMediaElementSource(el as unknown as HTMLMediaElement);
          const g = wa.ctx.createGain();
          g.gain.value = 0.65;
          src.connect(g);
          g.connect(wa.ambientBus);
          wa.activeStemGain = g;
        }
        wa.activeStemEl = el;
      } else if (wa.activeStemEl.src !== url) {
        wa.activeStemEl.src = url;
      }
      if (unlocked && !prefs.muted) {
        void Promise.resolve(wa.activeStemEl.play()).catch(() => {});
      }
    } catch {
      // ignore stem errors
    }
  }

  function synthesizeCue(cue: CueName) {
    const meta = CUE_META[cue];
    const bus = meta.channel === "ui" ? wa.uiBus : wa.sfxBus;
    const p = jitter(1, 0.035);
    const g = jitter(1, 0.08);

    switch (cue) {
      case "hover":
        waNoise(bus, { ft: "bandpass", f: 2400 * p, f2: 3100 * p, q: 1.8, dur: 0.035, vol: 0.055 * g, a: 0.004 });
        waTone(bus, { f: 1180 * p, f2: 960 * p, type: "sine", dur: 0.032, vol: 0.045 * g, a: 0.003 });
        break;
      case "click":
        waTone(bus, { f: 340 * p, f2: 165 * p, type: "triangle", dur: 0.048, vol: 0.14 * g, a: 0.003 });
        waTone(bus, { f: 1380 * p, f2: 880 * p, type: "sine", dur: 0.036, vol: 0.08 * g, a: 0.002 });
        break;
      case "heroSelect":
        waTone(bus, { f: 293.66 * p, type: "triangle", lp: 1500, dur: 0.28, vol: 0.14 * g, a: 0.008 });
        waTone(bus, { f: 440 * p, type: "sine", dur: 0.32, vol: 0.11 * g, a: 0.015, t0: 0.035 });
        waTone(bus, { f: 587.33 * p, type: "sine", dur: 0.36, vol: 0.08 * g, a: 0.02, t0: 0.065 });
        break;
      case "cardDraw":
        waNoise(bus, { ft: "bandpass", f: 1450 * p, f2: 2700 * p, q: 1.4, dur: 0.1, vol: 0.22 * g, a: 0.006 });
        waTone(bus, { f: 350 * p, f2: 540 * p, type: "sine", dur: 0.085, vol: 0.1 * g, a: 0.005 });
        break;
      case "summon":
        waTone(bus, { f: 118 * p, f2: 44 * p, type: "sine", dur: 0.3, vol: 0.42 * g, a: 0.005 });
        waNoise(bus, { ft: "lowpass", f: 460 * p, dur: 0.14, vol: 0.18 * g });
        [146.83, 174.61, 220].forEach((freq, idx) => {
          waTone(bus, { f: freq * p, type: "triangle", lp: 1250, dur: 0.24, vol: 0.095 * g, t0: 0.02 + idx * 0.015 });
        });
        break;
      case "attack":
        waNoise(bus, { ft: "bandpass", f: 3100 * p, f2: 640 * p, q: 1.4, dur: 0.15, vol: 0.34 * g, a: 0.004 });
        waTone(bus, { f: 225 * p, f2: 82 * p, type: "triangle", lp: 880, dur: 0.13, vol: 0.2 * g, t0: 0.035 });
        break;
      case "spell":
        waTone(bus, { f: 410 * p, f2: 1140 * p, type: "sine", dur: 0.38, vol: 0.18 * g, a: 0.025 });
        [659.25, 880, 1318.51].forEach((freq, idx) => {
          waTone(bus, { f: freq * p, type: "sine", dur: 0.28, vol: 0.095 * g, t0: 0.04 + idx * 0.055 });
        });
        break;
      case "elixir":
        waTone(bus, { f: 520 * p, f2: 920 * p, type: "sine", dur: 0.14, vol: 0.11 * g, a: 0.01 });
        waTone(bus, { f: 1975.5 * p, type: "sine", dur: 0.1, vol: 0.18 * g, t0: 0.02 });
        waTone(bus, { f: 2637 * p, type: "sine", dur: 0.28, vol: 0.18 * g, t0: 0.07 });
        break;
      case "power":
        [293.66, 349.23, 440, 587.33].forEach((freq, idx) => {
          waTone(bus, { f: freq * p, type: "triangle", lp: 1550, dur: 0.24, vol: 0.13 * g, t0: idx * 0.07 });
        });
        waTone(bus, { f: 146.83 * p, f2: 73.42 * p, type: "sine", dur: 0.35, vol: 0.22 * g, a: 0.01 });
        break;
      case "turnPass":
        waTone(bus, { f: 1046.5 * p, type: "sine", dur: 0.52, vol: 0.17 * g, a: 0.004 });
        waTone(bus, { f: 1568 * p, type: "sine", dur: 0.34, vol: 0.065 * g, a: 0.004 });
        waNoise(bus, { ft: "bandpass", f: 1300 * p, f2: 700 * p, q: 1.2, dur: 0.09, vol: 0.1 * g });
        break;
      case "timeShift":
        [146.83, 293.66, 440, 587.33].forEach((freq, idx) => {
          waTone(bus, { f: freq * p, type: "sine", dur: 1.35 - idx * 0.18, vol: (0.17 / (idx + 1)) * g, a: 0.006, t0: 0.025 * idx });
        });
        waNoise(bus, { ft: "bandpass", f: 520 * p, f2: 260 * p, dur: 0.32, vol: 0.11 * g });
        break;
      case "victory":
        service.duckMusic(0.28, 1700);
        [293.66, 369.99, 440, 587.33].forEach((freq, idx) => {
          waTone(bus, { f: freq * jitter(1, 0.01), type: "triangle", lp: 1800, dur: 0.3, vol: 0.16 * g, t0: idx * 0.11 });
        });
        [293.66, 440, 587.33, 739.99].forEach((freq) => {
          waTone(bus, { f: freq, type: "sine", dur: 0.85, vol: 0.11 * g, t0: 0.48 });
        });
        break;
      case "defeat":
        service.duckMusic(0.28, 1700);
        [220, 174.61, 146.83, 98].forEach((freq, idx) => {
          waTone(bus, { f: freq * jitter(1, 0.01), type: "triangle", lp: 740, dur: 0.4, vol: 0.2 * g, a: 0.012, t0: idx * 0.21 });
        });
        break;
    }
  }

  function attachSlotEvents(slot: MusicSlot) {
    if (!slot.el || slot.eventsBound) return;
    slot.eventsBound = true;

    slot.el.addEventListener("ended", () => {
      if (getActiveSlot() !== slot || !slot.playing) return;
      const next = pickTrackForContext(context, slot.trackId);
      if (next) {
        playOnStandby(next, { fadeMs: 700, forceRestart: true });
      } else if (slot.el) {
        try {
          slot.el.currentTime = 0;
          void Promise.resolve(slot.el.play()).catch(() => {});
        } catch {
          // ignore
        }
      }
    });

    slot.el.addEventListener("error", () => {
      if (!slot.trackId) return;
      const failedId = slot.trackId;
      failedTracks.add(failedId);
      const wasActive = getActiveSlot() === slot;
      hardStopSlot(slot);
      if (wasActive && currentTrackId === failedId) {
        currentTrackId = null;
        const fallback = pickTrackForContext(context, failedId);
        if (fallback) {
          playOnStandby(fallback, { fadeMs: 400 });
          return;
        }
      }
      emitChange();
    });
  }

  function playOnStandby(track: AudioTrackDef, opts: { fadeMs?: number; forceRestart?: boolean } = {}): boolean {
    const fadeMs = typeof opts.fadeMs === "number" ? opts.fadeMs : 800;
    const cur = getActiveSlot();
    if (cur.playing && cur.trackId === track.id && !opts.forceRestart) {
      currentTrackId = track.id;
      fadeSlot(cur, 1, Math.min(350, fadeMs), false, transitionEpoch);
      emitChange();
      return true;
    }

    transitionEpoch += 1;
    const epoch = transitionEpoch;
    currentTrackId = track.id;

    const incoming = getStandbySlot();
    const outgoing = getActiveSlot();

    hardStopSlot(incoming);
    attachSlotEvents(incoming);

    if (!incoming.el) {
      pendingPlay = { trackId: track.id, fadeMs };
      emitChange();
      return false;
    }

    activeSlotIdx = activeSlotIdx === 0 ? 1 : 0;
    incoming.trackId = track.id;
    incoming.epoch = epoch;
    incoming.fadeFactor = 0;
    incoming.playing = false;

    try {
      incoming.el.src = track.src;
      incoming.el.loop = getHealthyTracks("all").length <= 1 || prefs.trackId !== "auto";
      incoming.el.volume = 0;
      incoming.el.load?.();
    } catch {
      failedTracks.add(track.id);
      emitChange();
      return false;
    }

    if (outgoing.playing) {
      fadeSlot(outgoing, 0, fadeMs, true, epoch);
    } else {
      hardStopSlot(outgoing);
    }

    if (prefs.muted) {
      pendingPlay = { trackId: track.id, fadeMs };
      emitChange();
      return true;
    }

    try {
      const p = incoming.el.play();
      if (p && typeof (p as Promise<void>).then === "function") {
        (p as Promise<void>)
          .then(() => {
            if (incoming.epoch !== epoch || epoch !== transitionEpoch || getActiveSlot() !== incoming || prefs.muted) {
              try {
                incoming.el?.pause();
                if (incoming.el) incoming.el.volume = 0;
              } catch {
                // ignore
              }
              return;
            }
            unlocked = true;
            pendingPlay = null;
            incoming.playing = true;
            fadeSlot(incoming, 1, fadeMs, false, epoch);
            emitChange();
          })
          .catch(() => {
            if (incoming.epoch !== epoch || epoch !== transitionEpoch) return;
            pendingPlay = { trackId: track.id, fadeMs };
            incoming.playing = false;
            emitChange();
          });
      } else {
        incoming.playing = true;
        fadeSlot(incoming, 1, fadeMs, false, epoch);
        emitChange();
      }
      return true;
    } catch {
      pendingPlay = { trackId: track.id, fadeMs };
      emitChange();
      return false;
    }
  }

  let globalEventsBound = false;
  let cleanupGlobalEvents: (() => void) | null = null;

  function bindBrowserEvents() {
    if (!shouldBindGlobal || globalEventsBound || typeof document === "undefined") return;
    globalEventsBound = true;

    const onGesture = () => {
      service.unlock();
      if (unlocked) {
        document.removeEventListener("pointerdown", onGesture, true);
        document.removeEventListener("touchstart", onGesture, true);
        document.removeEventListener("touchend", onGesture, true);
        document.removeEventListener("click", onGesture, true);
        document.removeEventListener("keydown", onGesture, true);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        const active = getActiveSlot();
        if (active.playing && active.el) {
          pausedByVisibility = true;
          try {
            active.el.pause();
          } catch {
            // ignore
          }
        }
        if (wa.ctx && wa.ctx.state === "running" && typeof wa.ctx.suspend === "function") {
          void wa.ctx.suspend().catch(() => {});
        }
      } else {
        if (wa.ctx && wa.ctx.state === "suspended" && typeof wa.ctx.resume === "function") {
          void wa.ctx.resume().catch(() => {});
        }
        if (pausedByVisibility && !prefs.muted) {
          pausedByVisibility = false;
          const active = getActiveSlot();
          if (active.el && active.trackId && active.el.paused) {
            void Promise.resolve(active.el.play())
              .then(() => {
                active.playing = true;
                applySlotVolume(active);
                emitChange();
              })
              .catch(() => {});
          }
        }
      }
    };

    document.addEventListener("pointerdown", onGesture, { capture: true, passive: true });
    document.addEventListener("touchstart", onGesture, { capture: true, passive: true });
    document.addEventListener("touchend", onGesture, { capture: true, passive: true });
    document.addEventListener("click", onGesture, { capture: true, passive: true });
    document.addEventListener("keydown", onGesture, { capture: true, passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    cleanupGlobalEvents = () => {
      document.removeEventListener("pointerdown", onGesture, true);
      document.removeEventListener("touchstart", onGesture, true);
      document.removeEventListener("touchend", onGesture, true);
      document.removeEventListener("click", onGesture, true);
      document.removeEventListener("keydown", onGesture, true);
      document.removeEventListener("visibilitychange", onVisibility);
      globalEventsBound = false;
    };
  }

  const service = {
    TRACKS: AUDIO_TRACKS,

    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    getSnapshot(): AudioSnapshot {
      return cachedSnapshot;
    },

    getPrefs(): AudioPrefs {
      return { ...prefs };
    },

    unlock(): boolean {
      const waReady = ensureWebAudio();
      if (waReady) {
        kickSilentIosBuffer();
      }
      unlocked = waReady || unlocked;

      if (ambience.active && waReady) {
        startAmbienceNodes();
        syncStemHook();
      }

      if (pendingPlay && !prefs.muted) {
        const pending = pendingPlay;
        pendingPlay = null;
        this.playTrack(pending.trackId, { fadeMs: pending.fadeMs });
      }
      emitChange();
      return unlocked;
    },

    setVolume(channel: AudioChannel, value: number): AudioPrefs {
      if (!Number.isFinite(value)) return { ...prefs };
      prefs = { ...prefs, [channel]: clamp01(value, prefs[channel]) };
      savePrefs(prefs);
      syncAllMusicVolumes();
      emitChange();
      return { ...prefs };
    },

    applyRemotePrefs(raw: Partial<AudioPrefs> | null | undefined): AudioPrefs {
      if (!raw || typeof raw !== "object") return { ...prefs };
      prefs = {
        master: clamp01(raw.master, prefs.master),
        music: clamp01(raw.music, prefs.music),
        sfx: clamp01(raw.sfx, prefs.sfx),
        ambient: clamp01(raw.ambient, prefs.ambient),
        ui: clamp01(raw.ui, prefs.ui),
        muted: typeof raw.muted === "boolean" ? raw.muted : prefs.muted,
        trackId:
          raw.trackId === "auto" || (typeof raw.trackId === "string" && isValidTrackId(raw.trackId))
            ? raw.trackId
            : prefs.trackId,
      };
      savePrefs(prefs);
      syncAllMusicVolumes();
      emitChange();
      return { ...prefs };
    },

    setTrackPreference(trackId: TrackPreference): AudioPrefs {
      if (trackId !== "auto" && !isValidTrackId(trackId)) return { ...prefs };
      prefs = { ...prefs, trackId };
      savePrefs(prefs);
      if (trackId !== "auto") {
        this.crossfadeTo(trackId, 750);
      } else {
        const next = pickTrackForContext(context, currentTrackId);
        if (next) this.crossfadeTo(next.id, 750);
      }
      emitChange();
      return { ...prefs };
    },

    setMuted(muted: boolean): boolean {
      if (prefs.muted === muted) return prefs.muted;
      return this.toggleMute();
    },

    toggleMute(): boolean {
      prefs = { ...prefs, muted: !prefs.muted };
      savePrefs(prefs);
      syncAllMusicVolumes();

      if (prefs.muted) {
        if (wa.activeStemEl) {
          try {
            wa.activeStemEl.pause();
          } catch {
            // ignore
          }
        }
        const active = getActiveSlot();
        if (active.el && !active.el.paused) {
          try {
            active.el.pause();
          } catch {
            // ignore
          }
        }
      } else {
        this.unlock();
        const active = getActiveSlot();
        if (active.el && active.trackId && active.el.paused) {
          void Promise.resolve(active.el.play())
            .then(() => {
              active.playing = true;
              applySlotVolume(active);
              emitChange();
            })
            .catch(() => {});
        } else if (pendingPlay) {
          const pending = pendingPlay;
          pendingPlay = null;
          this.playTrack(pending.trackId, { fadeMs: pending.fadeMs });
        }
      }

      emitChange();
      return prefs.muted;
    },

    resetDefaults(): AudioPrefs {
      const wasMuted = prefs.muted;
      prefs = { ...DEFAULT_AUDIO_PREFS };
      savePrefs(prefs);
      syncAllMusicVolumes();

      if (wasMuted) {
        this.unlock();
        const active = getActiveSlot();
        if (active.el && active.trackId && active.el.paused) {
          void Promise.resolve(active.el.play())
            .then(() => {
              active.playing = true;
              applySlotVolume(active);
              emitChange();
            })
            .catch(() => {});
        }
      }
      if (pendingPlay) {
        const pending = pendingPlay;
        pendingPlay = null;
        this.playTrack(pending.trackId, { fadeMs: pending.fadeMs });
      }
      emitChange();
      return { ...prefs };
    },

    playTrack(trackId?: TrackId | null, opts: { fadeMs?: number; forceRestart?: boolean } = {}): boolean {
      const track = trackId ? findTrack(trackId) : pickTrackForContext(context, null);
      if (!track) return false;
      return playOnStandby(track, opts);
    },

    crossfadeTo(trackId: TrackId, fadeMs = 850): boolean {
      const track = findTrack(trackId);
      if (!track) return false;
      return playOnStandby(track, { fadeMs });
    },

    stopMusic(fadeMs = 300): void {
      pendingPlay = null;
      transitionEpoch += 1;
      const epoch = transitionEpoch;
      slots.forEach((slot) => {
        if (slot.playing) {
          fadeSlot(slot, 0, fadeMs, true, epoch);
        } else {
          hardStopSlot(slot);
        }
      });
      currentTrackId = null;
      emitChange();
    },

    setContext(mode: AudioContextMode): AudioContextMode {
      const changed = context !== mode;
      context = mode;
      syncAllMusicVolumes();

      if (changed) {
        const curTrack = findTrack(currentTrackId);
        const shouldSwitch =
          prefs.trackId === "auto" &&
          (!curTrack ||
            (mode === "combat" && !curTrack.combatPriority) ||
            (mode === "menu" && !curTrack.contexts.includes("menu")));
        if (shouldSwitch) {
          const next = pickTrackForContext(mode, currentTrackId);
          if (next) this.crossfadeTo(next.id, 900);
        } else if (!curTrack) {
          const next = pickTrackForContext(mode, null);
          if (next) this.playTrack(next.id, { fadeMs: 900 });
        }
      }

      emitChange();
      return context;
    },

    duckMusic(ratio = 0.45, durationMs = 700): void {
      const targetRatio = Math.max(0.05, Math.min(1, ratio));
      const holdMs = Math.max(80, durationMs);

      if (duckTimer) clearInterval(duckTimer);
      if (duckRestoreTimer) clearTimeout(duckRestoreTimer);

      const startRatio = duckRatio;
      const minTarget = Math.min(startRatio, targetRatio);
      const attackMs = 80;
      const startAt = nowFn();

      duckTimer = setInterval(() => {
        const p = Math.min(1, (nowFn() - startAt) / attackMs);
        duckRatio = startRatio + (minTarget - startRatio) * smoothCurve(p);
        syncAllMusicVolumes();
        if (p >= 1 && duckTimer) {
          clearInterval(duckTimer);
          duckTimer = null;
          emitChange();
        }
      }, 20);

      duckRestoreTimer = setTimeout(() => {
        const releaseStart = duckRatio;
        const releaseMs = 300;
        const relAt = nowFn();
        if (duckTimer) clearInterval(duckTimer);
        duckTimer = setInterval(() => {
          const p = Math.min(1, (nowFn() - relAt) / releaseMs);
          duckRatio = releaseStart + (1 - releaseStart) * smoothCurve(p);
          syncAllMusicVolumes();
          if (p >= 1 && duckTimer) {
            duckRatio = 1;
            clearInterval(duckTimer);
            duckTimer = null;
            syncAllMusicVolumes();
            emitChange();
          }
        }, 20);
      }, holdMs);
    },

    setAmbience(period: AmbiencePeriod, faction: FactionId): AmbienceState {
      ambience.period = period;
      ambience.faction = faction;
      ambience.active = true;
      if (ensureWebAudio()) {
        startAmbienceNodes();
        syncStemHook();
      }
      emitChange();
      return { ...ambience };
    },

    registerAmbienceStem(key: string, url: string): void {
      if (!key || !url) return;
      wa.stemRegistry[key] = url;
      if (ambience.active) {
        syncStemHook();
        emitChange();
      }
    },

    playAttackSfx(sfxId: string, intensity: 1 | 2 | 3 = 2): boolean {
      if (prefs.muted || prefs.master <= 0.001 || prefs.sfx <= 0.001) return false;
      const key = "attack" as CueName;
      const cur = nowFn();
      if (cur - (lastCueTime[key] ?? -Infinity) < 70) return false;
      const ready = ensureWebAudio();
      if (!ready || !wa.ctx || wa.ctx.state !== "running") return false;
      lastCueTime[key] = cur;
      const gain = 0.06 + intensity * 0.025;
      try {
        switch (sfxId) {
          case "solar-lance":
            waTone(wa.sfxBus, { f: 680, f2: 260, type: "triangle", dur: 0.22, vol: gain, a: 0.006 });
            waNoise(wa.sfxBus, { ft: "highpass", f: 1800, dur: 0.14, vol: gain * 0.65 });
            break;
          case "shield-thud":
          case "hammer":
            waTone(wa.sfxBus, { f: 135, f2: 48, type: "triangle", dur: 0.2, vol: gain * 1.25, a: 0.004 });
            waNoise(wa.sfxBus, { ft: "lowpass", f: 420, dur: 0.12, vol: gain * 0.8 });
            break;
          case "lightning":
            waNoise(wa.sfxBus, { ft: "bandpass", f: 2200, f2: 680, q: 1.4, dur: 0.18, vol: gain * 1.1 });
            waTone(wa.sfxBus, { f: 920, f2: 180, type: "sawtooth", dur: 0.14, vol: gain * 0.55, lp: 1800 });
            break;
          case "arrow":
          case "volley":
          case "ballista":
            waNoise(wa.sfxBus, { ft: "bandpass", f: 2600, f2: 900, q: 2.0, dur: sfxId === "volley" ? 0.26 : 0.11, vol: gain * 0.85 });
            if (sfxId === "ballista") waTone(wa.sfxBus, { f: 160, f2: 62, type: "square", dur: 0.16, vol: gain * 0.65, lp: 520 });
            break;
          case "veil-cut":
            waTone(wa.sfxBus, { f: 420, f2: 140, type: "sine", dur: 0.24, vol: gain * 0.9 });
            waNoise(wa.sfxBus, { ft: "bandpass", f: 1400, f2: 400, q: 2.5, dur: 0.16, vol: gain * 0.6 });
            break;
          case "elixir-splash":
            waTone(wa.sfxBus, { f: 520, f2: 880, type: "sine", dur: 0.18, vol: gain * 0.75 });
            break;
          default:
            synthesizeCue("attack");
        }
        return true;
      } catch {
        return false;
      }
    },

    playSpecialSfx(sfxId: string, intensity: 1 | 2 | 3 = 2): boolean {
      if (prefs.muted || prefs.master <= 0.001 || prefs.sfx <= 0.001) return false;
      const key = "spell" as CueName;
      const cur = nowFn();
      if (cur - (lastCueTime[key] ?? -Infinity) < 95) return false;
      const ready = ensureWebAudio();
      if (!ready || !wa.ctx || wa.ctx.state !== "running") return false;
      lastCueTime[key] = cur;
      const gain = 0.055 + intensity * 0.022;
      try {
        switch (sfxId) {
          case "astrolabe-chime":
          case "solar-heal":
            waTone(wa.sfxBus, { f: 523.25, type: "sine", dur: 0.36, vol: gain * 0.9, a: 0.015 });
            waTone(wa.sfxBus, { f: 659.25, type: "sine", dur: 0.34, vol: gain * 0.65, a: 0.02, t0: 0.05 });
            waTone(wa.sfxBus, { f: 783.99, type: "triangle", dur: 0.42, vol: gain * 0.5, a: 0.02, t0: 0.1 });
            break;
          case "forge-clang":
          case "aegis-lock":
            waTone(wa.sfxBus, { f: 340, f2: 290, type: "square", dur: 0.22, vol: gain * 0.55, lp: 1200 });
            waNoise(wa.sfxBus, { ft: "highpass", f: 2400, dur: 0.12, vol: gain * 0.5 });
            break;
          case "war-drum":
          case "earth-quake":
            waTone(wa.sfxBus, { f: sfxId === "earth-quake" ? 95 : 120, f2: 38, type: "triangle", dur: 0.35, vol: gain * 1.25, a: 0.008 });
            waNoise(wa.sfxBus, { ft: "lowpass", f: 280, dur: 0.3, vol: gain * 0.85 });
            break;
          case "eclipse-toll":
            waTone(wa.sfxBus, { f: 196, f2: 146.83, type: "sine", dur: 0.52, vol: gain * 0.95, a: 0.02 });
            waTone(wa.sfxBus, { f: 392, type: "triangle", dur: 0.36, vol: gain * 0.4, a: 0.03 });
            break;
          case "execution-snap":
            waNoise(wa.sfxBus, { ft: "highpass", f: 1900, dur: 0.09, vol: gain * 1.0 });
            waTone(wa.sfxBus, { f: 280, f2: 80, type: "sawtooth", dur: 0.18, vol: gain * 0.7, lp: 900 });
            break;
          default:
            synthesizeCue("spell");
        }
        return true;
      } catch {
        return false;
      }
    },

    playCue(cue: CueName): boolean {
      const meta = CUE_META[cue];
      if (!meta) return false;
      if (prefs.muted || prefs.master <= 0.001) return false;
      const busLevel = meta.channel === "ui" ? prefs.ui : prefs.sfx;
      if (busLevel <= 0.001) return false;

      const cur = nowFn();
      const prev = lastCueTime[cue] ?? -Infinity;
      if (cur - prev < meta.minGapMs) return false;

      const ready = ensureWebAudio();
      if (!ready || !wa.ctx || wa.ctx.state !== "running") return false;

      lastCueTime[cue] = cur;
      try {
        synthesizeCue(cue);
        return true;
      } catch {
        return false;
      }
    },

    destroy(): void {
      cleanupGlobalEvents?.();
      if (duckTimer) clearInterval(duckTimer);
      if (duckRestoreTimer) clearTimeout(duckRestoreTimer);
      hardStopSlot(slots[0]);
      hardStopSlot(slots[1]);
      if (wa.ambTimer) clearInterval(wa.ambTimer);
      if (wa.ambNodes) {
        try {
          wa.ambNodes.windSrc.stop();
          wa.ambNodes.foliageSrc.stop();
          wa.ambNodes.hearthSrc.stop();
          wa.ambNodes.windLfo.stop();
          wa.ambNodes.foliageLfo.stop();
          wa.ambNodes.bedOscs.forEach((o) => o.stop());
        } catch {
          // ignore
        }
        wa.ambNodes = null;
      }
    },
  };

  bindBrowserEvents();
  return service;
}

export const audioService = createAudioService();
export type AudioService = ReturnType<typeof createAudioService>;
