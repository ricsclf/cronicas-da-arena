import { describe, expect, it } from "vitest";
import { createStartedGame as createGame } from "./opening-helper";
import { applyFatigue, damageHero, playCard, vampireSunLoss } from "@engine/index";
import { CARDS_BY_ID } from "../../src/factions/index";

// Ricardo, 2026-12-20 (planilha "card game" é o oficial):
// - Marcha Forçada custo 2: -2 ATK em área; Muralha de Pedra custo 2: -3 ATK
//   permanente em área (fórmula de redução = dobro do buff equivalente).
// - Eliminação limitada: extra = limite - 1 (Executor 12/0/12, Caçador
//   10/4/11, Soberano 6/4/7, todos custo 8).
// - Reflexo do Véu custo 6, 5/0/12: reflete qualquer dano ao herói
//   eteriano, inclusive o dano do dia.
// - Escudo do herói defende qualquer dano ao herói, inclusive fadiga.
describe("reflexo e redução 2026-12-20 (Ricardo)", () => {
  it("valores da planilha: eliminação limitada e Reflexo", () => {
    const v = (id: string) => {
      const c = CARDS_BY_ID[id];
      return [c.cost, c.atk, c.def, c.hp];
    };
    expect(v("v5")).toEqual([8, 12, 0, 12]); // Executor do Eclipse
    expect(v("v15")).toEqual([8, 10, 4, 11]); // Caçador do Crepúsculo
    expect(v("v8")).toEqual([8, 6, 4, 7]); // Soberano do Véu
    expect(v("v12")).toEqual([6, 5, 0, 12]); // Reflexo do Véu
    expect(CARDS_BY_ID.hs7.text).toContain("perdem 2 de ATK");
    expect(CARDS_BY_ID.ds5.text).toContain("perdem 3 de ATK");
  });

  it("Marcha Forçada tira 2 de ATK e Muralha de Pedra tira 3", () => {
    const st = createGame({ playerRace: "human", aiRace: "elf" });
    st.player.elixir = 99;
    st.ai.elixir = 99;
    st.ai.hand = [{ ...CARDS_BY_ID.e15 }]; // Espião 8 ATK
    expect(playCard(st, "ai", 0)).toBe(true);
    st.player.hand = [{ ...CARDS_BY_ID.hs7 }];
    expect(playCard(st, "player", 0)).toBe(true);
    expect(st.ai.board[0].atk).toBe(6); // 8 - 2

    const st2 = createGame({ playerRace: "dwarf", aiRace: "elf" });
    st2.player.elixir = 99;
    st2.ai.elixir = 99;
    st2.ai.hand = [{ ...CARDS_BY_ID.e12 }]; // Titã 9 ATK (grito não buffa ele mesmo)
    expect(playCard(st2, "ai", 0)).toBe(true);
    st2.player.hand = [{ ...CARDS_BY_ID.ds5 }];
    expect(playCard(st2, "player", 0)).toBe(true);
    expect(st2.ai.board[0].atk).toBe(6); // 9 - 3
  });

  it("Reflexo espelha o dano do dia no herói inimigo", () => {
    const st = createGame({ playerRace: "vampire", aiRace: "human" });
    st.player.elixir = 99;
    st.player.hand = [{ ...CARDS_BY_ID.v12 }];
    expect(playCard(st, "player", 0)).toBe(true);
    const hpP = st.player.hp;
    const hpAi = st.ai.hp;
    vampireSunLoss(st, st.player);
    expect(st.player.hp).toBe(hpP - 6);
    expect(st.ai.hp).toBe(hpAi - 6); // espelhou o sol
  });

  it("escudo absorve o dano do dia antes do Reflexo", () => {
    const st = createGame({ playerRace: "vampire", aiRace: "human" });
    st.player.elixir = 99;
    st.player.hand = [{ ...CARDS_BY_ID.v12 }];
    expect(playCard(st, "player", 0)).toBe(true);
    st.player.shield = 4;
    const hpP = st.player.hp;
    const hpAi = st.ai.hp;
    vampireSunLoss(st, st.player);
    expect(st.player.shield).toBe(0);
    expect(st.player.hp).toBe(hpP - 2); // 6 - 4 de escudo
    expect(st.ai.hp).toBe(hpAi - 2); // espelha só o que passou
  });

  it("escudo defende fadiga e Reflexo espelha o excesso", () => {
    const st = createGame({ playerRace: "vampire", aiRace: "human" });
    st.player.elixir = 99;
    st.player.hand = [{ ...CARDS_BY_ID.v12 }];
    expect(playCard(st, "player", 0)).toBe(true);
    st.player.shield = 1;
    st.player.fatigue = 2; // próxima fadiga = 3 de dano
    const hpP = st.player.hp;
    const hpAi = st.ai.hp;
    applyFatigue(st, st.player);
    expect(st.player.shield).toBe(0);
    expect(st.player.hp).toBe(hpP - 2);
    expect(st.ai.hp).toBe(hpAi - 2);
  });

  it("escudo defende dano de poder e auto-infligido também", () => {
    const st = createGame({ playerRace: "human", aiRace: "elf" });
    st.player.shield = 5;
    const hp = st.player.hp;
    expect(damageHero(st, st.player, 3, "Poder", "power")).toBe(0);
    expect(damageHero(st, st.player, 4, "Auto", "self")).toBe(2);
    expect(st.player.shield).toBe(0);
    expect(st.player.hp).toBe(hp - 2);
  });
});
