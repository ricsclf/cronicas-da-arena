import { test, expect } from "@playwright/test";

test.describe("Mobile compacto — TopBar e menu da Home", () => {
  test("TopBar cabe em uma linha e o menu vira grade compacta no celular", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/v2.html#/home", { waitUntil: "networkidle" });

    const topbar = page.locator(".g5c-topbar");
    const topbarBox = await topbar.boundingBox();
    expect(topbarBox).not.toBeNull();
    expect(topbarBox!.height).toBeLessThanOrEqual(60);

    const topRows = await topbar.locator("button, .g5c-resource-pill").evaluateAll((els) =>
      els
        .filter((el) => (el as HTMLElement).offsetParent !== null)
        .map((el) => Math.round(el.getBoundingClientRect().top)),
    );
    expect(new Set(topRows).size).toBe(1);

    // Textos viram ícones, mas cada ação mantém nome acessível.
    await expect(page.getByTestId("topbar-daily")).toHaveAttribute("aria-label", /Login Diário/);
    await expect(page.getByTestId("topbar-missions")).toHaveAttribute("aria-label", "Abrir mapa de missões");
    await expect(page.getByTestId("topbar-account")).toHaveAttribute("aria-label", /Conta:/);
    await expect(page.getByTestId("topbar-mute")).toHaveAttribute("aria-label", /áudio/);
    await expect(page.getByTestId("topbar-daily")).toContainText("Resgatar");

    const menuButtons = page.locator(".imperial-menu nav button");
    await expect(menuButtons).toHaveCount(8);
    const boxes = await menuButtons.evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      }),
    );
    // Jogar é largo; os demais se dividem em duas colunas; Regras fecha a grade.
    expect(boxes[0].w).toBeGreaterThan(boxes[1].w * 1.5);
    expect(boxes[1].y).toBe(boxes[2].y);
    expect(boxes[2].x).toBeGreaterThan(boxes[1].x);
    expect(boxes[6].y).toBe(boxes[5].y);
    expect(boxes[7].w).toBeGreaterThan(boxes[6].w * 1.5);
    // Altura total do menu bem menor que a versão antiga (~8 linhas de 54px).
    const menuBox = await page.locator(".imperial-menu nav").boundingBox();
    expect(menuBox!.height).toBeLessThan(300);
    // Nada de rolagem horizontal.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test("telas internas também ficam com TopBar de uma linha; botões continuam navegando", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/v2.html#/modes", { waitUntil: "networkidle" });

    const topbar = page.locator(".g5c-topbar");
    const topbarBox = await topbar.boundingBox();
    expect(topbarBox).not.toBeNull();
    expect(topbarBox!.height).toBeLessThanOrEqual(60);
    await expect(page.getByTestId("topbar-back")).toHaveAttribute("aria-label", "Voltar");

    const topRows = await topbar.locator("button, .g5c-resource-pill").evaluateAll((els) =>
      els
        .filter((el) => (el as HTMLElement).offsetParent !== null)
        .map((el) => Math.round(el.getBoundingClientRect().top)),
    );
    expect(new Set(topRows).size).toBe(1);

    await page.getByTestId("topbar-missions").click();
    await expect(page.getByRole("heading", { name: "Mapa de Missões" })).toBeVisible();
    await page.getByTestId("topbar-back").click();
    await expect(page.getByRole("heading", { name: "Modos de Jogo" })).toBeVisible();
  });

  test("desktop preserva os rótulos e o menu em coluna única", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/v2.html#/home", { waitUntil: "networkidle" });
    await expect(page.getByTestId("topbar-daily")).toContainText("Login Diário");
    await expect(page.getByTestId("topbar-missions")).toContainText("Missões");
    await expect(page.locator(".g5c-topbar-label").first()).toBeVisible();

    const boxes = await page.locator(".imperial-menu nav button").evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y) };
      }),
    );
    // No desktop cada link continua em sua própria linha.
    for (let i = 1; i < boxes.length; i++) expect(boxes[i].y).toBeGreaterThan(boxes[i - 1].y);
  });
});
