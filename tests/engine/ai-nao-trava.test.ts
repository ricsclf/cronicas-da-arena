import { describe, expect, it } from "vitest";
import { createStartedGame as createGame } from "./opening-helper";
import { CARDS_BY_ID } from "@factions/index";
import { editorialService } from "@editorial/service";
import { endTurn, playCard, resolveAttackPhase, runAiTurn, startAttackPhase, startTurn } from "@engine/index";
import { createSeededRng } from "./legacy-harness";

const RACES = ["human", "elf", "vampire", "werewolf", "dwarf"] as const;
const DIFFS = ["facil", "medio", "dificil"] as const;

// Regressão 2026-12-16: IA não jogava nenhum capanga, só apanhava até
// morrer. Em todos os modos e raças ela precisa jogar capangas e atacar.
describe("IA não trava sem jogar capanga", () => {
  it("simulações nos três modos: IA joga, ataca e a partida termina", () => {
    for (const difficulty of DIFFS) {
      for (const aiRace of RACES) {
        let totalPlays = 0;
        let totalAttacks = 0;
        let finished = 0;
        for (let seed = 1; seed <= 20; seed++) {
          const rng = createSeededRng(seed * 100 + aiRace.length);
          const st = createGame({ playerRace: "human", aiRace, difficulty, rng });
          let plays = 0;
          let attacks = 0;
          for (let turn = 0; turn < 40 && !st.over; turn++) {
            startAttackPhase(st, "player", { rng });
            resolveAttackPhase(st, "player", { rng });
            endTurn(st, "player");
            if (st.over) break;
            startTurn(st, "ai", { rng });
            const acts = runAiTurn(st, { rng });
            plays += acts.filter((a) => a.kind === "play").length;
            attacks += acts.filter((a) => a.kind === "attack").length;
          }
          expect(plays, `${difficulty}/${aiRace}/seed${seed}`).toBeGreaterThan(0);
          totalPlays += plays;
          totalAttacks += attacks;
          if (st.over) finished++;
        }
        expect(totalAttacks, `${difficulty}/${aiRace}`).toBeGreaterThan(0);
        expect(finished, `${difficulty}/${aiRace}`).toBe(20);
        expect(totalPlays).toBeGreaterThan(40);
      }
    }
  }, 90000); // 300 partidas completas com busca no Difícil

  it("campo vazio com capanga pagável: IA joga o capanga em qualquer modo", () => {
    for (const difficulty of DIFFS) {
      const rng = createSeededRng(9);
      const st = createGame({ playerRace: "human", aiRace: "werewolf", difficulty, rng });
      st.ai.hand = [{ ...CARDS_BY_ID.w6 }, { ...CARDS_BY_ID.ws9 }];
      st.ai.elixir = 9;
      st.ai.board = [];
      const acts = runAiTurn(st, { rng });
      expect(acts.some((a) => a.kind === "play")).toBe(true);
      expect(st.ai.board.length).toBeGreaterThan(0);
    }
  });

  it("descrição do Herdeiro do Rito é uma frase direta", () => {
    const presented = editorialService.getCardPresentation(CARDS_BY_ID.w5);
    expect(presented?.detail).toBe(
      "Sacrifique um orc aliado para herdar seu ATK e DEF; à meia-noite, herde o dobro."
    );
  });
});
