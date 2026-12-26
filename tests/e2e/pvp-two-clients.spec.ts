import http from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test } from "@playwright/test";

type RoomRecord = {
  v?: number;
  createdAt?: number;
  status?: string;
  hostRace?: string;
  hostHero?: string;
  hostDeck?: string[];
  guestRace?: string;
  guestHero?: string;
  guestDeck?: string[];
  presence?: { host?: boolean; guest?: boolean };
  state?: {
    v: number;
    awaitingStart: "host" | "guest" | null;
    over: boolean;
    day: number;
    hour: number;
    turnCount: number;
    host: { hand: unknown[]; deck: unknown[]; hp: number };
    guest: { hand: unknown[]; deck: unknown[]; hp: number };
  };
  [key: string]: unknown;
};

const ALLOWED_STATUS = new Set(["waiting", "playing", "finished"]);

function isRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === "object" && !Array.isArray(val);
}

function cloneJson<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function setNestedPath(target: Record<string, unknown>, pathKey: string, value: unknown): void {
  const parts = pathKey.split("/").filter(Boolean);
  if (parts.length === 0) return;
  let cursor: Record<string, unknown> = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const seg = parts[i];
    if (!isRecord(cursor[seg])) {
      cursor[seg] = {};
    }
    cursor = cursor[seg] as Record<string, unknown>;
  }
  cursor[parts[parts.length - 1]] = value;
}

function validateRoomRootRules(room: Record<string, unknown>): string | null {
  if (typeof room.createdAt !== "number" || typeof room.hostRace !== "string") {
    return "Permission denied: room root requires createdAt (number) and hostRace (string)";
  }
  if (room.status !== undefined && (typeof room.status !== "string" || !ALLOWED_STATUS.has(room.status))) {
    return "Permission denied: status must be waiting | playing | finished";
  }
  if (room.presence !== undefined) {
    if (!isRecord(room.presence)) {
      return "Permission denied: presence must be an object";
    }
    if (room.presence.host !== undefined && typeof room.presence.host !== "boolean") {
      return "Permission denied: presence/host must be boolean";
    }
    if (room.presence.guest !== undefined && typeof room.presence.guest !== "boolean") {
      return "Permission denied: presence/guest must be boolean";
    }
  }
  return null;
}

function startRtdbRuleEmulator() {
  const rooms = new Map<string, RoomRecord>();

  const server = http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,PUT,PATCH,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url || "/", "http://127.0.0.1");
    const pathname = url.pathname;

    const sendJson = (statusCode: number, payload: unknown) => {
      res.writeHead(statusCode, { "Content-Type": "application/json" });
      res.end(JSON.stringify(payload));
    };

    const presenceMatch = pathname.match(/^\/rooms\/([^/]+)\/presence\/(host|guest)\.json$/);
    const roomMatch = pathname.match(/^\/rooms\/([^/]+)\.json$/);

    if (!presenceMatch && !roomMatch) {
      sendJson(404, { error: "Not found" });
      return;
    }

    const rawCode = decodeURIComponent((presenceMatch || roomMatch)![1]);
    if (!/^[A-Z0-9]{4}$/.test(rawCode)) {
      sendJson(403, { error: "Permission denied: invalid room code format" });
      return;
    }

    if (req.method === "GET" && roomMatch) {
      sendJson(200, rooms.get(rawCode) ?? null);
      return;
    }

    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      let body: unknown = null;
      const rawBody = Buffer.concat(chunks).toString("utf8");
      if (rawBody.length > 0) {
        try {
          body = JSON.parse(rawBody);
        } catch {
          sendJson(400, { error: "Invalid JSON body" });
          return;
        }
      }

      if (presenceMatch && req.method === "PUT") {
        const role = presenceMatch[2];
        if (typeof body !== "boolean") {
          sendJson(403, { error: `Permission denied: presence/${role} must be boolean` });
          return;
        }
        const existing = rooms.get(rawCode);
        if (!existing) {
          sendJson(404, { error: "Room not found" });
          return;
        }
        const next = cloneJson(existing);
        setNestedPath(next, `presence/${role}`, body);
        const err = validateRoomRootRules(next);
        if (err) {
          sendJson(403, { error: err });
          return;
        }
        rooms.set(rawCode, next);
        sendJson(200, body);
        return;
      }

      if (roomMatch && req.method === "PUT") {
        if (!isRecord(body)) {
          sendJson(403, { error: "Permission denied: room root must be an object" });
          return;
        }
        const next = cloneJson(body);
        const err = validateRoomRootRules(next);
        if (err) {
          sendJson(403, { error: err });
          return;
        }
        rooms.set(rawCode, next as RoomRecord);
        sendJson(200, next);
        return;
      }

      if (roomMatch && req.method === "PATCH") {
        if (!isRecord(body)) {
          sendJson(403, { error: "Permission denied: patch body must be an object" });
          return;
        }
        const existing = rooms.get(rawCode) ?? {};
        const next = cloneJson(existing) as Record<string, unknown>;
        for (const [k, v] of Object.entries(body)) {
          setNestedPath(next, k, cloneJson(v));
        }
        const err = validateRoomRootRules(next);
        if (err) {
          sendJson(403, { error: err });
          return;
        }
        rooms.set(rawCode, next as RoomRecord);
        sendJson(200, next);
        return;
      }

      sendJson(405, { error: "Method not allowed" });
    });
  });

  return {
    rooms,
    async listen(): Promise<string> {
      await new Promise<void>((resolve) => {
        server.listen(0, "127.0.0.1", () => resolve());
      });
      const addr = server.address() as AddressInfo;
      return `http://127.0.0.1:${addr.port}`;
    },
    async close(): Promise<void> {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    },
  };
}

