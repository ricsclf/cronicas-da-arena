/* ==========================================================================
   Guerra das Cinco Coroas — CineFXCanvas (cine-fx-canvas.js)
   Motor Canvas 2D otimizado por sprites offscreen pré-renderizados,
   com interface plugável documentada para futura troca por PixiJS.
   Exporta: window.CineFXCanvas
   ========================================================================== */
(function (global) {
  'use strict';

  var FACTION_PALETTES = {
    human: {
      hex: '#D4B25A',
      rgb: '212, 178, 90',
      accentRgb: '247, 238, 219',
      behavior: 'solar-rise'
    },
    elf: {
      hex: '#3D8A58',
      rgb: '61, 138, 88',
      accentRgb: '188, 244, 206',
      behavior: 'arcane-spiral'
    },
    vampire: {
      hex: '#8A2E3F',
      rgb: '138, 46, 63',
      accentRgb: '234, 146, 164',
      behavior: 'crimson-drift'
    },
    werewolf: {
      hex: '#4A7AA6',
      rgb: '74, 122, 166',
      accentRgb: '207, 228, 255',
      behavior: 'lunar-streak'
    },
    dwarf: {
      hex: '#B66B2E',
      rgb: '182, 107, 46',
      accentRgb: '255, 212, 156',
      behavior: 'forge-sparks'
    }
  };

  var PERIOD_FX = {
    dawn: {
      rayColor: '242, 186, 118',
      rayAlpha: 0.16,
      fogColor: '212, 176, 148',
      fogAlpha: 0.14,
      fireflies: 0.2,
      leafAlpha: 0.72,
      rayAngle: -0.44
    },
    day: {
      rayColor: '255, 236, 182',
      rayAlpha: 0.2,
      fogColor: '220, 232, 245',
      fogAlpha: 0.08,
      fireflies: 0.0,
      leafAlpha: 0.85,
      rayAngle: -0.26
    },
    dusk: {
      rayColor: '224, 132, 74',
      rayAlpha: 0.18,
      fogColor: '184, 126, 118',
      fogAlpha: 0.16,
      fireflies: 0.75,
      leafAlpha: 0.82,
      rayAngle: 0.42
    },
    night: {
      rayColor: '146, 188, 238',
      rayAlpha: 0.12,
      fogColor: '94, 134, 184',
      fogAlpha: 0.18,
      fireflies: 1.0,
      leafAlpha: 0.65,
      rayAngle: 0.28
    },
    midnight: {
      rayColor: '132, 176, 232',
      rayAlpha: 0.15,
      fogColor: '74, 112, 164',
      fogAlpha: 0.22,
      fireflies: 0.9,
      leafAlpha: 0.58,
      rayAngle: 0.18
    }
  };

  function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function isMobileViewport() {
    var w = global.innerWidth || 1280;
    var coarse = false;
    try {
      coarse = !!(global.matchMedia && global.matchMedia('(pointer: coarse)').matches);
    } catch (_) {
      coarse = false;
    }
    return w <= 768 || coarse;
  }

  function computeDpr(quality) {
    var nativeDpr = global.devicePixelRatio || 1;
    var mobile = isMobileViewport();
    if (quality === 'reduced') {
      return clamp(nativeDpr, 1, mobile ? 1.0 : 1.25);
    }
    return clamp(nativeDpr, 1, mobile ? 1.5 : 2.0);
  }

  /**
   * @typedef {Object} CineFXBackendAdapter
   * Contrato plugável para motores de renderização (Canvas 2D atual ou PixiJS futuro).
   * @property {function(HTMLCanvasElement, Object): void} init
   * @property {function(number, number, number): void} resize
   * @property {function(Object): void} configure
   * @property {function(number, Object): number} render - Retorna contagem ativa de partículas
   * @property {function(number, number, string): void} [triggerBurst]
   * @property {function(): void} destroy
   */

  function createCanvas2DBackend() {
    var canvas = null;
    var ctx = null;
    var width = 1280;
    var height = 720;
    var dpr = 1;
    var quality = 'high';
    var period = 'night';
    var faction = 'human';
    var videoMode = false;
    var heroAnchor = { x: 0.74, y: 0.74 };

    var sprites = Object.create(null);
    var fogPuffs = [];
    var rays = [];
    var brazierEmbers = [];
    var leaves = [];
    var fireflies = [];
    var magicMotes = [];
    var burstMotes = [];
    var elapsed = 0;

    var SCENARIO_EMITTER_ANCHORS = {
      human:    [{ x: 0.84, y: 0.65 }, { x: 0.54, y: 0.38 }, { x: 0.72, y: 0.56 }],
      elf:      [{ x: 0.79, y: 0.64 }, { x: 0.66, y: 0.54 }, { x: 0.69, y: 0.24 }],
      vampire:  [{ x: 0.76, y: 0.68 }, { x: 0.68, y: 0.20 }, { x: 0.56, y: 0.58 }],
      werewolf: [{ x: 0.83, y: 0.68 }, { x: 0.58, y: 0.24 }, { x: 0.45, y: 0.54 }],
      dwarf:    [{ x: 0.79, y: 0.48 }, { x: 0.95, y: 0.58 }, { x: 0.61, y: 0.56 }]
    };

    var SCENARIO_HOTSPOTS = {
      human: [
        { x: 0.84, y: 0.64, r: 0.14, color: '255, 178, 72', speed: 3.4, base: 0.44 },
        { x: 0.53, y: 0.36, r: 0.20, color: '255, 224, 148', speed: 1.1, base: 0.30 }
      ],
      elf: [
        { x: 0.79, y: 0.64, r: 0.13, color: '96, 245, 212', speed: 2.2, base: 0.42 },
        { x: 0.68, y: 0.16, r: 0.22, color: '232, 250, 172', speed: 1.0, base: 0.28 }
      ],
      vampire: [
        { x: 0.76, y: 0.66, r: 0.14, color: '238, 76, 148', speed: 3.1, base: 0.44 },
        { x: 0.68, y: 0.18, r: 0.20, color: '176, 206, 255', speed: 0.9, base: 0.28 }
      ],
      werewolf: [
        { x: 0.83, y: 0.66, r: 0.16, color: '255, 142, 48', speed: 3.6, base: 0.46 },
        { x: 0.58, y: 0.22, r: 0.20, color: '255, 108, 42', speed: 1.4, base: 0.30 }
      ],
      dwarf: [
        { x: 0.79, y: 0.48, r: 0.17, color: '255, 148, 44', speed: 2.9, base: 0.46 },
        { x: 0.95, y: 0.56, r: 0.14, color: '255, 168, 60', speed: 3.7, base: 0.42 }
      ]
    };

    function makeOffscreen(size) {
      var c = global.document.createElement('canvas');
      c.width = size;
      c.height = size;
      return c;
    }

    function buildGlowSprite(key, rgb, accentRgb, size) {
      if (sprites[key]) return sprites[key];
      var c = makeOffscreen(size);
      var g = c.getContext('2d');
      var half = size / 2;
      var grad = g.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, 'rgba(' + (accentRgb || rgb) + ', 1)');
      grad.addColorStop(0.24, 'rgba(' + rgb + ', 0.72)');
      grad.addColorStop(0.6, 'rgba(' + rgb + ', 0.18)');
      grad.addColorStop(1, 'rgba(' + rgb + ', 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      sprites[key] = c;
      return c;
    }

    function buildFogSprite(key, rgb) {
      if (sprites[key]) return sprites[key];
      var size = 160;
      var c = makeOffscreen(size);
      var g = c.getContext('2d');
      var half = size / 2;
      var grad = g.createRadialGradient(half, half, 6, half, half, half);
      grad.addColorStop(0, 'rgba(' + rgb + ', 0.36)');
      grad.addColorStop(0.45, 'rgba(' + rgb + ', 0.16)');
      grad.addColorStop(1, 'rgba(' + rgb + ', 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      sprites[key] = c;
      return c;
    }

    function buildLeafSprite(key, fillColor, veinColor) {
      if (sprites[key]) return sprites[key];
      var size = 32;
      var c = makeOffscreen(size);
      var g = c.getContext('2d');
      g.translate(16, 16);
      g.beginPath();
      g.moveTo(0, -11);
      g.bezierCurveTo(8, -6, 9, 5, 0, 11);
      g.bezierCurveTo(-9, 5, -8, -6, 0, -11);
      g.fillStyle = fillColor;
      g.fill();
      g.strokeStyle = veinColor;
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(0, -9);
      g.lineTo(0, 10);
      g.stroke();
      sprites[key] = c;
      return c;
    }

    function buildRaySprite(key, rgb) {
      if (sprites[key]) return sprites[key];
      var w = 128;
      var h = 256;
      var c = global.document.createElement('canvas');
      c.width = w;
      c.height = h;
      var g = c.getContext('2d');
      var hGrad = g.createLinearGradient(0, 0, w, 0);
      hGrad.addColorStop(0, 'rgba(' + rgb + ', 0)');
      hGrad.addColorStop(0.5, 'rgba(' + rgb + ', 1)');
      hGrad.addColorStop(1, 'rgba(' + rgb + ', 0)');
      g.fillStyle = hGrad;
      g.fillRect(0, 0, w, h);

      g.globalCompositeOperation = 'destination-in';
      var vGrad = g.createLinearGradient(0, 0, 0, h);
      vGrad.addColorStop(0, 'rgba(255,255,255,0)');
      vGrad.addColorStop(0.22, 'rgba(255,255,255,0.9)');
      vGrad.addColorStop(0.8, 'rgba(255,255,255,0.38)');
      vGrad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = vGrad;
      g.fillRect(0, 0, w, h);
      sprites[key] = c;
      return c;
    }

    function ensureSprites() {
      buildGlowSprite('firefly', '255, 224, 128', '255, 249, 214', 48);
      buildGlowSprite('ember', '238, 134, 52', '255, 226, 162', 36);
      buildLeafSprite('leaf-crimson', 'rgba(164, 58, 42, 0.82)', 'rgba(232, 168, 120, 0.5)');
      buildLeafSprite('leaf-amber', 'rgba(196, 114, 46, 0.80)', 'rgba(246, 206, 138, 0.5)');
      buildLeafSprite('leaf-emerald', 'rgba(64, 138, 88, 0.80)', 'rgba(176, 232, 192, 0.48)');

      Object.keys(FACTION_PALETTES).forEach(function (fKey) {
        var pal = FACTION_PALETTES[fKey];
        buildGlowSprite('magic-' + fKey, pal.rgb, pal.accentRgb, 56);
      });

      Object.keys(PERIOD_FX).forEach(function (pKey) {
        var fx = PERIOD_FX[pKey];
        buildFogSprite('fog-' + pKey, fx.fogColor);
        buildRaySprite('ray-' + pKey, fx.rayColor);
      });
    }

    function populatePools() {
      var reduced = quality === 'reduced';
      var mobile = isMobileViewport();
      var densityScale = reduced ? (mobile ? 0.35 : 0.45) : (mobile ? 0.65 : 1.0);

      var fogTarget = Math.max(3, Math.round(8 * densityScale));
      var rayTarget = reduced ? 2 : 4;
      var emberTarget = Math.max(5, Math.round(16 * densityScale));
      var leafTarget = Math.max(4, Math.round(12 * densityScale));
      var fireflyTarget = Math.max(5, Math.round(20 * densityScale));
      var magicTarget = Math.max(6, Math.round(22 * densityScale));

      fogPuffs = [];
      for (var i = 0; i < fogTarget; i++) {
        fogPuffs.push({
          x: rand(-0.15, 1.15) * width,
          y: rand(0.68, 0.96) * height,
          w: rand(260, 520),
          h: rand(85, 170),
          vx: rand(5, 14) * (i % 2 === 0 ? 1 : -0.7),
          phase: rand(0, Math.PI * 2),
          alpha: rand(0.35, 0.78)
        });
      }

      rays = [];
      for (var r = 0; r < rayTarget; r++) {
        rays.push({
          x: rand(0.14, 0.86) * width,
          w: rand(80, 175),
          h: height * rand(0.72, 1.02),
          phase: rand(0, Math.PI * 2),
          speed: rand(0.22, 0.48),
          alpha: rand(0.35, 0.75)
        });
      }

      brazierEmbers = [];
      for (var e = 0; e < emberTarget; e++) {
        brazierEmbers.push(spawnBrazierEmber(e, true));
      }

      leaves = [];
      for (var l = 0; l < leafTarget; l++) {
        leaves.push({
          x: rand(0, width),
          y: rand(-40, height),
          vx: rand(14, 34),
          vy: rand(18, 42),
          size: rand(10, 20),
          rot: rand(0, Math.PI * 2),
          vRot: rand(-1.4, 1.4),
          swayAmp: rand(14, 34),
          phase: rand(0, Math.PI * 2),
          variant: l % 2 === 0 ? 'leaf-crimson' : 'leaf-amber'
        });
      }

      fireflies = [];
      for (var f = 0; f < fireflyTarget; f++) {
        fireflies.push({
          x: rand(0.05, 0.96) * width,
          y: rand(0.28, 0.92) * height,
          vx: rand(-12, 12),
          vy: rand(-10, 8),
          size: rand(10, 22),
          phase: rand(0, Math.PI * 2),
          pulseSpeed: rand(1.4, 3.2)
        });
      }

      magicMotes = [];
      for (var m = 0; m < magicTarget; m++) {
        magicMotes.push(spawnMagicMote(true));
      }
    }

    function spawnBrazierEmber(idx, randomLife) {
      var list = SCENARIO_EMITTER_ANCHORS[faction] || SCENARIO_EMITTER_ANCHORS.human;
      var anchor = list[idx % list.length];
      return {
        anchorIdx: idx,
        x: anchor.x * width + rand(-18, 18),
        y: anchor.y * height + rand(-10, 12),
        vx: rand(-10, 10),
        vy: rand(-44, -20),
        size: rand(8, 16),
        life: randomLife ? rand(0, 1) : 0,
        maxLife: rand(1.4, 3.0),
        phase: rand(0, Math.PI * 2)
      };
    }

    function spawnMagicMote(randomLife) {
      var nearHero = Math.random() < 0.72;
      var sideSign = Math.random() < 0.5 ? -1 : 1;
      var cx = nearHero ? heroAnchor.x * width : rand(0.08, 0.92) * width;
      var cy = nearHero ? heroAnchor.y * height : rand(0.38, 0.92) * height;
      var offsetX = nearHero ? (sideSign * rand(65, 195)) : rand(-90, 90);
      var offsetY = nearHero ? rand(-80, 120) : rand(-120, 120);
      return {
        x: cx + offsetX,
        y: cy + offsetY,
        originX: cx,
        vx: rand(-16, 16),
        vy: rand(-34, -12),
        size: rand(10, 22),
        life: randomLife ? rand(0, 1) : 0,
        maxLife: rand(2.2, 4.8),
        phase: rand(0, Math.PI * 2)
      };
    }

    return {
      name: 'canvas2d',

      init: function (targetCanvas, opts) {
        canvas = targetCanvas;
        ctx = canvas.getContext('2d', { alpha: true });
        if (opts) {
          quality = opts.quality || quality;
          period = opts.period || period;
          faction = opts.faction || faction;
          if (typeof opts.videoMode === 'boolean') videoMode = opts.videoMode;
          if (opts.heroAnchor) heroAnchor = opts.heroAnchor;
        }
        ensureSprites();
        populatePools();
      },

      resize: function (w, h, nextDpr) {
        width = Math.max(1, w);
        height = Math.max(1, h);
        dpr = nextDpr || 1;
        if (canvas) {
          canvas.width = Math.round(width * dpr);
          canvas.height = Math.round(height * dpr);
        }
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        populatePools();
      },

      configure: function (cfg) {
        var needsRepopulate = false;
        if (cfg.quality && cfg.quality !== quality) {
          quality = cfg.quality;
          needsRepopulate = true;
        }
        if (cfg.period) period = cfg.period;
        if (cfg.faction) faction = cfg.faction;
        if (typeof cfg.videoMode === 'boolean') videoMode = cfg.videoMode;
        if (cfg.heroAnchor) heroAnchor = cfg.heroAnchor;
        if (needsRepopulate) {
          populatePools();
        }
      },

      triggerBurst: function (normX, normY, burstFaction) {
        if (quality === 'off') return;
        var count = quality === 'reduced' ? 8 : 16;
        var nx = typeof normX === 'number' ? normX : heroAnchor.x;
        var ny = typeof normY === 'number' ? normY : heroAnchor.y;
        // Evita clarão aditivo sobre o rosto do herói: ancora o burst no torso/base
        if (nx > 0.52 && ny < 0.68) {
          ny = 0.72;
        }
        var cx = nx * width;
        var cy = ny * height;
        var targetFaction = burstFaction || faction;
        for (var i = 0; i < count; i++) {
          var ang = rand(0, Math.PI * 2);
          var ringR = rand(48, 125);
          var spd = rand(28, 95);
          burstMotes.push({
            x: cx + Math.cos(ang) * ringR,
            y: cy + Math.sin(ang) * ringR * 0.65,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 20,
            size: rand(12, 24),
            life: 0,
            maxLife: rand(0.6, 1.1),
            spriteKey: 'magic-' + (FACTION_PALETTES[targetFaction] ? targetFaction : faction)
          });
        }
        if (burstMotes.length > 32) {
          burstMotes.splice(0, burstMotes.length - 32);
        }
      },

      render: function (dt) {
        if (!ctx || quality === 'off') return 0;
        elapsed += dt;
        var count = 0;
        var fx = PERIOD_FX[period] || PERIOD_FX.night;
        var pal = FACTION_PALETTES[faction] || FACTION_PALETTES.human;
        var reduced = quality === 'reduced';

        ctx.clearRect(0, 0, width, height);

        // 1. Raios de sol / feixes lunares (omitidos quando vídeo de abertura está ativo)
        if (!videoMode && !reduced && fx.rayAlpha > 0.01) {
          var raySprite = sprites['ray-' + period] || sprites['ray-night'];
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          for (var r = 0; r < rays.length; r++) {
            var ray = rays[r];
            var pulse = 0.68 + 0.32 * Math.sin(elapsed * ray.speed + ray.phase);
            ctx.globalAlpha = fx.rayAlpha * ray.alpha * pulse;
            ctx.save();
            ctx.translate(ray.x + Math.sin(elapsed * 0.2 + ray.phase) * 18, -height * 0.06);
            ctx.rotate(fx.rayAngle);
            ctx.drawImage(raySprite, -ray.w * 0.5, 0, ray.w, ray.h);
            ctx.restore();
            count++;
          }
          ctx.restore();
        }

        // 2. Névoa volumétrica simulada
        if (fx.fogAlpha > 0.01) {
          var fogSprite = sprites['fog-' + period] || sprites['fog-night'];
          ctx.save();
          for (var i = 0; i < fogPuffs.length; i++) {
            var puff = fogPuffs[i];
            puff.x += puff.vx * dt;
            if (puff.x > width + puff.w * 0.6) puff.x = -puff.w * 0.6;
            if (puff.x < -puff.w * 0.6) puff.x = width + puff.w * 0.6;
            var bobY = puff.y + Math.sin(elapsed * 0.4 + puff.phase) * 8;
            ctx.globalAlpha = fx.fogAlpha * puff.alpha * (reduced ? 0.65 : 1) * (videoMode ? 0.42 : 1);
            ctx.drawImage(fogSprite, puff.x - puff.w * 0.5, bobY - puff.h * 0.5, puff.w, puff.h);
            count++;
          }
          ctx.restore();
        }

        // 2.4 Brilho pulsante nos pontos de luz da pintura do povo (fogo, forja, cristal, lua)
        var hotspots = SCENARIO_HOTSPOTS[faction];
        if (!videoMode && hotspots && hotspots.length) {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          for (var hs = 0; hs < hotspots.length; hs++) {
            var hsp = hotspots[hs];
            var hsKey = 'hs-' + faction + '-' + hs;
            var hsSprite = sprites[hsKey] || buildGlowSprite(hsKey, hsp.color, hsp.color, 128);
            var hPulse = 0.68 + 0.32 * Math.sin(elapsed * hsp.speed + hs * 2.1);
            ctx.globalAlpha = hsp.base * hPulse * (reduced ? 0.55 : 1);
            var rad = hsp.r * Math.min(width, height) * 2;
            ctx.drawImage(hsSprite, hsp.x * width - rad * 0.5, hsp.y * height - rad * 0.5, rad, rad);
            count++;
          }
          ctx.restore();
        }

        // 2.5 Brasas subindo dos braseiros (omitidas em modo vídeo, que já possui fogo próprio)
        var emberSprite = sprites.ember;
        if (!videoMode && emberSprite) {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          for (var eb = 0; eb < brazierEmbers.length; eb++) {
            var em = brazierEmbers[eb];
            em.life += dt;
            if (em.life >= em.maxLife) {
              brazierEmbers[eb] = spawnBrazierEmber(em.anchorIdx, false);
              continue;
            }
            var et = em.life / em.maxLife;
            em.x += (em.vx + Math.sin(elapsed * 2.4 + em.phase) * 10) * dt;
            em.y += em.vy * dt;
            var eAlpha = Math.sin(et * Math.PI) * (reduced ? 0.45 : 0.72);
            ctx.globalAlpha = eAlpha;
            ctx.drawImage(emberSprite, em.x - em.size * 0.5, em.y - em.size * 0.5, em.size, em.size);
            count++;
          }
          ctx.restore();
        }

        // 3. Folhas animadas caindo (omitidas em modo vídeo, que já possui folhas caindo)
        var useElfLeaves = faction === 'elf';
        if (!videoMode) {
          ctx.save();
          ctx.globalAlpha = fx.leafAlpha;
          for (var l = 0; l < leaves.length; l++) {
            var leaf = leaves[l];
            leaf.x += (leaf.vx + Math.sin(elapsed * 1.4 + leaf.phase) * leaf.swayAmp) * dt;
            leaf.y += leaf.vy * dt;
            leaf.rot += leaf.vRot * dt;
            if (leaf.y > height + 30) {
              leaf.y = -30;
              leaf.x = rand(-40, width * 0.92);
            }
            if (leaf.x > width + 36) {
              leaf.x = -30;
            }
            var leafSprite = sprites[useElfLeaves ? 'leaf-emerald' : leaf.variant];
            ctx.save();
            ctx.translate(leaf.x, leaf.y);
            ctx.rotate(leaf.rot);
            ctx.drawImage(leafSprite, -leaf.size * 0.5, -leaf.size * 0.5, leaf.size, leaf.size);
            ctx.restore();
            count++;
          }
          ctx.restore();
        }

        // 4. Vagalumes (suavizados em modo vídeo)
        if (fx.fireflies > 0.02) {
          var ffSprite = sprites.firefly;
          var ffLimit = videoMode ? Math.min(fireflies.length, 6) : fireflies.length;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (var f = 0; f < ffLimit; f++) {
            var ff = fireflies[f];
            ff.x += (ff.vx + Math.sin(elapsed * 0.9 + ff.phase) * 10) * dt;
            ff.y += (ff.vy + Math.cos(elapsed * 1.1 + ff.phase) * 8) * dt;
            if (ff.x < -20) ff.x = width + 16;
            if (ff.x > width + 20) ff.x = -16;
            if (ff.y < height * 0.16) ff.y = height * 0.9;
            if (ff.y > height + 16) ff.y = height * 0.25;
            var glow = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * ff.pulseSpeed + ff.phase), 2);
            ctx.globalAlpha = fx.fireflies * glow * (videoMode ? 0.55 : 1);
            ctx.drawImage(ffSprite, ff.x - ff.size * 0.5, ff.y - ff.size * 0.5, ff.size, ff.size);
            count++;
          }
          ctx.restore();
        }

        // 5. Magia exclusiva dos 5 povos (suavizada em modo vídeo)
        var magicSprite = sprites['magic-' + faction] || sprites['magic-human'];
        var magicLimit = videoMode ? Math.min(magicMotes.length, 6) : magicMotes.length;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (var m = 0; m < magicLimit; m++) {
          var mote = magicMotes[m];
          mote.life += dt;
          if (mote.life >= mote.maxLife) {
            magicMotes[m] = spawnMagicMote(false);
            continue;
          }
          var t = mote.life / mote.maxLife;
          var env = Math.sin(t * Math.PI);

          if (pal.behavior === 'arcane-spiral') {
            mote.x += (Math.cos(elapsed * 2.2 + mote.phase) * 28 + mote.vx * 0.3) * dt;
            mote.y += mote.vy * 0.9 * dt;
          } else if (pal.behavior === 'lunar-streak') {
            mote.x += (mote.vx * 1.6 + 22) * dt;
            mote.y += (mote.vy * 0.45 + Math.sin(elapsed * 2 + mote.phase) * 10) * dt;
          } else if (pal.behavior === 'forge-sparks') {
            mote.x += (mote.vx * 1.4 + Math.sin(elapsed * 5 + mote.phase) * 14) * dt;
            mote.y += mote.vy * 1.45 * dt;
          } else if (pal.behavior === 'crimson-drift') {
            mote.x += Math.sin(elapsed * 1.2 + mote.phase) * 18 * dt;
            mote.y += mote.vy * 0.7 * dt;
          } else {
            mote.x += (mote.vx * 0.5 + Math.sin(elapsed * 1.5 + mote.phase) * 10) * dt;
            mote.y += mote.vy * dt;
          }

          var drawSize = mote.size * (0.65 + 0.45 * env);
          ctx.globalAlpha = env * (reduced ? 0.45 : 0.65) * (videoMode ? 0.5 : 1);
          ctx.drawImage(magicSprite, mote.x - drawSize * 0.5, mote.y - drawSize * 0.5, drawSize, drawSize);
          count++;
        }

        // 6. Bursts temporários (troca de herói / feedback Game Feel)
        ctx.globalCompositeOperation = 'screen';
        for (var b = burstMotes.length - 1; b >= 0; b--) {
          var bm = burstMotes[b];
          bm.life += dt;
          if (bm.life >= bm.maxLife) {
            burstMotes.splice(b, 1);
            continue;
          }
          bm.x += bm.vx * dt;
          bm.y += bm.vy * dt;
          bm.vx *= 0.97;
          bm.vy *= 0.97;
          var bt = 1 - bm.life / bm.maxLife;
          var bSprite = sprites[bm.spriteKey] || magicSprite;
          ctx.globalAlpha = bt * 0.52;
          ctx.drawImage(bSprite, bm.x - bm.size * 0.5, bm.y - bm.size * 0.5, bm.size, bm.size);
          count++;
        }
        ctx.restore();

        return count;
      },

      destroy: function () {
        if (ctx && canvas) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        fogPuffs = [];
        rays = [];
        brazierEmbers = [];
        leaves = [];
        fireflies = [];
        magicMotes = [];
        burstMotes = [];
        canvas = null;
        ctx = null;
      }
    };
  }

  function createEngineInstance() {
    var backends = Object.create(null);
    backends.canvas2d = createCanvas2DBackend();

    var activeBackendName = 'canvas2d';
    var activeBackend = backends.canvas2d;

    var canvasEl = null;
    var quality = 'high';
    var period = 'night';
    var faction = 'human';
    var videoMode = false;
    var heroAnchor = { x: 0.74, y: 0.74 };
    var paused = false;
    var hidden = typeof global.document !== 'undefined' ? !!global.document.hidden : false;
    var running = false;
    var rafId = 0;
    var lastTs = 0;
    var dpr = 1;
    var particleCount = 0;

    var frameSamples = [];
    var MAX_SAMPLES = 30;
    var fps = 0;
    var avgFrameMs = 0;

    var resizeTimer = 0;
    var initialized = false;

    function shouldAnimate() {
      return initialized && quality !== 'off' && !paused && !hidden && !!canvasEl;
    }

    function clearCanvasNow() {
      if (!canvasEl) return;
      var ctx = canvasEl.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
        ctx.restore();
      }
    }

    function stopLoop(clearScreen) {
      if (rafId) {
        global.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      running = false;
      lastTs = 0;
      if (clearScreen) {
        particleCount = 0;
        fps = 0;
        avgFrameMs = 0;
        frameSamples = [];
        clearCanvasNow();
      }
    }

    function syncSize() {
      if (!canvasEl || !activeBackend) return;
      var rect = canvasEl.getBoundingClientRect();
      var w = Math.max(1, Math.round(rect.width || global.innerWidth || 1280));
      var h = Math.max(1, Math.round(rect.height || global.innerHeight || 720));
      dpr = computeDpr(quality);
      activeBackend.resize(w, h, dpr);
    }

    function tick(ts) {
      if (!shouldAnimate()) {
        stopLoop(quality === 'off');
        return;
      }

      if (!lastTs) {
        lastTs = ts;
      }
      var rawMs = ts - lastTs;
      lastTs = ts;
      var dt = clamp(rawMs / 1000, 0.001, 0.05);

      if (rawMs > 0 && rawMs < 120) {
        frameSamples.push(rawMs);
        if (frameSamples.length > MAX_SAMPLES) {
          frameSamples.shift();
        }
        var sum = 0;
        for (var i = 0; i < frameSamples.length; i++) sum += frameSamples[i];
        avgFrameMs = Math.round((sum / frameSamples.length) * 100) / 100;
        fps = avgFrameMs > 0 ? Math.round((1000 / avgFrameMs) * 10) / 10 : 0;
      }

      particleCount = activeBackend.render(dt, {
        quality: quality,
        period: period,
        faction: faction,
        heroAnchor: heroAnchor
      }) || 0;

      rafId = global.requestAnimationFrame(tick);
    }

    function startLoop() {
      if (!shouldAnimate()) {
        stopLoop(quality === 'off');
        return;
      }
      if (running) return;
      running = true;
      lastTs = 0;
      rafId = global.requestAnimationFrame(tick);
    }

    function onVisibilityChange() {
      hidden = !!global.document.hidden;
      if (hidden) {
        stopLoop(false);
      } else {
        startLoop();
      }
    }

    function onResize() {
      if (resizeTimer) global.clearTimeout(resizeTimer);
      resizeTimer = global.setTimeout(function () {
        resizeTimer = 0;
        syncSize();
      }, 90);
    }

    var api = {
      init: function (target, opts) {
        opts = opts || {};
        canvasEl = typeof target === 'string'
          ? global.document.querySelector(target)
          : target;
        if (!canvasEl) return api;

        quality = opts.quality || quality;
        period = opts.period || period;
        faction = opts.faction || faction;
        if (opts.heroAnchor) heroAnchor = opts.heroAnchor;

        if (!initialized) {
          global.document.addEventListener('visibilitychange', onVisibilityChange);
          global.addEventListener('resize', onResize, { passive: true });
          initialized = true;
        }

        activeBackend.init(canvasEl, {
          quality: quality,
          period: period,
          faction: faction,
          heroAnchor: heroAnchor
        });
        syncSize();

        if (quality === 'off') {
          stopLoop(true);
        } else {
          startLoop();
        }
        return api;
      },

      start: function () {
        paused = false;
        startLoop();
        return api;
      },

      stop: function () {
        stopLoop(true);
        return api;
      },

      setPaused: function (flag) {
        paused = !!flag;
        if (paused) {
          stopLoop(false);
        } else {
          startLoop();
        }
        return api;
      },

      setQuality: function (nextQuality) {
        if (nextQuality !== 'high' && nextQuality !== 'reduced' && nextQuality !== 'off') {
          return api;
        }
        quality = nextQuality;
        if (activeBackend) {
          activeBackend.configure({ quality: quality });
        }
        if (quality === 'off') {
          stopLoop(true);
        } else {
          syncSize();
          startLoop();
        }
        return api;
      },

      setPeriod: function (nextPeriod) {
        if (!PERIOD_FX[nextPeriod]) return api;
        period = nextPeriod;
        if (activeBackend) activeBackend.configure({ period: period });
        return api;
      },

      setFaction: function (nextFaction) {
        if (!FACTION_PALETTES[nextFaction]) return api;
        faction = nextFaction;
        if (activeBackend) activeBackend.configure({ faction: faction });
        return api;
      },

      setVideoMode: function (flag) {
        if (activeBackend) activeBackend.configure({ videoMode: !!flag });
        return api;
      },

      setHeroAnchor: function (xNorm, yNorm) {
        heroAnchor = {
          x: clamp(typeof xNorm === 'number' ? xNorm : 0.74, 0.1, 0.95),
          y: clamp(typeof yNorm === 'number' ? yNorm : 0.56, 0.15, 0.92)
        };
        if (activeBackend) activeBackend.configure({ heroAnchor: heroAnchor });
        return api;
      },

      triggerBurst: function (xNorm, yNorm, burstFaction) {
        if (activeBackend && typeof activeBackend.triggerBurst === 'function' && quality !== 'off') {
          activeBackend.triggerBurst(xNorm, yNorm, burstFaction || faction);
        }
        return api;
      },

      /**
       * Registra um backend alternativo (ex: PixiJS WebGL) seguindo CineFXBackendAdapter.
       * @param {string} name
       * @param {function(): CineFXBackendAdapter} factory
       */
      registerBackend: function (name, factory) {
        if (!name || typeof factory !== 'function') return api;
        backends[name] = factory();
        return api;
      },

      /**
       * Alterna em runtime entre o backend Canvas2D padrão e um backend registrado.
       * @param {string} name
       */
      useBackend: function (name) {
        if (!backends[name] || name === activeBackendName) return api;
        var wasRunning = running;
        stopLoop(false);
        if (activeBackend && typeof activeBackend.destroy === 'function') {
          activeBackend.destroy();
        }
        activeBackendName = name;
        activeBackend = backends[name];
        if (canvasEl && activeBackend) {
          activeBackend.init(canvasEl, {
            quality: quality,
            period: period,
            faction: faction,
            heroAnchor: heroAnchor
          });
          syncSize();
        }
        if (wasRunning && quality !== 'off') {
          startLoop();
        }
        return api;
      },

      getStats: function () {
        return {
          fps: running ? fps : 0,
          avgFrameMs: running ? avgFrameMs : 0,
          quality: quality,
          particleCount: running ? particleCount : 0,
          running: running,
          paused: paused,
          hidden: hidden,
          backend: activeBackendName,
          dpr: dpr
        };
      },

      destroy: function () {
        stopLoop(true);
        if (initialized) {
          global.document.removeEventListener('visibilitychange', onVisibilityChange);
          global.removeEventListener('resize', onResize);
          initialized = false;
        }
        if (activeBackend && typeof activeBackend.destroy === 'function') {
          activeBackend.destroy();
        }
        canvasEl = null;
      }
    };

    return api;
  }

  var singleton = createEngineInstance();

  function CineFXCanvas(target, opts) {
    var inst = createEngineInstance();
    if (target) inst.init(target, opts);
    return inst;
  }

  Object.keys(singleton).forEach(function (method) {
    CineFXCanvas[method] = singleton[method];
  });
  CineFXCanvas.create = function (target, opts) {
    return new CineFXCanvas(target, opts);
  };
  CineFXCanvas.FACTION_PALETTES = FACTION_PALETTES;
  CineFXCanvas.PERIOD_FX = PERIOD_FX;

  global.CineFXCanvas = CineFXCanvas;
})(window);
