import { describe, expect, it } from "vitest";
import { CARDS_BY_ID } from "../../src/factions/index";

// Ricardo, 2026-12-19: perfis de atributos das raças somam 15, valores 4/5/6.
// Humanos 5/5/5; Elfos 6/4/5; Orcs 6/5/4; Eterianos 4/5/6; Anões 5/6/4.
describe("perfis soma 15 (2026-12-19)", () => {
  it("corpos rebalanceados das raças ajustadas", () => {
    const body = (id: string) => {
      const c = CARDS_BY_ID[id];
      return [c.cost, c.atk, c.def, c.hp];
    };
    expect(body("w6")).toEqual([5, 7, 5, 5]); // Bruto do Clã
    expect(body("w11")).toEqual([6, 5, 5, 6]); // Convocadora do Clã
    expect(body("v18")).toEqual([6, 8, 6, 5]); // Cavaleiro do Véu
    expect(body("d10")).toEqual([4, 4, 11, 5]); // Engenheiro de Campo
    expect(body("d18")).toEqual([8, 6, 7, 10]); // Rei da Montanha
  });
});
