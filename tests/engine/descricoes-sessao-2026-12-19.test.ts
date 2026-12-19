import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createEditorialService } from "../../src/editorial/service";

// Ricardo, 2026-12-19: descrições diretas e concisas — só o que a carta faz,
// sem dizer o que ela não faz nem o óbvio (ex.: Mineiro Veterano, Chuva de
// Pedras). E a conta fica salva: atualizar a página não pede login de novo.
const NEGATIVE =
  /não faz nada|não compra nada|não cura nada|não é afetado|não perde ATK|não são sacrificados|revida normalmente|capanga comum|sem texto adicional|nada acontece/i;

describe("Descrições diretas + sessão salva (2026-12-19)", () => {
  it("todas as 150 cartas: uma frase direta, sem negativo/óbvio, detalhe = descrição", () => {
    for (const version of ["canon-v2", "legacy-v1"] as const) {
      const svc = createEditorialService({ storage: null, initialVersion: version });
      const cards = svc.getAllCards();
      expect(cards).toHaveLength(150);
      for (const card of cards) {
        const blob = `${card.text} ${card.detail ?? ""}`;
        expect(blob, `${version} ${card.id} ${card.name}`).not.toMatch(NEGATIVE);
        expect(card.text.length, `${version} ${card.id}`).toBeLessThanOrEqual(120);
        if (card.text && card.id !== "v4" && card.id !== "w5") {
          expect(card.detail, `${version} ${card.id} ${card.name}`).toBe(card.text);
        }
      }
    }
  });

  it("exemplos do Ricardo dizem o que a carta faz", () => {
    const svc = createEditorialService({ storage: null, initialVersion: "canon-v2" });
    expect(svc.getCardPresentation("d3")?.detail).toBe(
      "Grito de Guerra: com uma estrutura em campo, compre 1 carta."
    );
    expect(svc.getCardPresentation("ds4")?.detail).toBe(
      "Cause 2 de dano a todos os capangas inimigos."
    );
    // Golpe Brutal conferido no motor: 3 de dano, 5 à meia-noite.
    expect(svc.getCardPresentation("ws8")?.text).toContain("3 de dano");
    expect(svc.getCardPresentation("ws8")?.text).toContain("5 de dano");
  });

  it("sessão restaura na abertura em qualquer tela, com persistência local", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    expect(app).toContain("void firebaseService.connectSession();");
    expect(app).not.toContain('nav.screen === "account" || nav.screen === "pvp"');
    const fb = readFileSync("src/services/firebase.ts", "utf8");
    expect(fb).toContain("setPersistence(authInstance, authMod.browserLocalPersistence)");
    const account = readFileSync("src/screens/AccountScreen.tsx", "utf8");
    expect(account).toContain("Restaurando sessão...");
  });
});
