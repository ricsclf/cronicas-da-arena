import { useCallback, useEffect, useRef, useState } from "react";
import type { ArenaIntroDef } from "@animations/arenaIntro";
import type { FactionId } from "@factions/types";
import { FactionCrest } from "@components/FactionCrest";
import { audioService } from "@services/audio";
import { visualPrefsService } from "@services/visualPrefs";

export interface ArenaIntroVideoProps {
  intro: ArenaIntroDef;
  faction: FactionId;
  onRevealHud: () => void;
  onComplete: () => void;
}

const FADE_DURATION_MS = 820;
const STALL_TIMEOUT_MS = 2500;

export function ArenaIntroVideo({
  intro,
  faction,
  onRevealHud,
  onComplete,
}: ArenaIntroVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const startedFadeRef = useRef(false);
  const completedRef = useRef(false);
  const fadeTimerRef = useRef<number | null>(null);
  const volTimerRef = useRef<number | null>(null);
  const stallTimerRef = useRef<number | null>(null);
  const [fading, setFading] = useState(false);

  const onRevealHudRef = useRef(onRevealHud);
  const onCompleteRef = useRef(onComplete);
  onRevealHudRef.current = onRevealHud;
  onCompleteRef.current = onComplete;

  const cleanupMedia = useCallback(() => {
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (volTimerRef.current !== null) {
      window.clearInterval(volTimerRef.current);
      volTimerRef.current = null;
    }
    if (stallTimerRef.current !== null) {
      window.clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
    }
    const v = videoRef.current;
    if (v) {
      v.pause();
      v.removeAttribute("src");
      try {
        v.load();
      } catch {
        // ignore in jsdom
      }
    }
  }, []);

  const finishImmediately = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    cleanupMedia();
    onRevealHudRef.current();
    onCompleteRef.current();
  }, [cleanupMedia]);

  const startFadeOut = useCallback(() => {
    if (startedFadeRef.current || completedRef.current) return;
    startedFadeRef.current = true;
    if (stallTimerRef.current !== null) {
      window.clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
    }
    setFading(true);
    onRevealHudRef.current();

    const v = videoRef.current;
    if (v && !v.muted && v.volume > 0) {
      const startVol = v.volume;
      const startAt = performance.now();
      volTimerRef.current = window.setInterval(() => {
        const p = Math.min(1, (performance.now() - startAt) / FADE_DURATION_MS);
        v.volume = Math.max(0, startVol * (1 - p));
        if (p >= 1 && volTimerRef.current !== null) {
          window.clearInterval(volTimerRef.current);
          volTimerRef.current = null;
        }
      }, 40);
    }

    fadeTimerRef.current = window.setTimeout(() => {
      finishImmediately();
    }, FADE_DURATION_MS);
  }, [finishImmediately]);

  useEffect(() => {
    const quality = visualPrefsService.getSnapshot();
    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!intro.videoSrc || quality === "off" || reduced) {
      finishImmediately();
      return;
    }

    const v = videoRef.current;
    if (!v) {
      finishImmediately();
      return;
    }

    const audioPrefs = audioService.getSnapshot().prefs;
    const baseVolume = audioPrefs.muted ? 0 : Math.max(0, Math.min(1, audioPrefs.master * 0.7));
    v.muted = audioPrefs.muted || baseVolume <= 0.01;
    v.volume = baseVolume;

    stallTimerRef.current = window.setTimeout(() => {
      if (!startedFadeRef.current && v.readyState < 2 && v.currentTime < 0.05) {
        finishImmediately();
      }
    }, STALL_TIMEOUT_MS);

    const tryPlay = () => {
      const p = v.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          if (completedRef.current) return;
          // Autoplay com som bloqueado: tenta mudo
          v.muted = true;
          const retry = v.play();
          if (retry && typeof retry.catch === "function") {
            retry.catch(() => finishImmediately());
          }
        });
      }
    };
    tryPlay();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        startFadeOut();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      cleanupMedia();
    };
  }, [intro.videoSrc, finishImmediately, startFadeOut, cleanupMedia]);

  if (!intro.videoSrc) return null;

  return (
    <div
      className={`g5c-arena-intro ${fading ? "is-fading" : ""}`.trim()}
      data-testid="arena-intro-overlay"
      data-intro-place={intro.place}
      role="presentation"
      style={{ ["--intro-accent" as string]: intro.accent }}
      onClick={startFadeOut}
    >
      <video
        ref={videoRef}
        className="g5c-arena-intro-video"
        src={intro.videoSrc}
        playsInline
        preload="auto"
        onPlaying={() => {
          if (stallTimerRef.current !== null) {
            window.clearTimeout(stallTimerRef.current);
            stallTimerRef.current = null;
          }
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (v.duration > 0 && v.duration - v.currentTime <= intro.fadeLeadSec) {
            startFadeOut();
          }
        }}
        onEnded={startFadeOut}
        onError={finishImmediately}
      />

      <div className="g5c-arena-intro-scrim" aria-hidden="true" />

      <div className="g5c-arena-intro-title" aria-hidden="true">
        <FactionCrest faction={faction} size={46} />
        <strong>{intro.title}</strong>
        <span>{intro.subtitle}</span>
      </div>

      <button
        type="button"
        className="g5c-arena-intro-skip"
        data-testid="arena-intro-skip"
        onClick={(e) => {
          e.stopPropagation();
          startFadeOut();
        }}
      >
        Pular
      </button>
    </div>
  );
}
