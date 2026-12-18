import { describe, expect, it } from "vitest";
import { CARDS_BY_FACTION } from "../../src/factions";
import { validateDeckSelection } from "../../src/services/progression";
import { tutorialCoachMessage } from "../../src/services/tutorialCoach";

const base = { aiThinking: false, attackPhase: false, boardEmpty: true, hour: 6 };

describe("tutorial por fase (Ricardo, 2026-12-18)", () => {
  it("elfos explicam elixir, ATK/DEF/VIDA e como vencer", () => {
    expect(tutorialCoachMessage({ ...base, phase: 1 })).toContain("Elixir");
    expect(tutorialCoachMessage({ ...base, phase: 1, boardEmpty: false })).toContain("ATK");
    expect(tutorialCoachMessage({ ...base, phase: 1, boardEmpty: false })).toContain("DEF absorve antes da Vida");
    expect(tutorialCoachMessage({ ...base, phase: 1, attackPhase: true })).toContain("zerando a Vida do herói");
  });
  it("humanos introduzem grito de guerra", () => {
    expect(tutorialCoachMessage({ ...base, phase: 2 })).toContain("grito de guerra");
  });
  it("eterianos explicam o horário", () => {
    expect(tutorialCoachMessage({ ...base, phase: 3 })).toContain("relógio avança 3h");
  });
  it("orcs explicam buff de meia-noite", () => {
    expect(tutorialCoachMessage({ ...base, phase: 4 })).toContain("meia-noite");
    expect(tutorialCoachMessage({ ...base, phase: 4 })).toContain("0h às 6h");
  });
});

describe("montador de deck: pool completo da raça", () => {
  it("aceita cartas não possuídas do pool (18 capangas + 9 feitiços)", () => {
    const pool = CARDS_BY_FACTION.elf;
    expect(pool.filter((c) => c.kind === "minion")).toHaveLength(18);
    expect(pool.filter((c) => c.kind !== "minion")).toHaveLength(9);
    const deck = [
      ...pool.filter((c) => c.kind === "minion").slice(-8),
      ...pool.filter((c) => c.kind !== "minion").slice(-4),
    ].map((c) => c.id);
    expect(validateDeckSelection("elf", deck, {}).valid).toBe(true);
  });
});
