import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_CARDS, FACTION_IDS, HEROES_BY_ID } from "@factions/index";
import {
  BASE_FACTION_ENCYCLOPEDIA,
  CARD_EDITORIAL_BY_ID,
  EDITORIAL_OPEN_QUESTIONS,
  EDITORIAL_TIMELINE_EVENTS,
  EDITORIAL_TRADITIONS,
  EDITORIAL_WORLD_META,
  FACTION_EDITORIAL,
  HERO_EDITORIAL,
  INVENTORY_135_CARDS,
} from "@editorial/catalog";
import { CODEX_PUBLIC_ID_SET, getCodexVerbeteUrl, isPublicCodexId } from "@editorial/codex";
import { createEditorialService } from "@editorial/service";

const ROOT = path.resolve(__dirname, "../..");

const FORBIDDEN_PRIVATE_RPG_PHRASES = [
  "sacrifício oculto",
  "crianças com afinidade",
  "extrai a energia vital",
  "mal ancestral maior",
  "morre pelas mãos",
  "destrói conscientemente o vilarejo",
  "destruição consciente do vilarejo",
  "mag-verdade-oculta-das-barreiras",
  "PRIVATE:START",
  "PRIVATE:END",
];

const QUARANTINED_IDS = [
  "civ-casa-vespera-vampiros",
  "civ-confederacao-das-alcateias",
  "loc-vau-da-lua",
  "org-vigilia-do-vau",
  "char-maera",
  "char-iven",
  "mag-verdade-oculta-das-barreiras",
];

describe("Integridade canônica, Codex de Asterian e inventário 135", () => {
  it("todos os canonIds referenciados pelo jogo existem no índice público do Codex", () => {
    for (const fid of FACTION_IDS) {
      expect(isPublicCodexId(BASE_FACTION_ENCYCLOPEDIA[fid].canonId)).toBe(true);
      expect(isPublicCodexId(FACTION_EDITORIAL[fid].encyclopedia.canonId)).toBe(true);
    }

    for (const hero of Object.values(HERO_EDITORIAL)) {
      expect(isPublicCodexId(hero.encyclopedia.canonId)).toBe(true);
      expect(getCodexVerbeteUrl(hero.encyclopedia.canonId)).toContain(`/verbete/${hero.encyclopedia.canonId}/`);
    }

    for (const ev of EDITORIAL_TIMELINE_EVENTS) {
      expect(isPublicCodexId(ev.canonId)).toBe(true);
    }

    for (const tr of EDITORIAL_TRADITIONS) {
      expect(isPublicCodexId(tr.canonId)).toBe(true);
    }

    for (const rec of Object.values(CARD_EDITORIAL_BY_ID)) {
      expect(isPublicCodexId(rec.encyclopedia.canonId)).toBe(true);
    }

    for (const entry of INVENTORY_135_CARDS) {
      expect(CODEX_PUBLIC_ID_SET.has(entry.codexId)).toBe(true);
    }
  });

  it("cobre exatamente todas as 135 cartas (27 por povo) com mecânicas preservadas", () => {
    expect(INVENTORY_135_CARDS).toHaveLength(135);
    const invIds = new Set(INVENTORY_135_CARDS.map((c) => c.id));
    expect(invIds.size).toBe(135);

    const byFaction = new Map<string, number>();
    for (const card of INVENTORY_135_CARDS) {
      expect(card.mechanicsPreserved).toBe(true);
      byFaction.set(card.factionId, (byFaction.get(card.factionId) ?? 0) + 1);
    }
    for (const fid of FACTION_IDS) {
      expect(byFaction.get(fid)).toBe(27);
    }

    const rawIds = new Set(ALL_CARDS.map((c) => c.id));
    // Inventário 135 é a base histórica; feitiços de cura de 2026-12-19 são novos.
    for (const id of invIds) {
      expect(rawIds.has(id)).toBe(true);
    }
    expect(rawIds.size).toBe(140);
  });

  it("alinha Thorgar, Asterian, Solária e Culto aos Astros mantendo IDs internos", () => {
    const svc = createEditorialService({ storage: null, initialVersion: "canon-v2" });

    expect(HEROES_BY_ID.thorgar).toBeDefined();
    expect(HEROES_BY_ID.vampire).toBeUndefined();
    const thorgar = svc.getHeroPresentationDef("thorgar");
    expect(thorgar?.id).toBe("thorgar");
    expect(thorgar?.name).toBe("Thorgar, Guardião das Runas");
    expect(thorgar?.editorial.encyclopedia.canonId).toBe("char-thorgar");

    expect(svc.getFactionNarrative("human").realm).toContain("Reino de Solária");
    expect(svc.getWorldMeta().summary).toContain("Império de Asterian");
    expect(svc.getTraditions().some((t) => t.canonId === "rel-culto-aos-astros")).toBe(true);
    expect(EDITORIAL_OPEN_QUESTIONS.length).toBeGreaterThanOrEqual(3);
  });

  it("bloqueia qualquer vazamento privado do RPG ou IDs em quarentena na camada editorial", () => {
    const filesToScan = [
      path.join(ROOT, "src/editorial/catalog.ts"),
      path.join(ROOT, "src/editorial/codex-public-ids.json"),
      path.join(ROOT, "src/editorial/inventory-135.json"),
      path.join(ROOT, "docs/cards/AUDIT-135-REPORT.md"),
      path.join(ROOT, "docs/cards/CARD-DESIGN-BIBLE.md"),
    ];

    const serializedMeta = JSON.stringify({
      world: EDITORIAL_WORLD_META,
      timeline: EDITORIAL_TIMELINE_EVENTS,
      traditions: EDITORIAL_TRADITIONS,
      openQuestions: EDITORIAL_OPEN_QUESTIONS,
    }).toLowerCase();

    for (const phrase of FORBIDDEN_PRIVATE_RPG_PHRASES) {
      expect(serializedMeta).not.toContain(phrase.toLowerCase());
    }

    for (const file of filesToScan) {
      const content = fs.readFileSync(file, "utf-8").toLowerCase();
      for (const phrase of FORBIDDEN_PRIVATE_RPG_PHRASES) {
        expect(content, `${path.basename(file)} vazou "${phrase}"`).not.toContain(phrase.toLowerCase());
      }
      for (const qId of QUARANTINED_IDS) {
        expect(content, `${path.basename(file)} citou ID em quarentena "${qId}"`).not.toContain(qId);
      }
    }
  });
});
