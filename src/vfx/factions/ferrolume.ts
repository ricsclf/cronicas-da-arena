import type { CardVfxSpec } from "../types";

export const FERROLUME_VFX: Record<string, CardVfxSpec> = {
  // ── Capangas (d1–d18) ─────────────────────────────────────────────
  d1: {
    cardId: "d1",
    attack: { archetype: "warhammer-slam", palette: "ferro-bronze", intensity: 1, trail: "sparks", impact: "ring", recoil: "lunge", sfx: "hammer" },
    special: { family: "forge-anvil", targetMode: "ally-hero", palette: "ferro-bronze", intensity: 1, sigil: "rune", sfx: "forge-clang" },
  },
  d2: {
    cardId: "d2",
    attack: { archetype: "shield-bash", palette: "ferro-stone", intensity: 1, trail: "dust", impact: "ring", recoil: "heavy", sfx: "shield-thud" },
    special: { family: "aegis-dome", targetMode: "self", palette: "ferro-stone", intensity: 1, sigil: "rune", sfx: "aegis-lock" },
  },
  d3: {
    cardId: "d3",
    attack: { archetype: "warhammer-slam", palette: "ferro-stone", intensity: 1, trail: "dust", impact: "ring", recoil: "lunge", sfx: "hammer" },
    special: { family: "forge-anvil", targetMode: "self", palette: "ferro-bronze", intensity: 1, sigil: "rune", sfx: "forge-clang" },
  },
  d4: {
    cardId: "d4",
    attack: { archetype: "warhammer-slam", palette: "ferro-bronze", intensity: 1, trail: "sparks", impact: "cross", recoil: "lunge", sfx: "hammer" },
    special: { family: "forge-anvil", targetMode: "self", palette: "ferro-bronze", intensity: 1, sigil: "rune", sfx: "forge-clang" },
  },
  d5: {
    cardId: "d5",
    attack: { archetype: "shield-bash", palette: "ferro-stone", intensity: 2, trail: "dust", impact: "ring", recoil: "heavy", sfx: "shield-thud" },
    special: { family: "aegis-dome", targetMode: "self", palette: "ferro-stone", intensity: 2, sigil: "rune", sfx: "aegis-lock" },
  },
  d6: {
    cardId: "d6",
    attack: { archetype: "runic-beam", palette: "ferro-ember", intensity: 2, trail: "runes", impact: "sigil", recoil: "cast", sfx: "hammer" },
    special: { family: "forge-anvil", targetMode: "ally-hero", palette: "ferro-ember", intensity: 2, sigil: "rune", sfx: "forge-clang" },
  },
  d7: {
    cardId: "d7",
    attack: { archetype: "ballista-bolt", palette: "ferro-ember", intensity: 3, trail: "sparks", impact: "shatter", recoil: "snap", sfx: "ballista" },
    special: { family: "steel-rain", targetMode: "target", palette: "ferro-ember", intensity: 3, sigil: "rune", sfx: "rain-barrage" },
  },
  d8: {
    cardId: "d8",
    attack: { archetype: "warhammer-slam", palette: "ferro-bronze", intensity: 2, trail: "sparks", impact: "shatter", recoil: "heavy", sfx: "hammer" },
    special: { family: "quake-fissure", targetMode: "self", palette: "ferro-stone", intensity: 1, sigil: "rune", sfx: "earth-quake" },
  },
  d9: {
    cardId: "d9",
    attack: { archetype: "warhammer-slam", palette: "ferro-ember", intensity: 3, trail: "sparks", impact: "shatter", recoil: "heavy", sfx: "hammer" },
    special: { family: "quake-fissure", targetMode: "all-enemies", palette: "ferro-ember", intensity: 3, sigil: "rune", sfx: "earth-quake" },
  },
  d10: {
    cardId: "d10",
    attack: { archetype: "ballista-bolt", palette: "ferro-bronze", intensity: 2, trail: "sparks", impact: "ring", recoil: "snap", sfx: "ballista" },
    special: { family: "forge-anvil", targetMode: "ally-hero", palette: "ferro-bronze", intensity: 2, sigil: "astrolabe", sfx: "forge-clang" },
  },
  d11: {
    cardId: "d11",
    attack: { archetype: "runic-beam", palette: "ferro-bronze", intensity: 2, trail: "runes", impact: "bloom", recoil: "cast", sfx: "hammer" },
    special: { family: "solar-pillar", targetMode: "ally-hero", palette: "ferro-bronze", intensity: 2, sigil: "rune", sfx: "solar-heal" },
  },
  d12: {
    cardId: "d12",
    attack: { archetype: "warhammer-slam", palette: "ferro-bronze", intensity: 2, trail: "sparks", impact: "sigil", recoil: "heavy", sfx: "hammer" },
    special: { family: "forge-anvil", targetMode: "ally-hero", palette: "ferro-bronze", intensity: 2, sigil: "rune", sfx: "forge-clang" },
  },
  d13: {
    cardId: "d13",
    attack: { archetype: "shield-bash", palette: "ferro-bronze", intensity: 2, trail: "sparks", impact: "ring", recoil: "heavy", sfx: "shield-thud" },
    special: { family: "aegis-dome", targetMode: "all-allies", palette: "ferro-bronze", intensity: 2, sigil: "rune", sfx: "aegis-lock" },
  },
  d14: {
    cardId: "d14",
    attack: { archetype: "ballista-bolt", palette: "ferro-bronze", intensity: 3, trail: "sparks", impact: "shatter", recoil: "snap", sfx: "ballista" },
    special: { family: "forge-anvil", targetMode: "ally-hero", palette: "ferro-ember", intensity: 3, sigil: "rune", sfx: "forge-clang" },
  },
  d15: {
    cardId: "d15",
    attack: { archetype: "shield-bash", palette: "ferro-stone", intensity: 3, trail: "dust", impact: "shatter", recoil: "heavy", sfx: "shield-thud" },
    special: { family: "aegis-dome", targetMode: "self", palette: "ferro-stone", intensity: 3, sigil: "rune", sfx: "aegis-lock" },
  },
  d16: {
    cardId: "d16",
    attack: { archetype: "runic-beam", palette: "ferro-bronze", intensity: 3, trail: "runes", impact: "sigil", recoil: "cast", sfx: "solar-lance" },
    special: { family: "forge-anvil", targetMode: "all-allies", palette: "ferro-bronze", intensity: 3, sigil: "rune", sfx: "forge-clang" },
  },
  d17: {
    cardId: "d17",
    attack: { archetype: "warhammer-slam", palette: "ferro-stone", intensity: 3, trail: "dust", impact: "shatter", recoil: "heavy", sfx: "hammer" },
    special: { family: "quake-fissure", targetMode: "self", palette: "ferro-stone", intensity: 3, sigil: "rune", sfx: "earth-quake" },
  },
  d18: {
    cardId: "d18",
    attack: { archetype: "warhammer-slam", palette: "ferro-ember", intensity: 3, trail: "runes", impact: "shatter", recoil: "heavy", sfx: "hammer" },
    special: { family: "quake-fissure", targetMode: "all-allies", palette: "ferro-bronze", intensity: 3, sigil: "crown", sfx: "earth-quake" },
  },

  // ── Feitiços (ds1–ds12) ───────────────────────────────────────────
  ds1: {
    cardId: "ds1",
    attack: { archetype: "runic-beam", palette: "ferro-bronze", intensity: 1, trail: "sparks", impact: "ring", recoil: "cast", sfx: "hammer" },
    special: { family: "forge-anvil", targetMode: "ally-hero", palette: "ferro-bronze", intensity: 1, sigil: "rune", sfx: "forge-clang" },
  },
  ds2: {
    cardId: "ds2",
    attack: { archetype: "runic-beam", palette: "ferro-stone", intensity: 1, trail: "runes", impact: "sigil", recoil: "cast", sfx: "ballista" },
    special: { family: "astrolabe-seal", targetMode: "ally-hero", palette: "ferro-bronze", intensity: 2, sigil: "rune", sfx: "astrolabe-chime" },
  },
  ds3: {
    cardId: "ds3",
    attack: { archetype: "lightning-arc", palette: "ferro-ember", intensity: 3, trail: "runes", impact: "shatter", recoil: "cast", sfx: "lightning" },
    special: { family: "forge-anvil", targetMode: "arena", palette: "ferro-ember", intensity: 3, sigil: "rune", sfx: "forge-clang" },
  },
  ds4: {
    cardId: "ds4",
    attack: { archetype: "arrow-volley", palette: "ferro-stone", intensity: 2, trail: "dust", impact: "shatter", recoil: "cast", sfx: "volley" },
    special: { family: "steel-rain", targetMode: "all-enemies", palette: "ferro-stone", intensity: 2, sigil: "none", sfx: "rain-barrage" },
  },
  ds5: {
    cardId: "ds5",
    attack: { archetype: "shield-bash", palette: "ferro-stone", intensity: 2, trail: "dust", impact: "ring", recoil: "cast", sfx: "shield-thud" },
    special: { family: "aegis-dome", targetMode: "all-allies", palette: "ferro-stone", intensity: 2, sigil: "rune", sfx: "aegis-lock" },
  },
  ds6: {
    cardId: "ds6",
    attack: { archetype: "shield-bash", palette: "ferro-bronze", intensity: 2, trail: "runes", impact: "sigil", recoil: "cast", sfx: "shield-thud" },
    special: { family: "aegis-dome", targetMode: "all-allies", palette: "ferro-bronze", intensity: 2, sigil: "rune", sfx: "aegis-lock" },
  },
  ds7: {
    cardId: "ds7",
    attack: { archetype: "warhammer-slam", palette: "ferro-ember", intensity: 2, trail: "sparks", impact: "shatter", recoil: "cast", sfx: "hammer" },
    special: { family: "quake-fissure", targetMode: "target", palette: "ferro-ember", intensity: 2, sigil: "rune", sfx: "earth-quake" },
  },
  ds8: {
    cardId: "ds8",
    attack: { archetype: "seismic-wave", palette: "ferro-stone", intensity: 3, trail: "dust", impact: "shatter", recoil: "cast", sfx: "hammer" },
    special: { family: "quake-fissure", targetMode: "all-enemies", palette: "ferro-stone", intensity: 3, sigil: "rune", sfx: "earth-quake" },
  },
  ds9: {
    cardId: "ds9",
    attack: { archetype: "runic-beam", palette: "ferro-bronze", intensity: 2, trail: "runes", impact: "sigil", recoil: "cast", sfx: "solar-lance" },
    special: { family: "forge-anvil", targetMode: "ally-hero", palette: "ferro-bronze", intensity: 3, sigil: "crown", sfx: "forge-clang" },
  },
  ds10: {
    cardId: "ds10",
    attack: { archetype: "elixir-arc", palette: "ferro-bronze", intensity: 2, trail: "sparks", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "solar-pillar", targetMode: "all-allies", palette: "ferro-bronze", intensity: 2, sigil: "rune", sfx: "solar-heal" },
  },
  ds11: {
    cardId: "ds11",
    attack: { archetype: "ballista-bolt", palette: "ferro-ember", intensity: 3, trail: "runes", impact: "shatter", recoil: "snap", sfx: "ballista" },
    special: { family: "execution-sigil", targetMode: "target", palette: "ferro-ember", intensity: 2, sigil: "rune", sfx: "execution-snap" },
  },
  ds12: {
    cardId: "ds12",
    attack: { archetype: "arrow-volley", palette: "ferro-ember", intensity: 3, trail: "runes", impact: "shatter", recoil: "cast", sfx: "volley" },
    special: { family: "steel-rain", targetMode: "all-enemies", palette: "ferro-ember", intensity: 3, sigil: "rune", sfx: "rain-barrage" },
  },
};
