import { test, expect } from "@playwright/test";

test("Eclipse libera a primeira tela mesmo se o vídeo falhar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const failedVideo = page.waitForEvent("requestfailed", request => request.url().endsWith("/eclipse-celestial.mp4"));
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/assets/eclipse-celestial.mp4", route => route.abort());
  await page.route("**/assets/v2-*.js", async route => {
    await gate;
    await route.continue();
  });
  await page.goto("/v2.html#/missions", { waitUntil: "commit" });
  try {
    await expect(page.locator("#eclipse progress")).toHaveAttribute("value", "1");
    await failedVideo;
  } finally {
    release();
  }
  await expect(page.getByRole("heading", { name: "Mapa de Missões" })).toBeVisible();
  await expect(page.locator("#eclipse")).toHaveCount(0);
});
