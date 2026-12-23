import type { FactionId } from "@factions/types";
import { arenaPlaceForFaction, type ArenaPlaceId } from "@animations/arenaAmbient";

/**
 * Registro centralizado dos vídeos de abertura das arenas.
 *
 * Para ativar uma nova arena no futuro:
 *   1. Otimize o vídeo para H.264 (+faststart, ~2–4 MB) em
 *      `public/assets/arena/intro-<place>.mp4`.
 *   2. Preencha `videoSrc` abaixo com `"/assets/arena/intro-<place>.mp4"`.
 */
export interface ArenaIntroDef {
  place: ArenaPlaceId;
  videoSrc: string | null;
  title: string;
  subtitle: string;
  accent: string;
  /** Quantos segundos antes do fim inicia o crossfade match-cut para a arena. */
  fadeLeadSec: number;
}

export const ARENA_INTROS: Record<ArenaPlaceId, ArenaIntroDef> = {
  verdemora: {
    place: "verdemora",
    videoSrc: "/assets/arena/intro-verdemora.mp4",
    title: "Verdemora",
    subtitle: "Jardim da Árvore Ancestral",
    accent: "#7ce8c8",
    fadeLeadSec: 0.9,
  },
  humanos: {
    place: "humanos",
    videoSrc: null,
    title: "Solária",
    subtitle: "Terraço da Coroa",
    accent: "#f4d284",
    fadeLeadSec: 0.9,
  },
  eterianos: {
    place: "eterianos",
    videoSrc: null,
    title: "Eterianos",
    subtitle: "Observatório Celeste",
    accent: "#9fdfff",
    fadeLeadSec: 0.9,
  },
  cycle: {
    place: "cycle",
    videoSrc: null,
    title: "Asterian",
    subtitle: "Arena Imperial",
    accent: "#ead296",
    fadeLeadSec: 0.9,
  },
};

export function getArenaIntroForFaction(faction: FactionId): ArenaIntroDef | null {
  const place = arenaPlaceForFaction(faction);
  const def = ARENA_INTROS[place];
  return def && def.videoSrc ? def : null;
}
