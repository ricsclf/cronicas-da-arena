/* ==========================================================================
   Guerra das Cinco Coroas — CineStage25D (cine-25d.js)
   2ª Iteração: Pintura panorâmica íntegra + aditivos screen + câmera GSAP
   (pan/scale 1.03 -> 1.07 + quickTo inercial) + retrato 100% opaco
   (oculto na Home sem corpo inteiro RGBA; moldura medallion em Heroes).
   Depende de: vendor/gsap.min.js, cine-fx-canvas.js, cine-25d.css
   Exporta: window.CineStage25D
   ========================================================================== */
(function (global) {
  'use strict';

  var STORAGE_QUALITY_KEY = 'g5c_vfx_quality';
  var VALID_PERIODS = ['dawn', 'day', 'dusk', 'night', 'midnight'];
  var VALID_FACTIONS = ['human', 'elf', 'vampire', 'werewolf', 'dwarf'];
  var VALID_QUALITIES = ['high', 'reduced', 'off'];

  var SCENARIO_BASE = '../scenarios';
  var PANORAMA_PRIMARY = SCENARIO_BASE + '/scenario-human.webp';
  var PANORAMA_FALLBACK = '../art/lobby-hero-banner-night.webp';
  var ADDITIVE_CASTLE_LIGHTS = 'layer-castle-lights.webp';
  var ADDITIVE_BRAZIERS = 'layer-braziers-glow.webp';
  var HOME_VIDEO_HUMAN = '../video/home-human-aldric.mp4';
  var MATCH_CYCLE_VIDEO = '../../assets/arena-ciclo-24h.mp4';
  var PERIOD_VIDEO_TIME = {
    dawn: 1.2,
    day: 3.3,
    dusk: 6.75,
    night: 8.25,
    midnight: 8.8
  };

  /**
   * Registro oficial dos 5 cenários exclusivos por povo (ilustrações 16:9).
   * Cada povo possui cenário próprio com crossfade GSAP + animação ambiental 2.5D.
   */
  var SCENARIOS = {
    human: {
      id: 'legiao-coroa-cidadela',
      name: 'Cidadela da Legião da Coroa',
      faction: 'human',
      currentPanorama: SCENARIO_BASE + '/scenario-human.webp',
      homeVideo: HOME_VIDEO_HUMAN,
      exclusiveLayers: {
        sky: 'scenarios/human/layer-sky.webp',
        horizon: 'scenarios/human/layer-horizon.webp',
        architecture: 'scenarios/human/layer-architecture.webp',
        foreground: 'scenarios/human/layer-foreground.webp'
      },
      lighting: { tint: 'rgba(212, 178, 90, 0.14)', rimColor: '#EAD296', scrimBias: 0.48 },
      palette: { primary: '#D4B25A', accent: '#F7EEDB', deep: '#14263F' },
      particles: { theme: 'solar-embers', density: 1.0 }
    },
    elf: {
      id: 'verdemora-circulo-alquimico',
      name: 'Santuário de Verdemora',
      faction: 'elf',
      currentPanorama: SCENARIO_BASE + '/scenario-elf.webp',
      homeVideo: null,
      futureHomeVideo: '../video/home-elf.mp4',
      exclusiveLayers: {
        sky: 'scenarios/elf/layer-sky.webp',
        horizon: 'scenarios/elf/layer-horizon.webp',
        architecture: 'scenarios/elf/layer-architecture.webp',
        foreground: 'scenarios/elf/layer-foreground.webp'
      },
      lighting: { tint: 'rgba(61, 138, 88, 0.15)', rimColor: '#72CE92', scrimBias: 0.46 },
      palette: { primary: '#3D8A58', accent: '#D7F5DF', deep: '#0E241C' },
      particles: { theme: 'arcane-pollen', density: 1.0 }
    },
    vampire: {
      id: 'casa-vespera-catedral',
      name: 'Bastilha da Casa Véspera',
      faction: 'vampire',
      currentPanorama: SCENARIO_BASE + '/scenario-vampire.webp',
      homeVideo: null,
      futureHomeVideo: '../video/home-vampire.mp4',
      exclusiveLayers: {
        sky: 'scenarios/vampire/layer-sky.webp',
        horizon: 'scenarios/vampire/layer-horizon.webp',
        architecture: 'scenarios/vampire/layer-architecture.webp',
        foreground: 'scenarios/vampire/layer-foreground.webp'
      },
      lighting: { tint: 'rgba(138, 46, 63, 0.16)', rimColor: '#C44860', scrimBias: 0.52 },
      palette: { primary: '#8A2E3F', accent: '#F4CFD6', deep: '#1B0C14' },
      particles: { theme: 'crimson-mist', density: 0.95 }
    },
    werewolf: {
      id: 'vau-da-lua-vigilia',
      name: 'Fortaleza da Vigília',
      faction: 'werewolf',
      currentPanorama: SCENARIO_BASE + '/scenario-werewolf.webp',
      homeVideo: null,
      futureHomeVideo: '../video/home-werewolf.mp4',
      exclusiveLayers: {
        sky: 'scenarios/werewolf/layer-sky.webp',
        horizon: 'scenarios/werewolf/layer-horizon.webp',
        architecture: 'scenarios/werewolf/layer-architecture.webp',
        foreground: 'scenarios/werewolf/layer-foreground.webp'
      },
      lighting: { tint: 'rgba(74, 122, 166, 0.16)', rimColor: '#8EC2F0', scrimBias: 0.50 },
      palette: { primary: '#4A7AA6', accent: '#CFE4FF', deep: '#0B1728' },
      particles: { theme: 'lunar-streaks', density: 1.0 }
    },
    dwarf: {
      id: 'ferrolume-nove-forjas',
      name: 'Grande Forja de Ferrolume',
      faction: 'dwarf',
      currentPanorama: SCENARIO_BASE + '/scenario-dwarf.webp',
      homeVideo: null,
      futureHomeVideo: '../video/home-dwarf.mp4',
      exclusiveLayers: {
        sky: 'scenarios/dwarf/layer-sky.webp',
        horizon: 'scenarios/dwarf/layer-horizon.webp',
        architecture: 'scenarios/dwarf/layer-architecture.webp',
        foreground: 'scenarios/dwarf/layer-foreground.webp'
      },
      lighting: { tint: 'rgba(182, 107, 46, 0.16)', rimColor: '#E89A54', scrimBias: 0.50 },
      palette: { primary: '#B66B2E', accent: '#FFE0BD', deep: '#1E130B' },
      particles: { theme: 'forge-sparks', density: 1.05 }
    }
  };

  /**
   * Presets de câmera 2.5D limpa (pan/scale 1.03 -> 1.07 conforme tela progressiva).
   */
  var MENU_CAMERA_PRESETS = {
    home:     { camX: 0,   camY: 0,  camScale: 1.03,  showHero: false, anchorX: 0.74 },
    modes:    { camX: -12, camY: -3, camScale: 1.045, showHero: false, anchorX: 0.72 },
    heroes:   { camX: 16,  camY: -5, camScale: 1.06,  showHero: true,  anchorX: 0.74 },
    pass:     { camX: -14, camY: 4,  camScale: 1.04,  showHero: false, anchorX: 0.74 },
    decks:    { camX: 10,  camY: 5,  camScale: 1.04,  showHero: false, anchorX: 0.78 },
    gacha:    { camX: 0,   camY: -7, camScale: 1.07,  showHero: false, anchorX: 0.74 },
    rules:    { camX: 14,  camY: 4,  camScale: 1.035, showHero: false, anchorX: 0.78 },
    settings: { camX: 6,   camY: 2,  camScale: 1.035, showHero: false, anchorX: 0.76 },
    match:    { camX: 0,   camY: -4, camScale: 1.065, showHero: false, anchorX: 0.74 },
    // Aliases de compatibilidade
    ai:       { camX: -12, camY: -3, camScale: 1.045, showHero: false, anchorX: 0.72 },
    tutorial: { camX: -12, camY: -3, camScale: 1.045, showHero: false, anchorX: 0.72 },
    pvp:      { camX: -12, camY: -3, camScale: 1.045, showHero: false, anchorX: 0.72 },
    deck:     { camX: 10,  camY: 5,  camScale: 1.04,  showHero: false, anchorX: 0.78 },
    missions: { camX: -14, camY: 4,  camScale: 1.04,  showHero: false, anchorX: 0.74 }
  };

  var state = {
    initialized: false,
    stageEl: null,
    layersBasePath: '../layers',
    heroesBasePath: '../heroes-full',
    panoramaPath: PANORAMA_PRIMARY,
    panoramaFallback: PANORAMA_FALLBACK,
    period: 'night',
    faction: 'human',
    menu: 'home',
    quality: 'high',
    paused: false,
    heroConfig: null,
    riveHooks: [],
    staggerSelector: '[data-cine-stagger], .lt-menu-stagger',
    mouseNormX: 0,
    mouseNormY: 0,
    lastMouseTime: 0,
    isMobile: false
  };

  var dom = {
    camera: null,
    arch: null,
    archImg: null,
    archImgNext: null,
    castleLights: null,
    braziers: null,
    homeVideo: null,
    matchVideo: null,
    fxCanvas: null,
    heroStage: null,
    heroRig: null,
    heroLayers: {
      auraBack: null,
      cape: null,
      body: null,
      hair: null,
      accessory: null,
      magicFront: null
    },
    riveSlot: null
  };

  var quick = {
    camX: null,
    camY: null,
    heroX: null,
    heroY: null
  };

  var driftTickBound = null;
  var mouseMoveBound = null;
  var resizeBound = null;
  var visibilityBound = null;
  var videoPauseTimer = 0;
  var cameraTarget = {
    camX: 0,
    camY: 0,
    camScale: 1.03
  };
  var currentHeroKey = '';
  var heroAmbientTl = null;

  function hasGSAP() {
    return typeof global.gsap !== 'undefined' && !!global.gsap;
  }

  function detectPrefersReducedMotion() {
    try {
      return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  }

  function detectMobile() {
    var w = global.innerWidth || 1280;
    var coarse = false;
    try {
      coarse = !!(global.matchMedia && global.matchMedia('(pointer: coarse)').matches);
    } catch (_) {
      coarse = false;
    }
    return w <= 768 || coarse;
  }

  function readStoredQuality() {
    try {
      var saved = global.localStorage.getItem(STORAGE_QUALITY_KEY);
      if (VALID_QUALITIES.indexOf(saved) !== -1) {
        return saved;
      }
    } catch (_) {
      // ignore storage errors
    }
    return detectPrefersReducedMotion() ? 'reduced' : 'high';
  }

  function writeStoredQuality(q) {
    try {
      global.localStorage.setItem(STORAGE_QUALITY_KEY, q);
    } catch (_) {
      // ignore storage errors
    }
  }

  function ensureEl(parent, selector, tag, className, attrs) {
    var el = parent.querySelector(selector);
    if (!el) {
      el = global.document.createElement(tag);
      el.className = className;
      if (attrs) {
        Object.keys(attrs).forEach(function (k) {
          el.setAttribute(k, attrs[k]);
        });
      }
      parent.appendChild(el);
    }
    return el;
  }

  function clearStaleLayers(stage) {
    var stale = stage.querySelectorAll('.lt-layer-sky, .lt-layer-horizon, .lt-layer-leaves');
    for (var i = 0; i < stale.length; i++) {
      if (stale[i].parentNode) stale[i].parentNode.removeChild(stale[i]);
    }
  }

  function buildStageDOM(containerEl) {
    var stage = containerEl;
    if (!stage) {
      stage = global.document.getElementById('ltCineStage');
    }
    if (!stage) {
      stage = global.document.createElement('div');
      stage.id = 'ltCineStage';
      global.document.body.insertBefore(stage, global.document.body.firstChild);
    }
    stage.classList.add('lt-cine-stage');
    stage.setAttribute('aria-hidden', 'true');
    clearStaleLayers(stage);

    // Câmera 2.5D unificada (pan/scale 1.03 -> 1.07 sem desalinhar aditivos)
    var camera = ensureEl(stage, '.lt-cine-camera', 'div', 'lt-cine-camera');
    dom.camera = camera;

    // Pintura panorâmica exclusiva por povo (crossfade suave sem salto)
    var arch = ensureEl(camera, '.lt-layer-arch', 'div', 'lt-cine-layer lt-layer-arch');
    dom.arch = arch;
    var archImg = ensureEl(arch, '.lt-arch-img', 'img', 'lt-cine-img lt-arch-img', { alt: '' });
    archImg.onerror = function () {
      if (archImg.getAttribute('src') !== state.panoramaFallback) {
        archImg.src = state.panoramaFallback;
      }
    };
    var initScen = SCENARIOS[state.faction] || SCENARIOS.human;
    archImg.src = initScen.currentPanorama || state.panoramaPath;
    dom.archImg = archImg;

    var archImgNext = ensureEl(arch, '.lt-arch-img-next', 'img', 'lt-cine-img lt-arch-img-next', { alt: '' });
    dom.archImgNext = archImgNext;
    stage.setAttribute('data-exclusive-scenario', 'true');

    // Aditivos em screen sobre a pintura base
    var castleImg = ensureEl(camera, '.lt-layer-castle-lights', 'img', 'lt-cine-img lt-layer-castle-lights', { alt: '' });
    castleImg.src = state.layersBasePath + '/' + ADDITIVE_CASTLE_LIGHTS;
    dom.castleLights = castleImg;

    var braziersImg = ensureEl(camera, '.lt-layer-braziers', 'img', 'lt-cine-img lt-layer-braziers', { alt: '' });
    braziersImg.src = state.layersBasePath + '/' + ADDITIVE_BRAZIERS;
    dom.braziers = braziersImg;

    // Vídeo cinematográfico em tela cheia para a Home (acima da arena estática)
    var homeVideoEl = stage.querySelector('#ltHomeBgVideo');
    if (!homeVideoEl) {
      homeVideoEl = global.document.createElement('video');
      homeVideoEl.id = 'ltHomeBgVideo';
      homeVideoEl.className = 'lt-home-video';
      homeVideoEl.setAttribute('muted', '');
      homeVideoEl.setAttribute('autoplay', '');
      homeVideoEl.setAttribute('loop', '');
      homeVideoEl.setAttribute('playsinline', '');
      homeVideoEl.setAttribute('preload', 'auto');
      homeVideoEl.setAttribute('aria-hidden', 'true');
      stage.appendChild(homeVideoEl);
    }
    homeVideoEl.muted = true;
    homeVideoEl.defaultMuted = true;
    homeVideoEl.loop = true;
    homeVideoEl.playsInline = true;
    dom.homeVideo = homeVideoEl;

    // Vídeo de ciclo 24h para a tela match (mesma câmera sem deslocamento)
    var matchVideoEl = stage.querySelector('#ltMatchCycleVideo');
    if (!matchVideoEl) {
      matchVideoEl = global.document.createElement('video');
      matchVideoEl.id = 'ltMatchCycleVideo';
      matchVideoEl.className = 'lt-match-cycle-video';
      matchVideoEl.setAttribute('muted', '');
      matchVideoEl.setAttribute('playsinline', '');
      matchVideoEl.setAttribute('preload', 'auto');
      matchVideoEl.setAttribute('aria-hidden', 'true');
      if (global.parent === global) {
        if (location.protocol === 'file:') matchVideoEl.src = MATCH_CYCLE_VIDEO;
        else fetch(MATCH_CYCLE_VIDEO).then(r=>r.blob()).then(blob=>{
          matchVideoEl.src = URL.createObjectURL(blob);
        }).catch(()=>{matchVideoEl.src = MATCH_CYCLE_VIDEO;});
      }
      stage.appendChild(matchVideoEl);
    }
    matchVideoEl.muted = true;
    matchVideoEl.defaultMuted = true;
    matchVideoEl.playsInline = true;
    dom.matchVideo = matchVideoEl;

    // Gradientes atmosféricos e scrim lateral
    ensureEl(stage, '.lt-ambient-grade', 'div', 'lt-cine-layer lt-ambient-grade');
    ensureEl(stage, '.lt-faction-wash', 'div', 'lt-cine-layer lt-faction-wash');

    // Canvas L4
    var fxCanvas = stage.querySelector('#ltCineFxCanvas');
    if (!fxCanvas) {
      fxCanvas = global.document.createElement('canvas');
      fxCanvas.id = 'ltCineFxCanvas';
      fxCanvas.className = 'lt-layer-fx-canvas';
      stage.appendChild(fxCanvas);
    }
    dom.fxCanvas = fxCanvas;

    // Palco do personagem à direita (100% opaco; oculto na Home sem fullBodyRgba)
    var heroStage = ensureEl(stage, '.lt-hero-stage', 'div', 'lt-hero-stage');
    dom.heroStage = heroStage;
    var heroRig = ensureEl(heroStage, '.lt-hero-rig', 'div', 'lt-hero-rig');
    dom.heroRig = heroRig;

    dom.heroLayers.auraBack = ensureEl(heroRig, '.lt-hero-aura-back', 'div', 'lt-hero-layer lt-hero-aura-back');
    dom.heroLayers.cape = ensureEl(heroRig, '.lt-hero-cape', 'div', 'lt-hero-layer lt-hero-cape');
    dom.heroLayers.body = ensureEl(heroRig, '.lt-hero-body', 'div', 'lt-hero-layer lt-hero-body');
    dom.heroLayers.hair = ensureEl(heroRig, '.lt-hero-hair', 'div', 'lt-hero-layer lt-hero-hair');
    dom.heroLayers.accessory = ensureEl(heroRig, '.lt-hero-accessory', 'div', 'lt-hero-layer lt-hero-accessory');
    dom.heroLayers.magicFront = ensureEl(heroRig, '.lt-hero-magic-front', 'div', 'lt-hero-layer lt-hero-magic-front');
    dom.riveSlot = ensureEl(heroRig, '.lt-rive-slot', 'div', 'lt-rive-slot');

    return stage;
  }

  function setupQuickParallax() {
    if (!hasGSAP()) return;
    var g = global.gsap;
    var ease = 'power3.out';
    if (dom.camera) {
      g.set(dom.camera, { scale: cameraTarget.camScale, x: cameraTarget.camX, y: cameraTarget.camY });
      quick.camX = g.quickTo(dom.camera, 'x', { duration: 0.9, ease: ease });
      quick.camY = g.quickTo(dom.camera, 'y', { duration: 0.9, ease: ease });
    }
    if (dom.heroRig) {
      quick.heroX = g.quickTo(dom.heroRig, 'x', { duration: 0.75, ease: ease });
      quick.heroY = g.quickTo(dom.heroRig, 'y', { duration: 0.75, ease: ease });
    }
  }

  function applyParallaxTarget(nx, ny) {
    if (!hasGSAP() || state.quality === 'off' || state.paused) return;
    var amp = state.quality === 'reduced' ? 0.35 : 1.0;

    if (quick.camX) quick.camX(cameraTarget.camX + nx * -10 * amp);
    if (quick.camY) quick.camY(cameraTarget.camY + ny * -5 * amp);
    if (quick.heroX) quick.heroX(nx * 6 * amp);
    if (quick.heroY) quick.heroY(ny * 3 * amp);
  }

  function onDriftTick(time) {
    if (state.quality === 'off' || state.paused || !state.initialized) return;
    var now = Date.now();
    var idleMs = now - state.lastMouseTime;
    if (!state.isMobile && idleMs <= 3200) return;

    var t = time || (now * 0.001);
    var nx = Math.sin(t * 0.38) * 0.44;
    var ny = Math.cos(t * 0.28) * 0.32;
    applyParallaxTarget(nx, ny);
  }

  function startAmbientTicker() {
    if (!hasGSAP()) return;
    var g = global.gsap;
    g.ticker.wake();
    g.globalTimeline.resume();
    if (!driftTickBound) {
      driftTickBound = onDriftTick;
    }
    g.ticker.add(driftTickBound);
  }

  function stopAmbientTicker() {
    if (!hasGSAP()) return;
    var g = global.gsap;
    if (driftTickBound) {
      g.ticker.remove(driftTickBound);
    }
    if (heroAmbientTl) {
      heroAmbientTl.pause();
    }
    g.globalTimeline.pause();
    g.ticker.sleep();
  }

  function setLayerImage(container, src, altText) {
    if (!container) return null;
    if (!src) {
      container.innerHTML = '';
      return null;
    }
    var img = container.querySelector('img');
    if (!img) {
      img = global.document.createElement('img');
      img.decoding = 'async';
      img.loading = 'eager';
      container.innerHTML = '';
      container.appendChild(img);
    }
    img.alt = altText || '';
    if (img.getAttribute('src') !== src) {
      img.src = src;
    }
    return img;
  }

  function updateHeroVisibilityAndMode() {
    if (!state.stageEl || !dom.heroStage || !dom.heroRig) return;
    var cfg = state.heroConfig;
    var hasFullBody = !!(cfg && cfg.fullBodyRgba);
    var mode = hasFullBody ? 'fullbody' : 'medallion';
    var preset = MENU_CAMERA_PRESETS[state.menu] || MENU_CAMERA_PRESETS.home;

    // Na Home sem corpo inteiro RGBA, o palco do herói fica oculto para espaço negativo puro
    var shouldShow = false;
    if (cfg) {
      if (hasFullBody) {
        shouldShow = state.menu === 'home' || state.menu === 'heroes' || !!cfg.forceShow;
      } else {
        shouldShow = state.menu === 'heroes' || !!cfg.forceShow;
      }
    }

    dom.heroStage.setAttribute('data-hero-mode', mode);
    dom.heroRig.setAttribute('data-hero-mode', mode);
    state.stageEl.setAttribute('data-hero-visible', shouldShow ? 'true' : 'false');
    if (shouldShow) {
      dom.heroStage.removeAttribute('hidden');
    } else {
      dom.heroStage.setAttribute('hidden', '');
    }

    if (global.CineFXCanvas) {
      global.CineFXCanvas.setHeroAnchor(preset.anchorX || 0.74, 0.74);
    }
  }

  function resolveActiveHomeVideo() {
    var scenario = SCENARIOS[state.faction];
    if (scenario && scenario.homeVideo) return scenario.homeVideo;
    return HOME_VIDEO_HUMAN;
  }

  function syncHomeVideo() {
    if (!state.stageEl || !dom.homeVideo) return;
    if (videoPauseTimer) {
      global.clearTimeout(videoPauseTimer);
      videoPauseTimer = 0;
    }

    var videoSrc = resolveActiveHomeVideo();
    var isHomeActive = state.menu === 'home' && !!videoSrc;
    var hidden = typeof global.document !== 'undefined' && !!global.document.hidden;
    var reducedMotion = detectPrefersReducedMotion();
    var shouldPlay = isHomeActive && state.quality !== 'off' && !state.paused && !hidden && !reducedMotion;

    if (videoSrc && dom.homeVideo.getAttribute('src') !== videoSrc) {
      dom.homeVideo.setAttribute('src', videoSrc);
      dom.homeVideo.muted = true;
      dom.homeVideo.defaultMuted = true;
    }

    state.stageEl.setAttribute('data-home-video', isHomeActive ? 'active' : 'inactive');

    if (global.CineFXCanvas && typeof global.CineFXCanvas.setVideoMode === 'function') {
      global.CineFXCanvas.setVideoMode(isHomeActive || state.menu === 'match');
    }
    syncMatchCycleVideo();

    if (isHomeActive) {
      if (shouldPlay) {
        try {
          var playPromise = dom.homeVideo.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(function () { /* autoplay bloqueado: mantém frame estático */ });
          }
        } catch (_) {
          // ignore play errors
        }
      } else {
        try {
          dom.homeVideo.pause();
        } catch (_) {
          // ignore
        }
      }
    } else {
      if (state.quality === 'off') {
        try { dom.homeVideo.pause(); } catch (_) {}
      } else {
        videoPauseTimer = global.setTimeout(function () {
          videoPauseTimer = 0;
          if (state.menu !== 'home' && dom.homeVideo) {
            try { dom.homeVideo.pause(); } catch (_) {}
          }
        }, 430);
      }
    }
  }

  function setupHeroLayeredMotion() {
    if (heroAmbientTl) {
      heroAmbientTl.kill();
      heroAmbientTl = null;
    }
    var hasFullBody = !!(state.heroConfig && state.heroConfig.fullBodyRgba);
    if (!hasFullBody || !hasGSAP() || state.quality === 'off' || state.paused || !dom.heroRig) return;
    var g = global.gsap;
    var amp = state.quality === 'reduced' ? 0.4 : 1.0;

    heroAmbientTl = g.timeline({ repeat: -1, yoyo: true });
    heroAmbientTl
      .to(dom.heroLayers.cape, { x: 3 * amp, duration: 2.6, ease: 'sine.inOut' }, 0)
      .to(dom.heroLayers.hair, { x: 2 * amp, y: -1.5 * amp, duration: 2.1, ease: 'sine.inOut' }, 0)
      .to(dom.heroLayers.accessory, { y: -2 * amp, duration: 2.3, ease: 'sine.inOut' }, 0)
      .to(dom.heroLayers.magicFront, { y: -4 * amp, duration: 1.9, ease: 'sine.inOut' }, 0);
  }

  function runRiveHooks(heroConfig) {
    if (!dom.riveSlot || !state.riveHooks.length) return;
    var ctx = {
      period: state.period,
      faction: state.faction,
      quality: state.quality,
      menu: state.menu
    };
    for (var i = 0; i < state.riveHooks.length; i++) {
      try {
        state.riveHooks[i](dom.riveSlot, heroConfig, ctx);
      } catch (err) {
        if (global.console && global.console.warn) {
          global.console.warn('[CineStage25D] Rive hook error:', err);
        }
      }
    }
  }

  var matchSeekRaf = 0;
  function syncMatchCycleVideo() {
    if (!state.stageEl || !dom.matchVideo) return;
    var isMatch = state.menu === 'match';
    state.stageEl.setAttribute('data-match-video', isMatch ? 'active' : 'inactive');
    if (!isMatch) return;

    var targetTime = PERIOD_VIDEO_TIME[state.period] != null ? PERIOD_VIDEO_TIME[state.period] : 7.5;
    var vid = dom.matchVideo;
    var applySeek = function () {
      if (matchSeekRaf) {
        global.cancelAnimationFrame(matchSeekRaf);
        matchSeekRaf = 0;
      }
      var dur = vid.duration || 10;
      var clamped = Math.max(0, Math.min(dur - 0.05, targetTime));
      var startT = isFinite(vid.currentTime) ? vid.currentTime : clamped;
      if (state.quality === 'off' || Math.abs(clamped - startT) < 0.05 || !hasGSAP()) {
        try { vid.currentTime = clamped; } catch (_) {}
        return;
      }
      var t0 = performance.now();
      var span = 650;
      function step(now) {
        var p = Math.min(1, (now - t0) / span);
        var eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        try { vid.currentTime = startT + (clamped - startT) * eased; } catch (_) {}
        if (p < 1) {
          matchSeekRaf = global.requestAnimationFrame(step);
        } else {
          matchSeekRaf = 0;
        }
      }
      matchSeekRaf = global.requestAnimationFrame(step);
    };

    if (vid.readyState >= 1) {
      applySeek();
    } else {
      vid.addEventListener('loadedmetadata', applySeek, { once: true });
    }
  }

  function syncAttributes() {
    if (!state.stageEl) return;
    state.stageEl.setAttribute('data-period', state.period);
    state.stageEl.setAttribute('data-faction', state.faction);
    state.stageEl.setAttribute('data-vfx', state.quality);
    state.stageEl.setAttribute('data-menu', state.menu);
    if (global.document && global.document.documentElement) {
      global.document.documentElement.setAttribute('data-vfx', state.quality);
      global.document.documentElement.setAttribute('data-period', state.period);
      global.document.documentElement.setAttribute('data-faction', state.faction);
    }
  }

  var api = {
    SCENARIOS: SCENARIOS,

    init: function (containerEl, opts) {
      opts = opts || {};
      if (opts.layersBasePath) state.layersBasePath = opts.layersBasePath;
      if (opts.heroesBasePath) state.heroesBasePath = opts.heroesBasePath;
      if (opts.panoramaPath) state.panoramaPath = opts.panoramaPath;
      if (opts.staggerSelector) state.staggerSelector = opts.staggerSelector;

      var target = typeof containerEl === 'string'
        ? global.document.querySelector(containerEl)
        : containerEl;

      state.stageEl = buildStageDOM(target);
      state.isMobile = detectMobile();

      if (opts.period && VALID_PERIODS.indexOf(opts.period) !== -1) {
        state.period = opts.period;
      }
      if (opts.faction && VALID_FACTIONS.indexOf(opts.faction) !== -1) {
        state.faction = opts.faction;
      }
      if (opts.menu) {
        state.menu = opts.menu;
      }
      state.quality = (opts.quality && VALID_QUALITIES.indexOf(opts.quality) !== -1)
        ? opts.quality
        : readStoredQuality();

      var initPreset = MENU_CAMERA_PRESETS[state.menu] || MENU_CAMERA_PRESETS.home;
      cameraTarget.camX = initPreset.camX;
      cameraTarget.camY = initPreset.camY;
      cameraTarget.camScale = initPreset.camScale;

      syncAttributes();

      if (global.CineFXCanvas && dom.fxCanvas) {
        global.CineFXCanvas.init(dom.fxCanvas, {
          quality: state.quality,
          period: state.period,
          faction: state.faction,
          heroAnchor: { x: 0.74, y: 0.74 }
        });
      }

      setupQuickParallax();

      if (!mouseMoveBound) {
        mouseMoveBound = function (ev) {
          if (state.isMobile || state.quality === 'off' || state.paused) return;
          var vw = global.innerWidth || 1280;
          var vh = global.innerHeight || 720;
          state.mouseNormX = ((ev.clientX / vw) - 0.5) * 2;
          state.mouseNormY = ((ev.clientY / vh) - 0.5) * 2;
          state.lastMouseTime = Date.now();
          applyParallaxTarget(state.mouseNormX, state.mouseNormY);
        };
        global.addEventListener('pointermove', mouseMoveBound, { passive: true });
      }

      if (!resizeBound) {
        resizeBound = function () {
          state.isMobile = detectMobile();
        };
        global.addEventListener('resize', resizeBound, { passive: true });
      }

      if (!visibilityBound) {
        visibilityBound = function () {
          syncHomeVideo();
        };
        global.document.addEventListener('visibilitychange', visibilityBound);
      }

      state.initialized = true;

      if (opts.hero) {
        api.setHero(opts.hero);
      } else {
        updateHeroVisibilityAndMode();
      }

      syncHomeVideo();

      if (state.quality === 'off') {
        stopAmbientTicker();
      } else {
        startAmbientTicker();
        setupHeroLayeredMotion();
      }

      return api;
    },

    setPeriod: function (periodId) {
      if (VALID_PERIODS.indexOf(periodId) === -1) return api;
      state.period = periodId;
      syncAttributes();
      syncMatchCycleVideo();
      if (global.CineFXCanvas) {
        global.CineFXCanvas.setPeriod(periodId);
      }
      if (dom.arch) {
        dom.arch.style.transform = 'none';
      }
      return api;
    },

    setFaction: function (factionId) {
      if (VALID_FACTIONS.indexOf(factionId) === -1) return api;
      var changed = state.faction !== factionId;
      state.faction = factionId;
      syncAttributes();
      syncHomeVideo();

      var scen = SCENARIOS[factionId] || SCENARIOS.human;
      var targetSrc = scen.currentPanorama || state.panoramaPath;
      if (dom.archImg && targetSrc && dom.archImg.getAttribute('src') !== targetSrc) {
        if (dom.archImgNext && hasGSAP() && state.quality !== 'off' && changed) {
          dom.archImgNext.src = targetSrc;
          global.gsap.killTweensOf(dom.archImgNext);
          global.gsap.fromTo(
            dom.archImgNext,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.62,
              ease: 'power2.inOut',
              onComplete: function () {
                dom.archImg.src = targetSrc;
                dom.archImgNext.style.opacity = '0';
              }
            }
          );
          if (dom.camera) {
            global.gsap.fromTo(
              dom.camera,
              { scale: cameraTarget.camScale + 0.025 },
              { scale: cameraTarget.camScale, duration: 0.85, ease: 'power2.out', overwrite: 'auto' }
            );
          }
        } else {
          dom.archImg.src = targetSrc;
        }
      }

      if (global.CineFXCanvas) {
        global.CineFXCanvas.setFaction(factionId);
        if (state.quality !== 'off') {
          global.CineFXCanvas.triggerBurst(0.74, 0.74, factionId);
        }
      }
      return api;
    },

    setHero: function (heroConfig) {
      if (!heroConfig || !dom.heroRig) return api;
      var cfg = typeof heroConfig === 'string'
        ? { id: heroConfig.replace(/^.*\//, '').replace(/\.\w+$/, ''), image: heroConfig.indexOf('/') !== -1 ? heroConfig : null }
        : Object.assign({}, heroConfig);

      state.heroConfig = cfg;

      if (cfg.faction && VALID_FACTIONS.indexOf(cfg.faction) !== -1 && cfg.syncFaction !== false) {
        state.faction = cfg.faction;
        syncAttributes();
        if (global.CineFXCanvas) {
          global.CineFXCanvas.setFaction(cfg.faction);
        }
      }

      var hasFullBody = !!cfg.fullBodyRgba;
      var layers = cfg.layers || {};
      var fallbackBody = cfg.fullBodyRgba || cfg.image || (cfg.id ? (state.heroesBasePath + '/' + cfg.id + '.webp') : '');
      var altName = cfg.name || cfg.id || 'Herói em destaque';

      if (cfg.id) dom.heroRig.setAttribute('data-hero-id', cfg.id);

      if (hasFullBody) {
        setLayerImage(dom.heroLayers.auraBack, layers.auraBack || '', '');
        setLayerImage(dom.heroLayers.cape, layers.cape || '', '');
        setLayerImage(dom.heroLayers.body, layers.body || fallbackBody, altName);
        setLayerImage(dom.heroLayers.hair, layers.hair || '', '');
        setLayerImage(dom.heroLayers.accessory, layers.accessory || '', '');
        setLayerImage(dom.heroLayers.magicFront, layers.magicFront || '', '');
      } else {
        setLayerImage(dom.heroLayers.auraBack, '', '');
        setLayerImage(dom.heroLayers.cape, '', '');
        setLayerImage(dom.heroLayers.body, fallbackBody, altName);
        setLayerImage(dom.heroLayers.hair, '', '');
        setLayerImage(dom.heroLayers.accessory, '', '');
        setLayerImage(dom.heroLayers.magicFront, '', '');
      }

      updateHeroVisibilityAndMode();

      var nextKey = (cfg.id || '') + '|' + (layers.body || fallbackBody) + '|' + (hasFullBody ? 'full' : 'med');
      if (nextKey !== currentHeroKey) {
        currentHeroKey = nextKey;
        if (hasGSAP() && state.quality !== 'off' && !dom.heroStage.hasAttribute('hidden')) {
          global.gsap.fromTo(
            dom.heroRig,
            { x: 18, scale: 0.98 },
            { x: 0, scale: 1, duration: 0.44, ease: 'power3.out', overwrite: 'auto' }
          );
          if (global.CineFXCanvas) {
            global.CineFXCanvas.triggerBurst(0.74, 0.74, state.faction);
          }
        }
      }

      setupHeroLayeredMotion();
      runRiveHooks(cfg);
      return api;
    },

    registerRiveSlot: function (callback) {
      if (typeof callback !== 'function') return function () {};
      state.riveHooks.push(callback);
      if (dom.riveSlot && state.heroConfig) {
        runRiveHooks(state.heroConfig);
      }
      return function unregister() {
        var idx = state.riveHooks.indexOf(callback);
        if (idx !== -1) state.riveHooks.splice(idx, 1);
      };
    },

    transitionMenu: function (menuId, customContainer) {
      state.menu = menuId || 'home';
      syncAttributes();
      updateHeroVisibilityAndMode();
      syncHomeVideo();

      var preset = MENU_CAMERA_PRESETS[state.menu] || MENU_CAMERA_PRESETS.home;
      cameraTarget.camX = preset.camX;
      cameraTarget.camY = preset.camY;
      cameraTarget.camScale = preset.camScale;

      var staggerTargets = null;
      if (customContainer) {
        staggerTargets = customContainer.querySelectorAll(state.staggerSelector);
      } else if (global.document) {
        staggerTargets = global.document.querySelectorAll(state.staggerSelector);
      }

      if (hasGSAP() && state.quality !== 'off') {
        var g = global.gsap;
        if (dom.camera) {
          g.to(dom.camera, {
            x: preset.camX,
            y: preset.camY,
            scale: preset.camScale,
            duration: 0.72,
            ease: 'power3.out',
            overwrite: 'auto'
          });
        }
        if (staggerTargets && staggerTargets.length) {
          g.fromTo(
            staggerTargets,
            { y: 10, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.34, stagger: 0.04, ease: 'power2.out', overwrite: 'auto' }
          );
        }
      } else if (dom.camera) {
        dom.camera.style.transform = 'translate3d(' + preset.camX + 'px,' + preset.camY + 'px,0) scale(' + preset.camScale + ')';
      }

      return api;
    },

    setQuality: function (quality) {
      if (VALID_QUALITIES.indexOf(quality) === -1) return api;
      state.quality = quality;
      writeStoredQuality(quality);
      syncAttributes();

      if (global.CineFXCanvas) {
        global.CineFXCanvas.setQuality(quality);
      }

      if (quality === 'off') {
        stopAmbientTicker();
      } else if (!state.paused) {
        startAmbientTicker();
        setupHeroLayeredMotion();
      }
      syncHomeVideo();
      return api;
    },

    getQuality: function () {
      return state.quality;
    },

    setPaused: function (flag) {
      state.paused = !!flag;
      if (global.CineFXCanvas) {
        global.CineFXCanvas.setPaused(state.paused);
      }
      if (state.paused || state.quality === 'off') {
        stopAmbientTicker();
      } else {
        startAmbientTicker();
        setupHeroLayeredMotion();
      }
      syncHomeVideo();
      return api;
    },

    getStats: function () {
      var fxStats = global.CineFXCanvas && typeof global.CineFXCanvas.getStats === 'function'
        ? global.CineFXCanvas.getStats()
        : { fps: 0, avgFrameMs: 0, quality: state.quality, particleCount: 0, running: false };

      return Object.assign({}, fxStats, {
        period: state.period,
        faction: state.faction,
        menu: state.menu,
        quality: state.quality,
        paused: state.paused,
        heroId: state.heroConfig ? state.heroConfig.id || null : null,
        heroMode: dom.heroRig ? dom.heroRig.getAttribute('data-hero-mode') : null,
        heroVisible: state.stageEl ? state.stageEl.getAttribute('data-hero-visible') === 'true' : false,
        homeVideoActive: state.stageEl ? state.stageEl.getAttribute('data-home-video') === 'active' : false,
        homeVideoPaused: dom.homeVideo ? !!dom.homeVideo.paused : true,
        scenarioId: SCENARIOS[state.faction] ? SCENARIOS[state.faction].id : null,
        riveHookCount: state.riveHooks.length
      });
    }
  };

  global.CineStage25D = api;
})(window);
