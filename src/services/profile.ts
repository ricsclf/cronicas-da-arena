import type { FactionId } from "@factions/types";
import type { StorageLike } from "@services/audio";
import { passLevel, type PlayerProgress } from "@services/progression";

export const PROFILE_KEY = "g5c_profile_v1";

export interface ProfileAvatarDef {
  id: string;
  heroId: string;
  faction: FactionId;
  name: string;
  src: string;
  unlockLabel: string;
}

export interface ProfileFrameDef {
  id: string;
  name: string;
  ringColor: string;
  accentColor: string;
  isUnlocked: (prog: PlayerProgress) => boolean;
  unlockLabel: string;
}

export interface ProfileTitleDef {
  id: string;
  label: string;
  isUnlocked: (prog: PlayerProgress) => boolean;
  unlockLabel: string;
}

export interface ProfileSnapshot {
  avatarId: string;
  frameId: string;
  titleId: string;
  crestFaction: FactionId;
}

/** 10 avatares gratuitos (2 por povo), reutilizando os retratos existentes em public/assets/extracted/heroes/. */
export const FREE_AVATARS: readonly ProfileAvatarDef[] = [
  { id: "aldric", heroId: "aldric", faction: "human", name: "Comandante Aldric", src: "/assets/extracted/heroes/aldric.webp", unlockLabel: "Gratuito" },
  { id: "helena", heroId: "helena", faction: "human", name: "Inquisidora Helena", src: "/assets/extracted/heroes/helena.webp", unlockLabel: "Gratuito" },
  { id: "sylvaris", heroId: "sylvaris", faction: "elf", name: "Regente Sylvaris", src: "/assets/extracted/heroes/sylvaris.webp", unlockLabel: "Gratuito" },
  { id: "kaelith", heroId: "kaelith", faction: "elf", name: "Kaelith", src: "/assets/extracted/heroes/kaelith.webp", unlockLabel: "Gratuito" },
  { id: "noctis", heroId: "noctis", faction: "vampire", name: "Arconte Noctis", src: "/assets/extracted/heroes/noctis.webp", unlockLabel: "Gratuito" },
  { id: "dracula", heroId: "dracula", faction: "vampire", name: "Vesperion", src: "/assets/extracted/heroes/dracula.webp", unlockLabel: "Gratuito" },
  { id: "fenris", heroId: "fenris", faction: "werewolf", name: "Korgath", src: "/assets/extracted/heroes/fenris.webp", unlockLabel: "Gratuito" },
  { id: "luna", heroId: "luna", faction: "werewolf", name: "Zara", src: "/assets/extracted/heroes/luna.webp", unlockLabel: "Gratuito" },
  { id: "thorgar", heroId: "thorgar", faction: "dwarf", name: "Thorgar", src: "/assets/extracted/heroes/thorgar.webp", unlockLabel: "Gratuito" },
  { id: "brunhilda", heroId: "brunhilda", faction: "dwarf", name: "Brunhilda", src: "/assets/extracted/heroes/brunhilda.webp", unlockLabel: "Gratuito" },
];

export const PROFILE_FRAMES: readonly ProfileFrameDef[] = [
  {
    id: "imperial-gold",
    name: "Ouro Imperial",
    ringColor: "#C5A562",
    accentColor: "#F2D893",
    isUnlocked: () => true,
    unlockLabel: "Inicial",
  },
  {
    id: "verdemora",
    name: "Folhagem de Verdemora",
    ringColor: "#4F9B6E",
    accentColor: "#A8E6BE",
    isUnlocked: (p) => p.pass.ach.wins >= 1 || p.tut["1"] === 1,
    unlockLabel: "Vença 1 partida ou conclua a Fase 1",
  },
  {
    id: "solaria",
    name: "Aurora de Solária",
    ringColor: "#D9A441",
    accentColor: "#FFF0B8",
    isUnlocked: (p) => p.tut["2"] === 1 || p.pass.ach.wins >= 3,
    unlockLabel: "Vença 3 partidas ou conclua a Fase 2",
  },
  {
    id: "eteriano",
    name: "Eclipse Eteriano",
    ringColor: "#8A6BC4",
    accentColor: "#D8C2FF",
    isUnlocked: (p) => p.tut["3"] === 1 || passLevel(p.pass.xp) >= 5,
    unlockLabel: "Nível 5 do Passe ou Fase 3",
  },
  {
    id: "noite-profunda",
    name: "Lua dos Clãs",
    ringColor: "#5A8BC8",
    accentColor: "#CFE4FF",
    isUnlocked: (p) => p.tut["4"] === 1 || p.pass.ach.wins >= 10,
    unlockLabel: "Vença 10 partidas ou conclua a Fase 4",
  },
  {
    id: "ferrolume",
    name: "Bronze de Ferrolume",
    ringColor: "#C87D3E",
    accentColor: "#FFD4A0",
    isUnlocked: (p) => p.dwarfGrant === 1 || passLevel(p.pass.xp) >= 10,
    unlockLabel: "Desbloqueie Ferrolume ou Nível 10",
  },
];

