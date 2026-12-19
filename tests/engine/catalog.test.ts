import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ALL_CARDS,
  ART_MANIFEST,
  CARDS_BY_FACTION,
  DIFFICULTIES,
  FACTION_IDS,
  HEROES_BY_ID,
  HERO_IDS_BY_FACTION,
  KEYWORDS,
  ORIGINAL_HERO_BY_FACTION,
  SECOND_HERO_BY_FACTION,
} from "@factions/index";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const FACTIONS_DIR = path.join(ROOT, "src", "factions");

describe("Catálogo e extração P0 (Guerra das Cinco Coroas)", () => {
  it("contém todas as 5 facções com 30 cartas cada e IDs únicos", () => {
    expect(FACTION_IDS).toEqual(["human", "elf", "vampire", "werewolf", "dwarf"]);

    const ids = new Set<string>();
    for (const faction of FACTION_IDS) {
      const cards = CARDS_BY_FACTION[faction];
      expect(cards).toHaveLength(30);
      for (const card of cards) {
        expect(card.race).toBe(faction);
        expect(card.id).toBeTruthy();
        expect(card.name).toBeTruthy();
        expect(typeof card.cost).toBe("number");
        expect(ids.has(card.id)).toBe(false);
        ids.add(card.id);
      }
    }
    expect(ALL_CARDS).toHaveLength(150);
  });

  it("contém os 10 heróis (2 por facção) com herói básico e secundário válidos", () => {
    expect(Object.keys(HEROES_BY_ID)).toHaveLength(10);

    for (const faction of FACTION_IDS) {
      const pair = HERO_IDS_BY_FACTION[faction];
      expect(pair).toHaveLength(2);
      const baseId = ORIGINAL_HERO_BY_FACTION[faction];
      const secId = SECOND_HERO_BY_FACTION[faction];
      expect(pair).toContain(baseId);
      expect(pair).toContain(secId);
      expect(HEROES_BY_ID[baseId]?.race).toBe(faction);
      expect(HEROES_BY_ID[secId]?.race).toBe(faction);
      expect(HEROES_BY_ID[baseId]?.img.startsWith("/assets/extracted/")).toBe(true);
      expect(HEROES_BY_ID[secId]?.img.startsWith("/assets/extracted/")).toBe(true);
    }
  });

  it("preserva palavras-chave e dificuldades da IA", () => {
    expect(Object.keys(KEYWORDS).length).toBeGreaterThanOrEqual(11);
    expect(Object.keys(DIFFICULTIES).sort()).toEqual(["dificil", "facil", "medio"]);
    expect(DIFFICULTIES.facil.aiHp).toBe(20);
    expect(DIFFICULTIES.medio.aiHp).toBe(30);
    expect(DIFFICULTIES.dificil.aiHp).toBe(40);
  });

  it("garante zero strings data:image ou base64 dentro de src/factions/*.json", () => {
    const jsonFiles = fs.readdirSync(FACTIONS_DIR).filter((f) => f.endsWith(".json"));
    expect(jsonFiles.length).toBeGreaterThanOrEqual(10);

    for (const file of jsonFiles) {
      const content = fs.readFileSync(path.join(FACTIONS_DIR, file), "utf8");
      expect(content).not.toMatch(/data:(image|audio)\//i);
      expect(content).not.toContain(";base64,");
    }
  });

  it("valida que todas as artes extraídas do manifesto existem em disco", () => {
    const entries = Object.values(ART_MANIFEST);
    expect(entries.length).toBeGreaterThanOrEqual(150);

    for (const entry of entries) {
      const diskPath = path.join(PUBLIC_DIR, entry.publicPath.replace(/^\//, ""));
      expect(fs.existsSync(diskPath), `Arquivo ausente: ${diskPath}`).toBe(true);
      const size = fs.statSync(diskPath).size;
      expect(size).toBeGreaterThan(0);
    }

    for (const card of ALL_CARDS) {
      if (card.artPath) {
        const diskPath = path.join(PUBLIC_DIR, card.artPath.replace(/^\//, ""));
        expect(fs.existsSync(diskPath), `Arte de carta ausente: ${diskPath}`).toBe(true);
      }
    }
  });

  it("valida os 8 keyframes WebP da arena em public/assets/arena/", () => {
    const manifestPath = path.join(PUBLIC_DIR, "assets", "arena", "cycle-manifest.json");
    expect(fs.existsSync(manifestPath)).toBe(true);
    const frames = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as Array<{
      hour: number;
      code: string;
      path: string;
      bytes: number;
    }>;

    expect(frames).toHaveLength(8);
    expect(frames.map((f) => f.hour)).toEqual([0, 3, 6, 9, 12, 15, 18, 21]);

    for (const f of frames) {
      const diskPath = path.join(PUBLIC_DIR, f.path.replace(/^\//, ""));
      expect(fs.existsSync(diskPath)).toBe(true);
      expect(fs.statSync(diskPath).size).toBeGreaterThan(20_000);
    }
  });
});
