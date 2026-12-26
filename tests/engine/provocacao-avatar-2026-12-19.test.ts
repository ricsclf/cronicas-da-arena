import { describe, expect, it } from "vitest";
import { createStartedGame as createGame } from "./opening-helper";
import { playCard } from "@engine/index";
import { CARDS_BY_ID } from "../../src/factions/index";

// Ricardo, 2026-12-19: Provocação custa 1,5 (custo 1-5), 2 (6-7), 2,5 (8-9);
// corpos refeitos na planilha mantendo o custo da carta. Avatar da
// Devastação custo 9, corpo 6/1/2, grito mata todos os outros capangas
// (inclusive aliados).
const PROVOCACAO: Record<string, [number, number, number, number]> = {
  h4: [5, 3, 6, 6], // Guardião Provocador
  h14: [6, 5, 5, 7], // Cavaleiro do Julgamento
  h8: [6, 4, 4, 5], // Colosso da Fronteira
  e10: [6, 7, 7, 6], // Sentinela de Carvalho
  e11: [7, 8, 5, 4], // Guardião Antimagia
  d5: [4, 4, 5, 5], // Guarda do Portão (balanceado 25/12)
  d15: [6, 5, 6, 6], // Guardião do Cofre (balanceado 25/12)
  d17: [6, 4, 10, 5], // Colosso de Granito
};

function minion(uid: number) {
  return { uid, defId: "e10", name: `Capanga ${uid}`, race: "elf" as const, cost: 4, atk: 1, def: 7, hp: 10, maxHp: 10, baseAtk: 1, baseDef: 7, baseHp: 10, isSoul: false, taunt: false, counter: false, spellImmune: false, shieldNext: false, painMirror: false, generator: false, infiltratorTurns: 0, angelGuard: false, feedsOnDeath: false, deathSummon: null, oracleWatch: false, titanWard: false, structKeeper: false, structRepairEnd: false, tempTurn: null, canAttack: true, playedTurnStamp: 0, deathGain: false, deathWatchTurn: 0, diesAtEndOfTurn: false, isAlpha: false, doubleAttack: false, usedExtraAttack: false, tempDouble: null, lastMidnightDay: 0, moonBuffed: false, tempMoon: null };
}

describe("Provocação por faixa + Avatar custo 9 (2026-12-19)", () => {
  it("os 8 capangas com Provocação (Sentinela da Mina saiu em 2026-12-20) batem com a planilha (custo/ATK/DEF/VIDA)", () => {
    expect(CARDS_BY_ID.h18.taunt).not.toBe(true);
    for (const [id, [cost, atk, def, hp]] of Object.entries(PROVOCACAO)) {
      const c = CARDS_BY_ID[id];
      expect(c.taunt, `${id} ${c.name}`).toBe(true);
      expect([c.cost, c.atk, c.def, c.hp], `${id} ${c.name}`).toEqual([cost, atk, def, hp]);
    }
  });

  it("Avatar da Devastação: custo 9, 6/1/2, descrição direta", () => {
    const c = CARDS_BY_ID.e8;
    expect([c.cost, c.atk, c.def, c.hp]).toEqual([9, 6, 1, 2]);
    expect(c.text).toBe("Grito de Guerra: mata todos os outros capangas.");
    expect(c.detail).toBe(c.text);
  });

  it("grito do Avatar mata aliados e inimigos; só ele resta", () => {
    const st = createGame({ playerRace: "elf", aiRace: "human" });
    st.player.elixir = 9;
    st.player.board = [minion(801), minion(802)] as never;
    st.ai.board = [minion(901), minion(902), minion(903)] as never;
    st.player.hand = [{ ...CARDS_BY_ID.e8 }];
    expect(playCard(st, "player", 0)).toBe(true);
    expect(st.ai.board).toHaveLength(0);
    expect(st.player.board.map((m) => m.defId)).toEqual(["e8"]);
    expect(st.player.elixir).toBe(1);
  });
});
