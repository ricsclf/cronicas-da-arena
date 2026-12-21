import { test, expect } from "@playwright/test";

const PROG_KEY = "cronicas-da-arena-progresso-v1";

test.describe("Missões, mapa e Login Diário em destaque (#66, #67, #74)", () => {
  test("home mostra resumo e o mapa abre com pinos, progresso, recompensa e o que falta", async ({ page }) => {
    await page.goto("/v2.html#/home");

    const daily = page.getByTestId("topbar-daily");
    await expect(daily).toHaveClass(/is-claimable/);
    await expect(daily).toHaveAttribute("data-claimable", "true");
    await expect(daily).toContainText("Resgatar");

    const summary = page.getByTestId("home-missions-summary");
    await expect(summary).toBeVisible();
    await expect(summary).toContainText("Diárias");
    await expect(summary).toContainText("0/4");

    await summary.click();
    await expect(page.getByRole("heading", { name: "Mapa de Missões" })).toBeVisible();
    await expect(page.locator(".g5c-map-pin")).toHaveCount(5);
    await expect(page.getByTestId("mission-place-detail")).toHaveAttribute("data-place", "verdemora");

    await page.getByTestId("mission-map-place-velaria").click();
    await expect(page.getByTestId("mission-place-detail")).toHaveAttribute("data-place", "velaria");
    const dailyWin = page.locator('[data-mission-key="daily:win"]');
    await expect(dailyWin).toContainText("Falta 1 vitória");
    await expect(dailyWin).toContainText("+50 XP do passe");
    await expect(page.locator('[data-mission-key="story:2"]')).toContainText("Conclua a Fase 1 primeiro");

    await page.getByTestId("mission-map-place-santuarios").click();
    await expect(page.locator('[data-mission-key="daily:power"]')).toBeVisible();
    await expect(page.locator('[data-mission-key="weekly:power"]')).toBeVisible();
    await expect(page.locator('[data-mission-key="story:3"]')).toBeVisible();
  });

  test("o destaque do Login Diário some quando não há mais recompensa para resgatar", async ({ page }) => {
    await page.goto("/v2.html#/home");
    const daily = page.getByTestId("topbar-daily");
    await expect(daily).toHaveClass(/is-claimable/);

    await daily.click();
    await page.getByTestId("claim-daily-btn").click();
    // O novato ainda tem recompensa no mesmo dia, então continua destacado.
    await expect(daily).toHaveClass(/is-claimable/);

    await page.getByTestId("claim-newbie-btn").click();
    await expect(daily).not.toHaveClass(/is-claimable/);
    await expect(daily).toHaveAttribute("data-claimable", "false");
    await expect(daily).not.toContainText("Resgatar");
  });

  test("progresso salvo marca a missão como concluída e libera a próxima fase da história", async ({ page }) => {
    await page.goto("/v2.html#/home");
    await page.getByTestId("topbar-daily").click();
    await page.getByTestId("claim-daily-btn").click();

    const raw = await page.evaluate((key) => localStorage.getItem(key), PROG_KEY);
    expect(raw).toBeTruthy();
    const prog = JSON.parse(raw as string);
    prog.daily.counts = { win: 1, play: 2, power: 1, minions: 9 };
    prog.tut = { p1: 1, p2: 1 };
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [PROG_KEY, JSON.stringify(prog)],
    );

    await page.goto("/v2.html#/missions");
    await page.reload();
    await expect(page.getByRole("heading", { name: "Mapa de Missões" })).toBeVisible();

    await page.getByTestId("mission-map-place-velaria").click();
    const dailyWin = page.locator('[data-mission-key="daily:win"]');
    await expect(dailyWin).toHaveAttribute("data-done", "true");
    await expect(dailyWin).toContainText("Concluída");
    await expect(dailyWin).toContainText("1/1");

    await page.getByTestId("mission-map-place-verdemora").click();
    await expect(page.locator('[data-mission-key="daily:play"]')).toContainText("Falta 1 partida");

    await page.getByTestId("mission-map-place-santuarios").click();
    await expect(page.getByTestId("mission-story-3")).toBeEnabled();
    await expect(page.locator('[data-mission-key="story:3"]')).toContainText("Jogue a Fase 3 para concluir");
  });
});
