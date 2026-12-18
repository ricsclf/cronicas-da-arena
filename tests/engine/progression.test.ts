import { describe, expect, it } from "vitest";
import { CARDS_BY_FACTION } from "../../src/factions";
import { FACTION_NARRATIVE } from "../../src/factions/narrative";
import type { StorageLike } from "../../src/services/audio";
import {
  createProgressionService,
  DECKS_KEY,
  passLevel,
  passXpForLevel,
  PROG_KEY,
  progDefault,
  progSanitize,
  validateDeckSelection,
} from "../../src/services/progression";

class MemoryStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

describe("P1.3 ProgressionService", () => {
  it("inicia somente com as 12 básicas élficas desbloqueadas e sanitiza dados inválidos", () => {
    const def = progDefault(new Date("2026-12-13T12:00:00Z"));
    expect(Object.keys(def.owned)).toHaveLength(12);
    expect(def.gold).toBe(0);

    const sanitized = progSanitize({
      gold: -99,
      owned: { e1: 1, carta_inexistente: 1 },
      tut: { p1: 1 },
      pass: { xp: 350, claimed: { "1": 1, lixo: 1 } },
    });
    expect(sanitized.gold).toBe(0);
    expect(sanitized.tut.p1).toBe(1);
    expect(sanitized.owned.carta_inexistente).toBeUndefined();
    // P1 libera básicas dos humanos automaticamente
    expect(sanitized.owned.h1).toBe(1);
  });

  it("valida deck de exatamente 8 capangas e 4 feitiços do pool completo da raça", () => {
    const storage = new MemoryStorage();
    const svc = createProgressionService({ storage });
    const elfCards = CARDS_BY_FACTION.elf;
    const baseDeck = svc.getDeckIds("elf");
    expect(baseDeck).toHaveLength(12);

    const owned = svc.getSnapshot().prog.owned;
    expect(validateDeckSelection("elf", baseDeck, owned).valid).toBe(true);

    // Remover 1 carta deve invalidar
    const invalid = validateDeckSelection("elf", baseDeck.slice(0, 11), owned);
    expect(invalid.valid).toBe(false);

    // Salvar deck válido persiste no DECKS_KEY
    const saved = svc.saveDeck("elf", baseDeck);
    expect(saved.ok).toBe(true);
    expect(storage.getItem(DECKS_KEY)).toBeTruthy();

    // Pool completo da raça (Ricardo, 2026-12-18): carta não possuída pode entrar no deck
    const poolCard = elfCards.find((c) => !owned[c.id] && baseDeck.some((id) => elfCards.find((x) => x.id === id)?.kind === c.kind))!;
    const swapOut = baseDeck.find((id) => elfCards.find((x) => x.id === id)?.kind === poolCard.kind)!;
    const customDeck = baseDeck.map((id) => (id === swapOut ? poolCard.id : id));
    expect(validateDeckSelection("elf", customDeck, owned).valid).toBe(true);
    const customSave = svc.saveDeck("elf", customDeck);
    expect(customSave.ok).toBe(true);
    expect(svc.getDeckIds("elf")).toContain(poolCard.id);
  });

  it("executa Gacha 10x com garantia épica+ e troca de fragmentos", () => {
    const storage = new MemoryStorage();
    const fixedDate = new Date("2026-12-13T12:00:00Z");
    const svc = createProgressionService({
      storage,
      now: () => fixedDate,
      rng: () => 0.1, // sempre rola comum se não houver garantia
    });

    // Sem ouro nem giros grátis bloqueia
    const blocked = svc.pullGacha("elf", 1);
    expect(blocked.ok).toBe(false);

    // Resgatar veterano desbloqueia todas as 5 raças + 10.000 ouro
    const vet = svc.redeemVeteranPack();
    expect(vet.ok).toBe(true);
    expect(svc.isRaceUnlocked("dwarf")).toBe(true);
    expect(svc.isRaceUnlocked("human")).toBe(true);
    expect(svc.getSnapshot().prog.gold).toBe(10000);

    // Segunda tentativa de veterano é idempotente
    expect(svc.redeemVeteranPack().ok).toBe(false);

    // 10 giros nos Elfos garante pelo menos 1 carta épica/lendária/heroica mesmo com rng=0.1
    const pull10 = svc.pullGacha("elf", 10);
    expect(pull10.ok).toBe(true);
    expect(pull10.items).toHaveLength(10);
    expect(
      pull10.items.some((i) => i.rarity === "epica" || i.rarity === "lendaria" || i.rarity === "heroica"),
    ).toBe(true);

    // Dar fragmentos suficientes e resgatar o segundo herói élfico (Kaelith)
    const savedRaw = JSON.parse(storage.getItem(PROG_KEY)!);
    savedRaw.frag.elf = 120;
    svc.applyCloudProgress(savedRaw);
    const swap = svc.exchangeFragments("elf", { kind: "hero", heroId: "kaelith" });
    expect(swap.ok).toBe(true);
    expect(svc.isHeroUnlocked("kaelith")).toBe(true);
    expect(svc.getSnapshot().prog.frag.elf).toBe(20);
  });

  it("calcula XP/níveis do Passe de Batalha e resgata Login Diário 30d + Novato 7d", () => {
    expect(passXpForLevel(1)).toBe(100);
    expect(passXpForLevel(10)).toBe(1000);
    expect(passXpForLevel(50)).toBe(15000);
    expect(passLevel(15000)).toBe(50);

    const storage = new MemoryStorage();
    const svc = createProgressionService({
      storage,
      now: () => new Date("2026-12-13T12:00:00Z"),
    });

    expect(svc.newbieClaimable()).toBe(true);
    expect(svc.dailyLoginClaimable()).toBe(true);

    const n1 = svc.claimNewbieLogin();
    const d1 = svc.claimDailyLogin();
    expect(n1.ok).toBe(true);
    expect(d1.ok).toBe(true);
    expect(svc.getSnapshot().prog.gold).toBe(150);

    // Segundo resgate no mesmo dia é bloqueado
    expect(svc.dailyLoginClaimable()).toBe(false);
    expect(svc.newbieClaimable()).toBe(false);
  });

  it("mantém metadados narrativos consistentes para todas as 5 facções", () => {
    expect(Object.keys(FACTION_NARRATIVE)).toHaveLength(5);
    expect(FACTION_NARRATIVE.dwarf.unlockPhase).toBe(4);
  });
});
