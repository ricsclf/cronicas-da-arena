import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect } from "@playwright/test";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");

const VIEWPORTS = [
  { name: "desktop-1920", width: 1920, height: 1080 },
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "laptop-1366", width: 1366, height: 768 },
  { name: "mobile-390", width: 390, height: 844 },
];

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
};

function startLegacyServer() {
  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || "/").split("?")[0];
    const relPath = cleanUrl === "/" ? "index.html" : decodeURIComponent(cleanUrl.replace(/^\//, ""));
    const filePath = path.join(ROOT, relPath);
    if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise<{ server: http.Server; baseUrl: string }>((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test.describe("Baseline Legado (index.html + lobby iframe)", () => {
  let server: http.Server;
  let legacyUrl = "";

  test.beforeAll(async () => {
    const started = await startLegacyServer();
    server = started.server;
    legacyUrl = started.baseUrl;
  });

  test.afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  for (const vp of VIEWPORTS) {
    test(`carrega legado sem erros em ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${legacyUrl}/index.html`, { waitUntil: "domcontentloaded" });

      const iframe = page.locator("#cinematicLobby");
      await expect(iframe).toBeAttached({ timeout: 15_000 });

      const frame = page.frameLocator("#cinematicLobby");
      await expect(frame.locator("[data-go='modes']")).toBeVisible({ timeout: 15_000 });

      const overflow = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollW).toBeLessThanOrEqual(overflow.clientW + 2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe("Nova Arquitetura v2 (Vite + React + Assets extraídos)", () => {
  for (const vp of VIEWPORTS) {
    test(`renderiza v2.html limpo em ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/v2.html", { waitUntil: "networkidle" });

      await expect(page.getByRole("heading", { level: 1 })).toContainText("Guerra das Cinco Coroas");

      // Alternar horários da arena (06h -> 00h -> 12h) sem falha de imagem
      await page.locator('[data-hour-btn="00h"]').click();
      await expect(page.locator("section[aria-label='Ciclo de Horários da Arena'] strong")).toContainText("00h");
      await page.locator('[data-hour-btn="12h"]').click();
      await expect(page.locator("section[aria-label='Ciclo de Horários da Arena'] strong")).toContainText("12h");

      // Validar todas as 5 facções, seus 2 heróis e imagens sem erro de carregamento
      for (const faction of ["human", "elf", "vampire", "werewolf", "dwarf"]) {
        await page.locator(`[data-faction-tab="${faction}"]`).click();
        await expect(page.locator("[data-hero-card]")).toHaveCount(2);
        await expect(page.locator("[data-card-id]")).toHaveCount(27);
      }

      const brokenImgs = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll("img"));
        return imgs
          .filter((img) => {
            img.scrollIntoView();
            return img.complete && img.naturalWidth === 0;
          })
          .map((img) => img.getAttribute("src"));
      });
      expect(brokenImgs).toEqual([]);

      const overflow = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollW).toBeLessThanOrEqual(overflow.clientW + 2);
      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
    });
  }
});
