import { describe, expect, it } from "vitest";
import { createStartedGame as createGame } from "./opening-helper";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { CARDS_BY_FACTION, CARDS_BY_ID } from "../../src/factions";
import { damageHero, damageMinion, defaultDeckIds, loseHeroLife, playCard } from "@engine/index";
import { DecksScreen } from "../../src/screens/DecksScreen";
import type { StorageLike } from "../../src/services/audio";
import { createProgressionService, DECKS_KEY } from "../../src/services/progression";
import { createSeededRng } from "./legacy-harness";

class MemoryStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function variantDeck(base: string[], skip = 0): string[] {
  const pool = CARDS_BY_FACTION.elf.filter((c) => c.kind === "minion" && !base.includes(c.id));
  const swapIn = pool[skip % pool.length];
  const swapOut = base.find((id) => CARDS_BY_ID[id].kind === "minion")!;
  return base.map((id) => (id === swapOut ? swapIn.id : id));
}

describe("Montador de deck — 3 slots por raça (2026-12-19)", () => {
  it("salva em slots separados, ativa o escolhido e getDeckIds segue o ativo", () => {
    const storage = new MemoryStorage();
    const svc = createProgressionService({ storage });
    const deckA = defaultDeckIds("elf");
    const deckB = variantDeck(deckA, 0);
    const deckC = variantDeck(deckA, 1);

    expect(svc.saveDeck("elf", deckA, 0).ok).toBe(true);
    expect(svc.saveDeck("elf", deckB, 1).ok).toBe(true);
    expect(svc.getDeckIds("elf")).toEqual(expect.arrayContaining(deckB));
    expect(svc.getDeckSlots("elf").activeSlot).toBe(1);
    expect(svc.getDeckSlots("elf").slots[2]).toBeNull();

    const picked = svc.selectDeckSlot("elf", 0);
    expect(picked.ok).toBe(true);
    expect(svc.getDeckIds("elf")).toEqual(expect.arrayContaining(deckA));

    expect(svc.selectDeckSlot("elf", 2).ok).toBe(false);
    expect(svc.saveDeck("elf", deckC, 2).ok).toBe(true);
    expect(svc.getDeckSlots("elf").slots.map((s) => s?.length)).toEqual([12, 12, 12]);

    // Persiste e restaura os 3 slots + ativo
    const restored = createProgressionService({ storage });
    expect(restored.getDeckSlots("elf").activeSlot).toBe(2);
    expect(restored.getDeckIds("elf")).toEqual(expect.arrayContaining(deckC));

    // Restaurar padrão apaga só o slot, os outros ficam
    restored.resetDeckToDefault("elf", 2);
    expect(restored.getDeckSlots("elf").slots[2]).toBeNull();
    expect(restored.getDeckSlots("elf").slots[0]).toHaveLength(12);
    expect(restored.getDeckIds("elf")).toEqual(expect.arrayContaining(deckA));
  });

  it("migra o formato antigo (1 deck) para o slot 1 e aceita nuvem antiga e nova", () => {
    const deckA = defaultDeckIds("elf");
    const minions: Record<string, 0 | 1> = {};
    const spells: Record<string, 0 | 1> = {};
    CARDS_BY_FACTION.elf.forEach((c) => {
      const target = c.kind === "minion" ? minions : spells;
      target[c.id] = deckA.includes(c.id) ? 1 : 0;
    });

    const storage = new MemoryStorage();
    storage.setItem(DECKS_KEY, JSON.stringify({ elf: { minions, spells } }));
    const svc = createProgressionService({ storage });
    expect(svc.getDeckSlots("elf").activeSlot).toBe(0);
    expect(svc.getDeckSlots("elf").slots[0]).toHaveLength(12);
    expect(svc.getDeckSlots("elf").slots[1]).toBeNull();
    expect(svc.getDeckIds("elf")).toEqual(expect.arrayContaining(deckA));

    // Nuvem no formato antigo
    const cloudOld = createProgressionService({ storage: new MemoryStorage() });
    cloudOld.applyCloudDecks({ elf: { minions, spells } });
    expect(cloudOld.getDeckIds("elf")).toEqual(expect.arrayContaining(deckA));

    // Nuvem no formato novo (slots), slot inválido é descartado sem derrubar os outros
    const deckB = variantDeck(deckA, 0);
    const svc2 = createProgressionService({ storage: new MemoryStorage() });
    svc2.saveDeck("elf", deckA, 0);
    svc2.saveDeck("elf", deckB, 1);
    const wire = JSON.parse(JSON.stringify(svc2.getSnapshot().customDecks));
    wire.elf.slots[1] = { minions: { e1: 1 }, spells: {} };
    const cloudNew = createProgressionService({ storage: new MemoryStorage() });
    cloudNew.applyCloudDecks(wire);
    expect(cloudNew.getDeckSlots("elf").slots[0]).toHaveLength(12);
    expect(cloudNew.getDeckSlots("elf").slots[1]).toBeNull();
    expect(cloudNew.getDeckIds("elf")).toEqual(expect.arrayContaining(deckA));
  });

  it("tela mostra slots, aba Meu Deck, Limpar Deck e selo forte nas usadas", () => {
    const html = renderToString(createElement(DecksScreen)).replace(/<!-- -->/g, "");
    expect(html).toContain("Deck 1");
    expect(html).toContain("Deck 2");
    expect(html).toContain("Deck 3");
    expect(html).toContain("Meu Deck (");
    expect(html).toContain("Todas as Cartas");
    expect(html).toContain("Limpar Deck");
    expect(html).toContain("✓ No deck");
    expect(html).toContain("is-in-deck");
  });
});

describe("Dano nunca cura (2026-12-19)", () => {
  it("dano negativo não soma DEF nem Vida no capanga, nem cura o herói", () => {
    const rng = createSeededRng(7);
    const st = createGame({ playerRace: "human", aiRace: "elf", rng });
    st.player.hand = [{ ...CARDS_BY_ID.h4 }];
    st.player.elixir = 10;
    playCard(st, "player", 0, undefined, { rng });
    const m = st.player.board[0];
    m.def = 2;
    m.hp = 1;

    expect(damageMinion(st, st.player, m, -3, "ATK debuffado")).toBe(0);
    expect(m.def).toBe(2);
    expect(m.hp).toBe(1);

    st.player.hp = 10;
    expect(damageHero(st, st.player, -5, "ATK debuffado", "attack")).toBe(0);
    expect(st.player.hp).toBe(10);
    loseHeroLife(st, st.player, -4, "Teste");
    expect(st.player.hp).toBe(10);

    // Dano positivo continua matando normalmente
    damageMinion(st, st.player, m, 3, "Teste");
    expect(m.def).toBe(0);
    expect(m.hp).toBe(0);
  });
});
