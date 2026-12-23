import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { FactionId } from "@factions/types";
import {
  animateImperial,
  arenaImageSrc,
  arenaPlaceForFaction,
  arenaPortraitSrc,
  createArenaAmbientController,
} from "@animations/arenaAmbient";
import { createCanvasArenaVfx, type ArenaVfxAdapter, type ArenaVfxBurstKind } from "@animations/arenaVfx";
import type { CardSpecialVfxSpec } from "@vfx/types";
import { visualPrefsService } from "@services/visualPrefs";

export { animateImperial };

const TRANSITION_MS = 650;

export interface ArenaStage25DProps {
  hour: number;
  faction: FactionId;
  burstNonce?: number;
  burstKind?: ArenaVfxBurstKind;
  specialFxNonce?: number;
  specialFxSpec?: CardSpecialVfxSpec | null;
  specialFxCoords?: { x: number; y: number };
  isMidnight?: boolean;
}

export function ArenaStage25D({
  hour,
  faction,
  burstNonce = 0,
  burstKind = "clock",
  specialFxNonce = 0,
  specialFxSpec = null,
  specialFxCoords,
  isMidnight = false,
}: ArenaStage25DProps) {
  const quality = useSyncExternalStore(visualPrefsService.subscribe, visualPrefsService.getSnapshot);
  const place = arenaPlaceForFaction(faction);
  const nextSrc = arenaImageSrc(hour, faction);

  const [baseSrc, setBaseSrc] = useState(nextSrc);
  const [incomingSrc, setIncomingSrc] = useState<string | null>(null);
  const [incomingVisible, setIncomingVisible] = useState(false);

  const baseImgRef = useRef<HTMLImageElement | null>(null);
  const incomingImgRef = useRef<HTMLImageElement | null>(null);
  const clothCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ambientCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ambientCtrlRef = useRef<ReturnType<typeof createArenaAmbientController> | null>(null);
  const transitionStartRef = useRef(0);

  const vfxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastSpecialRef = useRef(0);
  const adapterRef = useRef<ReturnType<typeof createCanvasArenaVfx> | null>(null);
  const lastBurstRef = useRef(0);

  useEffect(() => {
    if (nextSrc === baseSrc) {
      setIncomingSrc(null);
      setIncomingVisible(false);
      return;
    }
    if (quality === "off") {
      setBaseSrc(nextSrc);
      setIncomingSrc(null);
      setIncomingVisible(false);
      return;
    }

    transitionStartRef.current = typeof performance !== "undefined" ? performance.now() : 0;
    setIncomingSrc(nextSrc);
    setIncomingVisible(false);

    const raf = window.requestAnimationFrame(() => {
      setIncomingVisible(true);
    });
    const timer = window.setTimeout(() => {
      setBaseSrc(nextSrc);
      setIncomingSrc(null);
      setIncomingVisible(false);
    }, TRANSITION_MS + 30);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [nextSrc, baseSrc, quality]);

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
      hour,
      quality,
      baseSrc,
      incomingSrc,
      transitionStartedAt: transitionStartRef.current,
      transitionDurationMs: TRANSITION_MS,
    });
  }, [place, hour, quality, baseSrc, incomingSrc]);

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
    adapterRef.current?.setMood({ hour, faction, quality, ambientEnabled: false });
  }, [hour, faction, quality]);

  useEffect(() => {
    if (burstNonce > 0 && burstNonce !== lastBurstRef.current) {
      lastBurstRef.current = burstNonce;
      adapterRef.current?.triggerBurst(burstKind);
    }
  }, [burstNonce, burstKind]);

  useEffect(() => {
    if (specialFxNonce > 0 && specialFxNonce !== lastSpecialRef.current && specialFxSpec) {
      lastSpecialRef.current = specialFxNonce;
      adapterRef.current?.triggerCardSpecial(specialFxSpec, specialFxCoords, isMidnight);
    }
  }, [specialFxNonce, specialFxSpec, specialFxCoords, isMidnight]);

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
            className={`g5c-arena-bg is-incoming ${incomingVisible ? "is-visible" : ""}`.trim()}
            src={incomingSrc}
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
