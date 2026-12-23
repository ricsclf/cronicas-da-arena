import { ORIGINAL_HERO_BY_FACTION, HERO_IDS_BY_FACTION } from "@factions/index";
import type { DifficultyId, FactionId } from "@factions/types";
import { audioService, type AudioService } from "@services/audio";
import { progressionService, type ProgressionService } from "@services/progression";

export type ScreenId =
  | "home"
  | "modes"
  | "heroes"
  | "collection"
  | "decks"
  | "gacha"
  | "pass"
  | "daily"
  | "missions"
  | "rules"
  | "settings"
  | "account"
  | "pvp"
  | "match";

export type MatchMode = "ai" | "tutorial" | "pvp";

export interface ActiveMatchInfo {
  mode: MatchMode;
  faction: FactionId;
  heroId: string;
  difficulty?: DifficultyId;
  tutorialPhase?: 1 | 2 | 3 | 4 | 5;
  roomCode?: string;
}

export interface NavigationSnapshot {
  screen: ScreenId;
  history: ScreenId[];
  selectedFaction: FactionId;
  selectedHeroByFaction: Record<FactionId, string>;
  difficulty: DifficultyId;
  activeMatch: ActiveMatchInfo | null;
  pauseOpen: boolean;
  abandonModalOpen: boolean;
  pendingTargetScreen: ScreenId | null;
  matchHour: string;
}

const VALID_SCREENS = new Set<ScreenId>([
  "home",
  "modes",
  "heroes",
  "collection",
  "decks",
  "gacha",
  "pass",
  "daily",
  "missions",
  "rules",
  "settings",
  "account",
  "pvp",
  "match",
]);

function defaultHeroMap(): Record<FactionId, string> {
  return {
    human: ORIGINAL_HERO_BY_FACTION.human,
    elf: ORIGINAL_HERO_BY_FACTION.elf,
    vampire: ORIGINAL_HERO_BY_FACTION.vampire,
    werewolf: ORIGINAL_HERO_BY_FACTION.werewolf,
    dwarf: ORIGINAL_HERO_BY_FACTION.dwarf,
  };
}

