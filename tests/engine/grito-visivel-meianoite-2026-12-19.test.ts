import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { readFileSync } from "node:fs";
import { DecksScreen } from "../../src/screens/DecksScreen";
import { isMidnightHour } from "@engine/clock";

// Ricardo, 2026-12-19: grito/passiva visível antes de clicar; no montador,
// clicar abre a carta ampliada pra ler e decidir; meia-noite volta a
// 00h–06h (dois turnos, antes do dia começar).
describe("Grito visível + meia-noite 00h–06h (2026-12-19)", () => {
  it("montador mostra o texto do grito/passiva na carta, sem clicar", () => {
    const html = renderToString(createElement(DecksScreen)).replace(/<!-- -->/g, "");
    expect(html).toContain("arcane-effect-box");
    // Algum texto de efeito real renderizado no tile.
    expect(html.length).toBeGreaterThan(1000);
  });

  it("clique no montador abre ampliada (não alterna direto) com colocar/tirar", () => {
    const src = readFileSync("src/screens/DecksScreen.tsx", "utf8");
    expect(src).toContain("onClick={() => setInspected(card)}");
    expect(src).not.toContain("onClick={() => toggleCard(card.id)}");
    expect(src).toContain("Colocar no deck");
    expect(src).toContain("Tirar do deck");
  });

  it("carta da mão mostra grito/passiva antes de clicar", () => {
    const src = readFileSync("src/screens/BattleScreen.tsx", "utf8");
    expect(src).toContain("g5c-hand-card-effect");
  });

  it("meia-noite vale 00h e 03h, acaba às 06h", () => {
    expect(isMidnightHour(0)).toBe(true);
    expect(isMidnightHour(3)).toBe(true);
    expect(isMidnightHour(6)).toBe(false);
    expect(isMidnightHour(21)).toBe(false);
  });
});
