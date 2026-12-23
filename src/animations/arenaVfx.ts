import type { FactionId } from "@factions/types";
import type { VisualQuality } from "@services/visualPrefs";
import type { CardSpecialVfxSpec } from "@vfx/types";
import { drawSpecialVfxInstance, type SpecialVfxInstance } from "./cardSpecialVfx";

export type ArenaVfxBurstKind = "summon" | "attack" | "spell" | "power" | "clock" | "battlecry";

export interface ArenaVfxMood {
  hour: number;
  faction: FactionId;
  quality: VisualQuality;
  ambientEnabled?: boolean;
}

export interface ArenaVfxAdapter {
  init(canvas: HTMLCanvasElement): void;
  setMood(mood: ArenaVfxMood): void;
  triggerBurst(kind: ArenaVfxBurstKind): void;
  triggerCardSpecial(spec: CardSpecialVfxSpec, coords?: { x: number; y: number }, isMidnight?: boolean): void;
  destroy(): void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  kind: "mote" | "ember" | "firefly";
}

interface Burst {
  x: number;
  y: number;
  age: number;
  duration: number;
  color: string;
  maxRadius: number;
}

const FACTION_RGB: Record<FactionId, string> = {
  human: "234, 210, 150",
  elf: "120, 224, 160",
  vampire: "208, 76, 98",
  werewolf: "130, 194, 255",
  dwarf: "240, 158, 72",
};

const BURST_COLOR: Record<ArenaVfxBurstKind, string> = {
  summon: "234, 210, 150",
  attack: "235, 92, 102",
  spell: "130, 194, 255",
  power: "84, 224, 255",
  clock: "242, 198, 109",
  battlecry: "255, 190, 84",
};

