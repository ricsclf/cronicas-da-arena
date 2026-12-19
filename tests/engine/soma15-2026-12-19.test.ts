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
    expect(body("w6")).toEqual([9, 10, 7, 7]); // Bruto do Clã (modelo novo 2026-12-19)
    expect(body("w11")).toEqual([7, 6, 6, 6]); // Convocadora do Clã (modelo novo)
    expect(body("v18")).toEqual([7, 10, 6, 6]); // Cavaleiro do Véu (modelo novo)
    expect(body("d10")).toEqual([6, 8, 12, 6]); // Engenheiro de Campo (modelo novo)
    expect(body("d18")).toEqual([7, 6, 10, 10]); // Rei da Montanha (modelo novo)
  });
});
