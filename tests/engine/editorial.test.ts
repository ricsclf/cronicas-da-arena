import fs from "node:fs";
import { createStartedGame as createGame } from "./opening-helper";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ALL_CARDS,
  CARDS_BY_FACTION,
  CARDS_BY_ID,
  FACTION_IDS,
  FACTION_LABELS,
  HEROES_BY_ID,
} from "../../src/factions";
import { CARD_EDITORIAL_BY_ID } from "../../src/editorial/catalog";
import { createEditorialService } from "../../src/editorial/service";
import { drainEvents, endTurn, playCard, useHeroPower } from "@engine/index";
import type { StorageLike } from "../../src/services/audio";
import { createProgressionService, DECKS_KEY, PROG_KEY } from "../../src/services/progression";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");

class MemoryStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

const OBSOLETE_TERMS = [
  /\bVampir[oa]s?\b/i,
  /\bVampíric[oa]s?\b/i,
  /\bLobisom(?:em|ens)\b/i,
  /\bAlcateias?\b/i,
  /\bCasa Véspera\b/i,
  /\bGuarda Carmesim\b/i,
  /\bFilhos do Crepúsculo\b/i,
  /\bVigília do Vau\b/i,
  /\bVau da Lua\b/i,
  /\bLobos sem Lua\b/i,
  /\bMaera\b/i,
  /\bIven\b/i,
  /\bDrácula\b/i,
  /\bFenris\b/i,
  /\bLuna, a Vigia\b/i,
  /\bConde Noctis\b/i,
  /\bCripta\b/i,
  /\bMúmia[s]?\b/i,
  /\bMumific/i,
  /\bMorto-Vivo\b/i,
  /\bCarniçal\b/i,
  /\bMorcego Sangrento\b/i,
  /\bLobo em Pele de Cordeiro\b/i,
  /\bSacrifício Sanguinário\b/i,
  /\bApressar a Lua\b/i,
  /\bEmboscada Lunar\b/i,
  /\bPacto de Sangue\b/i,
  /\bNova de Sangue\b/i,
  /\bColheita de Sangue\b/i,
  /\bFaro de Sangue\b/i,
  /\bMordida Vampírica\b/i,
  /\bMordida Selvagem\b/i,
];

function findObsoleteTerms(text: string): string[] {
  return OBSOLETE_TERMS.filter((rx) => rx.test(text)).map((rx) => rx.source);
}

