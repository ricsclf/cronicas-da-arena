import { useEffect, useRef, useSyncExternalStore } from "react";
import { Ferrolume } from "./Ferrolume";
import gsap from "gsap";
import { editorialService } from "@editorial/service";
import type { FactionId } from "@factions/types";
import { HeroPortrait } from "@components/HeroPortrait";
import { visualPrefsService } from "@services/visualPrefs";

const FACTION_PARTICLE_COLORS: Record<FactionId, string> = {
  human: "rgba(234, 210, 150, 0.72)",
  elf: "rgba(128, 232, 168, 0.68)",
  vampire: "rgba(214, 96, 118, 0.72)",
  werewolf: "rgba(148, 200, 255, 0.72)",
  dwarf: "rgba(244, 168, 84, 0.76)",
};

// Página de Heróis (Paulo, 2026-12-20): uma arte integrada por povo,
// com herói e cidade na mesma imagem, no lugar do cenário + retrato
// recortado separados. Fora da página de Heróis o cenário segue o mesmo.
const HEROES_PAGE_ART: Record<FactionId, string> = {
  human: "/previa/scenarios/heroes-human.webp",
  elf: "/previa/scenarios/heroes-elf.webp",
  vampire: "/previa/scenarios/heroes-vampire.webp",
  werewolf: "/previa/scenarios/heroes-werewolf.webp",
  dwarf: "/previa/scenarios/heroes-dwarf.webp",
};

export interface CinematicBackdropProps {
  faction: FactionId;
  heroId: string;
  showHero: boolean;
  dimmed: boolean;
}

export function CinematicBackdrop({ faction, heroId, showHero, dimmed }: CinematicBackdropProps) {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const quality = useSyncExternalStore(visualPrefsService.subscribe, visualPrefsService.getSnapshot);
  const scenarioRef = useRef<HTMLImageElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const movie = faction === "dwarf" && !showHero && !dimmed && quality === "high";
  const factionMeta = editorialService.getFactionNarrative(faction);
  const heroMeta = editorialService.getHeroNarrative(heroId);
  const scenarioSrc = showHero ? HEROES_PAGE_ART[faction] : factionMeta.scenarioSrc;
  const showHeroPortraitStage =
    showHero && heroMeta.fullBodySrc !== scenarioSrc && !HEROES_PAGE_ART[faction];

  // Parallax discreto por ponteiro (desativado em qualidade "off" ou "reduced")
  useEffect(() => {
    if (quality !== "high" || typeof window === "undefined") return;
    const scenarioEl = scenarioRef.current;
    const heroEl = heroStageRef.current;
    if (!scenarioEl) return;

    const setScenX = gsap.quickTo(scenarioEl, "x", { duration: 0.6, ease: "power2.out" });
    const setScenY = gsap.quickTo(scenarioEl, "y", { duration: 0.6, ease: "power2.out" });
    const setHeroX = heroEl && showHero ? gsap.quickTo(heroEl, "x", { duration: 0.6, ease: "power2.out" }) : null;
    const setHeroY = heroEl && showHero ? gsap.quickTo(heroEl, "y", { duration: 0.6, ease: "power2.out" }) : null;

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerType === "touch") return;
      const nx = ev.clientX / window.innerWidth - 0.5;
      const ny = ev.clientY / window.innerHeight - 0.5;
      setScenX(-nx * 14);
      setScenY(-ny * 10);
      if (setHeroX && setHeroY) {
        setHeroX(-nx * 24);
        setHeroY(-ny * 12);
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      gsap.killTweensOf(scenarioEl);
      if (heroEl) gsap.killTweensOf(heroEl);
    };
  }, [quality, showHero]);

  // Canvas 2D leve de partículas ambientais
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (movie || quality === "off" || reduced) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    const count = quality === "high" ? 28 : 10;

    const particles = Array.from({ length: count }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      r: 1.2 + (i % 4) * 0.7,
      vy: -(0.00018 + (i % 5) * 0.00008),
      vx: ((i % 3) - 1) * 0.00007,
      phase: i * 0.8,
    }));

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const color = FACTION_PARTICLE_COLORS[faction];
    let t = 0;
    const tick = () => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      t += 0.016;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = color;

      for (const p of particles) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(t + p.phase) * 0.00005;
        if (p.y < -0.04) p.y = 1.04;
        if (p.x < -0.04) p.x = 1.04;
        if (p.x > 1.04) p.x = -0.04;

        ctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.4 + p.phase));
        ctx.beginPath();
        ctx.arc(p.x * width, p.y * height, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    if (!document.hidden) {
      rafId = window.requestAnimationFrame(tick);
    }
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [faction, quality, movie]);

  return (
    <>
      <div className={`g5c-backdrop ${dimmed ? "is-dimmed" : ""}`} aria-hidden="true">
        <img
          ref={scenarioRef}
          className="g5c-backdrop-scenario"
          src={scenarioSrc}
          alt=""
        />
        {movie && <Ferrolume />}
        <div className="g5c-backdrop-vignette" />
        <canvas ref={canvasRef} className="g5c-backdrop-canvas" />
      </div>

      {showHeroPortraitStage && (
        <div ref={heroStageRef} className="g5c-backdrop-hero-stage" aria-hidden="true">
          <HeroPortrait heroId={heroId} variant="full" />
        </div>
      )}
    </>
  );
}
