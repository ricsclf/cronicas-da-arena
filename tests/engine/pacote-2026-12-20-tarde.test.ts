import { describe, expect, it } from "vitest";
import { createStartedGame as createGame } from "./opening-helper";
import { activateStructure, playCard, summonStructure, useHeroPower } from "@engine/index";
import { CARDS_BY_ID } from "../../src/factions/index";

// Ricardo, 2026-12-20 tarde (planilha "card game" é o oficial):
// - Sentinela da Mina custo 2, 3/3/1 ATK/DEF/VIDA, sem Provocação;
//   passiva: +2 DEF quando a estrutura aliada ativa.
// - Cântico de Guerra custo 2: capangas aliados +3 ATK (era +4).
// - Bênção da Lua custo 3: aliados +2 ATK/+2 Vida; de dia +3/+3.
// - Kaelith Rajada da Reserva: gasta todo o elixir (mín. 3), dano = gasto - 2.
// - Nerf elixir élfico: geração/baixar elixir +1 de custo (teto 10).
describe("pacote 2026-12-20 tarde (Ricardo)", () => {
  it("valores da planilha", () => {
    const v = (id: string) => {
      const c = CARDS_BY_ID[id];
      return [c.cost, c.atk, c.def, c.hp];
    };
    expect(v("d2")).toEqual([2, 3, 2, 2]); // Sentinela da Mina (balanceado 25/12)
    expect(CARDS_BY_ID.d2.taunt).toBeFalsy();
    expect(CARDS_BY_ID.es6.cost).toBe(3); // Cântico de Guerra (recalculado 2026-12-23)
    expect(CARDS_BY_ID.es9.cost).toBe(5); // Bênção da Lua (recalculada 2026-12-23)
    // nerf elixir élfico +1 (ajustado por simulação 25/12)
    expect(CARDS_BY_ID.e3.cost).toBe(5); // Ladino do Crepúsculo
    expect(CARDS_BY_ID.e4.cost).toBe(6); // Oráculo do Luto
    expect(CARDS_BY_ID.e5.cost).toBe(9); // Mártir Arcano
    expect(CARDS_BY_ID.e17.cost).toBe(8); // Ancião da Nascente
    expect(CARDS_BY_ID.e6.cost).toBe(7); // Tecelão de Elixir
    expect(CARDS_BY_ID.es1.cost).toBe(0); // Dádiva da Natureza
    expect(CARDS_BY_ID.es2.cost).toBe(6); // Dreno Futuro
    expect(CARDS_BY_ID.es5.cost).toBe(4); // Dádiva da Nascente
    expect(CARDS_BY_ID.es4.cost).toBe(9); // Silêncio Arcano mantido (teto)
  });

  it("Sentinela ganha +2 DEF quando a estrutura aliada ativa", () => {
    const st = createGame({ playerRace: "dwarf", aiRace: "human" });
    st.player.elixir = 99;
    st.player.hand = [{ ...CARDS_BY_ID.d2 }];
    expect(playCard(st, "player", 0)).toBe(true);
    expect(st.player.board[0].def).toBe(2);
    summonStructure(st, st.player, "forge", "teste");
    activateStructure(st, st.player, "teste", 1, () => 0);
    expect(st.player.board[0].def).toBe(4);
    activateStructure(st, st.player, "teste", 1, () => 0);
    expect(st.player.board[0].def).toBe(6);
  });

  it("Cântico +3 ATK; Bênção +2/+2 à noite e +3/+3 de dia", () => {
    const st = createGame({ playerRace: "elf", aiRace: "human" });
    st.player.elixir = 99;
    st.player.hand = [{ ...CARDS_BY_ID.e1 }];
    expect(playCard(st, "player", 0)).toBe(true);
    const atk0 = st.player.board[0].atk;
    st.player.hand = [{ ...CARDS_BY_ID.es6 }];
    expect(playCard(st, "player", 0)).toBe(true);
    expect(st.player.board[0].atk).toBe(atk0 + 3);

    const hp0 = st.player.board[0].hp;
    st.hour = 21; // noite
    st.player.hand = [{ ...CARDS_BY_ID.es9 }];
    expect(playCard(st, "player", 0)).toBe(true);
    expect(st.player.board[0].atk).toBe(atk0 + 3 + 2);
    expect(st.player.board[0].hp).toBe(hp0 + 2);
    st.hour = 9; // dia
    st.player.hand = [{ ...CARDS_BY_ID.es9 }];
    expect(playCard(st, "player", 0)).toBe(true);
    expect(st.player.board[0].atk).toBe(atk0 + 3 + 2 + 3);
    expect(st.player.board[0].hp).toBe(hp0 + 2 + 3);
  });

  it("Kaelith: gastar 4 causa 1 de dano e gastar 7 causa 4", () => {
    const st = createGame({ playerRace: "elf", aiRace: "human", playerHeroId: "kaelith" } as never);
    st.ai.elixir = 99;
    st.ai.hand = [{ ...CARDS_BY_ID.h1 }];
    expect(playCard(st, "ai", 0)).toBe(true);
    const foe = st.ai.board[0];
    foe.def = 0;
    foe.hp = 20;
    foe.maxHp = 20;
    const hp0 = foe.hp;
    st.player.elixir = 3;
    expect(useHeroPower(st, st.player)).toBe(false);
    st.player.elixir = 4;
    expect(useHeroPower(st, st.player)).toBe(true);
    expect(st.player.elixir).toBe(0);
    expect(foe.hp).toBe(hp0 - 1);

    st.player.heroPowerUsed = false;
    st.player.elixir = 7;
    expect(useHeroPower(st, st.player)).toBe(true);
    expect(foe.hp).toBe(hp0 - 1 - 4);
  });
});
