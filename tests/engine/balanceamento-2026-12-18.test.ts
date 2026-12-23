import { describe, expect, it } from "vitest";
import { createStartedGame as createGame } from "./opening-helper";
import { startTurn } from "@engine/index";
import { humanBcBonus } from "@engine/damage";
import { isMidnightHour } from "@engine/clock";
import { tutorialCoachStep } from "../../src/services/tutorialCoach";
import { createSeededRng } from "./legacy-harness";

describe("balanceamento Ricardo 2026-12-18", () => {
  it("meia-noite 00h e 03h (dura das 00h às 06h, dois turnos — Ricardo, 2026-12-19)", () => {
    expect(isMidnightHour(0)).toBe(true);
    expect(isMidnightHour(3)).toBe(true);
    expect(isMidnightHour(6)).toBe(false);
    expect(isMidnightHour(21)).toBe(false);
  });
  it("passiva humana +3 de dia, 0 à noite", () => {
    expect(humanBcBonus(9)).toBe(3);
    expect(humanBcBonus(21)).toBe(0);
    expect(humanBcBonus(0)).toBe(0);
  });
  it("eteriano perde 6 de dia e cura 2 à noite por rodada", () => {
    const rng = createSeededRng(3);
    const st = createGame({ playerRace: "vampire", aiRace: "human", startingHour: 12, rng });
    const hpDay = st.player.hp; // abertura de dia já cobrou 6
    expect(hpDay).toBe(st.player.maxHp - 6);
    st.hour = 21;
    startTurn(st, "player", { rng });
    expect(st.player.hp).toBe(hpDay + 2);
    st.hour = 9;
    startTurn(st, "player", { rng });
    expect(st.player.hp).toBe(hpDay + 2 - 6);
  });
  it("tutorial roteirizado marca a carta certa", () => {
    const s1 = tutorialCoachStep({ phase: 1, aiThinking: false, attackPhase: false, boardEmpty: true, hour: 6, turnCount: 1, handIds: ["e1"] });
    expect(s1.highlightCardId).toBe("e1");
    expect(s1.message).toContain("custa 1"); // Batedor da Floresta, custo original mantido
    const s2 = tutorialCoachStep({ phase: 1, aiThinking: false, attackPhase: false, boardEmpty: false, hour: 9, playerTurns: 2, playerBoard: 1, enemyBoard: 1, handIds: ["es1", "e15"] });
    expect(s2.highlightCardId).toBe("es1");
    const s4 = tutorialCoachStep({ phase: 4, aiThinking: false, attackPhase: false, boardEmpty: false, hour: 0, playerTurns: 3, playerBoard: 2, handIds: ["w3"], elixir: 3 });
    expect(s4.message).toContain("00h às 06h");
  });
});
