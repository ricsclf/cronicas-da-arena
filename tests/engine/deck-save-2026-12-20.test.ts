import { describe, expect, it } from "vitest";
import { CARDS_BY_FACTION, CARDS_BY_ID } from "../../src/factions";
import { defaultDeckIds } from "../../src/engine/deck";
import type { StorageLike } from "../../src/services/audio";
import { createProgressionService, DECKS_KEY, DECKS_META_KEY } from "../../src/services/progression";

class MemoryStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function variantDeck(base: string[]): string[] {
  const swapIn = CARDS_BY_FACTION.elf.find((c) => c.kind === "minion" && !base.includes(c.id))!;
  const swapOut = base.find((id) => CARDS_BY_ID[id].kind === "minion")!;
  return base.map((id) => (id === swapOut ? swapIn.id : id));
}

describe("Salvar deck não volta ao original ao reiniciar (2026-12-20)", () => {
  it("salva com carimbo de tempo e restaura deck + carimbo ao reabrir", () => {
    const storage = new MemoryStorage();
    const deck = variantDeck(defaultDeckIds("elf"));
    const svc = createProgressionService({ storage, now: () => new Date(1_700_000_000_000) });
    expect(svc.saveDeck("elf", deck, 0).ok).toBe(true);
    expect(svc.getSnapshot().decksUpdatedAt).toBe(1_700_000_000_000);
    expect(JSON.parse(storage.getItem(DECKS_META_KEY)!).updatedAt).toBe(1_700_000_000_000);

    const reopened = createProgressionService({ storage });
    expect(reopened.getDeckIds("elf")).toEqual(expect.arrayContaining(deck));
    expect(reopened.getSnapshot().decksUpdatedAt).toBe(1_700_000_000_000);
  });

  it("aceita decks da nuvem no formato RTDB (slots como objeto, sem nulls)", () => {
    const storage = new MemoryStorage();
    const deck = variantDeck(defaultDeckIds("elf"));
    const svc = createProgressionService({ storage });
    expect(svc.saveDeck("elf", deck, 1).ok).toBe(true);

    // RTDB remove nulls: slots [null, deck, null] vira { "1": deck }.
    const wire = JSON.parse(storage.getItem(DECKS_KEY)!);
    wire.elf.slots = { "1": wire.elf.slots[1] };

    const restored = createProgressionService({ storage: new MemoryStorage() });
    restored.applyCloudDecks(wire, 1_700_000_000_000);
    expect(restored.getDeckSlots("elf").activeSlot).toBe(1);
    expect(restored.getDeckIds("elf")).toEqual(expect.arrayContaining(deck));
    expect(restored.getSnapshot().decksUpdatedAt).toBe(1_700_000_000_000);
  });
});
