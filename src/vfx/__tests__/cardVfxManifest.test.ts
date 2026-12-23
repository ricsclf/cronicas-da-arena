import { describe, expect, it } from "vitest";
import { ALL_CARDS } from "@factions/index";
import { CARD_VFX_BY_ID, VFX_PALETTES, getCardVfx } from "../cardVfxManifest";

describe("cardVfxManifest (cobertura 150/150)", () => {
  it("cobre 100% das cartas do catálogo com ataque e efeito especial", () => {
    expect(ALL_CARDS.length).toBeGreaterThanOrEqual(150);
    const missing = ALL_CARDS.filter((c) => !CARD_VFX_BY_ID[c.id]).map((c) => c.id);
    expect(missing).toEqual([]);
  });

  it("usa apenas paletas canônicas definidas em VFX_PALETTES", () => {
    for (const spec of Object.values(CARD_VFX_BY_ID)) {
      expect(VFX_PALETTES[spec.attack.palette], `${spec.cardId}.attack.palette`).toBeDefined();
      expect(VFX_PALETTES[spec.special.palette], `${spec.cardId}.special.palette`).toBeDefined();
      expect(spec.attack.intensity).toBeGreaterThanOrEqual(1);
      expect(spec.attack.intensity).toBeLessThanOrEqual(3);
      expect(spec.special.intensity).toBeGreaterThanOrEqual(1);
      expect(spec.special.intensity).toBeLessThanOrEqual(3);
    }
  });

  it("não deixa cartas órfãs no manifesto fora de ALL_CARDS", () => {
    const validIds = new Set(ALL_CARDS.map((c) => c.id));
    const orphans = Object.keys(CARD_VFX_BY_ID).filter((id) => !validIds.has(id));
    expect(orphans).toEqual([]);
  });

  it("faz fallback seguro para IDs desconhecidos", () => {
    const fb = getCardVfx("desconhecida", "dwarf");
    expect(fb.attack.palette).toBe("ferro-bronze");
  });
});
