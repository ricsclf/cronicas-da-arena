import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { tutorialCoachStep } from "../../src/services/tutorialCoach";
import { CARDS_BY_ID } from "../../src/factions/index";

describe("tutorial Avançar + perfurante área +1 (Ricardo, 2026-12-19)", () => {
  it("humanos: 'Viu o grito' nunca antes do Capitão, só depois de jogar", () => {
    const base = { phase: 2 as const, aiThinking: false, boardEmpty: false, hour: 15, playerBoard: 2, enemyBoard: 1, elixir: 4, heroPowerUsed: false };
    // Fases de ataque dos turnos 1 e 2 (antes do Capitão): sem a mensagem.
    for (const pt of [1, 2, 3]) {
      const step = tutorialCoachStep({ ...base, attackPhase: true, playerTurns: pt, handIds: ["h5"], playerBoardIds: ["h1", "h2"] });
      expect(step.message).not.toContain("Viu o grito");
    }
    // Turno 4 ainda com o Capitão na mão (custo 4, modelo novo): pede pra jogar, sem "Viu".
    const before = tutorialCoachStep({ ...base, attackPhase: false, playerTurns: 4, handIds: ["h5"], playerBoardIds: ["h1", "h2"] });
    expect(before.message).toContain("jogue o Capitão da Guarda");
    expect(before.message).not.toContain("Viu o grito");
    // Depois de jogar (Capitão em campo): aí sim, com Encerrar no Avançar.
    const after = tutorialCoachStep({ ...base, attackPhase: false, playerTurns: 4, handIds: [], playerBoardIds: ["h1", "h2", "h5"] });
    expect(after.message).toContain("Viu o grito do Capitão");
    expect(after.followUp?.message).toContain("Encerrar turno");
  });

  it("fase 1: morte do capanga fraco e feitiço em mensagens separadas", () => {
    const step = tutorialCoachStep({ phase: 1, aiThinking: false, attackPhase: false, boardEmpty: false, hour: 12, playerTurns: 3, playerBoard: 1, enemyBoard: 4, handIds: ["es3"], elixir: 5, heroPowerUsed: false });
    expect(step.message).toContain("capanga fraco morreu");
    expect(step.message).not.toContain("vários capangas fracos");
    expect(step.highlightCardId).toBeUndefined();
    expect(step.followUp?.message).toContain("vários capangas fracos");
    expect(step.followUp?.highlightCardId).toBe("es3");
  });

  it("botão Avançar em cada etapa do tutorial (tela de batalha)", () => {
    const src = readFileSync("src/screens/BattleScreen.tsx", "utf8");
    expect(src).toContain('data-testid="tutorial-advance"');
    expect(src).toContain("Avançar");
    expect(src).toContain("advanceTutorial");
  });

  it("área perfurante +1: Humanos 6, Elfos 5, Orcs 6, Eterianos 5, Anões 7", () => {
    expect(CARDS_BY_ID.hs12.cost).toBe(6);
    expect(CARDS_BY_ID.es12.cost).toBe(5);
    expect(CARDS_BY_ID.ws12.cost).toBe(6);
    expect(CARDS_BY_ID.vs12.cost).toBe(5);
    expect(CARDS_BY_ID.ds12.cost).toBe(7);
    // Single inalterado.
    expect([CARDS_BY_ID.hs11.cost, CARDS_BY_ID.es11.cost, CARDS_BY_ID.ws11.cost, CARDS_BY_ID.vs11.cost, CARDS_BY_ID.ds11.cost]).toEqual([4, 5, 5, 4, 5]);
  });
});