describe("P2.7 Camada Editorial Centralizada (Eterianos & Orcs)", () => {
  it("preserva 150 cartas únicas, 60 migradas e 10 heróis com atributos e custos idênticos ao motor", () => {
    const ed = createEditorialService({ storage: new MemoryStorage(), initialVersion: "canon-v2" });
    const all = ed.getAllCards();

    expect(all).toHaveLength(150);
    expect(new Set(all.map((c) => c.id)).size).toBe(150);
    expect(Object.keys(CARD_EDITORIAL_BY_ID)).toHaveLength(60);
    expect(FACTION_LABELS.vampire).toBe("Eterianos");
    expect(FACTION_LABELS.werewolf).toBe("Orcs");

    for (const raw of ALL_CARDS) {
      const pres = ed.getCardPresentation(raw.id);
      expect(pres).toBeTruthy();
      expect(pres!.id).toBe(raw.id);
      expect(pres!.race).toBe(raw.race);
      expect(pres!.kind).toBe(raw.kind);
      expect(pres!.cost).toBe(raw.cost);
      expect(pres!.atk).toBe(raw.atk);
      expect(pres!.hp).toBe(raw.hp);
      expect(pres!.def).toBe(raw.def);
      expect(pres!.bc).toBe(raw.bc);
      expect(pres!.spell).toBe(raw.spell);
      expect(pres!.taunt).toBe(raw.taunt);
      expect(pres!.haste).toBe(raw.haste);
      expect(pres!.spellImmune).toBe(raw.spellImmune);
      expect(pres!.editorial.encyclopedia.canonId).toBeTruthy();
      expect(pres!.editorial.encyclopedia.people).toBeTruthy();
      expect(pres!.editorial.encyclopedia.affinity).toBeTruthy();
    }

    const expectedMigratedIds = [
      ...CARDS_BY_FACTION.vampire.map((c) => c.id),
      ...CARDS_BY_FACTION.werewolf.map((c) => c.id),
    ];
    expect(expectedMigratedIds).toHaveLength(60);
    for (const id of expectedMigratedIds) {
      expect(CARD_EDITORIAL_BY_ID[id]).toBeTruthy();
    }

    expect(Object.keys(HEROES_BY_ID)).toHaveLength(10);
    for (const hid of Object.keys(HEROES_BY_ID)) {
      const rawHero = HEROES_BY_ID[hid];
      const edHero = ed.getHeroPresentationDef(hid)!;
      expect(edHero.id).toBe(rawHero.id);
      expect(edHero.race).toBe(rawHero.race);
      expect(edHero.power).toBe(rawHero.power);
      expect(edHero.powerCost).toBe(rawHero.powerCost);
      expect(edHero.editorial.encyclopedia.canonId).toBeTruthy();
    }

    expect(ed.getHeroPresentationDef("noctis")?.name).toBe("Arconte Noctis");
    expect(ed.getHeroPresentationDef("dracula")?.name).toBe("Vesperion, Portador da Brecha");
    expect(ed.getHeroPresentationDef("dracula")?.powerCost).toBe(9);
    expect(ed.getHeroPresentationDef("fenris")?.name).toBe("Korgath, Arauto da Noite");
    expect(ed.getHeroPresentationDef("luna")?.name).toBe("Zara, Sentinela do Eclipse");
  });

  it("zera termos obsoletos em facções, heróis, 135 cartas, keywords, relógio e tutorial", () => {
    const ed = createEditorialService({ storage: new MemoryStorage(), initialVersion: "canon-v2" });

    for (const fid of FACTION_IDS) {
      const f = ed.getFactionNarrative(fid);
      const blob = [f.name, f.realm, f.militaryOrg, f.civilOrg, f.dissidentOrg, f.quote, f.passiveTitle, f.passiveText, f.fragName].join(" | ");
      expect(findObsoleteTerms(blob), `Facção ${fid} contém termo obsoleto`).toEqual([]);
    }

    for (const hid of Object.keys(HEROES_BY_ID)) {
      const h = ed.getHeroPresentationDef(hid)!;
      const blob = [h.name, h.passive, h.powerName, h.powerText, h.editorial.org].join(" | ");
      expect(findObsoleteTerms(blob), `Herói ${hid} contém termo obsoleto`).toEqual([]);
    }

    for (const card of ed.getAllCards()) {
      const blob = [card.name, card.text, card.detail ?? ""].join(" | ");
      expect(findObsoleteTerms(blob), `Carta ${card.id} contém termo obsoleto: ${blob}`).toEqual([]);
    }

    for (const [k, desc] of Object.entries(ed.getKeywords())) {
      expect(findObsoleteTerms(`${k} ${desc}`), `Keyword ${k} contém termo obsoleto`).toEqual([]);
    }

    for (const p of ed.getClockPeriods()) {
      expect(findObsoleteTerms(`${p.label} ${p.ruleNote}`)).toEqual([]);
    }

    for (const phase of ed.getTutorialPhases()) {
      const blob = `${phase.org} ${phase.title} ${phase.focus} ${phase.statusLabel} ${phase.rewardSummary}`;
      expect(findObsoleteTerms(blob), `Tutorial Fase ${phase.n} contém termo obsoleto`).toEqual([]);
    }
  });

  it("valida existência em disco de todas as artes referenciadas pela camada editorial", () => {
    const ed = createEditorialService({ storage: new MemoryStorage(), initialVersion: "canon-v2" });

    for (const card of ed.getAllCards()) {
      const url = card.artPath!;
      const diskPath = url.startsWith("/assets/")
        ? path.join(ROOT, "public", url.slice(1))
        : path.join(ROOT, url.slice(1));
      expect(fs.existsSync(diskPath), `Arte ausente para carta ${card.id}: ${diskPath}`).toBe(true);
    }

    for (const hid of Object.keys(HEROES_BY_ID)) {
      const meta = ed.getHeroNarrative(hid);
      for (const src of [meta.fullBodySrc, meta.thumbSrc, meta.portraitSrc]) {
        const diskPath = src.startsWith("/assets/")
          ? path.join(ROOT, "public", src.slice(1))
          : path.join(ROOT, src.slice(1));
        expect(fs.existsSync(diskPath), `Arte ausente para herói ${hid}: ${diskPath}`).toBe(true);
      }
    }
  });

  it("permite alternar reversivelmente entre canon-v2 e legacy-v1 sem alterar dados persistidos", () => {
    const storage = new MemoryStorage();
    const ed = createEditorialService({ storage, initialVersion: "canon-v2" });
    expect(ed.getFactionLabel("vampire")).toBe("Eterianos");
    expect(ed.getCardPresentation("v1")?.name).toBe("Iniciado do Véu");

    ed.setVersion("legacy-v1");
    expect(ed.getFactionLabel("vampire")).toBe("Vampiros");
    expect(ed.getCardPresentation("v1")?.name).toBe("Servo da Cripta");
    expect(ed.getHeroPresentationDef("dracula")?.name).toBe("Drácula");

    ed.setVersion("canon-v2");
    expect(ed.getFactionLabel("werewolf")).toBe("Orcs");
    expect(ed.getHeroPresentationDef("luna")?.name).toBe("Zara, Sentinela do Eclipse");
  });

  it("preserva compatibilidade de contas, decks e progressão legados", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      PROG_KEY,
      JSON.stringify({
        v: 1,
        gold: 500,
        frag: { elf: 10, human: 20, vampire: 120, werewolf: 150, dwarf: 0 },
        freePulls: { elf: 0, human: 0, vampire: 5, werewolf: 4, dwarf: 0 },
        owned: {
          e1: 1, e2: 1, h1: 1,
          v1: 1, v2: 1, v3: 1, v4: 1, v5: 1, v6: 1, v10: 1, v13: 1, vs1: 1, vs2: 1, vs3: 1, vs5: 1,
          w1: 1, w2: 1, w3: 1, w4: 1, w5: 1, w6: 1, w13: 1, w14: 1, ws1: 1, ws4: 1, ws5: 1, ws7: 1,
        },
        heroes: { sylvaris: 1, aldric: 1, noctis: 1, dracula: 1, fenris: 1, luna: 1, thorgar: 1 },
        tut: { p1: 1, p2: 1, p3: 1, p4: 1 },
      }),
    );
    storage.setItem(
      DECKS_KEY,
      JSON.stringify({
        vampire: {
          minions: { v1: 1, v2: 1, v3: 1, v4: 1, v5: 1, v6: 1, v10: 1, v13: 1 },
          spells: { vs1: 1, vs2: 1, vs3: 1, vs5: 1 },
        },
      }),
    );

    const prog = createProgressionService({ storage });
    expect(prog.isRaceUnlocked("vampire")).toBe(true);
    expect(prog.isRaceUnlocked("werewolf")).toBe(true);
    expect(prog.isHeroUnlocked("dracula")).toBe(true);
    expect(prog.isHeroUnlocked("luna")).toBe(true);
    expect(prog.getDeckIds("vampire")).toHaveLength(12);
  });

  it("traduz logs, tokens e eventos do motor (relógio 03h->06h, 15h->18h, 21h->00h, +6h e Eclipse) sem alterar regras", () => {
    const ed = createEditorialService({ storage: new MemoryStorage(), initialVersion: "canon-v2" });

    // Tutorial Fase 3 começa com Noctis (vampire) vs Aldric às 06h
    const tut3 = createGame({ playerRace: "vampire", playerHeroId: "noctis", tutorialPhase: 3 });
    expect(tut3.player.race).toBe("vampire");
    const evs3 = drainEvents(tut3)
      .filter((e) => e.type === "log" || e.type === "toast")
      .map((e) => ed.translateCombatText("text" in e ? e.text : ""));
    for (const msg of evs3) {
      expect(findObsoleteTerms(msg), `Log tut3 legado: ${msg}`).toEqual([]);
    }

    // Exercitar Eclipse Total (vs9) + Marcha sob a Lua (ws4) + Apressar a Noite (fenris) + Tecelão (v2 -> undead)
    const g = createGame({
      playerRace: "werewolf",
      playerHeroId: "fenris",
      playerDeckIds: ["w1", "w2", "w3", "w4", "w5", "w6", "w13", "w14", "ws1", "ws4", "ws5", "ws7"],
      aiRace: "vampire",
      aiHeroId: "dracula",
    });
    g.hour = 21;
    g.player.elixir = 25;
    g.player.hand = [CARDS_BY_ID.w3, CARDS_BY_ID.ws4, CARDS_BY_ID.v2, CARDS_BY_ID.vs9];
    useHeroPower(g, g.player); // fenris +3h -> 00h
    expect(g.hour).toBe(0);
    playCard(g, "player", 0); // w3 em 00h -> +2/+2/+2 permanente
    expect(g.player.board[0].atk).toBeGreaterThanOrEqual(4);
    playCard(g, "player", 0); // ws4 (+6h -> 06h, sai da meia-noite)
    expect(g.hour).toBe(6);
    playCard(g, "player", 0); // v2 -> invoca token undead
    const undeadToken = g.player.board.find((m) => m.defId === "undead");
    expect(undeadToken).toBeTruthy();
    expect(ed.getUnitDisplayName(undeadToken!)).toBe("Eco Astral");

    playCard(g, "player", 0); // vs9 Eclipse
    endTurn(g, "player");

    const allMsgs = drainEvents(g)
      .filter((e) => e.type === "log" || e.type === "toast")
      .map((e) => ed.translateCombatText("text" in e ? e.text : ""));
    expect(allMsgs.length).toBeGreaterThan(0);
    for (const msg of allMsgs) {
      expect(findObsoleteTerms(msg), `Log de combate ainda contém termo legado: "${msg}"`).toEqual([]);
    }
  });
});
