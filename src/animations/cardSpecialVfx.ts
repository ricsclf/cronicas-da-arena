import { VFX_PALETTES } from "@vfx/palettes";
import type { CardSpecialVfxSpec } from "@vfx/types";

export interface SpecialVfxInstance {
  spec: CardSpecialVfxSpec;
  /** Coordenadas normalizadas (0..1) na arena. */
  x: number;
  y: number;
  age: number;
  duration: number;
  isMidnight: boolean;
  seed: number;
}

/**
 * Renderiza as 14 famílias de efeitos especiais de carta no Canvas 2D
 * compartilhado da arena. Usa geometria limpa (astrolábios, pilares solares,
 * domos, runas, eclipses, tambores) em vez de brilho neon genérico.
 */
export function drawSpecialVfxInstance(
  c: CanvasRenderingContext2D,
  inst: SpecialVfxInstance,
  width: number,
  height: number,
): void {
  const { spec, age, duration, isMidnight, seed } = inst;
  const p = Math.min(1, Math.max(0, age / duration));
  const fade = p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85;
  const boost = isMidnight && spec.midnightBoost ? 1.28 : 1;
  const intensity = (0.75 + spec.intensity * 0.22) * boost;
  const palette = VFX_PALETTES[spec.palette];
  const cx = inst.x * width;
  const cy = inst.y * height;
  const baseR = Math.min(width, height) * (0.11 + spec.intensity * 0.03) * boost;

  c.save();
  c.translate(cx, cy);
  c.lineCap = "round";

  switch (spec.family) {
    case "astrolabe-seal": {
      c.strokeStyle = `rgba(${palette.glowRgb}, ${(fade * 0.85).toFixed(3)})`;
      c.lineWidth = 2;
      c.rotate(p * Math.PI * 0.8);
      c.beginPath();
      c.arc(0, 0, baseR * (0.45 + p * 0.55), 0, Math.PI * 2);
      c.stroke();

      c.rotate(-p * Math.PI * 1.4);
      c.strokeStyle = `rgba(${palette.accentRgb}, ${(fade * 0.7).toFixed(3)})`;
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(0, 0, baseR * (0.3 + p * 0.35), 0, Math.PI * 2);
      c.stroke();

      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r1 = baseR * 0.28;
        const r2 = baseR * (0.52 + p * 0.45);
        c.beginPath();
        c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        c.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        c.stroke();
      }
      break;
    }

    case "solar-pillar": {
      const colW = baseR * (0.95 - p * 0.25);
      const grad = c.createLinearGradient(0, -height * 0.65, 0, baseR * 0.6);
      grad.addColorStop(0, `rgba(${palette.glowRgb}, 0)`);
      grad.addColorStop(0.55, `rgba(${palette.glowRgb}, ${(fade * 0.34 * intensity).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${palette.accentRgb}, ${(fade * 0.55).toFixed(3)})`);
      c.fillStyle = grad;
      c.fillRect(-colW / 2, -height * 0.65, colW, height * 0.65 + baseR * 0.4);

      c.strokeStyle = `rgba(${palette.accentRgb}, ${(fade * 0.8).toFixed(3)})`;
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(0, baseR * 0.22, colW * 0.72, colW * 0.22, 0, 0, Math.PI * 2);
      c.stroke();
      break;
    }

    case "aegis-dome": {
      const r = baseR * (0.62 + Math.sin(p * Math.PI) * 0.16);
      c.strokeStyle = `rgba(${palette.glowRgb}, ${(fade * 0.9).toFixed(3)})`;
      c.fillStyle = `rgba(${palette.glowRgb}, ${(fade * 0.14).toFixed(3)})`;
      c.lineWidth = 2.4;
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.fill();
      c.stroke();
      break;
    }

    case "steel-rain": {
      const count = 6 + spec.intensity * 3;
      c.strokeStyle = `rgba(${palette.glowRgb}, ${(fade * 0.9).toFixed(3)})`;
      c.lineWidth = 2.2;
      for (let i = 0; i < count; i++) {
        const lane = ((i / count) - 0.5) * baseR * 2.3;
        const phase = (p * 1.45 + ((i * 37 + seed) % 10) * 0.04) % 1;
        const py = -baseR * 1.9 + phase * baseR * 3.1;
        c.beginPath();
        c.moveTo(lane + 22, py - 34);
        c.lineTo(lane, py);
        c.stroke();
      }
      break;
    }

    case "botanical-bloom": {
      const petals = 8 + spec.intensity * 2;
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2 + p * 1.2;
        const dist = baseR * (0.25 + p * 0.75);
        const px = Math.cos(a) * dist;
        const py = Math.sin(a) * dist - p * 36;
        c.fillStyle = `rgba(${i % 2 === 0 ? palette.glowRgb : palette.accentRgb}, ${(fade * 0.78).toFixed(3)})`;
        c.beginPath();
        c.ellipse(px, py, 5.5 * intensity, 2.8 * intensity, a, 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = `rgba(${palette.glowRgb}, ${(fade * 0.55).toFixed(3)})`;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(0, 0, baseR * (0.35 + p * 0.5), 0, Math.PI * 2);
      c.stroke();
      break;
    }

    case "elixir-vortex": {
      const drops = 10 + spec.intensity * 2;
      for (let i = 0; i < drops; i++) {
        const a = (i / drops) * Math.PI * 2 + p * 4.2;
        const dist = baseR * (1.05 - p * 0.85);
        c.fillStyle = `rgba(${palette.glowRgb}, ${(fade * 0.85).toFixed(3)})`;
        c.beginPath();
        c.arc(Math.cos(a) * dist, Math.sin(a) * dist, 3.2 + (i % 2), 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = `rgba(${palette.accentRgb}, ${(fade * 0.6).toFixed(3)})`;
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(0, 0, baseR * (0.25 + (1 - p) * 0.55), 0, Math.PI * 2);
      c.stroke();
      break;
    }

    case "forge-anvil": {
      const sparks = 10 + spec.intensity * 3;
      for (let i = 0; i < sparks; i++) {
        const a = (i / sparks) * Math.PI * 2 + (seed % 5) * 0.2;
        const d1 = baseR * (0.18 + p * 0.38);
        const d2 = d1 + 14 + spec.intensity * 5;
        c.strokeStyle = `rgba(${i % 2 === 0 ? palette.glowRgb : palette.accentRgb}, ${(fade * 0.92).toFixed(3)})`;
        c.lineWidth = 2.1;
        c.beginPath();
        c.moveTo(Math.cos(a) * d1, Math.sin(a) * d1);
        c.lineTo(Math.cos(a) * d2, Math.sin(a) * d2);
        c.stroke();
      }
      c.strokeStyle = `rgba(${palette.accentRgb}, ${(fade * 0.72).toFixed(3)})`;
      c.lineWidth = 2.6;
      c.strokeRect(-baseR * 0.32, -baseR * 0.32, baseR * 0.64, baseR * 0.64);
      break;
    }

    case "quake-fissure": {
      const rays = 6 + spec.intensity;
      c.strokeStyle = `rgba(${palette.glowRgb}, ${(fade * 0.85).toFixed(3)})`;
      c.lineWidth = 2.8;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2 + (seed % 3) * 0.3;
        const len = baseR * (0.4 + p * 0.95);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a + 0.08) * len * 0.55, Math.sin(a + 0.08) * len * 0.55);
        c.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        c.stroke();
      }
      break;
    }

    case "veil-eclipse": {
      const r = baseR * (0.46 + p * 0.42);
      const grad = c.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.45);
      grad.addColorStop(0, `rgba(${palette.glowRgb}, ${(fade * 0.58).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${palette.glowRgb}, 0)`);
      c.fillStyle = grad;
      c.beginPath();
      c.arc(0, 0, r * 1.45, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = `rgba(18, 16, 28, ${(fade * 0.65).toFixed(3)})`;
      c.beginPath();
      c.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = `rgba(${palette.accentRgb}, ${(fade * 0.9).toFixed(3)})`;
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      c.stroke();
      break;
    }

    case "soul-siphon": {
      const streams = 5 + spec.intensity * 2;
      for (let i = 0; i < streams; i++) {
        const a = (i / streams) * Math.PI * 2 + p * 2.2;
        const rStart = baseR * 1.15;
        const rEnd = baseR * (1 - p) * 0.4;
        c.strokeStyle = `rgba(${palette.glowRgb}, ${(fade * 0.78).toFixed(3)})`;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(Math.cos(a) * rStart, Math.sin(a) * rStart);
        c.quadraticCurveTo(
          Math.cos(a + 0.5) * rStart * 0.55,
          Math.sin(a + 0.5) * rStart * 0.55,
          Math.cos(a) * rEnd,
          Math.sin(a) * rEnd,
        );
        c.stroke();
      }
      break;
    }

    case "clock-astrolabe": {
      const r = baseR * (0.72 + p * 0.35);
      c.strokeStyle = `rgba(${palette.glowRgb}, ${(fade * 0.85).toFixed(3)})`;
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
      const handAngle = p * Math.PI * 2 - Math.PI / 2;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(handAngle) * r * 0.82, Math.sin(handAngle) * r * 0.82);
      c.stroke();
      break;
    }

    case "war-drums": {
      for (let ring = 0; ring < 3; ring++) {
        const rp = (p - ring * 0.16);
        if (rp <= 0 || rp >= 1) continue;
        const alpha = (1 - rp) * 0.75;
        c.strokeStyle = `rgba(${palette.glowRgb}, ${alpha.toFixed(3)})`;
        c.lineWidth = 3 * (1 - rp * 0.5);
        c.beginPath();
        c.arc(0, 0, baseR * (0.28 + rp * 1.1), 0, Math.PI * 2);
        c.stroke();
      }
      break;
    }

    case "banner-rally": {
      const w = baseR * 0.75;
      const yLift = -p * 42;
      c.strokeStyle = `rgba(${palette.glowRgb}, ${(fade * 0.86).toFixed(3)})`;
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(-w * 0.5, yLift + 16);
      c.lineTo(0, yLift - 18);
      c.lineTo(w * 0.5, yLift + 16);
      c.stroke();
      c.beginPath();
      c.arc(0, 0, baseR * (0.4 + p * 0.45), 0, Math.PI * 2);
      c.stroke();
      break;
    }

    case "execution-sigil": {
      const s = baseR * (0.95 - p * 0.45);
      c.strokeStyle = `rgba(${palette.glowRgb}, ${(fade * 0.92).toFixed(3)})`;
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-s, -s);
      c.lineTo(s, s);
      c.moveTo(s, -s);
      c.lineTo(-s, s);
      c.stroke();
      c.strokeStyle = `rgba(${palette.accentRgb}, ${(fade * 0.75).toFixed(3)})`;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(0, 0, s * 0.72, 0, Math.PI * 2);
      c.stroke();
      break;
    }
  }

  c.restore();
}
