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
    expect(body("w6")).toEqual([9, 10, 4, 7]); // Bruto do Clã (pacote 2026-12-20)
    expect(body("w11")).toEqual([7, 4, 2, 6]); // Convocadora do Clã (pacote 2026-12-20)
    expect(body("v18")).toEqual([7, 12, 4, 7]); // Cavaleiro do Véu (pacote 2026-12-20)
    expect(body("d10")).toEqual([6, 7, 8, 6]); // Engenheiro de Campo (pacote 2026-12-20)
    expect(body("d18")).toEqual([7, 6, 6, 10]); // Rei da Montanha (pacote 2026-12-20)
  });
});
