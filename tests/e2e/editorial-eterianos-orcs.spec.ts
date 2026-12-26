import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";

const SHOTS_DIR = "/Users/paulovitor/.gemini/antigravity/brain/33b4391f-3a48-401f-8325-c438cb7911fc/p27-eterianos-orcs";
const SAVE_SHOTS = process.env.SAVE_P27_SHOTS === "1";

const OBSOLETE_UI_REGEX =
  /\b(Vampiros|Vampiro|Vampíricos|Lobisomens|Lobisomem|Alcateia|Casa Véspera|Guarda Carmesim|Vigília do Vau|Vau da Lua|Maera|Drácula|Fenris|Luna, a Vigia|Conde Noctis|Morto-Vivo|Senhor das Múmias|Necromante Menor|Lobo em Pele de Cordeiro|Sacrifício Sanguinário|Apressar a Lua|Emboscada Lunar)\b/;

async function capture(page: import("@playwright/test").Page, filename: string) {
  if (!SAVE_SHOTS) return;
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS_DIR, filename), fullPage: false });
}

async function assertNoObsoleteAndImagesOk(page: import("@playwright/test").Page, label: string) {
  const visibleText = await page.locator("body").innerText();
  const match = OBSOLETE_UI_REGEX.exec(visibleText);
  expect(match, `Termo legado encontrado em ${label}: ${match?.[0]}`).toBeNull();

  const brokenImgs = await page.evaluate(() => {
    return Array.from(document.querySelectorAll("img"))
      .filter((img) => {
        const st = window.getComputedStyle(img);
        if (st.display === "none" || st.visibility === "hidden") return false;
        return img.complete && img.naturalWidth === 0;
      })
      .map((img) => img.getAttribute("src"));
  });
  expect(brokenImgs, `Imagens quebradas em ${label}`).toEqual([]);
}