export function createCanvasArenaVfx(): ArenaVfxAdapter {
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let rafId = 0;
  let width = 0;
  let height = 0;
  let mood: ArenaVfxMood = { hour: 6, faction: "human", quality: "high" };
  let particles: Particle[] = [];
  let bursts: Burst[] = [];
  let specials: SpecialVfxInstance[] = [];
  let specialSeed = 1;
  let resizeBound = false;

  function buildParticles(q: VisualQuality, hour: number): Particle[] {
    if (q === "off") return [];
    const count = q === "high" ? 30 : 12;
    const isDusk = hour === 18;
    const isNight = hour >= 21 || hour <= 3;

    return Array.from({ length: count }, (_, i) => ({
      x: ((i * 67 + 13) % 100) / 100,
      y: ((i * 43 + 7) % 100) / 100,
      vx: ((i % 3) - 1) * 0.00012,
      vy: isDusk ? -(0.00025 + (i % 4) * 0.00009) : -(0.00014 + (i % 5) * 0.00007),
      r: isNight ? 1.5 + (i % 3) * 0.8 : 1.1 + (i % 4) * 0.55,
      phase: i * 0.75,
      kind: isNight ? "firefly" : isDusk ? "ember" : "mote",
    }));
  }

  function resize() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width || canvas.clientWidth || 1280);
    height = Math.max(1, rect.height || canvas.clientHeight || 720);
    const dpr = Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function stopLoop() {
    if (rafId && typeof window !== "undefined") {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function drawSunbeams(c: CanvasRenderingContext2D, t: number) {
    const isDay = mood.hour >= 6 && mood.hour <= 15;
    if (!isDay || mood.quality !== "high") return;

    c.save();
    for (let i = 0; i < 3; i++) {
      const originX = width * (0.24 + i * 0.26) + Math.sin(t * 0.25 + i) * 28;
      const beamW = width * 0.14;
      const grad = c.createLinearGradient(originX, 0, originX + beamW * 0.7, height * 0.85);
      const alpha = mood.hour === 6 ? 0.09 : 0.065;
      grad.addColorStop(0, `rgba(255, 226, 162, ${alpha})`);
      grad.addColorStop(1, "rgba(255, 226, 162, 0)");
      c.fillStyle = grad;
      c.beginPath();
      c.moveTo(originX - beamW * 0.3, 0);
      c.lineTo(originX + beamW * 0.4, 0);
      c.lineTo(originX + beamW * 1.15, height);
      c.lineTo(originX + beamW * 0.15, height);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  function drawMistAndMoon(c: CanvasRenderingContext2D, t: number) {
    const isMidnight = mood.hour === 0 || mood.hour === 3;
    const isNight = mood.hour >= 21 || isMidnight;
    const isDusk = mood.hour === 18;
    if (!isNight && !isDusk) return;

    c.save();
    const mistY = height * (0.64 + Math.sin(t * 0.3) * 0.03);
    const grad = c.createLinearGradient(0, mistY, 0, height);
    if (isDusk) {
      grad.addColorStop(0, "rgba(215, 118, 56, 0)");
      grad.addColorStop(1, "rgba(160, 74, 34, 0.22)");
    } else if (isMidnight) {
      grad.addColorStop(0, "rgba(82, 136, 199, 0)");
      grad.addColorStop(1, "rgba(62, 118, 192, 0.26)");
    } else {
      grad.addColorStop(0, "rgba(64, 96, 152, 0)");
      grad.addColorStop(1, "rgba(32, 54, 90, 0.18)");
    }
    c.fillStyle = grad;
    c.fillRect(0, mistY, width, height - mistY);
    c.restore();
  }

  let tickT = 0;

  function renderFrame() {
    if (!ctx || !canvas) return;
    if (mood.quality === "off") {
      ctx.clearRect(0, 0, width, height);
      rafId = 0;
      return;
    }

    tickT += 0.016;
    ctx.clearRect(0, 0, width, height);

    if (mood.ambientEnabled !== false) {
      drawSunbeams(ctx, tickT);
      drawMistAndMoon(ctx, tickT);

      const factionRgb = FACTION_RGB[mood.faction] ?? FACTION_RGB.human;
      for (const p of particles) {
        p.x += p.vx + Math.sin(tickT * 0.9 + p.phase) * 0.00008;
        p.y += p.vy;
        if (p.y < -0.04) p.y = 1.04;
        if (p.x < -0.04) p.x = 1.04;
        if (p.x > 1.04) p.x = -0.04;

        const pulse = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(tickT * 1.9 + p.phase));
        const rgb =
          p.kind === "firefly"
            ? mood.hour === 0 || mood.hour === 3
              ? "162, 212, 255"
              : factionRgb
            : p.kind === "ember"
              ? "244, 154, 72"
              : factionRgb;

        ctx.fillStyle = `rgba(${rgb}, ${pulse.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x * width, p.y * height, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (bursts.length) {
      const alive: Burst[] = [];
      for (const b of bursts) {
        b.age += 0.016;
        if (b.age >= b.duration) continue;
        const progress = b.age / b.duration;
        const radius = b.maxRadius * progress;
        const alpha = (1 - progress) * 0.55;
        ctx.strokeStyle = `rgba(${b.color}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2.5 * (1 - progress * 0.6);
        ctx.beginPath();
        ctx.arc(b.x * width, b.y * height, radius, 0, Math.PI * 2);
        ctx.stroke();
        alive.push(b);
      }
      bursts = alive;
    }

    if (specials.length) {
      const aliveSpecials: SpecialVfxInstance[] = [];
      for (const s of specials) {
        s.age += 0.016;
        if (s.age >= s.duration) continue;
        drawSpecialVfxInstance(ctx, s, width, height);
        aliveSpecials.push(s);
      }
      specials = aliveSpecials;
    }

    rafId = typeof window !== "undefined" ? window.requestAnimationFrame(renderFrame) : 0;
  }

  function ensureLoop() {
    if (mood.quality === "off") {
      stopLoop();
      if (ctx) ctx.clearRect(0, 0, width, height);
      return;
    }
    if (!rafId && typeof window !== "undefined" && ctx) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  }

  return {
    init(el: HTMLCanvasElement): void {
      canvas = el;
      try {
        ctx = el.getContext("2d");
      } catch {
        ctx = null;
      }
      if (!ctx) return;
      resize();
      if (!resizeBound && typeof window !== "undefined") {
        window.addEventListener("resize", resize);
        resizeBound = true;
      }
      particles = buildParticles(mood.quality, mood.hour);
      ensureLoop();
    },

    setMood(nextMood: ArenaVfxMood): void {
      const needRebuild =
        nextMood.quality !== mood.quality ||
        nextMood.ambientEnabled !== mood.ambientEnabled ||
        (nextMood.hour >= 21 || nextMood.hour <= 3) !== (mood.hour >= 21 || mood.hour <= 3);
      mood = { ...nextMood };
      if (needRebuild) {
        particles = mood.ambientEnabled === false ? [] : buildParticles(mood.quality, mood.hour);
      }
      ensureLoop();
    },

    triggerBurst(kind: ArenaVfxBurstKind): void {
      if (mood.quality !== "high") return;
      bursts.push({
        x: 0.5,
        y: kind === "attack" ? 0.38 : 0.52,
        age: 0,
        duration: 0.65,
        color: BURST_COLOR[kind],
        maxRadius: kind === "clock" ? 210 : 140,
      });
    },

    triggerCardSpecial(
      spec: CardSpecialVfxSpec,
      coords: { x: number; y: number } = { x: 0.5, y: 0.5 },
      isMidnight = false,
    ): void {
      if (mood.quality === "off") return;
      // Budget de 60fps: limita efeitos especiais simultâneos na arena.
      if (specials.length >= 6) specials.shift();
      specials.push({
        spec,
        x: Math.max(0.08, Math.min(0.92, coords.x)),
        y: Math.max(0.08, Math.min(0.92, coords.y)),
        age: 0,
        duration: spec.intensity === 3 ? 0.92 : 0.72,
        isMidnight,
        seed: specialSeed++,
      });
      ensureLoop();
    },

    destroy(): void {
      stopLoop();
      if (resizeBound && typeof window !== "undefined") {
        window.removeEventListener("resize", resize);
        resizeBound = false;
      }
      particles = [];
      bursts = [];
      specials = [];
      canvas = null;
      ctx = null;
    },
  };
}