test.describe("PvP 2 Clientes Independentes (Emulador RTDB + database.rules.json)", () => {
  test("fluxo completo: sala, sincronização de turno, reload sem compra dupla e abandono", async ({
    browser,
  }) => {
    const emulator = startRtdbRuleEmulator();
    const emulatorUrl = await emulator.listen();
    const pvpEntryUrl = `/v2.html?pvpEmulator=${encodeURIComponent(emulatorUrl)}#/pvp`;

    const hostContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const guestContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });

    try {
      // 1. Validar regras de segurança de database.rules.json no emulador
      const badCodeRes = await fetch(`${emulatorUrl}/rooms/BAD!.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ createdAt: Date.now(), hostRace: "elf", status: "waiting" }),
      });
      expect(badCodeRes.status).toBe(403);

      const badStatusRes = await fetch(`${emulatorUrl}/rooms/AB12.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ createdAt: Date.now(), hostRace: "elf", status: "invalid" }),
      });
      expect(badStatusRes.status).toBe(403);

      // 2. Dois BrowserContexts independentes com captura de erros
      const hostPage = await hostContext.newPage();
      const guestPage = await guestContext.newPage();

      const hostPageErrors: string[] = [];
      const hostConsoleErrors: string[] = [];
      const guestPageErrors: string[] = [];
      const guestConsoleErrors: string[] = [];

      hostPage.on("pageerror", (err) => hostPageErrors.push(String(err)));
      hostPage.on("console", (msg) => {
        if (msg.type() === "error") hostConsoleErrors.push(msg.text());
      });
      guestPage.on("pageerror", (err) => guestPageErrors.push(String(err)));
      guestPage.on("console", (msg) => {
        if (msg.type() === "error") guestConsoleErrors.push(msg.text());
      });

      // 3. Host cria sala
      await hostPage.goto(pvpEntryUrl, { waitUntil: "domcontentloaded" });
      await expect(hostPage.locator("h1")).toContainText("PvP Online");
      await hostPage.locator('[data-testid="pvp-create-room"]').click();

      const roomCodeEl = hostPage.locator('[data-testid="pvp-room-code"]');
      await expect(roomCodeEl).toBeVisible();
      const roomCodeText = await roomCodeEl.innerText();
      const match = roomCodeText.match(/([A-Z0-9]{4})/);
      expect(match).not.toBeNull();
      const roomCode = match![1];

      await expect
        .poll(() => emulator.rooms.get(roomCode)?.presence?.host)
        .toBe(true);
      expect(emulator.rooms.get(roomCode)?.status).toBe("waiting");

      // 4. Guest entra com o código da sala
      await guestPage.goto(pvpEntryUrl, { waitUntil: "domcontentloaded" });
      await expect(guestPage.locator("h1")).toContainText("PvP Online");
      await guestPage.locator('[data-testid="pvp-room-input"]').fill(roomCode);
      await guestPage.locator('[data-testid="pvp-join-room"]').click();
      await expect(guestPage.locator('[data-testid="pvp-enter-battle"]')).toBeVisible();

      // 5. Host vê botão de entrar na arena e inicia partida
      await expect(hostPage.locator('[data-testid="pvp-enter-battle"]')).toBeVisible({ timeout: 5_000 });
      await hostPage.locator('[data-testid="pvp-enter-battle"]').click();
      await expect(hostPage.locator('[data-screen="match"]')).toBeVisible();
      if (await hostPage.getByTestId("arena-intro-skip").isVisible()) await hostPage.getByTestId("arena-intro-skip").click();
      await expect(hostPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 06:00");
      await expect(hostPage.locator('[data-testid="hero-select-modal"]')).toBeVisible();
      await hostPage.locator('[data-testid="hero-select-confirm"]').click();
      await expect(hostPage.locator('[data-testid="hero-select-modal"]')).toContainText("Aguardando o oponente");

      // 6. Guest aguarda estado inicial v >= 1 e entra na arena
      await expect
        .poll(() => emulator.rooms.get(roomCode)?.state?.v ?? 0)
        .toBeGreaterThanOrEqual(1);

      await guestPage.locator('[data-testid="pvp-enter-battle"]').click();
      await expect(guestPage.locator('[data-screen="match"]')).toBeVisible({ timeout: 5_000 });
      if (await guestPage.getByTestId("arena-intro-skip").isVisible()) await guestPage.getByTestId("arena-intro-skip").click();
      await expect(guestPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 06:00");
      await expect(guestPage.locator('[data-testid="hero-select-modal"]')).toBeVisible();
      await guestPage.locator('[data-testid="hero-select-confirm"]').click();
      await expect(hostPage.locator('[data-testid="mulligan-modal"]')).toBeVisible({ timeout: 5_000 });
      await expect(guestPage.locator('[data-testid="mulligan-modal"]')).toBeVisible();
      await expect(guestPage.locator('[data-testid^="mulligan-card-"]')).toHaveCount(5);
      await expect(guestPage.locator('[data-card-id="__coin"]')).toBeDisabled();
      await guestPage.locator('[data-testid="mulligan-confirm"]').click();
      await hostPage.locator('[data-testid="mulligan-confirm"]').click();
      await expect(hostPage.locator('[data-testid="mulligan-modal"]')).toBeHidden({ timeout: 5_000 });
      await expect(guestPage.locator('[data-testid="mulligan-modal"]')).toBeHidden({ timeout: 5_000 });
      await expect(hostPage.locator("[data-hand-card]")).toHaveCount(4);
      await expect(guestPage.locator("[data-hand-card]")).toHaveCount(5);
      await expect(hostPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled();
      await expect(guestPage.locator('[data-testid="battle-end-turn"]')).toBeDisabled();

      // 7. Sincronização de turno Host -> Guest + confirmação awaitingStart === null
      // Regra oficial do relógio: +3h avança ao fim da rodada (após o turno do Convidado / endsRound=true)
      await hostPage.getByTestId("battle-end-turn").click();
      await expect(hostPage.getByTestId("battle-end-turn")).toContainText(/passar/i);
      await hostPage.getByTestId("battle-end-turn").click();
            await expect(hostPage.locator('[data-testid="battle-end-turn"]')).toBeDisabled();

      await expect(guestPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled({ timeout: 5_000 });
      await expect(guestPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 06:00");
      await expect(guestPage.locator("[data-hand-card]")).toHaveCount(6);

      await expect
        .poll(() => emulator.rooms.get(roomCode)?.state?.awaitingStart)
        .toBeNull();

      // 8. Reconexão do Guest sem compra dupla
      const handCountBefore = await guestPage.locator("[data-hand-card]").count();
      const clockBefore = await guestPage.locator('[data-testid="battle-clock"]').textContent();
      const deckLenBefore = emulator.rooms.get(roomCode)?.state?.guest.deck.length;
      expect(handCountBefore).toBe(6);
      expect(typeof deckLenBefore).toBe("number");
      expect(clockBefore).toContain("Dia 1 · 06:00");

      await guestPage.reload({ waitUntil: "domcontentloaded" });
      await guestPage.goto(pvpEntryUrl, { waitUntil: "domcontentloaded" });
      await guestPage.locator('[data-testid="pvp-room-input"]').fill(roomCode);
      await guestPage.locator('[data-testid="pvp-join-room"]').click();
      await expect(guestPage.locator('[data-testid="pvp-enter-battle"]')).toBeVisible();
      await guestPage.locator('[data-testid="pvp-enter-battle"]').click();

      await expect(guestPage.locator('[data-screen="match"]')).toBeVisible();
      if (await guestPage.getByTestId("arena-intro-skip").isVisible()) await guestPage.getByTestId("arena-intro-skip").click();
      await expect(guestPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 06:00");
      await expect(guestPage.locator("[data-hand-card]")).toHaveCount(handCountBefore);
      expect(emulator.rooms.get(roomCode)?.state?.guest.deck.length).toBe(deckLenBefore);

      // Guest passa o turno após reconectar -> relógio avança 06:00 -> 09:00 e Host recebe o turno
      await expect(guestPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled();
      await guestPage.getByTestId("battle-end-turn").click();
      await expect(guestPage.getByTestId("battle-end-turn")).toContainText(/passar/i);
      await guestPage.getByTestId("battle-end-turn").click();
            await expect(guestPage.locator('[data-testid="battle-end-turn"]')).toBeDisabled();

      await expect(hostPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 09:00", {
        timeout: 5_000,
      });
      await expect(hostPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled({ timeout: 5_000 });

      // 9. Pausa e abandono PvP pelo Host
      await hostPage.keyboard.press("Escape");
      await expect(hostPage.getByRole("dialog", { name: "Menu de Pausa" })).toBeVisible();
      await hostPage.locator('[data-testid="pause-abandon"]').click();
      await expect(hostPage.getByRole("dialog", { name: "Abandonar batalha?" })).toBeVisible();
      await hostPage.getByRole("button", { name: "Abandonar batalha" }).click();

      await expect(hostPage.locator('[data-screen="home"]')).toBeVisible();
      await expect
        .poll(() => emulator.rooms.get(roomCode)?.presence?.host)
        .toBe(false);

      expect(hostPageErrors).toEqual([]);
      expect(hostConsoleErrors).toEqual([]);
      expect(guestPageErrors).toEqual([]);
      expect(guestConsoleErrors).toEqual([]);
    } finally {
      await hostContext.close();
      await guestContext.close();
      await emulator.close();
    }
  });
});