test.describe("P2.7 Migração Narrativa — Eterianos & Orcs na Interface v2", () => {
  test("Home, Heróis, Modos (Fases 3-4) e Combate em 1440x900", async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/v2.html", { waitUntil: "networkidle" });
    await expect(page.locator('[data-home-faction="vampire"]')).toHaveAttribute("aria-label", "Eterianos");
    await expect(page.locator('[data-home-faction="werewolf"]')).toHaveAttribute("aria-label", "Orcs");

    await page.locator('[data-home-faction="vampire"]').click({ force: true });
    await expect(page.locator(".ast-realm-block")).toContainText("Eterianos");
    await expect(page.locator(".ast-realm-block")).toContainText("Santuários do Culto Lunar");
    await assertNoObsoleteAndImagesOk(page, "home-eterianos");
    await capture(page, "01-home-eterianos-1440x900.png");

    await page.locator('[data-home-faction="werewolf"]').click();
    await expect(page.locator(".ast-realm-block")).toContainText("Orcs");
    await expect(page.locator(".ast-realm-block")).toContainText("Terras Livres e Fronteiras");
    await assertNoObsoleteAndImagesOk(page, "home-orcs");
    await capture(page, "02-home-orcs-1440x900.png");

    // Heróis -> Eterianos & Orcs
    await page.goto("/v2.html#/heroes", { waitUntil: "domcontentloaded" });
    await page.locator('[data-faction-select="vampire"]').click();
    await expect(page.locator("h1")).toContainText("Arconte Noctis");
    await expect(page.locator('[data-hero-select="dracula"]')).toContainText("Vesperion, Portador da Brecha");
    await expect(page.locator("body")).toContainText("Ruptura de Essência — 0 de elixir");
    await assertNoObsoleteAndImagesOk(page, "heroes-eterianos");
    await capture(page, "03-heroes-eterianos-1440x900.png");

    await page.locator('[data-faction-select="werewolf"]').click();
    await expect(page.locator("h1")).toContainText("Korgath, Arauto da Noite");
    await expect(page.locator('[data-hero-select="luna"]')).toContainText("Zara, Sentinela do Eclipse");
    await expect(page.locator("body")).toContainText("Apressar a Noite — 1 de elixir");
    await assertNoObsoleteAndImagesOk(page, "heroes-orcs");
    await capture(page, "04-heroes-orcs-1440x900.png");

    // Modos & Tutorial Fases 3 e 4
    await page.goto("/v2.html#/modes", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText("Eterianos — O relógio e a noite");
    await expect(page.locator("body")).toContainText("Orcs — A meia-noite");
    await assertNoObsoleteAndImagesOk(page, "modes-tutorial");
    await capture(page, "05-modes-tutorial-1440x900.png");

    // Iniciar Tutorial Fase 3 (Eterianos)
    await page.evaluate(() => {
      const key = "cronicas-da-arena-progresso-v1";
      const prog = JSON.parse(localStorage.getItem(key) || "{}");
      prog.tut = { ...(prog.tut || {}), p1: 1, p2: 1, p3: 1 };
      localStorage.setItem(key, JSON.stringify(prog));
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Jogar Fase 3" }).click();
    await expect(page.locator('[data-screen="match"]')).toBeVisible();
    if (await page.getByTestId("arena-intro-skip").isVisible()) await page.getByTestId("arena-intro-skip").click();
    await expect(page.locator("body")).toContainText("Arconte Noctis");
    await expect(page.locator('[data-testid="hero-power-btn"]')).toContainText("Ruptura de Essência");
    await expect(page.getByTestId("battle-end-turn")).toContainText("Fase de ataques");
    await assertNoObsoleteAndImagesOk(page, "battle-tutorial-3");
    await capture(page, "10-battle-eterianos-phase3-1440x900.png");

    // Sair da Fase 3 e iniciar Fase 4 (Orcs)
    await page.keyboard.press("Escape");
    await page.locator('[data-testid="pause-abandon"]').click();
    await page.getByRole("button", { name: "Abandonar batalha" }).click();

    await page.goto("/v2.html#/modes", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Jogar Fase 4" }).click();
    await expect(page.locator('[data-screen="match"]')).toBeVisible();
    if (await page.getByTestId("arena-intro-skip").isVisible()) await page.getByTestId("arena-intro-skip").click();
    await expect(page.locator("body")).toContainText("Korgath, Arauto da Noite");
    await expect(page.locator('[data-testid="hero-power-btn"]')).toContainText("Apressar a Noite");
    await expect(page.getByTestId("battle-end-turn")).toContainText("Fase de ataques");
    await assertNoObsoleteAndImagesOk(page, "battle-tutorial-4");
    await capture(page, "11-battle-orcs-phase4-1440x900.png");

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("Coleção (54 cartas + modal), Decks, Gacha e Regras em 1440x900", async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/v2.html#/collection", { waitUntil: "domcontentloaded" });

    await page.locator('[data-collection-faction="vampire"]').click();
    await expect(page.locator("[data-card-id]")).toHaveCount(30);
    await expect(page.locator('[data-card-id="v1"]')).toContainText("Iniciado do Véu");
    await expect(page.locator('[data-card-id="vs9"]')).toContainText("Eclipse do Véu");
    await assertNoObsoleteAndImagesOk(page, "collection-eterianos");
    await capture(page, "06-collection-eterianos-1440x900.png");

    // Inspecionar vs4 no modal
    await page.locator('[data-card-id="vs4"]').click();
    await expect(page.getByRole("dialog")).toContainText("Oferenda da Convergência");
    await expect(page.getByRole("dialog").locator('a[href*="/verbete/civ-eterianos/"]')).toBeVisible();
    await capture(page, "07-card-modal-vs4-1440x900.png");
    await page.keyboard.press("Escape");

    await page.locator('[data-collection-faction="werewolf"]').click();
    await expect(page.locator("[data-card-id]")).toHaveCount(30);
    await expect(page.locator('[data-card-id="w1"]')).toContainText("Jovem da Estacada");
    await expect(page.locator('[data-card-id="w9"]')).toContainText("Orc Alfa");
    await assertNoObsoleteAndImagesOk(page, "collection-orcs");
    await capture(page, "08-collection-orcs-1440x900.png");

    // Decks & Invocações & Regras
    await page.goto("/v2.html#/decks", { waitUntil: "domcontentloaded" });
    await page.locator('[data-deck-faction="vampire"]').click();
    await assertNoObsoleteAndImagesOk(page, "decks-eterianos");

    await page.goto("/v2.html#/gacha", { waitUntil: "domcontentloaded" });
    await assertNoObsoleteAndImagesOk(page, "gacha");

    await page.goto("/v2.html#/rules", { waitUntil: "domcontentloaded" });
    await page.locator('[data-rules-tab="factions"]').click();
    await expect(page.locator("body")).toContainText("Eterianos");
    await expect(page.locator("body")).toContainText("Orcs");
    await assertNoObsoleteAndImagesOk(page, "rules-factions");
    await capture(page, "09-rules-factions-1440x900.png");

    await page.locator('[data-rules-tab="heroes"]').click();
    await expect(page.locator("body")).toContainText("Vesperion, Portador da Brecha");
    await expect(page.locator("body")).toContainText("Zara, Sentinela do Eclipse");
    await assertNoObsoleteAndImagesOk(page, "rules-heroes");

    await page.locator('[data-rules-tab="keywords"]').click();
    await assertNoObsoleteAndImagesOk(page, "rules-keywords");

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("Layout responsivo Mobile 390x844 sem termos legados", async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text());
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/v2.html", { waitUntil: "domcontentloaded" });
    await page.locator('[data-home-faction="werewolf"]').click();
    await expect(page.locator(".ast-realm-block")).toContainText("Orcs");
    await assertNoObsoleteAndImagesOk(page, "mobile-home-orcs");
    await capture(page, "12-mobile-home-orcs-390x844.png");

    await page.goto("/v2.html#/collection", { waitUntil: "domcontentloaded" });
    await page.locator('[data-collection-faction="vampire"]').click();
    await expect(page.locator("[data-card-id]")).toHaveCount(30);
    await assertNoObsoleteAndImagesOk(page, "mobile-collection-eterianos");
    await capture(page, "13-mobile-collection-eterianos-390x844.png");

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
