import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { FactionId } from "@factions/types";
import {
  animateImperial,
  ARENA_HOURS,
  arenaImageSrc,
  arenaPlaceForFaction,
  arenaPortraitSrc,
  createArenaAmbientController,
} from "@animations/arenaAmbient";
import { createCanvasArenaVfx, type ArenaVfxBurstKind } from "@animations/arenaVfx";
import { visualPrefsService } from "@services/visualPrefs";

export { animateImperial };

export interface ArenaStage25DProps {
  hour: number;
  faction: FactionId;
  burstNonce?: number;
  burstKind?: ArenaVfxBurstKind;
}

function normalizeHour(h: number): number {
  return ((h % 24) + 24) % 24;
}

function easeInOutCubic(p: number): number {
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
}

export function ArenaStage25D({
  hour,
  faction,
  burstNonce = 0,
  burstKind = "clock",
}: ArenaStage25DProps) {
  const quality = useSyncExternalStore(visualPrefsService.subscribe, visualPrefsService.getSnapshot);
  const place = arenaPlaceForFaction(faction);
  const targetHour = (ARENA_HOURS as readonly number[]).includes(hour) ? hour : 12;

  const [pair, setPair] = useState<{ hourA: number; hourB: number | null }>({
    hourA: targetHour,
    hourB: null,
  });

  const baseSrc = arenaImageSrc(pair.hourA, faction);
  const incomingSrc = pair.hourB !== null ? arenaImageSrc(pair.hourB, faction) : null;

  const baseImgRef = useRef<HTMLImageElement | null>(null);
  const incomingImgRef = useRef<HTMLImageElement | null>(null);
  const clothCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ambientCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ambientCtrlRef = useRef<ReturnType<typeof createArenaAmbientController> | null>(null);

  const visualHourRef = useRef<number>(targetHour);
  const prevFactionRef = useRef<FactionId>(faction);
  const pairRef = useRef<{ hourA: number; hourB: number | null }>({ hourA: targetHour, hourB: null });
  const rafTransitionRef = useRef<number>(0);

  const vfxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const adapterRef = useRef<ReturnType<typeof createCanvasArenaVfx> | null>(null);
  const lastBurstRef = useRef(0);

  // Preload the next 2 time slots so time-lapse crossfades never stall
  useEffect(() => {
    if (typeof Image === "undefined" || typeof window === "undefined") return;
    const isPortrait =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(max-aspect-ratio: 1/1)").matches;
    for (const step of [3, 6]) {
      const h = (targetHour + step) % 24;
      const src = arenaImageSrc(h, faction);
      const img = new Image();
      img.src = isPortrait ? arenaPortraitSrc(src) : src;
    }
  }, [targetHour, faction]);

  // Smooth continuous time-lapse interpolation ("dia passando em alta velocidade")
  useEffect(() => {
    if (rafTransitionRef.current) {
      window.cancelAnimationFrame(rafTransitionRef.current);
      rafTransitionRef.current = 0;
    }

    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const factionChanged = prevFactionRef.current !== faction;
    prevFactionRef.current = faction;

    if (factionChanged || quality === "off" || reduced) {
      visualHourRef.current = targetHour;
      const settled = { hourA: targetHour, hourB: null };
      pairRef.current = settled;
      setPair(settled);
      if (incomingImgRef.current) incomingImgRef.current.style.opacity = "0";
      ambientCtrlRef.current?.setTimeBlend(targetHour, targetHour, 0);
      return;
    }

    const startHour = normalizeHour(visualHourRef.current);
    const delta = (targetHour - startHour + 24) % 24;
    if (delta < 0.01) {
      visualHourRef.current = targetHour;
      const settled = { hourA: targetHour, hourB: null };
      pairRef.current = settled;
      setPair(settled);
      if (incomingImgRef.current) incomingImgRef.current.style.opacity = "0";
      ambientCtrlRef.current?.setTimeBlend(targetHour, targetHour, 0);
      return;
    }

    const duration = delta <= 3.05 ? 1500 : Math.min(3600, (delta / 3) * 1050);
    const startAt = typeof performance !== "undefined" ? performance.now() : 0;

    const step = (now: number) => {
      const p = Math.max(0, Math.min(1, (now - startAt) / duration));
      const eased = easeInOutCubic(p);
      const current = startHour + delta * eased;
      visualHourRef.current = normalizeHour(current);

      if (p >= 1) {
        visualHourRef.current = targetHour;
        const settled = { hourA: targetHour, hourB: null };
        pairRef.current = settled;
        setPair(settled);
        if (incomingImgRef.current) incomingImgRef.current.style.opacity = "0";
        ambientCtrlRef.current?.setTimeBlend(targetHour, targetHour, 0);
        rafTransitionRef.current = 0;
        return;
      }

      const hMod = normalizeHour(current);
      const idxA = Math.floor(hMod / 3) % 8;
      const idxB = (idxA + 1) % 8;
      const hourA = ARENA_HOURS[idxA];
      const hourB = ARENA_HOURS[idxB];
      const u = hMod / 3 - Math.floor(hMod / 3);
      const k = u * u * (3 - 2 * u);

      if (pairRef.current.hourA !== hourA || pairRef.current.hourB !== hourB) {
        const nextPair = { hourA, hourB };
        pairRef.current = nextPair;
        setPair(nextPair);
      }

      if (incomingImgRef.current) {
        incomingImgRef.current.style.opacity = String(k);
      }
      ambientCtrlRef.current?.setTimeBlend(hourA, hourB, k);
      rafTransitionRef.current = window.requestAnimationFrame(step);
    };

    rafTransitionRef.current = window.requestAnimationFrame(step);
    return () => {
      if (rafTransitionRef.current) {
        window.cancelAnimationFrame(rafTransitionRef.current);
        rafTransitionRef.current = 0;
      }
    };
  }, [targetHour, faction, quality]);

  useEffect(() => {
    const amb = ambientCanvasRef.current;
    const cloth = clothCanvasRef.current;
    if (!amb || !cloth) return;
    const ctrl = createArenaAmbientController();
    ambientCtrlRef.current = ctrl;
    ctrl.init(amb, cloth, () => ({
      base: baseImgRef.current,
      incoming: incomingImgRef.current,
    }));
    return () => {
      ctrl.destroy();
      ambientCtrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    ambientCtrlRef.current?.update({
      place,
      hour: pair.hourA,
      quality,
      baseSrc,
      incomingSrc,
    });
  }, [place, pair.hourA, quality, baseSrc, incomingSrc]);

  useEffect(() => {
    const canvas = vfxCanvasRef.current;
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
    adapterRef.current?.setMood({ hour: targetHour, faction, quality, ambientEnabled: false });
  }, [targetHour, faction, quality]);

  useEffect(() => {
    if (burstNonce > 0 && burstNonce !== lastBurstRef.current) {
      lastBurstRef.current = burstNonce;
      adapterRef.current?.triggerBurst(burstKind);
    }
  }, [burstNonce, burstKind]);

  return (
    <div className="g5c-arena-stage25d" data-arena={place} data-hour={hour} aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcSet={arenaPortraitSrc(baseSrc)} />
        <img ref={baseImgRef} className="g5c-arena-bg is-base" src={baseSrc} alt="" />
      </picture>
      {incomingSrc && (
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet={arenaPortraitSrc(incomingSrc)} />
          <img
            ref={incomingImgRef}
            className="g5c-arena-bg is-incoming"
            src={incomingSrc}
            style={{ opacity: 0 }}
            alt=""
          />
        </picture>
      )}
      <canvas ref={clothCanvasRef} className="g5c-arena-cloth-canvas" />
      <canvas ref={ambientCanvasRef} className="g5c-arena-ambient-canvas" />
      <canvas ref={vfxCanvasRef} className="g5c-arena-vfx-canvas" data-arena-vfx={quality} />
      <div className="g5c-arena-veil" />
    </div>
  );
}
