import type { CardVfxSpec } from "../types";

export const VERDEMORA_VFX: Record<string, CardVfxSpec> = {
  // ── Capangas (e1–e18) ─────────────────────────────────────────────
  e1: {
    cardId: "e1",
    attack: { archetype: "arrow-shot", palette: "verde-jade", intensity: 1, trail: "petals", impact: "ring", recoil: "snap", sfx: "arrow" },
    special: { family: "botanical-bloom", targetMode: "self", palette: "verde-jade", intensity: 1, sigil: "leaf", sfx: "botanical-bloom" },
  },
  e2: {
    cardId: "e2",
    attack: { archetype: "arrow-shot", palette: "verde-sap", intensity: 1, trail: "petals", impact: "cross", recoil: "snap", sfx: "arrow" },
    special: { family: "aegis-dome", targetMode: "self", palette: "verde-mineral", intensity: 1, sigil: "leaf", sfx: "aegis-lock" },
  },
  e3: {
    cardId: "e3",
    attack: { archetype: "thorn-whip", palette: "verde-mineral", intensity: 2, trail: "petals", impact: "cross", recoil: "snap", sfx: "thorn" },
    special: { family: "elixir-vortex", targetMode: "enemy-hero", palette: "verde-mineral", intensity: 2, sigil: "leaf", sfx: "eclipse-toll" },
  },
  e4: {
    cardId: "e4",
    attack: { archetype: "elixir-arc", palette: "verde-sap", intensity: 2, trail: "petals", impact: "sigil", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "execution-sigil", targetMode: "self", palette: "verde-sap", intensity: 2, sigil: "astrolabe", sfx: "astrolabe-chime" },
  },
  e5: {
    cardId: "e5",
    attack: { archetype: "elixir-arc", palette: "verde-jade", intensity: 3, trail: "ether", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "soul-siphon", targetMode: "all-allies", palette: "verde-jade", intensity: 3, sigil: "leaf", sfx: "botanical-bloom" },
  },
  e6: {
    cardId: "e6",
    attack: { archetype: "elixir-arc", palette: "verde-sap", intensity: 3, trail: "petals", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "elixir-vortex", targetMode: "arena", palette: "verde-jade", intensity: 3, sigil: "astrolabe", sfx: "astrolabe-chime" },
  },
  e7: {
    cardId: "e7",
    attack: { archetype: "elixir-arc", palette: "verde-jade", intensity: 2, trail: "petals", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "botanical-bloom", targetMode: "ally-hero", palette: "verde-jade", intensity: 2, sigil: "leaf", sfx: "solar-heal" },
  },
  e8: {
    cardId: "e8",
    attack: { archetype: "seismic-wave", palette: "verde-mineral", intensity: 3, trail: "petals", impact: "shatter", recoil: "heavy", sfx: "hammer" },
    special: { family: "quake-fissure", targetMode: "all-enemies", palette: "verde-mineral", intensity: 3, sigil: "leaf", sfx: "earth-quake" },
  },
  e9: {
    cardId: "e9",
    attack: { archetype: "solar-lance", palette: "verde-jade", intensity: 3, trail: "petals", impact: "sigil", recoil: "snap", sfx: "solar-lance" },
    special: { family: "execution-sigil", targetMode: "target", palette: "verde-jade", intensity: 3, sigil: "astrolabe", sfx: "execution-snap" },
  },
  e10: {
    cardId: "e10",
    attack: { archetype: "thorn-whip", palette: "verde-mineral", intensity: 2, trail: "dust", impact: "ring", recoil: "heavy", sfx: "thorn" },
    special: { family: "aegis-dome", targetMode: "self", palette: "verde-mineral", intensity: 2, sigil: "leaf", sfx: "aegis-lock" },
  },
  e11: {
    cardId: "e11",
    attack: { archetype: "solar-lance", palette: "verde-sap", intensity: 3, trail: "runes", impact: "ring", recoil: "heavy", sfx: "solar-lance" },
    special: { family: "aegis-dome", targetMode: "self", palette: "verde-sap", intensity: 3, sigil: "astrolabe", sfx: "aegis-lock" },
  },
  e12: {
    cardId: "e12",
    attack: { archetype: "seismic-wave", palette: "verde-mineral", intensity: 3, trail: "dust", impact: "shatter", recoil: "heavy", sfx: "hammer" },
    special: { family: "quake-fissure", targetMode: "all-allies", palette: "verde-jade", intensity: 3, sigil: "leaf", sfx: "earth-quake" },
  },
  e13: {
    cardId: "e13",
    attack: { archetype: "thorn-whip", palette: "verde-jade", intensity: 1, trail: "petals", impact: "cross", recoil: "snap", sfx: "thorn" },
    special: { family: "botanical-bloom", targetMode: "self", palette: "verde-jade", intensity: 1, sigil: "leaf", sfx: "botanical-bloom" },
  },
  e14: {
    cardId: "e14",
    attack: { archetype: "thorn-whip", palette: "verde-sap", intensity: 2, trail: "petals", impact: "bloom", recoil: "snap", sfx: "thorn" },
    special: { family: "steel-rain", targetMode: "target", palette: "verde-jade", intensity: 2, sigil: "leaf", sfx: "rain-barrage" },
  },
  e15: {
    cardId: "e15",
    attack: { archetype: "arrow-shot", palette: "verde-mineral", intensity: 1, trail: "petals", impact: "ring", recoil: "snap", sfx: "arrow" },
    special: { family: "elixir-vortex", targetMode: "self", palette: "verde-mineral", intensity: 1, sigil: "leaf", sfx: "astrolabe-chime" },
  },
  e16: {
    cardId: "e16",
    attack: { archetype: "arrow-shot", palette: "verde-sap", intensity: 2, trail: "petals", impact: "cross", recoil: "snap", sfx: "arrow" },
    special: { family: "steel-rain", targetMode: "target", palette: "verde-sap", intensity: 2, sigil: "none", sfx: "rain-barrage" },
  },
  e17: {
    cardId: "e17",
    attack: { archetype: "elixir-arc", palette: "verde-jade", intensity: 3, trail: "petals", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "botanical-bloom", targetMode: "all-allies", palette: "verde-sap", intensity: 3, sigil: "leaf", sfx: "solar-heal" },
  },
  e18: {
    cardId: "e18",
    attack: { archetype: "seismic-wave", palette: "verde-jade", intensity: 3, trail: "petals", impact: "shatter", recoil: "cast", sfx: "volley" },
    special: { family: "steel-rain", targetMode: "all-enemies", palette: "verde-jade", intensity: 3, sigil: "leaf", sfx: "rain-barrage" },
  },

  // ── Feitiços (es1–es12) ───────────────────────────────────────────
  es1: {
    cardId: "es1",
    attack: { archetype: "elixir-arc", palette: "verde-jade", intensity: 1, trail: "petals", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "elixir-vortex", targetMode: "ally-hero", palette: "verde-jade", intensity: 1, sigil: "leaf", sfx: "botanical-bloom" },
  },
  es2: {
    cardId: "es2",
    attack: { archetype: "elixir-arc", palette: "verde-mineral", intensity: 2, trail: "ether", impact: "sigil", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "elixir-vortex", targetMode: "enemy-hero", palette: "verde-mineral", intensity: 2, sigil: "astrolabe", sfx: "eclipse-toll" },
  },
  es3: {
    cardId: "es3",
    attack: { archetype: "seismic-wave", palette: "verde-mineral", intensity: 3, trail: "petals", impact: "shatter", recoil: "cast", sfx: "thorn" },
    special: { family: "quake-fissure", targetMode: "all-enemies", palette: "verde-mineral", intensity: 3, sigil: "leaf", sfx: "earth-quake" },
  },
  es4: {
    cardId: "es4",
    attack: { archetype: "runic-beam", palette: "verde-sap", intensity: 3, trail: "runes", impact: "sigil", recoil: "cast", sfx: "solar-lance" },
    special: { family: "elixir-vortex", targetMode: "arena", palette: "verde-sap", intensity: 3, sigil: "astrolabe", sfx: "eclipse-toll" },
  },
  es5: {
    cardId: "es5",
    attack: { archetype: "elixir-arc", palette: "verde-jade", intensity: 2, trail: "petals", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "elixir-vortex", targetMode: "ally-hero", palette: "verde-sap", intensity: 2, sigil: "leaf", sfx: "botanical-bloom" },
  },
  es6: {
    cardId: "es6",
    attack: { archetype: "thorn-whip", palette: "verde-sap", intensity: 1, trail: "petals", impact: "ring", recoil: "cast", sfx: "thorn" },
    special: { family: "banner-rally", targetMode: "all-allies", palette: "verde-sap", intensity: 2, sigil: "leaf", sfx: "war-drum" },
  },
  es7: {
    cardId: "es7",
    attack: { archetype: "elixir-arc", palette: "verde-jade", intensity: 1, trail: "petals", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "botanical-bloom", targetMode: "ally-hero", palette: "verde-jade", intensity: 1, sigil: "leaf", sfx: "botanical-bloom" },
  },
  es8: {
    cardId: "es8",
    attack: { archetype: "thorn-whip", palette: "verde-mineral", intensity: 2, trail: "petals", impact: "cross", recoil: "cast", sfx: "thorn" },
    special: { family: "steel-rain", targetMode: "all-enemies", palette: "verde-mineral", intensity: 2, sigil: "leaf", sfx: "rain-barrage" },
  },
  es9: {
    cardId: "es9",
    attack: { archetype: "elixir-arc", palette: "verde-sap", intensity: 2, trail: "petals", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "botanical-bloom", targetMode: "all-allies", palette: "verde-sap", intensity: 2, sigil: "astrolabe", sfx: "solar-heal" },
  },
  es10: {
    cardId: "es10",
    attack: { archetype: "elixir-arc", palette: "verde-jade", intensity: 2, trail: "petals", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "botanical-bloom", targetMode: "all-allies", palette: "verde-jade", intensity: 2, sigil: "leaf", sfx: "solar-heal" },
  },
  es11: {
    cardId: "es11",
    attack: { archetype: "arrow-shot", palette: "verde-jade", intensity: 3, trail: "petals", impact: "cross", recoil: "snap", sfx: "arrow" },
    special: { family: "execution-sigil", targetMode: "target", palette: "verde-jade", intensity: 2, sigil: "leaf", sfx: "execution-snap" },
  },
  es12: {
    cardId: "es12",
    attack: { archetype: "arrow-volley", palette: "verde-jade", intensity: 3, trail: "petals", impact: "shatter", recoil: "cast", sfx: "volley" },
    special: { family: "steel-rain", targetMode: "all-enemies", palette: "verde-jade", intensity: 3, sigil: "leaf", sfx: "rain-barrage" },
  },
};
