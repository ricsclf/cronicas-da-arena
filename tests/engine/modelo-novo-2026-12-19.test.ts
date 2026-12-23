import { describe, expect, it } from "vitest";
import { createStartedGame as createGame } from "./opening-helper";
import { playCard } from "@engine/index";
import { CARDS_BY_ID } from "../../src/factions/index";

// Modelo novo de custo (Ricardo, 2026-12-19): custo = atributos precificados
// pela raça + (feitiço equivalente - 1) por efeito do grito/passiva, teto;
// corpo vale custo - efeito. Valores conferidos carta por carta contra a
// planilha "card game" (aba balanceamento). Capangas e cantrips compram
// só 1 carta. Usurpadora/Tecelão: corpo valendo 2 + extra 7 = custo 9.
const ESPERADO: Record<string, [number, number, number, number]> = {
  h1: [1, 2, 2, 1], // Recruta da Milícia,
  h13: [2, 2, 4, 3], // Batedor de Fronteira,
  h2: [2, 3, 2, 3], // Soldado Veterano,
  h3: [6, 4, 2, 2], // Arauto de Guerra,
  h15: [3, 4, 1, 2], // Clériga da Aurora,
  h4: [5, 3, 6, 6], // Guardião Provocador,
  h5: [4, 4, 5, 6], // Capitão da Guarda,
  h12: [7, 4, 4, 9], // Escudeiro Jurado,
  h16: [5, 5, 2, 5], // Arqueiro de Elite,
  h6: [6, 4, 2, 6], // Campeão Justiceiro,
  h14: [6, 4, 4, 7], // Cavaleiro do Julgamento,
  h17: [8, 4, 2, 6], // Ferreiro de Guerra,
  h7: [8, 15, 1, 4], // Lâmina Relâmpago,
  h11: [5, 5, 2, 11], // Capitão de Assalto,
  h18: [7, 5, 4, 7], // Anjo da Guarda,
  h8: [7, 5, 4, 6], // Colosso da Fronteira,
  h10: [7, 6, 8, 14], // Guardião da Muralha,
  h9: [8, 1, 1, 2], // Cronista da Batalha,
  e1: [1, 2, 2, 1], // Batedor da Floresta,
  e13: [2, 3, 2, 3], // Broto Espinhoso,
  e2: [2, 4, 0, 5], // Sentinela Élfica,
  e3: [6, 4, 2, 3], // Ladino do Crepúsculo,
  e14: [4, 7, 2, 3], // Dançarina das Folhas,
  e15: [3, 8, 0, 3], // Espião da Floresta,
  e4: [5, 7, 2, 3], // Oráculo do Luto,
  e5: [9, 6, 1, 10], // Mártir Arcano,
  e10: [5, 7, 6, 3], // Sentinela de Carvalho,
  e16: [5, 8, 4, 2], // Caçador do Alvorecer,
  e12: [6, 9, 5, 7], // Titã da Floresta,
  e17: [8, 7, 6, 5], // Ancião da Nascente,
  e9: [8, 9, 2, 7], // Sentinela do Juízo,
  e6: [10, 6, 1, 2], // Tecelão de Elixir,
  e7: [6, 11, 4, 6], // Druida da Nascente,
  e11: [7, 12, 2, 3], // Guardião Antimagia,
  e18: [8, 11, 4, 7], // Senhor da Tempestade Verde,
  e8: [9, 6, 1, 2], // Avatar da Devastação,
  w1: [1, 2, 2, 1], // Jovem da Estacada,
  w13: [2, 3, 2, 2], // Aprendiz do Clã,
  w2: [2, 4, 2, 3], // Vigia da Estacada,
  w3: [5, 11, 2, 6], // Filho da Meia-Noite,
  w14: [3, 6, 2, 3], // Rastreador das Trilhas,
  w4: [4, 7, 0, 4], // Assaltante do Luar,
  w9: [8, 10, 2, 5], // Falso Desertor,
  w12: [3, 6, 2, 3], // Arauto do Ocaso,
  w15: [4, 8, 2, 5], // Chamador de Guerra,
  w5: [5, 10, 1, 5], // Herdeiro do Rito,
  w16: [7, 8, 4, 2], // Arqueira da Lua,
  w6: [9, 10, 4, 7], // Bruto do Clã,
  w7: [9, 10, 4, 7], // Matriarca do Clã,
  w10: [8, 5, 5, 5], // Anciã do Clã,
  w17: [6, 9, 5, 9], // Protetor do Clã,
  w11: [7, 4, 2, 6], // Convocadora do Clã,
  w8: [7, 9, 5, 4], // Chefe da Meia-Noite,
  w18: [6, 7, 3, 9], // Veterano Ancestral,
  v1: [1, 2, 2, 1], // Iniciado do Véu,
  v13: [4, 2, 0, 7], // Dreno Lunar,
  v2: [6, 10, 4, 5], // Invocador de Ecos,
  v3: [3, 3, 2, 6], // Curandeiro do Luar,
  v4: [5, 3, 5, 13], // Repartidor de Essência,
  v15: [8, 10, 4, 11], // Caçador do Crepúsculo,
  v6: [6, 10, 1, 4], // Dardo Etérico,
  v11: [6, 6, 2, 11], // Devorador de Ecos,
  v14: [6, 8, 8, 8], // Coletor de Essências,
  v16: [4, 5, 1, 5], // Arquivista Lunar,
  v5: [8, 12, 0, 12], // Executor do Eclipse,
  v7: [6, 7, 2, 7], // Arquiteto de Ecos,
  v10: [5, 8, 5, 8], // Guardião de Lápis-Lazúli,
  v12: [6, 5, 0, 12], // Reflexo do Véu,
  v17: [8, 6, 5, 6], // Drenadora Ancestral,
  v18: [7, 12, 4, 7], // Cavaleiro do Véu,
  v8: [8, 6, 4, 7], // Soberano do Véu,
  v9: [9, 4, 0, 4], // Usurpadora de Vontades,
  d1: [1, 2, 2, 1], // Aprendiz de Forja,
  d2: [3, 3, 3, 1], // Sentinela da Mina,
  d3: [3, 3, 0, 3], // Mineiro Veterano,
  d4: [2, 4, 4, 1], // Guerreiro do Clã,
  d6: [5, 5, 4, 6], // Ferreiro de Runas,
  d5: [4, 4, 4, 3], // Guarda do Portão,
  d9: [8, 4, 3, 5], // Demolidor,
  d10: [6, 7, 8, 6], // Engenheiro de Campo,
  d7: [8, 4, 5, 4], // Artilheiro Anão,
  d8: [4, 6, 4, 6], // Martelador,
  d11: [5, 3, 4, 8], // Clérigo da Pedra,
  d12: [6, 4, 6, 7], // Mestre de Obras,
  d13: [6, 5, 5, 9], // Capitão da Guarda Real,
  d14: [7, 8, 4, 8], // Construtor de Balistas,
  d15: [7, 4, 5, 4], // Guardião do Cofre,
  d16: [6, 3, 8, 9], // Runeiro Ancião,
  d17: [6, 4, 10, 5], // Colosso de Granito,
  d18: [7, 6, 6, 10], // Rei da Montanha,
};

