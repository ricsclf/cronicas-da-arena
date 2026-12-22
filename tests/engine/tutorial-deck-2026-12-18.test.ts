import { describe, expect, it } from "vitest";
import { CARDS_BY_FACTION } from "../../src/factions";
import { validateDeckSelection } from "../../src/services/progression";
import { tutorialCoachMessage } from "../../src/services/tutorialCoach";

const base = { aiThinking: false, attackPhase: false, boardEmpty: true, hour: 6 };

describe("tutorial por fase (Ricardo, 2026-12-18)", () => {
  it("elfos explicam elixir, ATK/DEF/VIDA e como vencer", () => {
    expect(tutorialCoachMessage({ ...base, phase: 1 })).toContain("elixir");
    expect(tutorialCoachMessage({ ...base, phase: 1, playerTurns: 3, playerBoard: 1, enemyBoard: 4, handIds: ["es3"] })).toContain("DEF serve como um escudo");
    expect(tutorialCoachMessage({ ...base, phase: 1, attackPhase: true, playerTurns: 4 })).toContain("zerando a Vida do herói");
  });
  it("humanos introduzem grito de guerra", () => {
    expect(tutorialCoachMessage({ ...base, phase: 2 })).toContain("grito de guerra");
  });
  it("eterianos explicam o horário", () => {
    expect(tutorialCoachMessage({ ...base, phase: 3 })).toContain("horário avança 3 horas");
  });
  it("orcs explicam buff de meia-noite", () => {
    expect(tutorialCoachMessage({ ...base, phase: 4, hour: 21 })).toContain("meia-noite");
    expect(tutorialCoachMessage({ ...base, phase: 4, hour: 0, playerTurns: 2, playerBoard: 1, boardEmpty: false, handIds: ["w1"], elixir: 1 })).toContain("00h às 06h");
  });
});

describe("montador de deck: pool completo da raça", () => {
  it("aceita cartas não possuídas do pool (18 capangas + 12 feitiços)", () => {
    const pool = CARDS_BY_FACTION.elf;
    expect(pool.filter((c) => c.kind === "minion")).toHaveLength(18);
    expect(pool.filter((c) => c.kind !== "minion")).toHaveLength(12);
    const deck = [
      ...pool.filter((c) => c.kind === "minion").slice(-8),
      ...pool.filter((c) => c.kind !== "minion").slice(-4),
    ].map((c) => c.id);
    expect(validateDeckSelection("elf", deck, {}).valid).toBe(true);
  });
});