function parseHashScreen(): ScreenId | null {
  if (typeof window === "undefined") return null;
  const raw = window.location.hash.replace(/^#\/?/, "").trim();
  if (!raw || !VALID_SCREENS.has(raw as ScreenId)) return null;
  return raw === "match" ? "home" : (raw as ScreenId);
}

function sanitizeHistory(history: ScreenId[], activeMatch: ActiveMatchInfo | null): ScreenId[] {
  const out: ScreenId[] = [];
  for (const item of history) {
    if (item === "match" && !activeMatch) continue;
    if (out[out.length - 1] === item) continue;
    out.push(item);
  }
  return out.length > 0 ? out : ["home"];
}

export interface NavigationDeps {
  audio?: AudioService;
  progression?: ProgressionService;
  bindBrowserEvents?: boolean;
}

export function createNavigationService(deps: NavigationDeps = {}) {
  const audio = deps.audio ?? audioService;
  const prog = deps.progression ?? progressionService;
  const shouldBind = deps.bindBrowserEvents ?? true;

  const initialScreen = parseHashScreen() ?? "home";
  let state: NavigationSnapshot = {
    screen: initialScreen,
    history: [initialScreen],
    selectedFaction: "dwarf",
    selectedHeroByFaction: defaultHeroMap(),
    difficulty: "medio",
    activeMatch: null,
    pauseOpen: false,
    abandonModalOpen: false,
    pendingTargetScreen: null,
    matchHour: "21h",
  };

  const listeners = new Set<() => void>();

  function emit(next?: Partial<NavigationSnapshot>) {
    if (next) {
      state = {
        ...state,
        ...next,
        history: next.history ? [...next.history] : [...state.history],
        selectedHeroByFaction: next.selectedHeroByFaction
          ? { ...next.selectedHeroByFaction }
          : { ...state.selectedHeroByFaction },
      };
    }
    listeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // isolate subscriber errors
      }
    });
  }

  function syncUrlHash(screen: ScreenId, replace = false) {
    if (typeof window === "undefined" || !shouldBind) return;
    const nextHash = `#/${screen}`;
    if (window.location.hash === nextHash) return;
    try {
      if (replace) {
        window.history.replaceState({ screen }, "", nextHash);
      } else {
        window.history.pushState({ screen }, "", nextHash);
      }
    } catch {
      // ignore history errors in sandboxed frames
    }
  }

  function applyTransition(target: ScreenId, options: { pushHistory?: boolean; pushUrl?: boolean } = {}) {
    const safeTarget: ScreenId = target === "match" && !state.activeMatch ? "home" : target;
    const pushHistory = options.pushHistory ?? true;
    const clean = sanitizeHistory(state.history, state.activeMatch);
    let nextHistory: ScreenId[];
    if (pushHistory) {
      nextHistory = [...clean.filter((s) => s !== safeTarget || safeTarget === "home"), safeTarget].slice(-16);
      nextHistory = sanitizeHistory(nextHistory, state.activeMatch);
    } else if (safeTarget === "home") {
      nextHistory = ["home"];
    } else {
      nextHistory = clean[clean.length - 1] === safeTarget ? clean : [...clean.filter((s) => s !== safeTarget), safeTarget];
    }

    const wasMatch = state.screen === "match";
    const enteringMatch = safeTarget === "match";

    if (enteringMatch && !wasMatch) {
      audio.setContext("combat");
    } else if (!enteringMatch && wasMatch) {
      audio.setContext("menu");
    }

    emit({
      screen: safeTarget,
      history: nextHistory,
      pauseOpen: false,
      abandonModalOpen: false,
      pendingTargetScreen: null,
    });

    if (options.pushUrl !== false) {
      syncUrlHash(safeTarget, !pushHistory);
    }
  }

  let cleanupBrowser: (() => void) | null = null;

  function bindEvents() {
    if (!shouldBind || typeof window === "undefined" || typeof document === "undefined") return;

    const onPopState = () => {
      const target = parseHashScreen() ?? "home";
      if (state.activeMatch && target !== "match") {
        // Bloqueia saída acidental pelo botão Voltar enquanto houver partida ativa
        syncUrlHash("match", false);
        emit({
          pauseOpen: false,
          abandonModalOpen: true,
          pendingTargetScreen: target,
        });
        return;
      }
      applyTransition(target, { pushHistory: false, pushUrl: false });
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || ev.defaultPrevented) return;
      if (!state.activeMatch) return;
      if (!state.pauseOpen && !state.abandonModalOpen && typeof document !== "undefined") {
        if (document.querySelector('[role="dialog"]')) return;
      }
      ev.preventDefault();
      if (state.abandonModalOpen) {
        emit({ abandonModalOpen: false, pendingTargetScreen: null });
        return;
      }
      emit({ pauseOpen: !state.pauseOpen });
    };

    const onBeforeUnload = (ev: BeforeUnloadEvent) => {
      if (!state.activeMatch) return;
      ev.preventDefault();
      ev.returnValue = "";
    };

    window.addEventListener("popstate", onPopState);
    window.addEventListener("hashchange", onPopState);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("beforeunload", onBeforeUnload);

    cleanupBrowser = () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("hashchange", onPopState);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("beforeunload", onBeforeUnload);
      cleanupBrowser = null;
    };
  }

  bindEvents();

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    getSnapshot(): NavigationSnapshot {
      return state;
    },

    navigate(target: ScreenId): boolean {
      if (target === state.screen && target !== "match") return true;
      if (target === "match" && !state.activeMatch) return false;

      if (state.activeMatch && target !== "match") {
        audio.playCue("click");
        emit({
          pauseOpen: false,
          abandonModalOpen: true,
          pendingTargetScreen: target,
        });
        return false;
      }

      audio.playCue("click");
      applyTransition(target, { pushHistory: true });
      return true;
    },

    goBack(): void {
      if (state.activeMatch) {
        this.requestAbandon("modes");
        return;
      }
      const clean = sanitizeHistory(state.history, null);
      let targetIdx = -1;
      for (let i = clean.length - 1; i >= 0; i--) {
        if (clean[i] !== state.screen && clean[i] !== "match") {
          targetIdx = i;
          break;
        }
      }
      const prev: ScreenId = targetIdx >= 0 ? clean[targetIdx] : "home";
      const trimmed: ScreenId[] = targetIdx >= 0 ? clean.slice(0, targetIdx + 1) : ["home"];
      audio.playCue("click");
      emit({
        screen: prev,
        history: trimmed,
      });
      syncUrlHash(prev, true);
    },

    selectFaction(race: FactionId): void {
      const heroIds = HERO_IDS_BY_FACTION[race];
      const currentHero = state.selectedHeroByFaction[race];
      const fallbackHero = ORIGINAL_HERO_BY_FACTION[race];
      const nextHero = heroIds.includes(currentHero) && prog.isHeroUnlocked(currentHero)
        ? currentHero
        : fallbackHero;

      audio.playCue("heroSelect");
      audio.setAmbience("night", race);
      emit({
        selectedFaction: race,
        selectedHeroByFaction: {
          ...state.selectedHeroByFaction,
          [race]: nextHero,
        },
      });
    },

    selectHero(heroId: string): boolean {
      if (!prog.isHeroUnlocked(heroId)) return false;
      const race = (Object.keys(HERO_IDS_BY_FACTION) as FactionId[]).find((r) =>
        HERO_IDS_BY_FACTION[r].includes(heroId),
      );
      if (!race) return false;
      audio.playCue("heroSelect");
      emit({
        selectedFaction: race,
        selectedHeroByFaction: {
          ...state.selectedHeroByFaction,
          [race]: heroId,
        },
      });
      return true;
    },

    applySelectedHeroes(heroes: Partial<Record<FactionId, string>> | null | undefined): void {
      if (!heroes || typeof heroes !== "object") return;
      const next = { ...state.selectedHeroByFaction };
      let changed = false;
      (Object.keys(HERO_IDS_BY_FACTION) as FactionId[]).forEach((race) => {
        const candidate = heroes[race];
        if (
          typeof candidate === "string" &&
          HERO_IDS_BY_FACTION[race].includes(candidate) &&
          prog.isHeroUnlocked(candidate) &&
          next[race] !== candidate
        ) {
          next[race] = candidate;
          changed = true;
        }
      });
      if (changed) {
        emit({ selectedHeroByFaction: next });
      }
    },

    setDifficulty(diff: DifficultyId): void {
      audio.playCue("click");
      emit({ difficulty: diff });
    },

    startMatch(match: ActiveMatchInfo): boolean {
      if (!prog.isRaceUnlocked(match.faction) && match.mode !== "tutorial") {
        return false;
      }
      if (!prog.isHeroUnlocked(match.heroId)) {
        match = { ...match, heroId: ORIGINAL_HERO_BY_FACTION[match.faction] };
      }
      audio.playCue("power");
      audio.setContext("combat");
      audio.setAmbience("night", match.faction);
      emit({
        activeMatch: { ...match },
        screen: "match",
        history: [...state.history, "match"],
        pauseOpen: false,
        abandonModalOpen: false,
        pendingTargetScreen: null,
        matchHour: match.tutorialPhase === 4 ? "21h" : "21h",
      });
      syncUrlHash("match", false);
      return true;
    },

    setMatchHour(hourId: string, period: "dawn" | "day" | "dusk" | "night" | "midnight"): void {
      audio.playCue("timeShift");
      if (state.activeMatch) {
        audio.setAmbience(period, state.activeMatch.faction);
      }
      emit({ matchHour: hourId });
    },

    togglePause(open?: boolean): void {
      if (!state.activeMatch) return;
      const next = open ?? !state.pauseOpen;
      audio.playCue("click");
      emit({ pauseOpen: next });
    },

    requestAbandon(targetAfterAbandon: ScreenId = "home"): void {
      if (!state.activeMatch) return;
      audio.playCue("click");
      emit({
        pauseOpen: false,
        abandonModalOpen: true,
        pendingTargetScreen: targetAfterAbandon,
      });
    },

    cancelAbandon(): void {
      audio.playCue("click");
      emit({ abandonModalOpen: false, pendingTargetScreen: null });
    },

    confirmAbandon(): void {
      const rawTarget = state.pendingTargetScreen ?? "home";
      const target: ScreenId = rawTarget === "match" ? "home" : rawTarget;
      audio.playCue("defeat");
      audio.setContext("menu");
      audio.setAmbience("night", state.selectedFaction);
      emit({
        activeMatch: null,
        screen: target,
        history: target === "home" ? ["home"] : ["home", target],
        pauseOpen: false,
        abandonModalOpen: false,
        pendingTargetScreen: null,
      });
      syncUrlHash(target, true);
    },

    destroy(): void {
      cleanupBrowser?.();
    },
  };
}

export const navigationService = createNavigationService();
export type NavigationService = ReturnType<typeof createNavigationService>;
