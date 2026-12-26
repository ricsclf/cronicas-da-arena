import { test, expect } from "@playwright/test";

test.describe("Release Candidate MVP (Entrada principal / React)", () => {
  test("Desktop 1440x900: / abre React, PvP por código, Login/Conta, Progressão persistida, Coleção, Tutorial e Combate", async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text());
    });

    // 1. Entrada principal "/" serve diretamente a aplicação React (zero iframe)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("iframe")).toHaveCount(0);
    await expect(page.locator("h1")).toContainText("The Fall of Asterian");
    await expect(page.locator('[data-home-faction="vampire"]')).toHaveAttribute("aria-label", "Eterianos");
    await expect(page.locator('[data-home-faction="werewolf"]')).toHaveAttribute("aria-label", "Orcs");

    // 2. PvP Online disponível, entrada exige código válido
    await page.goto("/#/modes", { waitUntil: "domcontentloaded" });
    await expect(page.locator('[data-screen="modes"]')).toContainText("Sala de 4 dígitos");
    await page.locator('[data-testid="modes-open-pvp"]').click();
    await expect(page.locator('[data-testid="pvp-restricted-notice"]')).toBeHidden();
    await expect(page.locator('[data-testid="pvp-create-room"]')).toBeEnabled();
    await expect(page.locator('[data-testid="pvp-join-room"]')).toBeDisabled();

    // 3. Conta/Login (perfil -> Conta e Sincronização) & Progressão persistida via Login Diário
    await page.locator('[data-testid="topbar-account"]').click();
    await page.getByRole("button", { name: "Conta e Sincronização" }).click();
    await expect(page.locator('[data-screen="account"] h1')).toContainText("Conta");
    await expect(page.getByLabel("E-mail para entrar")).toBeVisible();

    await page.locator('[data-testid="topbar-daily"]').click();
    await page.locator('[data-testid="claim-newbie-btn"]').click();
    await page.locator('[data-testid="claim-daily-btn"]').click();
    await expect(page.locator('[data-testid="topbar-gold"]')).toContainText("150");

    // Recarregar em "/" confirma persistência de progressão e rota raiz funcional
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator('[data-testid="topbar-gold"]')).toContainText("150");

    // 4. Coleção (5 povos × 30 cartas = 150)
    await page.goto("/#/collection", { waitUntil: "domcontentloaded" });
    for (const faction of ["human", "elf", "vampire", "werewolf", "dwarf"]) {
      await page.locator(`[data-collection-faction="${faction}"]`).click();
      await expect(page.locator("[data-card-id]")).toHaveCount(30);
    }

    // 5. Tutorial Fase 3 (Eterianos) -> Combate -> Passar Turno -> Relógio -> Pausa (Esc) -> Abandono
    await page.goto("/#/modes", { waitUntil: "domcontentloaded" });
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
    await expect(page.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 12:00");

    // Mesmo sem atacantes, confirmar a passagem do turno.
    await page.locator('[data-testid="battle-end-turn"]').click();
    await expect(page.locator('[data-testid="battle-end-turn"]')).toContainText(/passar/i);
    await page.locator('[data-testid="battle-end-turn"]').click();
        await expect(page.locator('[data-testid="battle-clock"]')).not.toContainText("Dia 1 · 12:00", { timeout: 10_000 });
    await expect(page.locator('[data-testid="battle-end-turn"]')).toBeEnabled({ timeout: 10_000 });

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Menu de Pausa" })).toBeVisible();
    await page.locator('[data-testid="pause-abandon"]').click();
    await expect(page.getByRole("dialog", { name: "Abandonar batalha?" })).toBeVisible();
    await page.getByRole("button", { name: "Abandonar batalha" }).click();
    await expect(page.locator('[data-screen="home"]')).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("Mobile 390x844: / abre React sem overflow e executa combate Orcs (Fase 4)", async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text());
    });

    const assertNoOverflow = async () => {
      const dims = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
      }));
      expect(dims.scrollW).toBeLessThanOrEqual(dims.clientW + 2);
    };

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("iframe")).toHaveCount(0);
    await expect(page.locator("h1")).toContainText("The Fall of Asterian");
    await assertNoOverflow();

    await page.goto("/#/modes", { waitUntil: "domcontentloaded" });
    await assertNoOverflow();

    await page.evaluate(() => {
      const key = "cronicas-da-arena-progresso-v1";
      const prog = JSON.parse(localStorage.getItem(key) || "{}");
      prog.tut = { ...(prog.tut || {}), p1: 1, p2: 1, p3: 1 };
      localStorage.setItem(key, JSON.stringify(prog));
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Jogar Fase 4" }).click();
    await expect(page.locator('[data-screen="match"]')).toBeVisible();
    if (await page.getByTestId("arena-intro-skip").isVisible()) await page.getByTestId("arena-intro-skip").click();
    await expect(page.locator("body")).toContainText("Korgath, Arauto da Noite");
    await expect(page.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 18:00");
    await assertNoOverflow();

    // Mesmo sem atacantes, confirmar a passagem do turno.
    await page.locator('[data-testid="battle-end-turn"]').click();
    await expect(page.locator('[data-testid="battle-end-turn"]')).toContainText(/passar/i);
    await page.locator('[data-testid="battle-end-turn"]').click();
        await expect(page.locator('[data-testid="battle-end-turn"]')).toBeEnabled({ timeout: 10_000 });
    await assertNoOverflow();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