export const PROFILE_TITLES: readonly ProfileTitleDef[] = [
  { id: "viajante", label: "Viajante de Asterian", isUnlocked: () => true, unlockLabel: "Inicial" },
  { id: "sentinela", label: "Sentinela de Verdemora", isUnlocked: (p) => p.tut["1"] === 1, unlockLabel: "Conclua a Fase 1" },
  { id: "guardiao", label: "Guardião da Coroa", isUnlocked: (p) => p.tut["2"] === 1 || p.pass.ach.wins >= 5, unlockLabel: "Vença 5 partidas ou Fase 2" },
  { id: "arconte", label: "Acólito Lunar", isUnlocked: (p) => p.tut["3"] === 1 || p.pass.ach.spells >= 15, unlockLabel: "Conjure 15 feitiços ou Fase 3" },
  { id: "estrategista", label: "Estrategista da Arena", isUnlocked: (p) => p.pass.ach.pvpWins >= 1 || p.pass.ach.bestStreak >= 3, unlockLabel: "1 vitória PvP ou sequência de 3" },
  { id: "artifice", label: "Artífice de Ferrolume", isUnlocked: (p) => p.dwarfGrant === 1, unlockLabel: "Desbloqueie Ferrolume" },
];

export const FACTION_CREST_SRC: Record<FactionId, string> = {
  human: "/assets/imperial/humanos.webp",
  elf: "/assets/imperial/elfos.webp",
  vampire: "/assets/imperial/eterianos.webp",
  werewolf: "/assets/imperial/orcs.webp",
  dwarf: "/assets/imperial/anoes.webp",
};

const DEFAULT_PROFILE: ProfileSnapshot = {
  avatarId: "aldric",
  frameId: "imperial-gold",
  titleId: "viajante",
  crestFaction: "dwarf",
};

function defaultStorage(): StorageLike | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

export function createProfileService(storage: StorageLike | null = defaultStorage()) {
  let state: ProfileSnapshot = { ...DEFAULT_PROFILE };
  const listeners = new Set<() => void>();

  try {
    const raw = storage?.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ProfileSnapshot>;
      if (parsed.avatarId && FREE_AVATARS.some((a) => a.id === parsed.avatarId)) state.avatarId = parsed.avatarId;
      if (parsed.frameId && PROFILE_FRAMES.some((f) => f.id === parsed.frameId)) state.frameId = parsed.frameId;
      if (parsed.titleId && PROFILE_TITLES.some((t) => t.id === parsed.titleId)) state.titleId = parsed.titleId;
      if (parsed.crestFaction && parsed.crestFaction in FACTION_CREST_SRC) state.crestFaction = parsed.crestFaction;
    }
  } catch {
    // ignore invalid storage
  }

  function persistAndEmit() {
    try {
      storage?.setItem(PROFILE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota/private mode
    }
    listeners.forEach((cb) => cb());
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot(): ProfileSnapshot {
      return state;
    },
    setAvatar(avatarId: string) {
      if (!FREE_AVATARS.some((a) => a.id === avatarId)) return;
      state = { ...state, avatarId };
      persistAndEmit();
    },
    setFrame(frameId: string, prog: PlayerProgress) {
      const def = PROFILE_FRAMES.find((f) => f.id === frameId);
      if (!def || !def.isUnlocked(prog)) return;
      state = { ...state, frameId };
      persistAndEmit();
    },
    setTitle(titleId: string, prog: PlayerProgress) {
      const def = PROFILE_TITLES.find((t) => t.id === titleId);
      if (!def || !def.isUnlocked(prog)) return;
      state = { ...state, titleId };
      persistAndEmit();
    },
    setCrest(crestFaction: FactionId) {
      state = { ...state, crestFaction };
      persistAndEmit();
    },
    getAvatarDef(avatarId = state.avatarId): ProfileAvatarDef {
      return FREE_AVATARS.find((a) => a.id === avatarId) ?? FREE_AVATARS[0];
    },
    getFrameDef(frameId = state.frameId): ProfileFrameDef {
      return PROFILE_FRAMES.find((f) => f.id === frameId) ?? PROFILE_FRAMES[0];
    },
    getTitleDef(titleId = state.titleId): ProfileTitleDef {
      return PROFILE_TITLES.find((t) => t.id === titleId) ?? PROFILE_TITLES[0];
    },
  };
}

export const profileService = createProfileService();
