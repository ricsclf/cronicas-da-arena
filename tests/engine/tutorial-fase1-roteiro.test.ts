import { describe, expect, it } from "vitest";
import {
  createGame,
  endTurn,
  performAttack,
  playCard,
  resolveAttackPhase,
  runAiTurn,
  startAttackPhase,
  startTurn,
  useHeroPower,
} from "@engine/index";
import { tutorialCoachStep } from "../../src/services/tutorialCoach";

// Roteiro da fase 1 ditado pelo Ricardo (2026-12-19), jogado de ponta a
// ponta pelo motor: elixir -> carta custo 1 -> capanga poderoso inimigo ->
// feitiço +1 elixir -> capanga mais forte -> fase de ataques (anterior
// ataca, recém-jogado não) -> fraco morre no contra-ataque (DEF escudo) ->
// vários fracos -> feitiço em área mata todos -> parabéns.
describe("tutorial fase 1 roteirizado", () => {
  it("cada lição aparece e a jogada guiada funciona", () => {
    const st = createGame({ playerRace: "elf", tutorialPhase: 1 });
    const coach = (attackPhase = false) =>
      tutorialCoachStep({
        phase: 1,
        aiThinking: false,
        attackPhase,
        boardEmpty: st.player.board.length === 0,
        hour: st.hour,
        playerTurns: st.player.turnsTaken,
        playerBoard: st.player.board.length,
        enemyBoard: st.ai.board.length,
        handIds: st.player.hand.map((c) => c.id),
        elixir: st.player.elixir,
        heroPowerUsed: st.player.heroPowerUsed,
      });
    const play = (id: string) => {
      const i = st.player.hand.findIndex((c) => c.id === id);
      expect(i, `carta ${id} na mão`).toBeGreaterThanOrEqual(0);
      expect(playCard(st, "player", i)).toBe(true);
    };

    // Turno 1: elixir + carta custo 1 marcada
    expect(st.player.hand.map((c) => c.id)).toEqual(["e1", "es1", "e15", "es3", "e2"]);
    expect(coach().message).toContain("contagem de elixir");
    expect(coach().highlightCardId).toBe("e1");
    play("e1");
    expect(coach().message).toContain("Encerrar turno");
    expect(coach().highlightTarget).toBe("endTurn"); // circula o passar turno
    endTurn(st, "player");
    startTurn(st, "ai");
    runAiTurn(st);

    // IA jogou o capanga poderoso; turno 2: feitiço +1 elixir marcado
    expect(st.ai.board.map((m) => m.defId)).toEqual(["h5"]);
    expect(st.player.turnsTaken).toBe(2);
    expect(coach().message).toContain("capanga poderoso");
    expect(coach().highlightCardId).toBe("es1");
    const elixirAntes = st.player.elixir;
    play("es1");
    expect(st.player.elixir).toBe(elixirAntes); // es1 custa 1 e devolve 1 (nerf 2026-12-20)
    expect(coach().highlightCardId).toBe("e15");
    play("e15");

    // Fase de ataques: e1 (turno anterior) pronto, e15 (nesta rodada) não
    startAttackPhase(st, "player");
    expect(coach(true).message).toContain("borda dourada");
    const e1 = st.player.board.find((m) => m.defId === "e1")!;
    const e10 = st.player.board.find((m) => m.defId === "e15")!;
    expect(e1.canAttack).toBe(true);
    expect(e10.canAttack).toBe(false);
    const h4 = st.ai.board[0]; // Capitão da Guarda 4/5/6 (pacote 2026-12-20)
    expect(performAttack(st, "player", e1.uid, { type: "minion", minionUid: h4.uid })).toBe(true);
    // ATK 3 não zerou DEF+Vida; contra-ataque matou o fraco
    expect(h4.def).toBe(1); // Batedor 2 ATK +2 do grito do Espião = 4, DEF 5 do Capitão segura (escudo)
    expect(h4.hp).toBe(6);
    expect(st.player.board.map((m) => m.defId)).toEqual(["e15"]);
    resolveAttackPhase(st, "player");
    endTurn(st, "player");
    startTurn(st, "ai");
    runAiTurn(st);

    // Vários capangas fracos + lição DEF/contra-ataque + Ira marcada e pagável
    expect(st.ai.board.filter((m) => m.defId === "h1")).toHaveLength(3);
    expect(st.player.turnsTaken).toBe(3);
    expect(coach().message).toContain("DEF serve como um escudo");
    expect(coach().message).toContain("contra-atacou");
    expect(coach().message).not.toContain("vários capangas fracos");
    expect(coach().followUp?.message).toContain("vários capangas fracos");
    expect(coach().followUp?.highlightCardId).toBe("es3");
    expect(st.player.elixir).toBeGreaterThanOrEqual(5);
    play("es3");
    expect(st.ai.board.filter((m) => m.defId === "h1")).toHaveLength(0);
    // Habilidade da heroína ensinada e circulada (Ricardo, 2026-12-22):
    // sobraram 3 de elixir depois da Ira.
    expect(coach().highlightTarget).toBe("heroPower");
    expect(coach().message).toContain("Visão da Floresta");
    const handBefore = st.player.hand.length;
    expect(useHeroPower(st, st.player)).toBe(true);
    expect(st.player.hand.length).toBe(handBefore + 2);
    expect(coach().message).toContain("Parabéns");
  });
});
