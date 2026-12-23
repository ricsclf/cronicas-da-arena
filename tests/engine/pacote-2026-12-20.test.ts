import { describe, expect, it } from "vitest";
import { createStartedGame as createGame } from "./opening-helper";
import { playCard } from "@engine/index";
import { killMinion } from "@engine/damage";
import { CARDS_BY_ID } from "../../src/factions/index";

// Pacote das 5h (Ricardo, 2026-12-20): planilha "card game" viva é o oficial.
// - Nova escala do extra do grito/passiva (feitiço 1 -> 0,5; 2 -> 1,25;
//   3+ -> x-1), 26 corpos reajustados mantendo o custo.
// - DEF vale 0,75 (antes 0,5): DEF reduzida mantendo ATK/VIDA/custo.
// - 25 resíduos da calibração antiga consertados (corpo = custo - extra).
// Os 90 valores estão em modelo-novo-2026-12-19.test.ts (ESPERADO atualizado);
// aqui ficam os exemplos e os efeitos novos no motor.
describe("pacote 2026-12-20 (Ricardo)", () => {
  it("exemplos da planilha: Espião, Guardião da Muralha, Executor, Invocador", () => {
    const v = (id: string) => {
      const c = CARDS_BY_ID[id];
      return [c.cost, c.atk, c.def, c.hp];
    };
    expect(v("e15")).toEqual([4, 8, 0, 3]); // Espião da Floresta
    expect(v("h10")).toEqual([8, 6, 8, 14]); // Guardião da Muralha
    expect(v("v5")).toEqual([8, 12, 0, 12]); // Executor do Eclipse (extra 2 = limite 3 − 1)
    expect(v("v2")).toEqual([6, 10, 4, 5]); // Invocador de Ecos (extra 1,25)
  });

  it("Colosso de Granito: custo 6, 4/10/5, Provocação, escudo = durabilidade x2", () => {
    const c = CARDS_BY_ID.d17;
    expect([c.cost, c.atk, c.def, c.hp]).toEqual([6, 4, 10, 5]);
    expect(c.taunt).toBe(true);
    const st = createGame({ playerRace: "dwarf", aiRace: "human" });
    st.player.elixir = 6;
    st.player.structure = {
      kind: "tower",
      name: "Torre Rúnica",
      durability: 3,
      maxDurability: 3,
      bonusDmg: 0,
      doubleNext: false,
      freeActivations: 0,
    } as never;
    st.player.hand = [{ ...c }];
    expect(playCard(st, "player", 0)).toBe(true);
    expect(st.player.shield).toBe(6);
  });

  it("Titã da Floresta: custo 7, 9/5/7, grito +3 ATK/+3 DEF nos outros aliados, sem imunidade em área", () => {
    const c = CARDS_BY_ID.e12;
    expect([c.cost, c.atk, c.def, c.hp]).toEqual([7, 9, 5, 7]);
    expect(c.bc).toBe("titanBuff");
    expect(c.titanWard).toBeUndefined();
    expect(c.text).toContain("+3 de ATK e +3 de DEF");

    const st = createGame({ playerRace: "elf", aiRace: "human" });
    st.player.elixir = 99;
    st.player.hand = [{ ...CARDS_BY_ID.e1 }, { ...c }];
    expect(playCard(st, "player", 0)).toBe(true); // Batedor 3/0/1
    expect(playCard(st, "player", 0)).toBe(true); // Titã
    const batedor = st.player.board.find((m) => m.defId === "e1")!;
    const tita = st.player.board.find((m) => m.defId === "e12")!;
    expect([batedor.atk, batedor.def]).toEqual([5, 5]); // Batedor 2/2/1 (2026-12-22) +3/+3 do Titã
    expect([tita.atk, tita.def]).toEqual([9, 5]); // ele mesmo não recebe
    expect(tita.titanWard).toBe(false);
  });

  it("Falso Desertor: custo 8, 10/2/5, ao morrer causa 4 em todos os capangas inimigos", () => {
    const c = CARDS_BY_ID.w9;
    expect([c.cost, c.atk, c.def, c.hp]).toEqual([8, 10, 2, 5]);
    expect(c.bc).toBeUndefined();
    expect(c.deathBlast).toBe(true);
    expect(c.text).toBe(
      "Passiva: quando morre, causa 4 de dano a todos os capangas inimigos."
    );

    const st = createGame({ playerRace: "werewolf", aiRace: "human" });
    st.player.elixir = 99;
    st.ai.elixir = 99;
    st.ai.hand = [{ ...CARDS_BY_ID.h2 }, { ...CARDS_BY_ID.h1 }]; // 3/2/3 e 2/1/1
    expect(playCard(st, "ai", 0)).toBe(true);
    expect(playCard(st, "ai", 0)).toBe(true);
    st.player.hand = [{ ...c }];
    expect(playCard(st, "player", 0)).toBe(true);
    // Entra no próprio campo (infiltração antiga saiu).
    expect(st.player.board.map((m) => m.defId)).toEqual(["w9"]);
    expect(st.ai.board).toHaveLength(2);

    const desertor = st.player.board[0];
    killMinion(st, st.player, desertor, "teste");
    // 4 de dano: Soldado DEF 2 absorve 2, Vida 3 -> 1; Recruta DEF 1/Vida 1 morre.
    expect(st.ai.board.map((m) => m.defId)).toEqual(["h2"]);
    expect([st.ai.board[0].def, st.ai.board[0].hp]).toEqual([0, 1]);
    expect(st.player.board).toHaveLength(0);
  });
});
