import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SHOT_DIR = process.env.CI
  ? path.join(process.cwd(), "test-results", "canon-arcane-preview")
  : "/Users/paulovitor/.gemini/antigravity/brain/33b4391f-3a48-401f-8325-c438cb7911fc/canon-arcane-preview";

test.describe("Alinhamento Canônico, Links do Codex e Protótipos Arcanos (5 camadas)", () => {
  test("Códice, Cronologia e Protótipos 5 Povos (camadas alternáveis) em Desktop", async ({ page }) => {
    fs.mkdirSync(SHOT_DIR, { recursive: true });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await page.click('[data-nav="rules"]', { force: true });
    await page.waitForSelector('[data-screen="rules"]');

    // Aba 5 Povos -> Reino de Solária + link Codex
    await page.click('[data-rules-tab="factions"]');
    await expect(page.locator('[data-screen="rules"]')).toContainText("Reino de Solária (capital Velária)");
    await expect(page.locator('[data-screen="rules"]')).toContainText("escolhas morais individuais");
    const factionHref = await page
      .locator('[data-screen="rules"] a[href*="/verbete/civ-velaria-coroa-humana/"]')
      .first()
      .getAttribute("href");
    expect(factionHref).toBe("https://hellopaulovitor-arch.github.io/cinco-coroas-archive/verbete/civ-velaria-coroa-humana/");

    // Aba 10 Heróis -> Thorgar, Guardião das Runas
    await page.click('[data-rules-tab="heroes"]');
    await expect(page.locator('[data-screen="rules"]')).toContainText("Thorgar, Guardião das Runas");
    const thorgarHref = await page
      .locator('[data-screen="rules"] a[href*="/verbete/char-thorgar/"]')
      .first()
      .getAttribute("href");
    expect(thorgarHref).toBe("https://hellopaulovitor-arch.github.io/cinco-coroas-archive/verbete/char-thorgar/");

    // Aba Cronologia & Tradições -> Asterian, Revolução Etérica, Culto aos Astros
    await page.click('[data-rules-tab="lore"]');
    await expect(page.locator('[data-screen="rules"]')).toContainText("Império de Asterian");
    await expect(page.locator('[data-screen="rules"]')).toContainText("Revolução Etérica");
    await expect(page.locator('[data-screen="rules"]')).toContainText("Culto aos Astros");
    await page.screenshot({ path: path.join(SHOT_DIR, "01-rules-codex-lore-1440x900.png") });

    // Aba Protótipos · 5 Povos -> 5 cartas renderizadas em 5 camadas independentes
    await page.click('[data-rules-tab="prototypes"]');
    for (const cid of ["h14", "e7", "d6", "v8", "w2"]) {
      const cardEl = page.locator(`[data-prototype-card="${cid}"] [data-card-component="ArcaneCard"]`);
      await expect(cardEl).toBeVisible();
      await expect(cardEl.locator('[data-layer="illustration"]')).toBeVisible();
      await expect(cardEl.locator('[data-layer="frame"]')).toBeVisible();
      await expect(cardEl.locator('[data-layer="cost"]')).toBeVisible();
      await expect(cardEl.locator('[data-layer="metadata"]')).toBeVisible();
      await expect(cardEl.locator('[data-layer="attributes"]')).toBeVisible();
    }
    await page.screenshot({ path: path.join(SHOT_DIR, "02-prototypes-5-povos-1440x900.png") });

    // Toggle da camada de moldura deve ocultar somente a moldura sem quebrar ilustração/metadados
    await page.click('[data-layer-toggle="frame"]');
    await expect(page.locator('[data-prototype-card="h14"] [data-layer="frame"]')).toHaveCount(0);
    await expect(page.locator('[data-prototype-card="h14"] [data-layer="metadata"]')).toBeVisible();
    await page.click('[data-layer-toggle="frame"]');

    expect(errors).toEqual([]);
  });

  test("Coleção (modal ArcaneCard + Taxonomia + Codex) e Protótipos em Mobile 390x844", async ({ page }) => {
    fs.mkdirSync(SHOT_DIR, { recursive: true });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    // Coleção com ArcaneCard em miniatura e modal inspect com Link Codex
    await page.click('[data-nav="collection"]', { force: true });
    await page.waitForSelector('[data-screen="collection"]');
    await page.click('[data-collection-faction="elf"]');
    await page.click('[data-card-id="e7"]');
    const modal = page.locator('[role="dialog"]');
    await expect(modal).toBeVisible();
    await expect(modal.locator('[data-card-component="ArcaneCard"]')).toBeVisible();
    await expect(modal).toContainText("Taxonomia:");
    await expect(modal.locator('a[href*="/verbete/civ-verdemora-elfos/"]')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "03-collection-inspect-arcane-1440x900.png") });

    // Mobile 390x844
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/#/rules", { waitUntil: "domcontentloaded" });
    await page.waitForSelector('[data-screen="rules"]');
    await page.click('[data-rules-tab="prototypes"]');
    await expect(page.locator('[data-prototype-card="v8"]')).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);
    await page.screenshot({ path: path.join(SHOT_DIR, "04-mobile-prototypes-390x844.png") });

    expect(errors).toEqual([]);
  });
});
