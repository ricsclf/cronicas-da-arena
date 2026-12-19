import { describe, expect, it } from "vitest";
import { CARDS_BY_ID, HEROES_BY_ID } from "../../src/factions";
import { createEditorialService } from "../../src/editorial/service";

// Pacote textos/valores (2026-12-16): a explicação de que a DEF absorve o
// dano antes da Vida fica só no tutorial e nas regras (palavra-chave
// "DEF (escudo)"), nunca na descrição de uma carta ou herói.
const DEF_EXPLANATION =
  /DEF-escudo|consom\w*[^.]*antes da Vida|bloqueia dano antes da Vida|absorve o dano antes da Vida/i;

describe("Textos e valores das cartas (2026-12-16)", () => {
  it("nenhuma descrição exibida de carta/herói explica a DEF antes da Vida", () => {
    for (const version of ["canon-v2", "legacy-v1"] as const) {
      const svc = createEditorialService({ storage: null, initialVersion: version });
      for (const card of svc.getAllCards()) {
        const blob = `${card.text} ${card.detail ?? ""}`;
        expect(blob, `${version} ${card.id} ${card.name}`).not.toMatch(DEF_EXPLANATION);
      }
      for (const heroId of Object.keys(HEROES_BY_ID)) {
        const hero = svc.getHeroPresentationDef(heroId);
        const blob = `${hero?.passive ?? ""} ${hero?.powerText ?? ""}`;
        expect(blob, `${version} herói ${heroId}`).not.toMatch(DEF_EXPLANATION);
      }
    }
    // A explicação continua existindo nas regras.
    const svc = createEditorialService({ storage: null, initialVersion: "canon-v2" });
    expect(svc.getKeywords()["DEF (escudo)"]).toMatch(/antes da Vida/);
  });

  it("Dissipação Astral (vs3) mostra o número do escudo: 6", () => {
    for (const version of ["canon-v2", "legacy-v1"] as const) {
      const svc = createEditorialService({ storage: null, initialVersion: version });
      const card = svc.getCardPresentation("vs3");
      expect(card?.text).toContain("6");
      expect(card?.detail ?? "").toContain("6");
    }
  });

  it("Lâmina Relâmpago (h7) é 12 ATK / 2 DEF / 3 Vida (planilha, modelo novo 2026-12-19)", () => {
    const lamina = CARDS_BY_ID.h7;
    expect(lamina.name).toBe("Lâmina Relâmpago");
    expect([lamina.atk, lamina.def, lamina.hp]).toEqual([12, 2, 3]);
  });

  it("Repartidor de Essência (v4) diz exatamente o que acontece, em uma frase", () => {
    const svc = createEditorialService({ storage: null, initialVersion: "canon-v2" });
    const card = svc.getCardPresentation("v4");
    expect(card?.detail).toBe(
      "Sacrifique seu aliado mais fraco: o ATK dele vai para um aliado sorteado e a DEF para outro sorteado."
    );
  });
});
