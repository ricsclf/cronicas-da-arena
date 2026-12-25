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

test.describe("Nova Arquitetura v2 (React Nativa sem Iframe + P1.2 Audio + P1.3 UI)", () => {
  for (const vp of VIEWPORTS) {
    test(`renderiza e navega v2.html limpo em ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });

      const checkNoOverflow = async () => {
        const overflow = await page.evaluate(() => ({
          scrollW: document.documentElement.scrollWidth,
          clientW: document.documentElement.clientWidth,
        }));
        expect(overflow.scrollW).toBeLessThanOrEqual(overflow.clientW + 2);
      };

      const checkVisibleImagesLoaded = async () => {
        const broken = await page.evaluate(() => {
          const imgs = Array.from(document.querySelectorAll("img"));
          return imgs
            .filter((img) => {
              const style = window.getComputedStyle(img);
              if (style.display === "none" || style.visibility === "hidden") return false;
              img.scrollIntoView({ block: "nearest" });
              return img.complete && img.naturalWidth === 0;
            })
            .map((img) => img.getAttribute("src"));
        });
        expect(broken).toEqual([]);
      };

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/v2.html", { waitUntil: "networkidle" });

      // Zero iframe em v2.html
      await expect(page.locator("iframe")).toHaveCount(0);
      await expect(page.locator("h1")).toContainText("The Fall of Asterian");
      await checkNoOverflow();
      await checkVisibleImagesLoaded();

      // Alternar cenários na Home
      await page.locator('[data-home-faction="elf"]').click();
      await page.locator('[data-home-faction="human"]').click();

      // Coleção: 5 povos × 30 cartas
      await page.locator('[data-nav="collection"]').click();
      await expect(page.locator("h1")).toContainText("Coleção");
      for (const faction of ["human", "elf", "vampire", "werewolf", "dwarf"]) {
        await page.locator(`[data-collection-faction="${faction}"]`).click();
        await expect(page.locator("[data-card-id]")).toHaveCount(30);
      }
      await checkVisibleImagesLoaded();
      await checkNoOverflow();

      // Voltar -> Decks
      await page.locator('[data-testid="topbar-back"]').click();
      await page.locator('[data-nav="decks"]').click();
      await expect(page.locator("h1")).toContainText("Montador de Decks");

      // Invocações
      await page.goto("/v2.html#/gacha", { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1")).toContainText("Invocações");

      // Passe de Batalha
      await page.goto("/v2.html#/pass", { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1")).toContainText("Passe de Batalha");

      // Login Diário
      await page.locator('[data-testid="topbar-daily"]').click();
      await expect(page.locator("h1")).toContainText("Login Diário");

      // Conta (Perfil -> Conta e Sincronização)
      await page.locator('[data-testid="topbar-account"]').click();
      await page.getByRole("button", { name: "Conta e Sincronização" }).click();
      await expect(page.locator("h1")).toContainText("Conta");

      // PvP
      await page.goto("/v2.html#/pvp", { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1")).toContainText("PvP Online");

      // Regras
      await page.goto("/v2.html#/rules", { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1")).toContainText("Regras, Povos e Heróis");

      // Configurações: testar slider e Restaurar padrões (Música 25%)
      await page.goto("/v2.html#/settings", { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1")).toContainText("Configurações");
      await page.locator('[data-audio-slider="music"]').fill("65");
      await expect(page.locator('[data-audio-output="music"]')).toHaveText("65%");
      await page.locator('[data-testid="settings-reset-defaults"]').click();
      await expect(page.locator('[data-audio-output="music"]')).toHaveText("25%");
      await checkNoOverflow();

      // Modos -> Heróis -> Iniciar Partida -> Horários WebP -> Pausa Esc -> Abandono -> Home
      await page.goto("/v2.html#/heroes", { waitUntil: "domcontentloaded" });
      for (const faction of ["human", "elf", "vampire", "werewolf", "dwarf"]) {
        await page.locator(`[data-faction-select="${faction}"]`).click();
      }
      await page.goto("/v2.html#/modes", { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1")).toContainText("Modos de Jogo");
      await page.locator('[data-testid="modes-start-ai"]').click();

      await expect(page.locator('[data-screen="match"]')).toBeVisible();
      await expect(page.locator("[data-arena-vfx]")).toBeAttached();
      await expect(page.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 06:00");
      await expect(page.locator('[data-testid="hero-select-modal"]')).toBeVisible();
      await page.locator('[data-testid="hero-select-confirm"]').click();
      await expect(page.locator('[data-testid="mulligan-modal"]')).toBeVisible();
      await expect(page.locator('[data-testid^="mulligan-card-"]')).toHaveCount(3);
      await expect(page.locator('[data-testid="enemy-hand-backs"]')).toContainText("5");
      await page.locator('[data-testid="mulligan-confirm"]').click();
      await expect(page.locator('[data-testid="mulligan-modal"]')).toBeHidden();
      await expect(page.locator('[data-hand-card]')).toHaveCount(4);
      await checkVisibleImagesLoaded();
      await checkNoOverflow();

      // Jogar uma carta jogável da mão se houver elixir disponível no turno 1
      const playableCount = await page.locator('[data-hand-card][data-playable="true"]').count();
      if (playableCount > 0) {
        const logBeforeText = await page.locator('[data-testid="battle-log-toggle"]').innerText();
        const logBefore = Number(logBeforeText.match(/\d+/)?.[0] ?? 0);
        // Clique esquerdo numa carta jogável joga direto; ?/nome/clique-direito abrem o preview.
        await page.locator('[data-hand-card][data-playable="true"]').first().click();
        await expect
          .poll(async () => {
            const txt = await page.locator('[data-testid="battle-log-toggle"]').innerText();
            return Number(txt.match(/\d+/)?.[0] ?? 0);
          })
          .toBeGreaterThan(logBefore);
      }

      // Passar Turno -> IA responde -> Relógio avança (06:00 -> 09:00+ se IA usar poder/feitiço de relógio)
      // Mesmo sem atacantes, confirmar a passagem do turno.
      await page.locator('[data-testid="battle-end-turn"]').click();
      await expect(page.locator('[data-testid="battle-end-turn"]')).toContainText(/passar/i);
      await page.locator('[data-testid="battle-end-turn"]').click();
            await expect(page.locator('[data-testid="battle-clock"]')).not.toContainText("Dia 1 · 06:00", { timeout: 10_000 });
      await expect(page.locator('[data-testid="battle-end-turn"]')).toBeEnabled({ timeout: 10_000 });
      await checkVisibleImagesLoaded();
      await checkNoOverflow();

      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Menu de Pausa" })).toBeVisible();
      await page.locator('[data-testid="pause-abandon"]').click();
      await expect(page.getByRole("dialog", { name: "Abandonar batalha?" })).toBeVisible();
      await page.getByRole("button", { name: "Abandonar batalha" }).click();

      await expect(page.locator('[data-screen="home"]')).toBeVisible();
      await expect(page.locator("iframe")).toHaveCount(0);
      await checkNoOverflow();
      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
    });
  }
});
