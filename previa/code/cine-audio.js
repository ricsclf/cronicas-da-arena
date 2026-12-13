/*!
 * Guerra das Cinco Coroas — CineAudioSys
 * Motor de áudio comercial para lobby 2.5D e transições de combate.
 * - 2 canais <audio> dedicados para crossfade real sem sobreposição indevida
 * - Mixagem em 5 barramentos (master, music, sfx, ambient, ui) persistida em localStorage["g5c_audio_prefs"]
 * - Paisagem sonora procedural em WebAudio (vento, folhagem, braseiros, pássaros/grilos, cama racial) + hooks para stems
 * - 13 cues de feedback audiovisual com variação sutil de pitch/ganho e proteção anti-spam
 */
(function (root) {
  "use strict";

  var STORAGE_KEY = "g5c_audio_prefs";
  var ASSETS_BASE = "../../assets/";

  var DEFAULT_PREFS = {
    master: 0.80,
    music: 0.25,
    sfx: 0.60,
    ambient: 0.35,
    ui: 0.40,
    muted: false
  };

  var TRACKS = [
    {
      id: "coroas",
      src: ASSETS_BASE + "trilha-cinco-coroas.mp3",
      name: "Guerra das Cinco Coroas",
      contexts: ["menu", "combat"],
      combatPriority: false
    },
    {
      id: "alvorada",
      src: ASSETS_BASE + "trilha-coroas-alvorada.mp3",
      name: "Crônicas da Alvorada",
      contexts: ["menu", "combat"],
      combatPriority: false
    },
    {
      id: "duelo",
      src: ASSETS_BASE + "trilha-duelo-tatico.mp3",
      name: "Marcha do Pátio",
      contexts: ["combat"],
      combatPriority: true
    },
    {
      id: "furia",
      src: ASSETS_BASE + "trilha-furia-tita.mp3",
      name: "Fúria das Coroas",
      contexts: ["combat"],
      combatPriority: true
    }
  ];

  var TRACK_ALIASES = {
    saga: "alvorada",
    colosso: "furia"
  };

  var CUE_META = {
    hover:      { channel: "ui",  gapMs: 70 },
    click:      { channel: "ui",  gapMs: 55 },
    heroSelect: { channel: "ui",  gapMs: 140 },
    cardDraw:   { channel: "sfx", gapMs: 100 },
    summon:     { channel: "sfx", gapMs: 110 },
    attack:     { channel: "sfx", gapMs: 90 },
    spell:      { channel: "sfx", gapMs: 120 },
    elixir:     { channel: "sfx", gapMs: 110 },
    power:      { channel: "sfx", gapMs: 150 },
    turnPass:   { channel: "sfx", gapMs: 160 },
    timeShift:  { channel: "sfx", gapMs: 280 },
    victory:    { channel: "sfx", gapMs: 450 },
    defeat:     { channel: "sfx", gapMs: 450 }
  };

  var VALID_PERIODS = ["dawn", "day", "dusk", "night", "midnight"];
  var VALID_FACTIONS = ["human", "elf", "vampire", "werewolf", "dwarf"];

  var FACTION_BEDS = {
    human:    { notes: [146.83, 220.00], type: "triangle", lp: 620, gain: 0.024, sparkle: false },
    elf:      { notes: [293.66, 440.00, 659.25], type: "sine", lp: 1250, gain: 0.018, sparkle: true },
    vampire:  { notes: [73.42, 110.00, 174.61], type: "sawtooth", lp: 410, gain: 0.020, sparkle: false },
    werewolf: { notes: [73.42, 110.00], type: "triangle", lp: 340, gain: 0.026, howl: true },
    dwarf:    { notes: [65.41, 98.00, 130.81], type: "triangle", lp: 380, gain: 0.026, forge: true }
  };

  function clamp01(v) {
    var n = Number(v);
    if (!isFinite(n)) return 0;
    return Math.max(0, Math.min(1, n));
  }

  function clonePrefs(p) {
    return {
      master: p.master,
      music: p.music,
      sfx: p.sfx,
      ambient: p.ambient,
      ui: p.ui,
      muted: !!p.muted
    };
  }

  function loadPrefs() {
    var out = clonePrefs(DEFAULT_PREFS);
    try {
      if (typeof localStorage === "undefined") return out;
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(out));
        return out;
      }
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        if (parsed.master != null && isFinite(Number(parsed.master))) out.master = clamp01(parsed.master);
        if (parsed.music != null && isFinite(Number(parsed.music))) out.music = clamp01(parsed.music);
        if (parsed.sfx != null && isFinite(Number(parsed.sfx))) out.sfx = clamp01(parsed.sfx);
        if (parsed.ambient != null && isFinite(Number(parsed.ambient))) out.ambient = clamp01(parsed.ambient);
        if (parsed.ui != null && isFinite(Number(parsed.ui))) out.ui = clamp01(parsed.ui);
        if (typeof parsed.muted === "boolean") out.muted = parsed.muted;
      }
    } catch (e) {}
    return out;
  }

  function savePrefs(p) {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(clonePrefs(p)));
      }
    } catch (e) {}
  }

  function jitter(base, pct) {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  function smoothCurve(p) {
    return 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, p)));
  }

  // ---- Estado interno ----
  var state = {
    prefs: loadPrefs(),
    unlocked: false,
    context: "menu", // "menu" | "combat"
    currentTrackId: null,
    pendingPlay: null,
    lastCombatTrackId: null,
    failedTracks: {},
    duckRatio: 1.0,
    duckTimer: null,
    duckRestoreTimer: null,
    transitionEpoch: 0,
    ambience: {
      period: "night",
      faction: "human",
      active: false,
      stemKey: null
    },
    lastCueTime: {}
  };

  // ---- Pool de 2 canais <audio> ----
  var channels = [
    createAudioSlot("A"),
    createAudioSlot("B")
  ];
  var activeSlotIdx = 0;

  function createAudioSlot(label) {
    var el = null;
    try {
      if (typeof Audio !== "undefined") {
        el = new Audio();
        el.preload = "auto";
        el.loop = false;
      }
    } catch (e) {
      el = null;
    }
    return {
      label: label,
      el: el,
      trackId: null,
      epoch: 0,
      fadeTimer: null,
      fadeFactor: 0, // 0..1 dentro do canal (multiplicado pelo volume efetivo da música)
      playing: false
    };
  }

  function getActiveSlot() {
    return channels[activeSlotIdx];
  }

  function getStandbySlot() {
    return channels[activeSlotIdx === 0 ? 1 : 0];
  }

  function clearSlotFade(slot) {
    if (slot.fadeTimer) {
      clearInterval(slot.fadeTimer);
      slot.fadeTimer = null;
    }
  }

  function getContextGain() {
    return state.context === "combat" ? 1.0 : 0.90;
  }

  function getTargetMusicVolume() {
    if (state.prefs.muted) return 0;
    return clamp01(state.prefs.master * state.prefs.music * getContextGain() * state.duckRatio);
  }

  function applySlotVolume(slot) {
    if (!slot || !slot.el) return;
    var vol = clamp01(getTargetMusicVolume() * slot.fadeFactor);
    try {
      slot.el.volume = vol;
    } catch (e) {}
  }

  function syncAllMusicVolumes() {
    applySlotVolume(channels[0]);
    applySlotVolume(channels[1]);
  }

  function hardStopSlot(slot) {
    clearSlotFade(slot);
    slot.fadeFactor = 0;
    slot.playing = false;
    slot.trackId = null;
    if (slot.el) {
      try {
        slot.el.pause();
        slot.el.currentTime = 0;
        slot.el.volume = 0;
      } catch (e) {}
    }
  }

  function fadeSlot(slot, targetFactor, durationMs, stopOnZero, epoch, onDone) {
    clearSlotFade(slot);
    if (!slot.el || durationMs <= 0) {
      slot.fadeFactor = clamp01(targetFactor);
      applySlotVolume(slot);
      if (stopOnZero && slot.fadeFactor <= 0.001) {
        hardStopSlot(slot);
      }
      if (onDone) onDone();
      return;
    }

    var startFactor = slot.fadeFactor;
    var startTime = typeof performance !== "undefined" ? performance.now() : Date.now();
    slot.fadeTimer = setInterval(function () {
      if (epoch != null && epoch !== state.transitionEpoch) {
        clearSlotFade(slot);
        return;
      }
      var now = typeof performance !== "undefined" ? performance.now() : Date.now();
      var p = Math.min(1, (now - startTime) / durationMs);
      var eased = smoothCurve(p);
      slot.fadeFactor = clamp01(startFactor + (targetFactor - startFactor) * eased);
      applySlotVolume(slot);

      if (p >= 1) {
        clearSlotFade(slot);
        if (stopOnZero && targetFactor <= 0.001) {
          hardStopSlot(slot);
        }
        if (onDone) onDone();
      }
    }, 25);
  }

  function findTrack(trackId) {
    if (!trackId) return null;
    var resolved = TRACK_ALIASES[trackId] || trackId;
    for (var i = 0; i < TRACKS.length; i++) {
      if (TRACKS[i].id === resolved) return TRACKS[i];
    }
    return null;
  }

  function getHealthyTracks(ctxName) {
    var healthy = TRACKS.filter(function (t) {
      return !state.failedTracks[t.id];
    });
    if (!ctxName || ctxName === "all") return healthy;
    var byCtx = healthy.filter(function (t) {
      return t.contexts.indexOf(ctxName) !== -1;
    });
    return byCtx.length ? byCtx : healthy;
  }

  function pickTrackForContext(ctxName, excludeId) {
    var pool = getHealthyTracks(ctxName);
    if (!pool.length) return null;

    if (ctxName === "combat") {
      var prios = pool.filter(function (t) {
        return t.combatPriority && t.id !== excludeId && t.id !== state.lastCombatTrackId;
      });
      if (!prios.length) {
        prios = pool.filter(function (t) { return t.combatPriority && t.id !== excludeId; });
      }
      if (prios.length) {
        var chosen = prios[Math.floor(Math.random() * prios.length)];
        state.lastCombatTrackId = chosen.id;
        return chosen;
      }
    }

    var filtered = pool.filter(function (t) { return t.id !== excludeId; });
    var cands = filtered.length ? filtered : pool;
    if (ctxName === "menu" && !excludeId) {
      var coroas = findTrack("coroas");
      if (coroas && !state.failedTracks[coroas.id]) return coroas;
    }
    return cands[Math.floor(Math.random() * cands.length)];
  }

  function attachSlotEvents(slot) {
    if (!slot.el || slot._eventsBound) return;
    slot._eventsBound = true;

    slot.el.addEventListener("ended", function () {
      if (getActiveSlot() !== slot || !slot.playing) return;
      var next = pickTrackForContext(state.context, slot.trackId);
      if (next) {
        playOnStandby(next, { fadeMs: 700, forceRestart: true });
      } else {
        // Única faixa saudável: loop contínuo suave
        try {
          slot.el.currentTime = 0;
          slot.el.play().catch(function () {});
        } catch (e) {}
      }
    });

    slot.el.addEventListener("error", function () {
      if (!slot.trackId) return;
      var failedId = slot.trackId;
      state.failedTracks[failedId] = true;
      var wasActive = getActiveSlot() === slot;
      hardStopSlot(slot);
      if (wasActive && state.currentTrackId === failedId) {
        state.currentTrackId = null;
        var fallback = pickTrackForContext(state.context, failedId);
        if (fallback) {
          playOnStandby(fallback, { fadeMs: 400 });
        }
      }
    });
  }

  function playOnStandby(track, opts) {
    opts = opts || {};
    if (!track) return false;
    var fadeMs = typeof opts.fadeMs === "number" ? opts.fadeMs : 800;

    var cur = getActiveSlot();
    if (cur.playing && cur.trackId === track.id && !opts.forceRestart) {
      state.currentTrackId = track.id;
      fadeSlot(cur, 1, Math.min(350, fadeMs), false, state.transitionEpoch);
      return true;
    }

    state.transitionEpoch += 1;
    var epoch = state.transitionEpoch;
    state.currentTrackId = track.id;

    // Se áudio ainda não foi desbloqueado ou navegador bloqueou antes de gesto, armazena pendente
    var incoming = getStandbySlot();
    var outgoing = getActiveSlot();

    // Garante estritamente que nenhum terceiro canal fique preso tocando
    hardStopSlot(incoming);
    attachSlotEvents(incoming);

    if (!incoming.el) {
      return false;
    }

    activeSlotIdx = activeSlotIdx === 0 ? 1 : 0;
    incoming.trackId = track.id;
    incoming.epoch = epoch;
    incoming.fadeFactor = 0;
    incoming.playing = false;

    try {
      incoming.el.src = track.src;
      incoming.el.loop = getHealthyTracks("all").length <= 1;
      incoming.el.volume = 0;
      incoming.el.load();
    } catch (e) {
      state.failedTracks[track.id] = true;
      return false;
    }

    if (outgoing.playing) {
      fadeSlot(outgoing, 0, fadeMs, true, epoch);
    } else {
      hardStopSlot(outgoing);
    }

    if (state.prefs.muted) {
      // Preserva seleção da trilha sem tocar até desmutar
      state.pendingPlay = { trackId: track.id, opts: opts };
      return true;
    }

    try {
      var p = incoming.el.play();
      if (p && typeof p.then === "function") {
        p.then(function () {
          if (incoming.epoch !== epoch) return;
          if (epoch !== state.transitionEpoch || getActiveSlot() !== incoming || state.prefs.muted) {
            try { incoming.el.pause(); incoming.el.volume = 0; } catch (e) {}
            return;
          }
          state.unlocked = true;
          state.pendingPlay = null;
          incoming.playing = true;
          fadeSlot(incoming, 1, fadeMs, false, epoch);
        }).catch(function (err) {
          if (incoming.epoch !== epoch || epoch !== state.transitionEpoch) return;
          if (err && err.name === "NotAllowedError") {
            state.pendingPlay = { trackId: track.id, opts: opts };
          }
          incoming.playing = false;
        });
      } else {
        incoming.playing = true;
        fadeSlot(incoming, 1, fadeMs, false, epoch);
      }
      return true;
    } catch (e) {
      state.pendingPlay = { trackId: track.id, opts: opts };
      return false;
    }
  }

  // ---- Motor WebAudio (SFX + UI + Paisagem Sonora + Hooks para Stems) ----
  var wa = {
    ctx: null,
    limiter: null,
    masterGain: null,
    sfxBus: null,
    uiBus: null,
    ambientBus: null,
    reverb: null,
    reverbSend: null,
    noiseBuf: null,
    ambientNoiseBuf: null,
    ambNodes: null,
    ambTimer: null,
    stemRegistry: {},
    activeStemEl: null,
    activeStemNode: null,
    activeStemGain: null
  };

  function buildNoiseBuffers(ctx) {
    // Buffer curto para SFX (1.5s branco)
    var sfxLen = Math.floor(ctx.sampleRate * 1.5);
    var sfxBuf = ctx.createBuffer(1, sfxLen, ctx.sampleRate);
    var sd = sfxBuf.getChannelData(0);
    for (var i = 0; i < sfxLen; i++) {
      sd[i] = Math.random() * 2 - 1;
    }
    wa.noiseBuf = sfxBuf;

    // Buffer estéreo longo (6s) de ruído rosa suavizado sem clique de loop
    var ambLen = Math.floor(ctx.sampleRate * 6.0);
    var ambBuf = ctx.createBuffer(2, ambLen, ctx.sampleRate);
    var xf = Math.floor(ctx.sampleRate * 0.25);

    for (var ch = 0; ch < 2; ch++) {
      var data = ambBuf.getChannelData(ch);
      var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (var s = 0; s < ambLen; s++) {
        var white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[s] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
      // Crossfade suave nas bordas para loop contínuo perfeito
      for (var k = 0; k < xf; k++) {
        var t = k / xf;
        data[k] = data[k] * t + data[ambLen - xf + k] * (1 - t);
      }
    }
    wa.ambientNoiseBuf = ambBuf;
  }

  function buildCourtyardReverb(ctx) {
    try {
      var irLen = Math.floor(ctx.sampleRate * 1.45);
      var ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (var ch = 0; ch < 2; ch++) {
        var d = ir.getChannelData(ch);
        var prev = 0;
        for (var i = 0; i < irLen; i++) {
          var k = i / irLen;
          var raw = (Math.random() * 2 - 1) * Math.pow(1 - k, 2.9);
          prev = prev * 0.72 + raw * 0.28;
          d[i] = prev * (k < 0.015 ? k / 0.015 : 0.7);
        }
      }
      var conv = ctx.createConvolver();
      conv.buffer = ir;
      var lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1850;
      var send = ctx.createGain();
      send.gain.value = 0.22;
      send.connect(lp);
      lp.connect(conv);
      conv.connect(wa.masterGain);
      wa.reverb = conv;
      wa.reverbSend = send;
    } catch (e) {
      wa.reverb = null;
      wa.reverbSend = null;
    }
  }

  function ensureWebAudio() {
    try {
      if (!wa.ctx) {
        var AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return false;
        var ctx = new AC();
        wa.ctx = ctx;

        wa.limiter = ctx.createDynamicsCompressor();
        wa.limiter.threshold.value = -14;
        wa.limiter.knee.value = 14;
        wa.limiter.ratio.value = 3.5;
        wa.limiter.attack.value = 0.008;
        wa.limiter.release.value = 0.22;
        wa.limiter.connect(ctx.destination);

        wa.masterGain = ctx.createGain();
        wa.masterGain.gain.value = state.prefs.muted ? 0 : state.prefs.master;
        wa.masterGain.connect(wa.limiter);

        wa.sfxBus = ctx.createGain();
        wa.sfxBus.gain.value = state.prefs.sfx;
        wa.sfxBus.connect(wa.masterGain);

        wa.uiBus = ctx.createGain();
        wa.uiBus.gain.value = state.prefs.ui;
        wa.uiBus.connect(wa.masterGain);

        wa.ambientBus = ctx.createGain();
        wa.ambientBus.gain.value = state.prefs.ambient;
        wa.ambientBus.connect(wa.masterGain);

        buildNoiseBuffers(ctx);
        buildCourtyardReverb(ctx);

        if (wa.reverbSend) {
          var sfxRev = ctx.createGain();
          sfxRev.gain.value = 0.35;
          wa.sfxBus.connect(sfxRev);
          sfxRev.connect(wa.reverbSend);
        }
      }

      if (wa.ctx.state === "suspended") {
        var res = wa.ctx.resume();
        if (res && typeof res.then === "function") {
          res.then(function () {
            if (wa.ctx && wa.ctx.state === "running") {
              state.unlocked = true;
              if (state.ambience.active && !wa.ambNodes) {
                startAmbienceNodes();
              }
            }
          }).catch(function () {});
        }
      }

      if (wa.ctx.state === "running" || wa.ctx.state === "interrupted") {
        state.unlocked = true;
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  function syncWebAudioGains(rampSec) {
    if (!wa.ctx) return;
    var t = wa.ctx.currentTime;
    var tau = typeof rampSec === "number" ? rampSec : 0.04;
    try {
      if (wa.masterGain) {
        wa.masterGain.gain.setTargetAtTime(state.prefs.muted ? 0.0001 : Math.max(0.0001, state.prefs.master), t, tau);
      }
      if (wa.sfxBus) {
        wa.sfxBus.gain.setTargetAtTime(Math.max(0.0001, state.prefs.sfx), t, tau);
      }
      if (wa.uiBus) {
        wa.uiBus.gain.setTargetAtTime(Math.max(0.0001, state.prefs.ui), t, tau);
      }
      if (wa.ambientBus) {
        wa.ambientBus.gain.setTargetAtTime(Math.max(0.0001, state.prefs.ambient), t, tau);
      }
    } catch (e) {}
  }

  function connectPan(node, bus, panVal) {
    var ctx = wa.ctx;
    if (ctx.createStereoPanner && panVal) {
      var p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, panVal));
      node.connect(p);
      p.connect(bus);
    } else {
      node.connect(bus);
    }
  }

  function waTone(bus, o) {
    var ctx = wa.ctx;
    var t = ctx.currentTime + (o.t0 || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(Math.max(20, o.f), t);
    if (o.f2) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + o.dur);
    }
    if (o.detune) osc.detune.value = o.detune;

    var head = osc;
    if (o.lp) {
      var fl = ctx.createBiquadFilter();
      fl.type = "lowpass";
      fl.frequency.setValueAtTime(o.lp, t);
      if (o.lp2) fl.frequency.exponentialRampToValueAtTime(Math.max(60, o.lp2), t + o.dur);
      fl.Q.value = o.q || 0.7;
      osc.connect(fl);
      head = fl;
    }

    head.connect(g);
    connectPan(g, bus, o.pan || 0);

    var vol = Math.max(0.0002, o.vol);
    var atk = Math.min(o.dur * 0.4, o.a || 0.008);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);

    osc.start(t);
    osc.stop(t + o.dur + 0.05);
  }

  function waNoise(bus, o) {
    if (!wa.noiseBuf) return;
    var ctx = wa.ctx;
    var t = ctx.currentTime + (o.t0 || 0);
    var src = ctx.createBufferSource();
    src.buffer = wa.noiseBuf;
    src.playbackRate.value = o.rate || 1;

    var fl = ctx.createBiquadFilter();
    fl.type = o.ft || "bandpass";
    fl.frequency.setValueAtTime(o.f || 1000, t);
    if (o.f2) {
      fl.frequency.exponentialRampToValueAtTime(Math.max(40, o.f2), t + o.dur);
    }
    fl.Q.value = o.q || 1.0;

    var g = ctx.createGain();
    var vol = Math.max(0.0002, o.vol);
    var atk = Math.min(o.dur * 0.4, o.a || 0.008);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);

    src.connect(fl);
    fl.connect(g);
    connectPan(g, bus, o.pan || 0);

    src.start(t, Math.random() * 0.7);
    src.stop(t + o.dur + 0.05);
  }

  // ---- Paisagem Sonora Discreta (Ambient Soundscape) ----
  function getPeriodWeights(period) {
    switch (period) {
      case "dawn":
        return { wind: 0.042, foliage: 0.024, hearth: 0.024, birds: 1.0, crickets: 0.0 };
      case "day":
        return { wind: 0.036, foliage: 0.022, hearth: 0.015, birds: 0.65, crickets: 0.0 };
      case "dusk":
        return { wind: 0.044, foliage: 0.024, hearth: 0.032, birds: 0.0, crickets: 0.45 };
      case "midnight":
        return { wind: 0.038, foliage: 0.016, hearth: 0.038, birds: 0.0, crickets: 0.85 };
      case "night":
      default:
        return { wind: 0.036, foliage: 0.018, hearth: 0.036, birds: 0.0, crickets: 1.0 };
    }
  }

  function stopAmbienceNodes() {
    if (wa.ambTimer) {
      clearInterval(wa.ambTimer);
      wa.ambTimer = null;
    }
    if (wa.ambNodes) {
      var n = wa.ambNodes;
      try { n.windSrc.stop(); } catch (e) {}
      try { n.foliageSrc.stop(); } catch (e) {}
      try { n.hearthSrc.stop(); } catch (e) {}
      try { n.windLfo.stop(); } catch (e) {}
      try { n.foliageLfo.stop(); } catch (e) {}
      n.bedOscs.forEach(function (osc) { try { osc.stop(); } catch (e) {} });
      wa.ambNodes = null;
    }
  }

  function rebuildFactionBed(faction) {
    if (!wa.ctx || !wa.ambNodes) return;
    var ctx = wa.ctx;
    var t = ctx.currentTime;
    var oldBed = wa.ambNodes.bedGain;
    var oldOscs = wa.ambNodes.bedOscs.slice();
    if (oldBed) {
      try { oldBed.gain.setTargetAtTime(0.0001, t, 0.35); } catch (e) {}
      setTimeout(function () {
        oldOscs.forEach(function (o) { try { o.stop(); } catch (e) {} });
        try { oldBed.disconnect(); } catch (e) {}
      }, 1500);
    }

    var spec = FACTION_BEDS[faction] || FACTION_BEDS.human;
    var bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.0001, t);
    bedGain.gain.setTargetAtTime(spec.gain, t, 0.75);

    var lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = spec.lp;
    lp.Q.value = 0.6;
    lp.connect(bedGain);
    bedGain.connect(wa.ambientBus);

    var newOscs = [];
    spec.notes.forEach(function (freq, idx) {
      var osc = ctx.createOscillator();
      osc.type = spec.type;
      osc.frequency.value = freq;
      osc.detune.value = idx % 2 === 0 ? -3 : 4;
      var subG = ctx.createGain();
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

  function startAmbienceNodes() {
    if (!wa.ctx || wa.ctx.state !== "running" || !wa.ambientNoiseBuf) return;
    if (wa.ambNodes) {
      updateAmbienceTargets();
      return;
    }

    var ctx = wa.ctx;
    var t = ctx.currentTime;
    var w = getPeriodWeights(state.ambience.period);

    // 1. Vento contínuo suave
    var windSrc = ctx.createBufferSource();
    windSrc.buffer = wa.ambientNoiseBuf;
    windSrc.loop = true;
    var windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 260;
    windFilter.Q.value = 0.9;
    var windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.0001, t);
    windGain.gain.setTargetAtTime(w.wind, t, 0.8);

    var windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.062;
    var windLfoDepth = ctx.createGain();
    windLfoDepth.gain.value = 95;
    windLfo.connect(windLfoDepth);
    windLfoDepth.connect(windFilter.frequency);

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(wa.ambientBus);
    windSrc.start(t);
    windLfo.start(t);

    // 2. Folhagem suave (farfalhar distante)
    var foliageSrc = ctx.createBufferSource();
    foliageSrc.buffer = wa.ambientNoiseBuf;
    foliageSrc.loop = true;
    var foliageFilter = ctx.createBiquadFilter();
    foliageFilter.type = "bandpass";
    foliageFilter.frequency.value = 1280;
    foliageFilter.Q.value = 1.4;
    var foliageGain = ctx.createGain();
    foliageGain.gain.setValueAtTime(0.0001, t);
    foliageGain.gain.setTargetAtTime(w.foliage, t, 0.8);

    var foliageLfo = ctx.createOscillator();
    foliageLfo.frequency.value = 0.097;
    var foliageLfoDepth = ctx.createGain();
    foliageLfoDepth.gain.value = 260;
    foliageLfo.connect(foliageLfoDepth);
    foliageLfoDepth.connect(foliageFilter.frequency);

    foliageSrc.connect(foliageFilter);
    foliageFilter.connect(foliageGain);
    foliageGain.connect(wa.ambientBus);
    foliageSrc.start(t, 1.7);
    foliageLfo.start(t);

    // 3. Cama discreta de braseiros / tochas
    var hearthSrc = ctx.createBufferSource();
    hearthSrc.buffer = wa.ambientNoiseBuf;
    hearthSrc.loop = true;
    var hearthFilter = ctx.createBiquadFilter();
    hearthFilter.type = "lowpass";
    hearthFilter.frequency.value = 175;
    var hearthGain = ctx.createGain();
    hearthGain.gain.setValueAtTime(0.0001, t);
    hearthGain.gain.setTargetAtTime(w.hearth, t, 0.8);

    hearthSrc.connect(hearthFilter);
    hearthFilter.connect(hearthGain);
    hearthGain.connect(wa.ambientBus);
    hearthSrc.start(t, 3.1);

    wa.ambNodes = {
      windSrc: windSrc,
      windGain: windGain,
      windLfo: windLfo,
      foliageSrc: foliageSrc,
      foliageGain: foliageGain,
      foliageLfo: foliageLfo,
      hearthSrc: hearthSrc,
      hearthGain: hearthGain,
      bedGain: null,
      bedOscs: [],
      bedFaction: null,
      nextCrackleAt: 0,
      nextBioAt: 0,
      nextSparkleAt: 0
    };

    rebuildFactionBed(state.ambience.faction);

    // Scheduler orgânico de micro-eventos discretos (crepitar, pássaros diurnos, grilos noturnos)
    var nowMs = Date.now();
    wa.ambNodes.nextCrackleAt = nowMs + 600;
    wa.ambNodes.nextBioAt = nowMs + 1800;
    wa.ambNodes.nextSparkleAt = nowMs + 3500;

    wa.ambTimer = setInterval(function () {
      if (!wa.ctx || wa.ctx.state !== "running" || !state.ambience.active || state.prefs.muted) return;
      if (state.prefs.ambient <= 0.001 || state.prefs.master <= 0.001) return;

      var curMs = Date.now();
      var pw = getPeriodWeights(state.ambience.period);

      // Crepitar discreto de braseiros
      if (curMs >= wa.ambNodes.nextCrackleAt) {
        wa.ambNodes.nextCrackleAt = curMs + 550 + Math.random() * 1450;
        var pan = (Math.random() > 0.5 ? 1 : -1) * (0.28 + Math.random() * 0.35);
        waNoise(wa.ambientBus, {
          ft: "bandpass",
          f: 1800 + Math.random() * 1800,
          q: 2.8,
          dur: 0.018 + Math.random() * 0.022,
          vol: (0.018 + Math.random() * 0.025) * (pw.hearth / 0.036),
          a: 0.002,
          pan: pan
        });
      }

      // Pássaros sutis de dia (dawn/day) OU grilos sutis de noite (dusk/night/midnight)
      if (curMs >= wa.ambNodes.nextBioAt) {
        if (pw.birds > 0) {
          wa.ambNodes.nextBioAt = curMs + (pw.birds > 0.8 ? 3600 : 5200) + Math.random() * 4800;
          scheduleSubtleBird(pw.birds);
        } else if (pw.crickets > 0) {
          wa.ambNodes.nextBioAt = curMs + 2800 + Math.random() * 3800;
          scheduleSubtleCricket(pw.crickets);
        } else {
          wa.ambNodes.nextBioAt = curMs + 4000;
        }
      }

      // Micro-detalhe racial sutil (cintilar élfico ou fole da forja anã)
      if (curMs >= wa.ambNodes.nextSparkleAt) {
        wa.ambNodes.nextSparkleAt = curMs + 5500 + Math.random() * 6000;
        var spec = FACTION_BEDS[state.ambience.faction];
        if (spec && spec.sparkle) {
          var notes = [880, 1174.66, 1318.51];
          var nf = notes[Math.floor(Math.random() * notes.length)];
          waTone(wa.ambientBus, {
            f: nf,
            type: "sine",
            dur: 0.9,
            vol: 0.010,
            a: 0.08,
            pan: (Math.random() * 2 - 1) * 0.5
          });
        } else if (spec && spec.forge) {
          waNoise(wa.ambientBus, {
            ft: "lowpass",
            f: 240,
            f2: 120,
            dur: 0.65,
            vol: 0.022,
            a: 0.18,
            pan: -0.35
          });
        }
      }
    }, 300);
  }

  function scheduleSubtleBird(weight) {
    var pan = (Math.random() > 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.45);
    var base = 1850 + Math.random() * 950;
    var chirps = 2 + Math.floor(Math.random() * 2);
    for (var i = 0; i < chirps; i++) {
      waTone(wa.ambientBus, {
        f: base + i * 160,
        f2: base + 320 + Math.random() * 240,
        type: "sine",
        dur: 0.085,
        vol: 0.012 * weight,
        a: 0.018,
        t0: i * 0.13,
        pan: pan
      });
    }
  }

  function scheduleSubtleCricket(weight) {
    var pan = (Math.random() > 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.4);
    var f = 3850 + Math.random() * 420;
    var pulses = 3 + Math.floor(Math.random() * 2);
    for (var i = 0; i < pulses; i++) {
      waTone(wa.ambientBus, {
        f: f,
        type: "sine",
        lp: 4500,
        dur: 0.032,
        vol: 0.008 * weight,
        a: 0.006,
        t0: i * 0.055,
        pan: pan
      });
    }
  }

  function updateAmbienceTargets() {
    if (!wa.ctx || !wa.ambNodes) return;
    var t = wa.ctx.currentTime;
    var w = getPeriodWeights(state.ambience.period);
    var isElf = state.ambience.faction === "elf";
    try {
      wa.ambNodes.windGain.gain.setTargetAtTime(w.wind, t, 0.7);
      wa.ambNodes.foliageGain.gain.setTargetAtTime(w.foliage * (isElf ? 1.25 : 1.0), t, 0.7);
      wa.ambNodes.hearthGain.gain.setTargetAtTime(w.hearth, t, 0.7);
    } catch (e) {}
    if (wa.ambNodes.bedFaction !== state.ambience.faction) {
      rebuildFactionBed(state.ambience.faction);
    }
  }

  function resolveStemKey(period, faction) {
    var exact = faction + ":" + period;
    if (wa.stemRegistry[exact]) return exact;
    if (wa.stemRegistry[faction]) return faction;
    if (wa.stemRegistry[period]) return period;
    return null;
  }

  function syncStemHook() {
    var key = resolveStemKey(state.ambience.period, state.ambience.faction);
    state.ambience.stemKey = key;
    if (!key || !wa.ctx || typeof Audio === "undefined") {
      if (wa.activeStemEl) {
        try { wa.activeStemEl.pause(); } catch (e) {}
        wa.activeStemEl = null;
      }
      return;
    }
    // Hook preparado para stems externos (.ogg/.mp3 em loop contínuo)
    var url = wa.stemRegistry[key];
    try {
      if (!wa.activeStemEl) {
        var el = new Audio(url);
        el.loop = true;
        el.crossOrigin = "anonymous";
        var src = wa.ctx.createMediaElementSource(el);
        var g = wa.ctx.createGain();
        g.gain.value = 0.65;
        src.connect(g);
        g.connect(wa.ambientBus);
        wa.activeStemEl = el;
        wa.activeStemNode = src;
        wa.activeStemGain = g;
      } else if (wa.activeStemEl.src !== url) {
        wa.activeStemEl.src = url;
      }
      if (state.unlocked && !state.prefs.muted) {
        wa.activeStemEl.play().catch(function () {});
      }
    } catch (e) {}
  }

  // ---- Síntese dos 13 Cues (UI vs SFX) ----
  function synthesizeCue(cue) {
    var meta = CUE_META[cue];
    var bus = meta.channel === "ui" ? wa.uiBus : wa.sfxBus;
    var p = jitter(1, 0.035);
    var g = jitter(1, 0.08);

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
        waTone(bus, { f: 440.00 * p, type: "sine", dur: 0.32, vol: 0.11 * g, a: 0.015, t0: 0.035 });
        waTone(bus, { f: 587.33 * p, type: "sine", dur: 0.36, vol: 0.08 * g, a: 0.02, t0: 0.065 });
        break;

      case "cardDraw":
        waNoise(bus, { ft: "bandpass", f: 1450 * p, f2: 2700 * p, q: 1.4, dur: 0.10, vol: 0.22 * g, a: 0.006 });
        waTone(bus, { f: 350 * p, f2: 540 * p, type: "sine", dur: 0.085, vol: 0.10 * g, a: 0.005 });
        break;

      case "summon":
        waTone(bus, { f: 118 * p, f2: 44 * p, type: "sine", dur: 0.30, vol: 0.42 * g, a: 0.005 });
        waNoise(bus, { ft: "lowpass", f: 460 * p, dur: 0.14, vol: 0.18 * g });
        [146.83, 174.61, 220.00].forEach(function (freq, idx) {
          waTone(bus, { f: freq * p, type: "triangle", lp: 1250, dur: 0.24, vol: 0.095 * g, t0: 0.02 + idx * 0.015 });
        });
        break;

      case "attack":
        waNoise(bus, { ft: "bandpass", f: 3100 * p, f2: 640 * p, q: 1.4, dur: 0.15, vol: 0.34 * g, a: 0.004 });
        waTone(bus, { f: 225 * p, f2: 82 * p, type: "triangle", lp: 880, dur: 0.13, vol: 0.20 * g, t0: 0.035 });
        break;

      case "spell":
        waTone(bus, { f: 410 * p, f2: 1140 * p, type: "sine", dur: 0.38, vol: 0.18 * g, a: 0.025 });
        [659.25, 880.00, 1318.51].forEach(function (freq, idx) {
          waTone(bus, { f: freq * p, type: "sine", dur: 0.28, vol: 0.095 * g, t0: 0.04 + idx * 0.055 });
        });
        break;

      case "elixir":
        waTone(bus, { f: 520 * p, f2: 920 * p, type: "sine", dur: 0.14, vol: 0.11 * g, a: 0.01 });
        waTone(bus, { f: 1975.5 * p, type: "sine", dur: 0.10, vol: 0.18 * g, t0: 0.02 });
        waTone(bus, { f: 2637.0 * p, type: "sine", dur: 0.28, vol: 0.18 * g, t0: 0.07 });
        break;

      case "power":
        [293.66, 349.23, 440.00, 587.33].forEach(function (freq, idx) {
          waTone(bus, { f: freq * p, type: "triangle", lp: 1550, dur: 0.24, vol: 0.13 * g, t0: idx * 0.07 });
        });
        waTone(bus, { f: 146.83 * p, f2: 73.42 * p, type: "sine", dur: 0.35, vol: 0.22 * g, a: 0.01 });
        break;

      case "turnPass":
        waTone(bus, { f: 1046.5 * p, type: "sine", dur: 0.52, vol: 0.17 * g, a: 0.004 });
        waTone(bus, { f: 1568.0 * p, type: "sine", dur: 0.34, vol: 0.065 * g, a: 0.004 });
        waNoise(bus, { ft: "bandpass", f: 1300 * p, f2: 700 * p, q: 1.2, dur: 0.09, vol: 0.10 * g });
        break;

      case "timeShift":
        [146.83, 293.66, 440.00, 587.33].forEach(function (freq, idx) {
          waTone(bus, { f: freq * p, type: "sine", dur: 1.35 - idx * 0.18, vol: (0.17 / (idx + 1)) * g, a: 0.006, t0: 0.025 * idx });
        });
        waNoise(bus, { ft: "bandpass", f: 520 * p, f2: 260 * p, dur: 0.32, vol: 0.11 * g });
        break;

      case "victory":
        CineAudioSys.duckMusic(1700, 0.28);
        [293.66, 369.99, 440.00, 587.33].forEach(function (freq, idx) {
          waTone(bus, { f: freq * jitter(1, 0.01), type: "triangle", lp: 1800, dur: 0.30, vol: 0.16 * g, t0: idx * 0.11 });
        });
        [293.66, 440.00, 587.33, 739.99].forEach(function (freq) {
          waTone(bus, { f: freq, type: "sine", dur: 0.85, vol: 0.11 * g, t0: 0.48 });
        });
        break;

      case "defeat":
        CineAudioSys.duckMusic(1700, 0.28);
        [220.00, 174.61, 146.83, 98.00].forEach(function (freq, idx) {
          waTone(bus, { f: freq * jitter(1, 0.01), type: "triangle", lp: 740, dur: 0.40, vol: 0.20 * g, a: 0.012, t0: idx * 0.21 });
        });
        break;
    }
  }

  // ---- Desbloqueio automático no primeiro gesto do usuário ----
  var gestureBound = false;
  function bindFirstGestureUnlock() {
    if (gestureBound || typeof document === "undefined") return;
    gestureBound = true;
    var onGesture = function () {
      CineAudioSys.unlock();
      if (state.unlocked) {
        document.removeEventListener("pointerdown", onGesture, true);
        document.removeEventListener("keydown", onGesture, true);
        document.removeEventListener("touchstart", onGesture, true);
      }
    };
    document.addEventListener("pointerdown", onGesture, { capture: true, passive: true });
    document.addEventListener("keydown", onGesture, { capture: true, passive: true });
    document.addEventListener("touchstart", onGesture, { capture: true, passive: true });
  }
  bindFirstGestureUnlock();

  // ---- API Pública ----
  var CineAudioSys = {
    TRACKS: TRACKS,
    CUES: Object.keys(CUE_META),

    unlock: function () {
      var waReady = ensureWebAudio();
      state.unlocked = waReady || state.unlocked;

      if (state.ambience.active && waReady) {
        startAmbienceNodes();
        syncStemHook();
      }

      if (state.pendingPlay && !state.prefs.muted) {
        var pending = state.pendingPlay;
        state.pendingPlay = null;
        this.playMusic(pending.trackId, pending.opts);
      }

      return state.unlocked;
    },

    getPrefs: function () {
      return clonePrefs(state.prefs);
    },

    setVolume: function (channel, value) {
      if (["master", "music", "sfx", "ambient", "ui"].indexOf(channel) === -1) {
        return clonePrefs(state.prefs);
      }
      var num = Number(value);
      if (!isFinite(num)) return clonePrefs(state.prefs);
      state.prefs[channel] = clamp01(num);
      savePrefs(state.prefs);
      syncAllMusicVolumes();
      syncWebAudioGains(0.03);
      return clonePrefs(state.prefs);
    },

    resetDefaults: function () {
      var wasMuted = !!state.prefs.muted;
      state.prefs = clonePrefs(DEFAULT_PREFS);
      savePrefs(state.prefs);
      syncAllMusicVolumes();
      syncWebAudioGains(0.03);
      if (wasMuted && !state.prefs.muted) {
        this.unlock();
        var active = getActiveSlot();
        if (active && active.el && active.trackId && active.el.paused) {
          active.el.play().then(function () {
            active.playing = true;
            applySlotVolume(active);
          }).catch(function () {});
        }
        if (wa.activeStemEl && wa.activeStemEl.paused) {
          wa.activeStemEl.play().catch(function () {});
        }
      }
      if (!state.prefs.muted && state.pendingPlay) {
        var pending = state.pendingPlay;
        state.pendingPlay = null;
        this.playMusic(pending.trackId, pending.opts);
      }
      return clonePrefs(state.prefs);
    },

    toggleMute: function () {
      state.prefs.muted = !state.prefs.muted;
      savePrefs(state.prefs);
      syncAllMusicVolumes();
      syncWebAudioGains(0.04);

      if (state.prefs.muted) {
        if (wa.activeStemEl) {
          try { wa.activeStemEl.pause(); } catch (e) {}
        }
      } else {
        this.unlock();
        var active = getActiveSlot();
        if (active && active.el && active.trackId && active.el.paused) {
          active.el.play().then(function () {
            active.playing = true;
            applySlotVolume(active);
          }).catch(function () {});
        } else if (state.pendingPlay) {
          var pending = state.pendingPlay;
          state.pendingPlay = null;
          this.playMusic(pending.trackId, pending.opts);
        }
      }
      return state.prefs.muted;
    },

    playMusic: function (trackId, opts) {
      opts = opts || {};
      if (opts.context === "menu" || opts.context === "combat") {
        state.context = opts.context;
      }
      var track = trackId ? findTrack(trackId) : pickTrackForContext(state.context, null);
      if (!track) return false;
      return playOnStandby(track, opts);
    },

    crossfadeTo: function (trackId, fadeMs) {
      var track = findTrack(trackId);
      if (!track) return false;
      return playOnStandby(track, { fadeMs: typeof fadeMs === "number" ? fadeMs : 900 });
    },

    duckMusic: function (durationMs, ratio) {
      var dur = typeof durationMs === "number" && durationMs > 0 ? durationMs : 800;
      var targetRatio = typeof ratio === "number" ? Math.max(0.05, Math.min(1, ratio)) : 0.35;

      if (state.duckTimer) clearInterval(state.duckTimer);
      if (state.duckRestoreTimer) clearTimeout(state.duckRestoreTimer);

      var startRatio = state.duckRatio;
      var minTarget = Math.min(startRatio, targetRatio);
      var attackMs = 90;
      var startAt = Date.now();

      state.duckTimer = setInterval(function () {
        var p = Math.min(1, (Date.now() - startAt) / attackMs);
        state.duckRatio = startRatio + (minTarget - startRatio) * smoothCurve(p);
        syncAllMusicVolumes();
        if (p >= 1) {
          clearInterval(state.duckTimer);
          state.duckTimer = null;
        }
      }, 20);

      state.duckRestoreTimer = setTimeout(function () {
        var rStart = state.duckRatio;
        var releaseMs = 340;
        var rAt = Date.now();
        if (state.duckTimer) clearInterval(state.duckTimer);
        state.duckTimer = setInterval(function () {
          var p = Math.min(1, (Date.now() - rAt) / releaseMs);
          state.duckRatio = rStart + (1.0 - rStart) * smoothCurve(p);
          syncAllMusicVolumes();
          if (p >= 1) {
            state.duckRatio = 1.0;
            clearInterval(state.duckTimer);
            state.duckTimer = null;
            syncAllMusicVolumes();
          }
        }, 20);
      }, dur);
    },

    setContext: function (ctx) {
      if (ctx !== "menu" && ctx !== "combat") return state.context;
      var changed = state.context !== ctx;
      state.context = ctx;
      syncAllMusicVolumes();

      if (changed) {
        var curTrack = findTrack(state.currentTrackId);
        var needsSwitch = false;
        if (!curTrack) {
          needsSwitch = true;
        } else if (ctx === "combat" && !curTrack.combatPriority) {
          needsSwitch = true;
        } else if (ctx === "menu" && curTrack.contexts.indexOf("menu") === -1) {
          needsSwitch = true;
        }
        if (needsSwitch) {
          var next = pickTrackForContext(ctx, state.currentTrackId);
          if (next) {
            this.crossfadeTo(next.id, 950);
          }
        }
      }
      return state.context;
    },

    setAmbience: function (opts) {
      opts = opts || {};
      if (opts.period && VALID_PERIODS.indexOf(opts.period) !== -1) {
        state.ambience.period = opts.period;
      }
      if (opts.faction && VALID_FACTIONS.indexOf(opts.faction) !== -1) {
        state.ambience.faction = opts.faction;
      }
      state.ambience.active = true;

      if (ensureWebAudio()) {
        startAmbienceNodes();
        syncStemHook();
      }
      return {
        period: state.ambience.period,
        faction: state.ambience.faction,
        active: state.ambience.active,
        stemKey: state.ambience.stemKey
      };
    },

    registerAmbientStem: function (key, url) {
      if (key && url) {
        wa.stemRegistry[key] = url;
        if (state.ambience.active) syncStemHook();
      }
    },

    playSfx: function (cue) {
      if (!CUE_META[cue]) return false;
      if (state.prefs.muted || state.prefs.master <= 0.001) return false;
      var meta = CUE_META[cue];
      var chanVol = meta.channel === "ui" ? state.prefs.ui : state.prefs.sfx;
      if (chanVol <= 0.001) return false;

      var ready = ensureWebAudio();
      if (!wa.ctx) return false;

      var now = typeof performance !== "undefined" ? performance.now() : Date.now();
      var prev = state.lastCueTime[cue] || 0;
      if (now - prev < meta.gapMs) return false;

      if (!ready || wa.ctx.state !== "running") {
        if (wa.ctx.state === "suspended" && typeof wa.ctx.resume === "function") {
          var reqAt = now;
          wa.ctx.resume().then(function () {
            var resNow = typeof performance !== "undefined" ? performance.now() : Date.now();
            if (!wa.ctx || wa.ctx.state !== "running" || resNow - reqAt > 220) return;
            state.unlocked = true;
            state.lastCueTime[cue] = resNow;
            try { synthesizeCue(cue); } catch (e) {}
          }).catch(function () {});
        }
        return false;
      }

      state.lastCueTime[cue] = now;
      try {
        synthesizeCue(cue);
        return true;
      } catch (e) {
        return false;
      }
    },

    getState: function () {
      var active = getActiveSlot();
      var curTrack = findTrack(state.currentTrackId);
      return {
        unlocked: state.unlocked,
        context: state.context,
        currentTrack: state.currentTrackId,
        currentTrackName: curTrack ? curTrack.name : null,
        isPlaying: !!(active && active.playing),
        activeChannel: active ? active.label : "A",
        ducking: state.duckRatio < 0.99,
        duckRatio: Number(state.duckRatio.toFixed(3)),
        ambience: {
          period: state.ambience.period,
          faction: state.ambience.faction,
          active: state.ambience.active,
          stemKey: state.ambience.stemKey
        },
        prefs: clonePrefs(state.prefs),
        tracks: TRACKS.map(function (t) {
          return { id: t.id, name: t.name, src: t.src, contexts: t.contexts.slice() };
        }),
        cues: Object.keys(CUE_META).map(function (k) {
          return { cue: k, channel: CUE_META[k].channel };
        }),
        failedTracks: Object.keys(state.failedTracks)
      };
    }
  };

  root.CineAudioSys = CineAudioSys;
})(typeof window !== "undefined" ? window : globalThis);
