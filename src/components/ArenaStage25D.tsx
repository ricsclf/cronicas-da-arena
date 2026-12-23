import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { FactionId } from "@factions/types";
import { createCanvasArenaVfx, type ArenaVfxBurstKind } from "@animations/arenaVfx";
function portrait(src: string) {
  return src.replace(/\.webp$/, "-portrait.webp");
}
const ARENA_HOURS = [0, 3, 6, 9, 12, 15, 18, 21];
function arenaSrc(hour: number, faction: FactionId) {
  const h = ARENA_HOURS.includes(hour) ? hour : 12;
  const place = faction === "elf" ? "verdemora" : faction === "human" ? "humanos" : "cycle";
  return `/assets/arena/${place}-${String(h).padStart(2, "0")}h.webp`;
}
import { visualPrefsService } from "@services/visualPrefs";

export interface ArenaStage25DProps {
  hour: number;
  faction: FactionId;
  burstNonce?: number;
  burstKind?: ArenaVfxBurstKind;
}

export function ArenaStage25D({
  hour,
  faction,
  burstNonce = 0,
  burstKind = "clock",
}: ArenaStage25DProps) {
  const quality = useSyncExternalStore(visualPrefsService.subscribe, visualPrefsService.getSnapshot);
  const nextSrc = arenaSrc(hour, faction);

  const [baseSrc, setBaseSrc] = useState(nextSrc);
  const [incomingSrc, setIncomingSrc] = useState<string | null>(null);
  const [incomingVisible, setIncomingVisible] = useState(false);

  const ambient = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ambient.current) return animateArena(ambient.current, hour, faction, quality);
  }, [hour, faction, quality]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const adapterRef = useRef<ReturnType<typeof createCanvasArenaVfx> | null>(null);
  const lastBurstRef = useRef(0);

  useEffect(() => {
    if (nextSrc === baseSrc) { setIncomingSrc(null); setIncomingVisible(false); return; }
    if (quality === "off") {
      setBaseSrc(nextSrc);
      setIncomingSrc(null);
      setIncomingVisible(false);
      return;
    }

    setIncomingSrc(nextSrc);
    setIncomingVisible(false);

    const raf = window.requestAnimationFrame(() => {
      setIncomingVisible(true);
    });
    const timer = window.setTimeout(() => {
      setBaseSrc(nextSrc);
      setIncomingSrc(null);
      setIncomingVisible(false);
    }, 680);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [nextSrc, baseSrc, quality]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const adapter = createCanvasArenaVfx();
    adapterRef.current = adapter;
    adapter.init(canvas);
    return () => {
      adapter.destroy();
      adapterRef.current = null;
    };
  }, []);

  useEffect(() => {
    adapterRef.current?.setMood({ hour, faction, quality });
  }, [hour, faction, quality]);

  useEffect(() => {
    if (burstNonce > 0 && burstNonce !== lastBurstRef.current) {
      lastBurstRef.current = burstNonce;
      adapterRef.current?.triggerBurst(burstKind);
    }
  }, [burstNonce, burstKind]);

  return (
    <div className="g5c-arena-stage25d" data-hour={hour} aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcSet={portrait(baseSrc)} />
        <img className="g5c-arena-bg is-base" src={baseSrc} alt="" />
      </picture>
      {incomingSrc && (
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet={portrait(incomingSrc)} />
        <img
          className={`g5c-arena-bg is-incoming ${incomingVisible ? "is-visible" : ""}`.trim()}
          src={incomingSrc}
          alt=""
        />
        </picture>
      )}
      <canvas ref={ambient} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 2 }} />
      <canvas ref={canvasRef} className="g5c-arena-vfx-canvas" data-arena-vfx={quality} />
      <div className="g5c-arena-veil" />
    </div>
  );
}