describe("modelo novo de custo (2026-12-19)", () => {
  it("os 90 capangas batem com a planilha (custo/ATK/DEF/VIDA)", () => {
    expect(Object.keys(ESPERADO)).toHaveLength(90);
    for (const [id, [cost, atk, def, hp]] of Object.entries(ESPERADO)) {
      const c = CARDS_BY_ID[id];
      expect([c.cost, c.atk, c.def, c.hp], `${id} ${c.name}`).toEqual([cost, atk, def, hp]);
      expect(c.cost, `${id} custo jogável`).toBeLessThanOrEqual(10); // Tecelão 10 no nerf élfico 2026-12-20
    }
  });

  it("extremos: Usurpadora custo 9 4/0/4; Tecelão custo 10 6/1/2 (nerf élfico 2026-12-20)", () => {
    expect([CARDS_BY_ID.v9.cost, CARDS_BY_ID.v9.atk, CARDS_BY_ID.v9.def, CARDS_BY_ID.v9.hp]).toEqual([9, 4, 0, 4]);
    expect([CARDS_BY_ID.e6.cost, CARDS_BY_ID.e6.atk, CARDS_BY_ID.e6.def, CARDS_BY_ID.e6.hp]).toEqual([10, 6, 1, 2]);
    expect([CARDS_BY_ID.h5.cost, CARDS_BY_ID.h5.atk, CARDS_BY_ID.h5.def, CARDS_BY_ID.h5.hp]).toEqual([4, 4, 5, 6]); // Capitão da Guarda
    expect([CARDS_BY_ID.h3.cost, CARDS_BY_ID.h3.atk, CARDS_BY_ID.h3.def, CARDS_BY_ID.h3.hp]).toEqual([6, 4, 2, 2]); // Arauto de Guerra
    expect([CARDS_BY_ID.h4.cost, CARDS_BY_ID.h4.atk, CARDS_BY_ID.h4.def, CARDS_BY_ID.h4.hp]).toEqual([5, 3, 6, 6]); // Guardião Provocador
    expect(CARDS_BY_ID.h6.cost).toBe(6); // Campeão Justiceiro
  });

  it("cantrips custo 0: +1 elixir e compra só 1 carta", () => {
    for (const id of ["hs1", "ws1", "vs1", "ds1"]) { // es1 custa 1 no nerf élfico 2026-12-20
      const c = CARDS_BY_ID[id];
      expect(c.cost, id).toBe(0);
      expect(c.text, id).toContain("compre 1 carta");
      const st = createGame({ playerRace: "human", aiRace: "elf" });
      st.player.elixir = 0;
      st.player.hand = [{ ...c }];
      expect(playCard(st, "player", 0), id).toBe(true);
      expect(st.player.elixir, id).toBe(1);
      expect(st.player.hand, id).toHaveLength(1);
    }
  });

  it("capangas de compra compram só 1 carta", () => {
    // Arquivista Lunar e Veterano Ancestral: grito compra 1.
    for (const id of ["v16", "w18"]) {
      const st = createGame({ playerRace: "human", aiRace: "elf" });
      st.player.elixir = 99;
      st.player.hand = [{ ...CARDS_BY_ID[id] }];
      expect(playCard(st, "player", 0), id).toBe(true);
      expect(st.player.hand, id).toHaveLength(1);
      expect(CARDS_BY_ID[id].text, id).toContain("compre 1 carta");
    }
    // Batedor de Fronteira: com menos cartas na mão, compra 1.
    const stB = createGame({ playerRace: "human", aiRace: "elf" });
    stB.player.elixir = 99;
    stB.player.hand = [{ ...CARDS_BY_ID.h13 }];
    stB.ai.hand = [{ ...CARDS_BY_ID.e1 }, { ...CARDS_BY_ID.e1 }];
    expect(playCard(stB, "player", 0)).toBe(true);
    expect(stB.player.hand).toHaveLength(1);
    // Mineiro Veterano: com estrutura, compra 1.
    const stM = createGame({ playerRace: "dwarf", aiRace: "human" });
    stM.player.elixir = 99;
    stM.player.hand = [{ ...CARDS_BY_ID.d3 }];
    stM.player.structure = { name: "Torre Rúnica", durability: 3, maxDurability: 3 } as never;
    expect(playCard(stM, "player", 0)).toBe(true);
    expect(stM.player.hand).toHaveLength(1);
    // Caçador do Crepúsculo: à noite, compra 1 (e destrói ATK <= 3 se houver).
    const stC = createGame({ playerRace: "vampire", aiRace: "human" });
    stC.hour = 21;
    stC.player.elixir = 99;
    stC.player.hand = [{ ...CARDS_BY_ID.v15 }];
    stC.ai.board = [];
    expect(playCard(stC, "player", 0)).toBe(true);
    expect(stC.player.hand).toHaveLength(1);
  });
});
