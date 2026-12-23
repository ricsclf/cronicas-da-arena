import { describe, expect, it } from "vitest";
import { createStartedGame as createGame } from "./opening-helper";
import { playCard } from "@engine/index";
import { CARDS_BY_ID, CARDS_BY_FACTION } from "../../src/factions/index";

const EXPECTED: Record<string, number> = { hs10: 7, es10: 8, ws10: 8, vs10: 5, ds10: 8 };

describe("feitiço de cura em área custo 2 por raça (Ricardo, 2026-12-19)", () => {
  it("pool de cada raça tem 12 feitiços e a cura segue o mult. suporte", () => {
    for (const cards of Object.values(CARDS_BY_FACTION)) {
      expect(cards.filter((c) => c.kind === "spell")).toHaveLength(12);
    }
    for (const [id, heal] of Object.entries(EXPECTED)) {
      const c = CARDS_BY_ID[id];
      expect(c.cost).toBe(2);
      expect(c.text).toBe(`Cure ${heal} de Vida de todos os capangas aliados.`);
    }
  });

  it("cura aliados até a Vida máxima, sem passar dela", () => {
    const st = createGame({ playerRace: "human", aiRace: "elf" });
    st.player.elixir = 99;
    const base = { defId: "h1", name: "Aliado", race: "human" as const, cost: 1, atk: 1, def: 0, baseAtk: 1, baseDef: 0, isSoul: false, taunt: false, counter: false, spellImmune: false, shieldNext: false, painMirror: false, generator: false, infiltratorTurns: 0, angelGuard: false, feedsOnDeath: false, deathSummon: null, oracleWatch: false, titanWard: false, structKeeper: false, structRepairEnd: false, tempTurn: null, canAttack: true, playedTurnStamp: 0, deathGain: false, deathWatchTurn: 0, diesAtEndOfTurn: false, isAlpha: false, doubleAttack: false, usedExtraAttack: false, tempDouble: null, lastMidnightDay: 0, moonBuffed: false, tempMoon: null };
    st.player.board = [
      { ...base, uid: 1, hp: 1, maxHp: 10, baseHp: 10 },
      { ...base, uid: 2, hp: 9, maxHp: 10, baseHp: 10 },
    ] as never;
    st.player.hand = [{ ...CARDS_BY_ID.hs10 }];
    expect(playCard(st, "player", 0)).toBe(true);
    expect(st.player.board.map((m) => m.hp)).toEqual([8, 10]);
  });
});
