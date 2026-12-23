import type { CardVfxSpec } from "../types";

export const ETERIANOS_VFX: Record<string, CardVfxSpec> = {
  // ── Capangas (v1–v18) ─────────────────────────────────────────────
  v1: {
    cardId: "v1",
    attack: { archetype: "astral-dart", palette: "eter-silver", intensity: 1, trail: "ether", impact: "ring", recoil: "snap", sfx: "veil-cut" },
    special: { family: "veil-eclipse", targetMode: "self", palette: "eter-silver", intensity: 1, sigil: "eclipse", sfx: "eclipse-toll" },
  },
  v2: {
    cardId: "v2",
    attack: { archetype: "astral-dart", palette: "eter-violet", intensity: 2, trail: "ether", impact: "eclipse", recoil: "cast", sfx: "veil-cut" },
    special: { family: "soul-siphon", targetMode: "self", palette: "eter-violet", intensity: 2, sigil: "eclipse", sfx: "eclipse-toll" },
  },
  v3: {
    cardId: "v3",
    attack: { archetype: "elixir-arc", palette: "eter-silver", intensity: 1, trail: "ether", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "solar-pillar", targetMode: "ally-hero", palette: "eter-silver", intensity: 2, sigil: "eclipse", sfx: "solar-heal" },
  },
  v4: {
    cardId: "v4",
    attack: { archetype: "lunar-siphon", palette: "eter-violet", intensity: 2, trail: "ether", impact: "eclipse", recoil: "cast", sfx: "veil-cut" },
    special: { family: "soul-siphon", targetMode: "self", palette: "eter-violet", intensity: 2, sigil: "eclipse", sfx: "eclipse-toll" },
  },
  v5: {
    cardId: "v5",
    attack: { archetype: "veil-rend", palette: "eter-obsidian", intensity: 3, trail: "ether", impact: "eclipse", recoil: "snap", sfx: "veil-cut" },
    special: { family: "execution-sigil", targetMode: "target", palette: "eter-obsidian", intensity: 3, sigil: "eclipse", sfx: "execution-snap" },
  },
  v6: {
    cardId: "v6",
    attack: { archetype: "lightning-arc", palette: "eter-violet", intensity: 3, trail: "ether", impact: "cross", recoil: "snap", sfx: "lightning" },
    special: { family: "veil-eclipse", targetMode: "self", palette: "eter-violet", intensity: 2, sigil: "eclipse", sfx: "astrolabe-chime" },
  },
  v7: {
    cardId: "v7",
    attack: { archetype: "astral-dart", palette: "eter-obsidian", intensity: 2, trail: "runes", impact: "sigil", recoil: "cast", sfx: "veil-cut" },
    special: { family: "execution-sigil", targetMode: "target", palette: "eter-violet", intensity: 3, sigil: "eclipse", sfx: "eclipse-toll" },
  },
  v8: {
    cardId: "v8",
    attack: { archetype: "veil-rend", palette: "eter-obsidian", intensity: 3, trail: "ether", impact: "eclipse", recoil: "heavy", sfx: "veil-cut" },
    special: { family: "execution-sigil", targetMode: "target", palette: "eter-obsidian", intensity: 3, sigil: "eclipse", sfx: "execution-snap" },
  },
  v9: {
    cardId: "v9",
    attack: { archetype: "lunar-siphon", palette: "eter-violet", intensity: 3, trail: "ether", impact: "sigil", recoil: "cast", sfx: "veil-cut" },
    special: { family: "soul-siphon", targetMode: "target", palette: "eter-violet", intensity: 3, sigil: "astrolabe", sfx: "eclipse-toll" },
  },
  v10: {
    cardId: "v10",
    attack: { archetype: "shield-bash", palette: "eter-silver", intensity: 2, trail: "ether", impact: "ring", recoil: "heavy", sfx: "shield-thud" },
    special: { family: "aegis-dome", targetMode: "self", palette: "eter-silver", intensity: 2, sigil: "eclipse", sfx: "aegis-lock" },
  },
  v11: {
    cardId: "v11",
    attack: { archetype: "lunar-siphon", palette: "eter-obsidian", intensity: 3, trail: "ether", impact: "eclipse", recoil: "heavy", sfx: "veil-cut" },
    special: { family: "soul-siphon", targetMode: "all-allies", palette: "eter-obsidian", intensity: 3, sigil: "eclipse", sfx: "eclipse-toll" },
  },
  v12: {
    cardId: "v12",
    attack: { archetype: "shield-bash", palette: "eter-silver", intensity: 2, trail: "ether", impact: "sigil", recoil: "cast", sfx: "shield-thud" },
    special: { family: "aegis-dome", targetMode: "self", palette: "eter-violet", intensity: 2, sigil: "eclipse", sfx: "aegis-lock" },
  },
  v13: {
    cardId: "v13",
    attack: { archetype: "lunar-siphon", palette: "eter-violet", intensity: 2, trail: "ether", impact: "bloom", recoil: "snap", sfx: "veil-cut" },
    special: { family: "soul-siphon", targetMode: "enemy-hero", palette: "eter-violet", intensity: 2, sigil: "none", sfx: "eclipse-toll" },
  },
  v14: {
    cardId: "v14",
    attack: { archetype: "astral-dart", palette: "eter-silver", intensity: 2, trail: "ether", impact: "ring", recoil: "cast", sfx: "veil-cut" },
    special: { family: "soul-siphon", targetMode: "self", palette: "eter-silver", intensity: 2, sigil: "eclipse", sfx: "astrolabe-chime" },
  },
  v15: {
    cardId: "v15",
    attack: { archetype: "veil-rend", palette: "eter-obsidian", intensity: 3, trail: "ether", impact: "cross", recoil: "snap", sfx: "veil-cut" },
    special: { family: "veil-eclipse", targetMode: "all-enemies", palette: "eter-obsidian", intensity: 3, sigil: "eclipse", sfx: "eclipse-toll" },
  },
  v16: {
    cardId: "v16",
    attack: { archetype: "astral-dart", palette: "eter-violet", intensity: 2, trail: "runes", impact: "sigil", recoil: "cast", sfx: "veil-cut" },
    special: { family: "astrolabe-seal", targetMode: "all-enemies", palette: "eter-violet", intensity: 2, sigil: "astrolabe", sfx: "astrolabe-chime" },
  },
  v17: {
    cardId: "v17",
    attack: { archetype: "lunar-siphon", palette: "eter-obsidian", intensity: 3, trail: "ether", impact: "eclipse", recoil: "cast", sfx: "veil-cut" },
    special: { family: "soul-siphon", targetMode: "target", palette: "eter-obsidian", intensity: 3, sigil: "eclipse", sfx: "eclipse-toll" },
  },
  v18: {
    cardId: "v18",
    attack: { archetype: "veil-rend", palette: "eter-violet", intensity: 3, trail: "ether", impact: "cross", recoil: "lunge", sfx: "veil-cut" },
    special: { family: "veil-eclipse", targetMode: "self", palette: "eter-violet", intensity: 2, sigil: "eclipse", sfx: "aegis-lock" },
  },

  // ── Feitiços (vs1–vs12) ───────────────────────────────────────────
  vs1: {
    cardId: "vs1",
    attack: { archetype: "astral-dart", palette: "eter-silver", intensity: 1, trail: "ether", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "elixir-vortex", targetMode: "ally-hero", palette: "eter-silver", intensity: 1, sigil: "eclipse", sfx: "astrolabe-chime" },
  },
  vs2: {
    cardId: "vs2",
    attack: { archetype: "lightning-arc", palette: "eter-violet", intensity: 2, trail: "ether", impact: "eclipse", recoil: "cast", sfx: "lightning" },
    special: { family: "veil-eclipse", targetMode: "all-enemies", palette: "eter-violet", intensity: 2, sigil: "eclipse", sfx: "eclipse-toll" },
  },
  vs3: {
    cardId: "vs3",
    attack: { archetype: "shield-bash", palette: "eter-silver", intensity: 2, trail: "ether", impact: "ring", recoil: "cast", sfx: "shield-thud" },
    special: { family: "veil-eclipse", targetMode: "all-allies", palette: "eter-silver", intensity: 2, sigil: "eclipse", sfx: "aegis-lock" },
  },
  vs4: {
    cardId: "vs4",
    attack: { archetype: "veil-rend", palette: "eter-obsidian", intensity: 3, trail: "ether", impact: "eclipse", recoil: "cast", sfx: "veil-cut" },
    special: { family: "soul-siphon", targetMode: "arena", palette: "eter-obsidian", intensity: 3, sigil: "eclipse", sfx: "eclipse-toll" },
  },
  vs5: {
    cardId: "vs5",
    attack: { archetype: "astral-dart", palette: "eter-violet", intensity: 1, trail: "ether", impact: "ring", recoil: "cast", sfx: "veil-cut" },
    special: { family: "banner-rally", targetMode: "all-allies", palette: "eter-violet", intensity: 2, sigil: "eclipse", sfx: "astrolabe-chime" },
  },
  vs6: {
    cardId: "vs6",
    attack: { archetype: "lunar-siphon", palette: "eter-violet", intensity: 3, trail: "ether", impact: "eclipse", recoil: "cast", sfx: "veil-cut" },
    special: { family: "soul-siphon", targetMode: "all-enemies", palette: "eter-violet", intensity: 3, sigil: "eclipse", sfx: "eclipse-toll" },
  },
  vs7: {
    cardId: "vs7",
    attack: { archetype: "lunar-siphon", palette: "eter-obsidian", intensity: 2, trail: "ether", impact: "cross", recoil: "snap", sfx: "veil-cut" },
    special: { family: "soul-siphon", targetMode: "target", palette: "eter-obsidian", intensity: 2, sigil: "none", sfx: "eclipse-toll" },
  },
  vs8: {
    cardId: "vs8",
    attack: { archetype: "astral-dart", palette: "eter-obsidian", intensity: 2, trail: "ether", impact: "sigil", recoil: "cast", sfx: "veil-cut" },
    special: { family: "soul-siphon", targetMode: "ally-hero", palette: "eter-obsidian", intensity: 2, sigil: "eclipse", sfx: "eclipse-toll" },
  },
  vs9: {
    cardId: "vs9",
    attack: { archetype: "veil-rend", palette: "eter-obsidian", intensity: 3, trail: "ether", impact: "eclipse", recoil: "cast", sfx: "veil-cut" },
    special: { family: "veil-eclipse", targetMode: "arena", palette: "eter-obsidian", intensity: 3, sigil: "eclipse", sfx: "eclipse-toll" },
  },
  vs10: {
    cardId: "vs10",
    attack: { archetype: "elixir-arc", palette: "eter-silver", intensity: 2, trail: "ether", impact: "bloom", recoil: "cast", sfx: "elixir-splash" },
    special: { family: "solar-pillar", targetMode: "all-allies", palette: "eter-silver", intensity: 2, sigil: "eclipse", sfx: "solar-heal" },
  },
  vs11: {
    cardId: "vs11",
    attack: { archetype: "veil-rend", palette: "eter-violet", intensity: 3, trail: "ether", impact: "cross", recoil: "snap", sfx: "veil-cut" },
    special: { family: "execution-sigil", targetMode: "target", palette: "eter-violet", intensity: 2, sigil: "eclipse", sfx: "execution-snap" },
  },
  vs12: {
    cardId: "vs12",
    attack: { archetype: "astral-dart", palette: "eter-silver", intensity: 3, trail: "ether", impact: "shatter", recoil: "cast", sfx: "volley" },
    special: { family: "steel-rain", targetMode: "all-enemies", palette: "eter-silver", intensity: 3, sigil: "eclipse", sfx: "rain-barrage" },
  },
};
