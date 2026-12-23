import type { CardVfxSpec } from "../types";

export const SOLARIA_VFX: Record<string, CardVfxSpec> = {
  // ── Capangas (h1–h18) ─────────────────────────────────────────────
  h1: {
    cardId: "h1",
    attack: { archetype: "blade-slash", palette: "solar-ivory", intensity: 1, trail: "none", impact: "ring", recoil: "lunge", sfx: "blade" },
    special: { family: "banner-rally", targetMode: "self", palette: "solar-ivory", intensity: 1, sigil: "crown", sfx: "aegis-lock" },
  },
  h2: {
    cardId: "h2",
    attack: { archetype: "blade-slash", palette: "solar-gold", intensity: 1, trail: "sparks", impact: "cross", recoil: "lunge", sfx: "blade" },
    special: { family: "aegis-dome", targetMode: "self", palette: "solar-gold", intensity: 1, sigil: "crown", sfx: "aegis-lock" },
  },
  h3: {
    cardId: "h3",
    attack: { archetype: "blade-slash", palette: "solar-gold", intensity: 2, trail: "sparks", impact: "ring", recoil: "lunge", sfx: "blade" },
    special: { family: "banner-rally", targetMode: "all-allies", palette: "solar-gold", intensity: 2, sigil: "crown", sfx: "war-drum" },
  },
  h4: {
    cardId: "h4",
    attack: { archetype: "shield-bash", palette: "solar-lapis", intensity: 2, trail: "none", impact: "ring", recoil: "heavy", sfx: "shield-thud" },
    special: { family: "aegis-dome", targetMode: "self", palette: "solar-lapis", intensity: 2, sigil: "crown", sfx: "aegis-lock" },
  },
  h5: {
    cardId: "h5",
    attack: { archetype: "blade-slash", palette: "solar-gold", intensity: 2, trail: "sparks", impact: "cross", recoil: "lunge", sfx: "blade" },
    special: { family: "aegis-dome", targetMode: "all-allies", palette: "solar-gold", intensity: 2, sigil: "astrolabe", sfx: "aegis-lock" },
  },
  h6: {
    cardId: "h6",
    attack: { archetype: "solar-lance", palette: "solar-gold", intensity: 3, trail: "sparks", impact: "sigil", recoil: "heavy", sfx: "solar-lance" },
    special: { family: "steel-rain", targetMode: "all-enemies", palette: "solar-gold", intensity: 3, sigil: "astrolabe", sfx: "rain-barrage" },
  },
  h7: {
    cardId: "h7",
    attack: { archetype: "lightning-arc", palette: "solar-ivory", intensity: 3, trail: "sparks", impact: "cross", recoil: "snap", sfx: "lightning" },
    special: { family: "banner-rally", targetMode: "self", palette: "solar-ivory", intensity: 3, sigil: "astrolabe", sfx: "astrolabe-chime" },
  },
  h8: {
    cardId: "h8",
    attack: { archetype: "shield-bash", palette: "solar-gold", intensity: 3, trail: "dust", impact: "shatter", recoil: "heavy", sfx: "shield-thud" },
    special: { family: "aegis-dome", targetMode: "self", palette: "solar-gold", intensity: 3, sigil: "astrolabe", sfx: "aegis-lock" },
  },
  h9: {
    cardId: "h9",
    attack: { archetype: "runic-beam", palette: "solar-lapis", intensity: 3, trail: "runes", impact: "sigil", recoil: "cast", sfx: "solar-lance" },
    special: { family: "astrolabe-seal", targetMode: "target", palette: "solar-lapis", intensity: 3, sigil: "astrolabe", sfx: "execution-snap" },
  },
  h10: {
    cardId: "h10",
    attack: { archetype: "shield-bash", palette: "solar-lapis", intensity: 3, trail: "sparks", impact: "ring", recoil: "heavy", sfx: "shield-thud" },
    special: { family: "aegis-dome", targetMode: "all-allies", palette: "solar-lapis", intensity: 3, sigil: "crown", sfx: "aegis-lock" },
  },
  h11: {
    cardId: "h11",
    attack: { archetype: "blade-slash", palette: "solar-gold", intensity: 2, trail: "sparks", impact: "cross", recoil: "lunge", sfx: "blade" },
    special: { family: "banner-rally", targetMode: "all-allies", palette: "solar-gold", intensity: 2, sigil: "crown", sfx: "war-drum" },
  },
  h12: {
    cardId: "h12",
    attack: { archetype: "shield-bash", palette: "solar-ivory", intensity: 2, trail: "none", impact: "ring", recoil: "heavy", sfx: "shield-thud" },
    special: { family: "aegis-dome", targetMode: "all-allies", palette: "solar-ivory", intensity: 3, sigil: "crown", sfx: "aegis-lock" },
  },
  h13: {
    cardId: "h13",
    attack: { archetype: "arrow-shot", palette: "solar-ivory", intensity: 2, trail: "sparks", impact: "ring", recoil: "snap", sfx: "arrow" },
    special: { family: "banner-rally", targetMode: "self", palette: "solar-lapis", intensity: 1, sigil: "astrolabe", sfx: "astrolabe-chime" },
  },
  h14: {
    cardId: "h14",
    attack: { archetype: "solar-lance", palette: "solar-gold", intensity: 2, trail: "sparks", impact: "sigil", recoil: "lunge", sfx: "solar-lance" },
    special: { family: "astrolabe-seal", targetMode: "self", palette: "solar-gold", intensity: 2, sigil: "astrolabe", sfx: "aegis-lock" },
  },
  h15: {
    cardId: "h15",
    attack: { archetype: "solar-lance", palette: "solar-ivory", intensity: 2, trail: "none", impact: "bloom", recoil: "cast", sfx: "solar-lance" },
    special: { family: "solar-pillar", targetMode: "ally-hero", palette: "solar-gold", intensity: 2, sigil: "astrolabe", sfx: "solar-heal" },
  },
  h16: {
    cardId: "h16",
    attack: { archetype: "arrow-shot", palette: "solar-gold", intensity: 2, trail: "sparks", impact: "cross", recoil: "snap", sfx: "arrow" },
    special: { family: "steel-rain", targetMode: "target", palette: "solar-gold", intensity: 2, sigil: "none", sfx: "rain-barrage" },
  },
  h17: {
    cardId: "h17",
    attack: { archetype: "warhammer-slam", palette: "solar-gold", intensity: 3, trail: "sparks", impact: "shatter", recoil: "heavy", sfx: "hammer" },
    special: { family: "forge-anvil", targetMode: "target", palette: "solar-gold", intensity: 3, sigil: "rune", sfx: "forge-clang" },
  },
  h18: {
    cardId: "h18",
    attack: { archetype: "solar-lance", palette: "solar-ivory", intensity: 3, trail: "sparks", impact: "bloom", recoil: "cast", sfx: "solar-lance" },
    special: { family: "solar-pillar", targetMode: "ally-hero", palette: "solar-ivory", intensity: 3, sigil: "crown", sfx: "solar-heal" },
  },

  // ── Feitiços (hs1–hs12) ───────────────────────────────────────────
  hs1: {
    cardId: "hs1",
    attack: { archetype: "elixir-arc", palette: "solar-gold", intensity: 1, trail: "sparks", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "banner-rally", targetMode: "ally-hero", palette: "solar-gold", intensity: 1, sigil: "astrolabe", sfx: "astrolabe-chime" },
  },
  hs2: {
    cardId: "hs2",
    attack: { archetype: "solar-lance", palette: "solar-ivory", intensity: 2, trail: "none", impact: "bloom", recoil: "cast", sfx: "solar-lance" },
    special: { family: "solar-pillar", targetMode: "ally-hero", palette: "solar-ivory", intensity: 2, sigil: "astrolabe", sfx: "solar-heal" },
  },
  hs3: {
    cardId: "hs3",
    attack: { archetype: "arrow-volley", palette: "solar-gold", intensity: 2, trail: "sparks", impact: "shatter", recoil: "cast", sfx: "volley" },
    special: { family: "steel-rain", targetMode: "all-enemies", palette: "solar-ivory", intensity: 2, sigil: "none", sfx: "rain-barrage" },
  },
  hs4: {
    cardId: "hs4",
    attack: { archetype: "solar-lance", palette: "solar-gold", intensity: 3, trail: "sparks", impact: "sigil", recoil: "cast", sfx: "solar-lance" },
    special: { family: "banner-rally", targetMode: "ally-hero", palette: "solar-gold", intensity: 3, sigil: "crown", sfx: "astrolabe-chime" },
  },
  hs5: {
    cardId: "hs5",
    attack: { archetype: "blade-slash", palette: "solar-gold", intensity: 1, trail: "sparks", impact: "ring", recoil: "cast", sfx: "blade" },
    special: { family: "banner-rally", targetMode: "all-allies", palette: "solar-gold", intensity: 2, sigil: "crown", sfx: "war-drum" },
  },
  hs6: {
    cardId: "hs6",
    attack: { archetype: "runic-beam", palette: "solar-lapis", intensity: 3, trail: "runes", impact: "sigil", recoil: "cast", sfx: "solar-lance" },
    special: { family: "astrolabe-seal", targetMode: "all-enemies", palette: "solar-gold", intensity: 3, sigil: "astrolabe", sfx: "execution-snap" },
  },
  hs7: {
    cardId: "hs7",
    attack: { archetype: "shield-bash", palette: "solar-lapis", intensity: 1, trail: "dust", impact: "ring", recoil: "cast", sfx: "shield-thud" },
    special: { family: "war-drums", targetMode: "all-enemies", palette: "solar-lapis", intensity: 1, sigil: "crown", sfx: "war-drum" },
  },
  hs8: {
    cardId: "hs8",
    attack: { archetype: "solar-lance", palette: "solar-ivory", intensity: 2, trail: "none", impact: "bloom", recoil: "cast", sfx: "solar-lance" },
    special: { family: "solar-pillar", targetMode: "ally-hero", palette: "solar-ivory", intensity: 3, sigil: "astrolabe", sfx: "solar-heal" },
  },
  hs9: {
    cardId: "hs9",
    attack: { archetype: "solar-lance", palette: "solar-gold", intensity: 3, trail: "runes", impact: "sigil", recoil: "cast", sfx: "solar-lance" },
    special: { family: "execution-sigil", targetMode: "all-enemies", palette: "solar-gold", intensity: 3, sigil: "crown", sfx: "execution-snap" },
  },
  hs10: {
    cardId: "hs10",
    attack: { archetype: "elixir-arc", palette: "solar-ivory", intensity: 2, trail: "none", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "solar-pillar", targetMode: "all-allies", palette: "solar-ivory", intensity: 2, sigil: "astrolabe", sfx: "solar-heal" },
  },
  hs11: {
    cardId: "hs11",
    attack: { archetype: "solar-lance", palette: "solar-gold", intensity: 3, trail: "sparks", impact: "cross", recoil: "snap", sfx: "solar-lance" },
    special: { family: "execution-sigil", targetMode: "target", palette: "solar-gold", intensity: 2, sigil: "astrolabe", sfx: "execution-snap" },
  },
  hs12: {
    cardId: "hs12",
    attack: { archetype: "arrow-volley", palette: "solar-gold", intensity: 3, trail: "sparks", impact: "shatter", recoil: "cast", sfx: "volley" },
    special: { family: "steel-rain", targetMode: "all-enemies", palette: "solar-gold", intensity: 3, sigil: "crown", sfx: "rain-barrage" },
  },
};