export function animateArena(canvas: HTMLCanvasElement, hour: number, faction: FactionId, quality: string) {
  if (quality === "off") return;
  const c = canvas.getContext("2d");
  if (!c) return;
  canvas.width = 720; canvas.height = 405;
  const night = hour >= 21 || hour < 6 ? 1 : hour === 18 ? 0.35 : 0;
  const place = faction === "elf" ? "verdemora" : faction === "human" ? "humanos" : "ruinas";
  let raf = 0, t = 0, last = 0;
  const rnd = (i: number) => { const x = Math.sin(i * 78.233) * 43758.54; return x - Math.floor(x); };
  function glow(x: number, y: number, r: number, color: string, a: number) {
    if (a <= 0.01) return;
    const g = c!.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, color + "00");
    c!.save(); c!.globalAlpha = a; c!.fillStyle = g;
    c!.fillRect(x - r, y - r, r * 2, r * 2); c!.restore();
  }
  function paint(now: number) {
    if (now - last < (quality === "low" ? 66 : 33)) { raf = requestAnimationFrame(paint); return; }
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; t += dt;
    c!.clearRect(0, 0, 720, 405);
    c!.globalCompositeOperation = "screen";
    // estrelas e brilho noturno (todas)
    for (let i = 0; i < 60; i++) {
      const x = rnd(i) * 720, y = rnd(i + 90) * 130;
      glow(x, y, 2.2, "#dcfaff", night * (0.25 + 0.45 * Math.abs(Math.sin(t * (0.7 + rnd(i)) + i))));
    }
    if (place === "verdemora") {
      // lamparinas turquesa + vaga-lumes
      for (const x of [40, 150, 240, 360, 480, 580, 680]) glow(x, 205, 26, "#47fff0", (0.10 + 0.22 * night) * (0.7 + 0.3 * Math.sin(t * 1.9 + x)));
      for (let i = 0; i < 36; i++) {
        const x = (i % 2 ? 560 : 60) + 120 * Math.sin(i * 9) + 26 * Math.sin(0.6 * t + i);
        const y = 190 + rnd(i + 17) * 190 + 18 * Math.cos(0.69 * t + i);
        const f = night * Math.pow(0.5 + 0.5 * Math.sin(1.7 * t + i), 3);
        glow(x, y, 9, "#90ff91", 0.45 * f); glow(x, y, 2, "#ffffa6", f);
      }
    }
    if (place === "ruinas") {
      // estrela da esfera + névoa
      glow(215, 95, 46, "#7fd4ff", 0.16 + 0.20 * night + 0.05 * Math.sin(t * 1.4));
      for (let i = 0; i < 12; i++) glow(90 + i * 52 + 26 * Math.sin(0.25 * t + i), 215 + 14 * Math.sin(i * 3 + t * 0.2), 66, "#bedaf1", 0.05 + 0.02 * Math.sin(t * 0.44 + i));
    }
    if (place === "humanos") {
      // braseiros + brilho do mar
      for (const x of [36, 684]) glow(x, 205, 30, "#ffb347", (0.14 + 0.24 * night) * (0.75 + 0.25 * Math.sin(t * 7 + x)));
      for (let i = 0; i < 22; i++) glow(70 + rnd(i + 40) * 190, 175 + rnd(i + 70) * 26, 3, "#fff2db", (1 - night) * 0.35 * Math.abs(Math.sin(t * 2 + i * 2.1)));
    }
    c!.globalCompositeOperation = "source-over";
    // folhas caindo (Verdemora e Solária) / poeira de éter (ruínas)
    const leafColors = place === "ruinas" ? ["#9fd8ff", "#c8eeff", "#7fb6e8"] : place === "verdemora" ? ["#7fae4c", "#c9d66a", "#e2b254"] : ["#c96a2e", "#e2a254", "#a54a18"];
    for (let i = 0; i < 26; i++) {
      const u = (t * (0.045 + 0.04 * rnd(i + 134)) + rnd(i + 134)) % 1;
      const x = (i % 2 ? 520 : 0) + 190 * rnd(i + 34) + 90 * u + 26 * Math.sin(9 * u + i);
      const y = -14 + 400 * Math.min(1, u / 0.85);
      c!.save(); c!.translate(x, y); c!.rotate(0.6 * Math.sin(13 * u + i) + 0.6);
      const s = 3 + 4 * rnd(i + 300);
      c!.scale(s, s * (0.16 + 0.3 * Math.abs(Math.cos(i + u * 13))));
      c!.globalAlpha = 0.8 * Math.min(1, 8 * u, 7 * (1 - u));
      c!.fillStyle = leafColors[i % 3];
      c!.beginPath(); c!.moveTo(-1, 0); c!.quadraticCurveTo(0, -1.4, 1, 0); c!.quadraticCurveTo(0, 1.3, -1, 0); c!.fill();
      c!.restore();
    }
    // pássaros de dia
    if (night < 0.5) for (let i = 0; i < 6; i++) {
      const u = (t / 30 + i * 0.035) % 1, x = 60 + u * 600, y = 92 + 18 * Math.sin(5 * u) + i * 6;
      const flap = 4 * Math.sin(t * 7.6 + i * 3);
      c!.save(); c!.globalAlpha = 0.55 * (1 - night); c!.strokeStyle = "#283a40"; c!.lineWidth = 1.3;
      c!.beginPath(); c!.moveTo(x - 6, y + flap); c!.quadraticCurveTo(x - 3, y - 3, x, y);
      c!.quadraticCurveTo(x + 3, y - 3, x + 6, y + flap); c!.stroke(); c!.restore();
    }
    raf = requestAnimationFrame(paint);
  }
  raf = requestAnimationFrame(paint);
  return () => cancelAnimationFrame(raf);
}
