import type { StorageLike } from "@services/audio";

export type VisualQuality = "high" | "reduced" | "off";

export const VISUAL_PREFS_KEY = "g5c_visual_prefs";

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function createVisualPrefsService(storageOpt?: StorageLike | null) {
  const storage = storageOpt === undefined ? defaultStorage() : storageOpt;

  function loadInitial(): VisualQuality {
    try {
      const saved = storage?.getItem(VISUAL_PREFS_KEY);
      if (saved === "high" || saved === "reduced" || saved === "off") return saved;
      if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        return "reduced";
      }
    } catch {
      // ignore
    }
    return "high";
  }

  let quality: VisualQuality = loadInitial();
  const listeners = new Set<() => void>();

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot(): VisualQuality {
      return quality;
    },
    setQuality(next: VisualQuality): void {
      if (quality === next) return;
      quality = next;
      try {
        storage?.setItem(VISUAL_PREFS_KEY, next);
      } catch {
        // ignore
      }
      listeners.forEach((cb) => {
        try {
          cb();
        } catch {
          // ignore
        }
      });
    },
    resetDefault(): void {
      this.setQuality("high");
    },
  };
}

export const visualPrefsService = createVisualPrefsService();
