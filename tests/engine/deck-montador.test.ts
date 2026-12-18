import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { DecksScreen } from "../../src/screens/DecksScreen";

describe("Montador de deck — pool completo da raça", () => {
  it("mostra capangas e feitiços disponíveis sem cartas travadas", () => {
    const html = renderToString(createElement(DecksScreen));
    expect(html).toContain("disponíveis");
    expect(html).toContain("Todas as cartas da raça estão disponíveis");
    expect(html).not.toContain("is-locked");
    expect((html.match(/g5c-card-tile/g) || []).length).toBeGreaterThanOrEqual(27);
  });
});
