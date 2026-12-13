import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { FactionId } from "@factions/types";
import { createCanvasArenaVfx, type ArenaVfxBurstKind } from "@animations/arenaVfx";
import { hourToArenaImage } from "@services/battle";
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
  const nextSrc = hourToArenaImage(hour);

  const [baseSrc, setBaseSrc] = useState(nextSrc);
  const [incomingSrc, setIncomingSrc] = useState<string | null>(null);
  const [incomingVisible, setIncomingVisible] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const adapterRef = useRef<ReturnType<typeof createCanvasArenaVfx> | null>(null);
  const lastBurstRef = useRef(0);

  useEffect(() => {
    if (nextSrc === baseSrc) return;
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
    <div className="g5c-arena-stage25d" aria-hidden="true">
      <img className="g5c-arena-bg is-base" src={baseSrc} alt="" />
      {incomingSrc && (
        <img
          className={`g5c-arena-bg is-incoming ${incomingVisible ? "is-visible" : ""}`.trim()}
          src={incomingSrc}
          alt=""
        />
      )}
      <canvas ref={canvasRef} className="g5c-arena-vfx-canvas" data-arena-vfx={quality} />
      <div className="g5c-arena-veil" />
    </div>
  );
}
