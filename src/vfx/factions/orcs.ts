import type { CardVfxSpec } from "../types";

export const ORCS_VFX: Record<string, CardVfxSpec> = {
  // ── Capangas (w1–w18) ─────────────────────────────────────────────
  w1: {
    cardId: "w1",
    attack: { archetype: "savage-cleave", palette: "orc-ochre", intensity: 1, trail: "dust", impact: "ring", recoil: "lunge", sfx: "savage-hit" },
    special: { family: "war-drums", targetMode: "self", palette: "orc-ochre", intensity: 1, sigil: "drum", midnightBoost: true, sfx: "war-drum" },
  },
  w2: {
    cardId: "w2",
    attack: { archetype: "savage-cleave", palette: "orc-iron", intensity: 1, trail: "dust", impact: "cross", recoil: "lunge", sfx: "savage-hit" },
    special: { family: "aegis-dome", targetMode: "self", palette: "orc-iron", intensity: 1, sigil: "drum", midnightBoost: true, sfx: "aegis-lock" },
  },
  w3: {
    cardId: "w3",
    attack: { archetype: "savage-cleave", palette: "orc-moon", intensity: 2, trail: "ether", impact: "cross", recoil: "lunge", sfx: "savage-hit" },
    special: { family: "veil-eclipse", targetMode: "self", palette: "orc-moon", intensity: 2, sigil: "eclipse", midnightBoost: true, sfx: "war-drum" },
  },
  w4: {
    cardId: "w4",
    attack: { archetype: "savage-cleave", palette: "orc-crimson", intensity: 2, trail: "sparks", impact: "cross", recoil: "snap", sfx: "savage-hit" },
    special: { family: "war-drums", targetMode: "self", palette: "orc-moon", intensity: 2, sigil: "drum", midnightBoost: true, sfx: "war-drum" },
  },
  w5: {
    cardId: "w5",
    attack: { archetype: "warhammer-slam", palette: "orc-ochre", intensity: 2, trail: "dust", impact: "shatter", recoil: "heavy", sfx: "hammer" },
    special: { family: "soul-siphon", targetMode: "self", palette: "orc-crimson", intensity: 2, sigil: "drum", midnightBoost: true, sfx: "war-drum" },
  },
  w6: {
    cardId: "w6",
    attack: { archetype: "savage-cleave", palette: "orc-crimson", intensity: 3, trail: "dust", impact: "shatter", recoil: "heavy", sfx: "savage-hit" },
    special: { family: "quake-fissure", targetMode: "all-enemies", palette: "orc-crimson", intensity: 3, sigil: "drum", midnightBoost: true, sfx: "earth-quake" },
  },
  w7: {
    cardId: "w7",
    attack: { archetype: "savage-cleave", palette: "orc-moon", intensity: 3, trail: "sparks", impact: "cross", recoil: "snap", sfx: "savage-hit" },
    special: { family: "war-drums", targetMode: "all-allies", palette: "orc-moon", intensity: 3, sigil: "drum", midnightBoost: true, sfx: "war-drum" },
  },
  w8: {
    cardId: "w8",
    attack: { archetype: "savage-cleave", palette: "orc-crimson", intensity: 3, trail: "sparks", impact: "eclipse", recoil: "heavy", sfx: "savage-hit" },
    special: { family: "war-drums", targetMode: "all-allies", palette: "orc-crimson", intensity: 3, sigil: "eclipse", midnightBoost: true, sfx: "war-drum" },
  },
  w9: {
    cardId: "w9",
    attack: { archetype: "seismic-wave", palette: "orc-crimson", intensity: 3, trail: "dust", impact: "shatter", recoil: "heavy", sfx: "savage-hit" },
    special: { family: "quake-fissure", targetMode: "all-enemies", palette: "orc-crimson", intensity: 3, sigil: "drum", midnightBoost: true, sfx: "earth-quake" },
  },
  w10: {
    cardId: "w10",
    attack: { archetype: "veil-rend", palette: "orc-moon", intensity: 3, trail: "ether", impact: "sigil", recoil: "cast", sfx: "veil-cut" },
    special: { family: "execution-sigil", targetMode: "target", palette: "orc-moon", intensity: 3, sigil: "eclipse", midnightBoost: true, sfx: "execution-snap" },
  },
  w11: {
    cardId: "w11",
    attack: { archetype: "warhammer-slam", palette: "orc-ochre", intensity: 2, trail: "dust", impact: "ring", recoil: "lunge", sfx: "hammer" },
    special: { family: "war-drums", targetMode: "self", palette: "orc-ochre", intensity: 2, sigil: "drum", midnightBoost: true, sfx: "war-drum" },
  },
  w12: {
    cardId: "w12",
    attack: { archetype: "arrow-shot", palette: "orc-moon", intensity: 2, trail: "ether", impact: "ring", recoil: "cast", sfx: "arrow" },
    special: { family: "clock-astrolabe", targetMode: "arena", palette: "orc-moon", intensity: 2, sigil: "astrolabe", midnightBoost: true, sfx: "astrolabe-chime" },
  },
  w13: {
    cardId: "w13",
    attack: { archetype: "savage-cleave", palette: "orc-ochre", intensity: 1, trail: "dust", impact: "cross", recoil: "snap", sfx: "savage-hit" },
    special: { family: "war-drums", targetMode: "self", palette: "orc-ochre", intensity: 1, sigil: "drum", midnightBoost: true, sfx: "war-drum" },
  },
  w14: {
    cardId: "w14",
    attack: { archetype: "arrow-shot", palette: "orc-iron", intensity: 2, trail: "dust", impact: "cross", recoil: "snap", sfx: "arrow" },
    special: { family: "execution-sigil", targetMode: "target", palette: "orc-iron", intensity: 1, sigil: "drum", midnightBoost: false, sfx: "execution-snap" },
  },
  w15: {
    cardId: "w15",
    attack: { archetype: "savage-cleave", palette: "orc-ochre", intensity: 2, trail: "sparks", impact: "ring", recoil: "lunge", sfx: "savage-hit" },
    special: { family: "war-drums", targetMode: "all-allies", palette: "orc-ochre", intensity: 2, sigil: "drum", midnightBoost: true, sfx: "war-drum" },
  },
  w16: {
    cardId: "w16",
    attack: { archetype: "solar-lance", palette: "orc-moon", intensity: 3, trail: "ether", impact: "cross", recoil: "snap", sfx: "arrow" },
    special: { family: "execution-sigil", targetMode: "target", palette: "orc-moon", intensity: 3, sigil: "eclipse", midnightBoost: true, sfx: "execution-snap" },
  },
  w17: {
    cardId: "w17",
    attack: { archetype: "warhammer-slam", palette: "orc-iron", intensity: 2, trail: "dust", impact: "ring", recoil: "heavy", sfx: "hammer" },
    special: { family: "aegis-dome", targetMode: "all-allies", palette: "orc-iron", intensity: 2, sigil: "drum", midnightBoost: true, sfx: "aegis-lock" },
  },
  w18: {
    cardId: "w18",
    attack: { archetype: "warhammer-slam", palette: "orc-ochre", intensity: 2, trail: "dust", impact: "sigil", recoil: "heavy", sfx: "hammer" },
    special: { family: "banner-rally", targetMode: "ally-hero", palette: "orc-ochre", intensity: 2, sigil: "drum", midnightBoost: true, sfx: "war-drum" },
  },

  // ── Feitiços (ws1–ws12) ───────────────────────────────────────────
  ws1: {
    cardId: "ws1",
    attack: { archetype: "savage-cleave", palette: "orc-ochre", intensity: 1, trail: "dust", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "war-drums", targetMode: "ally-hero", palette: "orc-ochre", intensity: 1, sigil: "drum", midnightBoost: false, sfx: "war-drum" },
  },
  ws2: {
    cardId: "ws2",
    attack: { archetype: "seismic-wave", palette: "orc-crimson", intensity: 3, trail: "ether", impact: "eclipse", recoil: "cast", sfx: "savage-hit" },
    special: { family: "veil-eclipse", targetMode: "all-enemies", palette: "orc-crimson", intensity: 3, sigil: "eclipse", midnightBoost: true, sfx: "eclipse-toll" },
  },
  ws3: {
    cardId: "ws3",
    attack: { archetype: "arrow-shot", palette: "orc-ochre", intensity: 2, trail: "sparks", impact: "sigil", recoil: "cast", sfx: "arrow" },
    special: { family: "war-drums", targetMode: "all-allies", palette: "orc-ochre", intensity: 2, sigil: "drum", midnightBoost: true, sfx: "war-drum" },
  },
  ws4: {
    cardId: "ws4",
    attack: { archetype: "arrow-shot", palette: "orc-moon", intensity: 2, trail: "ether", impact: "ring", recoil: "cast", sfx: "arrow" },
    special: { family: "clock-astrolabe", targetMode: "arena", palette: "orc-moon", intensity: 2, sigil: "astrolabe", midnightBoost: true, sfx: "astrolabe-chime" },
  },
  ws5: {
    cardId: "ws5",
    attack: { archetype: "savage-cleave", palette: "orc-ochre", intensity: 2, trail: "sparks", impact: "ring", recoil: "cast", sfx: "savage-hit" },
    special: { family: "war-drums", targetMode: "all-allies", palette: "orc-ochre", intensity: 2, sigil: "drum", midnightBoost: true, sfx: "war-drum" },
  },
  ws6: {
    cardId: "ws6",
    attack: { archetype: "shield-bash", palette: "orc-moon", intensity: 2, trail: "ether", impact: "eclipse", recoil: "cast", sfx: "shield-thud" },
    special: { family: "veil-eclipse", targetMode: "arena", palette: "orc-moon", intensity: 2, sigil: "eclipse", midnightBoost: true, sfx: "aegis-lock" },
  },
  ws7: {
    cardId: "ws7",
    attack: { archetype: "savage-cleave", palette: "orc-crimson", intensity: 2, trail: "sparks", impact: "cross", recoil: "cast", sfx: "savage-hit" },
    special: { family: "banner-rally", targetMode: "ally-hero", palette: "orc-crimson", intensity: 2, sigil: "drum", midnightBoost: true, sfx: "war-drum" },
  },
  ws8: {
    cardId: "ws8",
    attack: { archetype: "savage-cleave", palette: "orc-crimson", intensity: 2, trail: "dust", impact: "cross", recoil: "snap", sfx: "savage-hit" },
    special: { family: "execution-sigil", targetMode: "target", palette: "orc-crimson", intensity: 2, sigil: "drum", midnightBoost: true, sfx: "execution-snap" },
  },
  ws9: {
    cardId: "ws9",
    attack: { archetype: "veil-rend", palette: "orc-crimson", intensity: 3, trail: "ether", impact: "eclipse", recoil: "cast", sfx: "veil-cut" },
    special: { family: "veil-eclipse", targetMode: "target", palette: "orc-crimson", intensity: 3, sigil: "eclipse", midnightBoost: true, sfx: "eclipse-toll" },
  },
  ws10: {
    cardId: "ws10",
    attack: { archetype: "elixir-arc", palette: "orc-ochre", intensity: 2, trail: "petals", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "botanical-bloom", targetMode: "all-allies", palette: "orc-ochre", intensity: 2, sigil: "drum", midnightBoost: false, sfx: "solar-heal" },
  },
  ws11: {
    cardId: "ws11",
    attack: { archetype: "solar-lance", palette: "orc-iron", intensity: 3, trail: "sparks", impact: "cross", recoil: "snap", sfx: "arrow" },
    special: { family: "execution-sigil", targetMode: "target", palette: "orc-iron", intensity: 2, sigil: "drum", midnightBoost: true, sfx: "execution-snap" },
  },
  ws12: {
    cardId: "ws12",
    attack: { archetype: "savage-cleave", palette: "orc-crimson", intensity: 3, trail: "sparks", impact: "shatter", recoil: "cast", sfx: "volley" },
    special: { family: "steel-rain", targetMode: "all-enemies", palette: "orc-crimson", intensity: 3, sigil: "drum", midnightBoost: true, sfx: "rain-barrage" },
  },
};
