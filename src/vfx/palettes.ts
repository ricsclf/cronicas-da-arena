import type { VfxPaletteId } from "./types";

export interface VfxPalette {
  id: VfxPaletteId;
  core: string;
  primary: string;
  secondary: string;
  glowRgb: string;
  accentRgb: string;
}

/**
 * Paletas canônicas de Renascimento Arcano Pós-Apocalíptico.
 * Evita neon genérico: prioriza latão, marfim, lápis-lazúli, jade mineral,
 * bronze forjado, violeta-cúpula, ocre telúrico e Lua Rubra (00h–06h).
 */
export const VFX_PALETTES: Record<VfxPaletteId, VfxPalette> = {
  "solar-gold": {
    id: "solar-gold",
    core: "#fff7e0",
    primary: "#c6a361",
    secondary: "#8c6a30",
    glowRgb: "198, 163, 97",
    accentRgb: "230, 221, 200",
  },
  "solar-lapis": {
    id: "solar-lapis",
    core: "#f1f6ff",
    primary: "#3f6ea6",
    secondary: "#1d3557",
    glowRgb: "63, 110, 166",
    accentRgb: "198, 163, 97",
  },
  "solar-ivory": {
    id: "solar-ivory",
    core: "#fffdf6",
    primary: "#e6ddc8",
    secondary: "#c6a361",
    glowRgb: "230, 221, 200",
    accentRgb: "198, 163, 97",
  },
  "verde-jade": {
    id: "verde-jade",
    core: "#eefcf3",
    primary: "#7fd8a8",
    secondary: "#42674e",
    glowRgb: "127, 216, 168",
    accentRgb: "217, 180, 104",
  },
  "verde-sap": {
    id: "verde-sap",
    core: "#fff9e6",
    primary: "#d9b468",
    secondary: "#42674e",
    glowRgb: "217, 180, 104",
    accentRgb: "127, 216, 168",
  },
  "verde-mineral": {
    id: "verde-mineral",
    core: "#e8f6ee",
    primary: "#42674e",
    secondary: "#2b4735",
    glowRgb: "66, 103, 78",
    accentRgb: "127, 216, 168",
  },
  "ferro-bronze": {
    id: "ferro-bronze",
    core: "#fff3df",
    primary: "#c98a4b",
    secondary: "#7a4e26",
    glowRgb: "201, 138, 75",
    accentRgb: "224, 109, 59",
  },
  "ferro-ember": {
    id: "ferro-ember",
    core: "#fff1e2",
    primary: "#e06d3b",
    secondary: "#943f1c",
    glowRgb: "224, 109, 59",
    accentRgb: "201, 138, 75",
  },
  "ferro-stone": {
    id: "ferro-stone",
    core: "#f1efe9",
    primary: "#9a9286",
    secondary: "#5c564e",
    glowRgb: "124, 118, 110",
    accentRgb: "201, 138, 75",
  },
  "eter-violet": {
    id: "eter-violet",
    core: "#f3eefc",
    primary: "#9f82d8",
    secondary: "#51466f",
    glowRgb: "159, 130, 216",
    accentRgb: "207, 228, 255",
  },
  "eter-silver": {
    id: "eter-silver",
    core: "#f5faff",
    primary: "#cfe4ff",
    secondary: "#6e86ab",
    glowRgb: "207, 228, 255",
    accentRgb: "159, 130, 216",
  },
  "eter-obsidian": {
    id: "eter-obsidian",
    core: "#ebe5f7",
    primary: "#51466f",
    secondary: "#221d33",
    glowRgb: "81, 70, 111",
    accentRgb: "159, 130, 216",
  },
  "orc-ochre": {
    id: "orc-ochre",
    core: "#fff1df",
    primary: "#b86b35",
    secondary: "#6f3b19",
    glowRgb: "184, 107, 53",
    accentRgb: "154, 148, 140",
  },
  "orc-iron": {
    id: "orc-iron",
    core: "#f2f0ec",
    primary: "#9a948c",
    secondary: "#56524c",
    glowRgb: "154, 148, 140",
    accentRgb: "184, 107, 53",
  },
  "orc-moon": {
    id: "orc-moon",
    core: "#eef7ff",
    primary: "#8bc4f5",
    secondary: "#426f99",
    glowRgb: "139, 196, 245",
    accentRgb: "214, 69, 69",
  },
  "orc-crimson": {
    id: "orc-crimson",
    core: "#ffecec",
    primary: "#d64545",
    secondary: "#7d2222",
    glowRgb: "214, 69, 69",
    accentRgb: "184, 107, 53",
  },
};
