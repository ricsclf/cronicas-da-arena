import { expect, test } from "@playwright/test";

const RTDB_HOST = process.env.FIREBASE_V2_RTDB_EMULATOR || "";
const AUTH_HOST = process.env.FIREBASE_V2_AUTH_EMULATOR || "";
const BRIDGE_URL = process.env.AUTHORITATIVE_BRIDGE_URL || "";
const RTDB_NAMESPACE = "jogo-de-cartas-pvp-default-rtdb";
const READY = Boolean(RTDB_HOST && AUTH_HOST && BRIDGE_URL);

function rtdbUrl(path: string, authToken?: string): string {
  const clean = path.replace(/^\/+/, "");
  const query = new URLSearchParams({ ns: RTDB_NAMESPACE });
  if (authToken) query.set("auth", authToken);
  return `http://${RTDB_HOST}/${clean}.json?${query.toString()}`;
}

async function signInEmulatorRest(email: string, password: string): Promise<{ uid: string; idToken: string }> {
  const res = await fetch(
    `http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  );
  if (!res.ok) {
    throw new Error(`Falha ao obter token do Auth Emulator: HTTP ${res.status}`);
  }
  const data = (await res.json()) as { localId: string; idToken: string };
  return { uid: data.localId, idToken: data.idToken };
}

test.describe("P2.6 UI Autoritativa End-to-End (2 Navegadores + Firebase Emulator v2)", () => {
  test.skip(!READY, "Requer Emulador v2 via `npm run test:e2e:authoritative`.");

  test("2 navegadores reais: lobby autoritativo, privacidade 401, turnos, reload, abandono, liquidação e revanche", async ({
    browser,
  }) => {
    test.setTimeout(60_000);
    const bridgeUrl = BRIDGE_URL;
    const healthRes = await fetch(`${bridgeUrl}/healthz`);
    expect(healthRes.status).toBe(200);

    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const hostEmail = `p26-host-${suffix}@example.test`;
    const guestEmail = `p26-guest-${suffix}@example.test`;
    const pass = "SenhaForte123!";

    const mkUrl = (hash: string) =>
      `/v2.html?rtdbEmulator=${encodeURIComponent(RTDB_HOST)}&authEmulator=${encodeURIComponent(AUTH_HOST)}&authServer=${encodeURIComponent(bridgeUrl)}#/${hash}`;

    const hostContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const guestContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });

    try {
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

      // 1. Host e Guest criam contas reais no Auth Emulator via AccountScreen + inicializam economia no servidor
      await test.step("1. Criar contas e inicializar economia no servidor", async () => {
        await hostPage.goto(mkUrl("account"), { waitUntil: "domcontentloaded" });
        await hostPage.getByLabel("Nome de jogador").fill("Anfitrião P26");
        await hostPage.getByLabel("E-mail para cadastro").fill(hostEmail);
        await hostPage.getByLabel("Senha para cadastro").fill(pass);
        await hostPage.getByRole("button", { name: "Criar Conta e Sincronizar" }).click();
        await expect(hostPage.locator("h1")).toContainText("Anfitrião P26", { timeout: 10_000 });
        await hostPage.locator('[data-testid="veteran-pack-btn"]').click();

        await guestPage.goto(mkUrl("account"), { waitUntil: "domcontentloaded" });
        await guestPage.getByLabel("Nome de jogador").fill("Convidado P26");
        await guestPage.getByLabel("E-mail para cadastro").fill(guestEmail);
        await guestPage.getByLabel("Senha para cadastro").fill(pass);
        await guestPage.getByRole("button", { name: "Criar Conta e Sincronizar" }).click();
        await expect(guestPage.locator("h1")).toContainText("Convidado P26", { timeout: 10_000 });
        await guestPage.locator('[data-testid="veteran-pack-btn"]').click();
      });

      const hostAuth = await signInEmulatorRest(hostEmail, pass);
      const guestAuth = await signInEmulatorRest(guestEmail, pass);

      for (const tok of [hostAuth.idToken, guestAuth.idToken]) {
        const bootRes = await fetch(`${bridgeUrl}/api/economy/bootstrap`, {
          method: "POST",
          headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json" },
          body: "{}",
        });
        expect(bootRes.ok).toBe(true);
        const vetRes = await fetch(`${bridgeUrl}/api/economy/veteran-pack`, {
          method: "POST",
          headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json" },
          body: "{}",
        });
        expect(vetRes.ok).toBe(true);
      }

      // 2. Host cria sala autoritativa em #/pvp (6 caracteres)
      await hostPage.goto(mkUrl("pvp"), { waitUntil: "domcontentloaded" });
      await expect(hostPage.locator("h1")).toContainText("PvP Online");
      await hostPage.locator('[data-testid="pvp-create-room"]').click();

      const roomCodeEl = hostPage.locator('[data-testid="pvp-room-code"]');
      await expect(roomCodeEl).toBeVisible({ timeout: 10_000 });
      const codeMatch = (await roomCodeEl.innerText()).match(/([A-Z0-9]{6})/);
      expect(codeMatch).not.toBeNull();
      const matchId = codeMatch![1];

      // 3. Guest entra com o código de 6 caracteres -> ambos entram na arena
      await guestPage.goto(mkUrl("pvp"), { waitUntil: "domcontentloaded" });
      await guestPage.locator('[data-testid="pvp-room-input"]').fill(matchId);
      await guestPage.locator('[data-testid="pvp-join-room"]').click();

      await expect(guestPage.locator('[data-testid="pvp-enter-battle"]')).toBeVisible({ timeout: 10_000 });
      await expect(hostPage.locator('[data-testid="pvp-enter-battle"]')).toBeVisible({ timeout: 10_000 });

      await hostPage.locator('[data-testid="pvp-enter-battle"]').click();
      await guestPage.locator('[data-testid="pvp-enter-battle"]').click();

      await expect(hostPage.locator('[data-screen="match"]')).toBeVisible({ timeout: 10_000 });
      await expect(guestPage.locator('[data-screen="match"]')).toBeVisible({ timeout: 10_000 });
      await expect(hostPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 06:00");
      await expect(guestPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 06:00");
      await expect(hostPage.locator('[data-testid="hero-select-modal"]')).toBeVisible();
      await expect(guestPage.locator('[data-testid="hero-select-modal"]')).toBeVisible();
      await guestPage.locator('[data-testid="hero-select-confirm"]').click();
      await hostPage.locator('[data-testid="hero-select-confirm"]').click();
      await expect(hostPage.locator('[data-testid="mulligan-modal"]')).toBeVisible();
      await expect(guestPage.locator('[data-testid="mulligan-modal"]')).toBeVisible();
      await expect(hostPage.locator('[data-testid^="mulligan-card-"]')).toHaveCount(3);
      await expect(guestPage.locator('[data-testid^="mulligan-card-"]')).toHaveCount(5);
      await expect(guestPage.locator('[data-card-id="__coin"]')).toBeDisabled();
      await guestPage.locator('[data-testid="mulligan-confirm"]').click();
      await expect(guestPage.locator('[data-testid="mulligan-modal"]')).toContainText("Aguardando o oponente");
      await hostPage.locator('[data-testid="mulligan-confirm"]').click();
      await expect(hostPage.locator('[data-testid="mulligan-modal"]')).toBeHidden({ timeout: 10_000 });
      await expect(guestPage.locator('[data-testid="mulligan-modal"]')).toBeHidden({ timeout: 10_000 });
      await expect(hostPage.locator("[data-hand-card]")).toHaveCount(4);
      await expect(guestPage.locator("[data-hand-card]")).toHaveCount(5);
      await expect(hostPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled();
      await expect(guestPage.locator('[data-testid="battle-end-turn"]')).toBeDisabled();

      // 4. Prova de privacidade no contexto real: Host NÃO lê matches_hands/$matchId/$guestUid (401)
      const hostSnoopRes = await fetch(rtdbUrl(`matches_hands/${matchId}/${guestAuth.uid}`, hostAuth.idToken));
      expect(hostSnoopRes.status).toBe(401);
      const guestSnoopRes = await fetch(rtdbUrl(`matches_hands/${matchId}/${hostAuth.uid}`, guestAuth.idToken));
      expect(guestSnoopRes.status).toBe(401);

      // 5. Turno Host -> Guest: Guest compra e fica com 5 cartas + Moeda e botão ativo via RTDB v2 onValue
      // Mesmo sem atacantes, confirmar a passagem do turno.
      await hostPage.locator('[data-testid="battle-end-turn"]').click();
      await expect(hostPage.locator('[data-testid="battle-end-turn"]')).toContainText(/passar/i);
      await hostPage.locator('[data-testid="battle-end-turn"]').click();
            await expect(hostPage.locator('[data-testid="battle-end-turn"]')).toBeDisabled({ timeout: 10_000 });
      await expect(guestPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled({ timeout: 10_000 });
      await expect(guestPage.locator("[data-hand-card]")).toHaveCount(6);

      // 6. Reload do Guest e reconexão sem duplicar /join nem comprar segunda carta
      await guestPage.reload({ waitUntil: "domcontentloaded" });
      await guestPage.goto(mkUrl("pvp"), { waitUntil: "domcontentloaded" });
      await guestPage.locator('[data-testid="pvp-room-input"]').fill(matchId);
      await guestPage.locator('[data-testid="pvp-join-room"]').click();
      await expect(guestPage.locator('[data-testid="pvp-enter-battle"]')).toBeVisible({ timeout: 10_000 });
      await guestPage.locator('[data-testid="pvp-enter-battle"]').click();

      await expect(guestPage.locator('[data-screen="match"]')).toBeVisible({ timeout: 10_000 });
      await expect(guestPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 06:00");
      await expect(guestPage.locator("[data-hand-card]")).toHaveCount(6);
      await expect(guestPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled();

      // Guest passa o turno -> relógio avança 06:00 -> 09:00 e Host retoma o turno
      // Mesmo sem atacantes, confirmar a passagem do turno.
      await guestPage.locator('[data-testid="battle-end-turn"]').click();
      await expect(guestPage.locator('[data-testid="battle-end-turn"]')).toContainText(/passar/i);
      await guestPage.locator('[data-testid="battle-end-turn"]').click();
            await expect(hostPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 09:00", {
        timeout: 10_000,
      });
      await expect(hostPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled({ timeout: 10_000 });

      // 7. Abandono do Guest pela UI -> Host vence + economia liquidada autoritativamente em users/$uid/economy
      await guestPage.keyboard.press("Escape");
      await expect(guestPage.getByRole("dialog", { name: "Menu de Pausa" })).toBeVisible();
      await guestPage.locator('[data-testid="pause-abandon"]').click();
      await expect(guestPage.getByRole("dialog", { name: "Abandonar batalha?" })).toBeVisible();
      await guestPage.getByRole("button", { name: "Abandonar batalha" }).click();
      await expect(guestPage.locator('[data-screen="home"]')).toBeVisible({ timeout: 10_000 });

      await expect(hostPage.getByRole("dialog", { name: "Vitória de Asterian!" })).toBeVisible({
        timeout: 10_000,
      });

      const hostEcoRes = await fetch(rtdbUrl(`users/${hostAuth.uid}/economy`, hostAuth.idToken));
      expect(hostEcoRes.status).toBe(200);
      const hostEco = (await hostEcoRes.json()) as {
        gold: number;
        pass: { pvpWins: number };
        processedMatches: Record<string, boolean>;
      };
      expect(hostEco.gold).toBe(10050);
      expect(hostEco.pass.pvpWins).toBe(1);
      expect(hostEco.processedMatches[`${matchId}:1`]).toBe(true);

      // 8. Revanche pela UI -> ambos retornam automaticamente para Partida 2 em Dia 1 · 06:00 com mulligan (host 3; guest 4 + Moeda)
      await hostPage.getByRole("button", { name: "Jogar Novamente" }).click();

      await guestPage.goto(mkUrl("pvp"), { waitUntil: "domcontentloaded" });
      await guestPage.locator('[data-testid="pvp-room-input"]').fill(matchId);
      await guestPage.locator('[data-testid="pvp-join-room"]').click();
      await expect(guestPage.locator('[data-testid="pvp-enter-battle"]')).toBeVisible({ timeout: 10_000 });
      await guestPage.locator('[data-testid="pvp-enter-battle"]').click();
      await expect(guestPage.getByRole("dialog", { name: "Derrota no Campo" })).toBeVisible({ timeout: 10_000 });
      await guestPage.getByRole("button", { name: "Jogar Novamente" }).click();

      await expect(hostPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 06:00", {
        timeout: 10_000,
      });
      await expect(guestPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 06:00", {
        timeout: 10_000,
      });
      await expect(hostPage.locator('[data-testid="hero-select-modal"]')).toBeVisible();
      await expect(guestPage.locator('[data-testid="hero-select-modal"]')).toBeVisible();
      await guestPage.locator('[data-testid="hero-select-confirm"]').click();
      await hostPage.locator('[data-testid="hero-select-confirm"]').click();
      await expect(hostPage.locator('[data-testid="mulligan-modal"]')).toBeVisible();
      await expect(guestPage.locator('[data-testid="mulligan-modal"]')).toBeVisible();
      await expect(hostPage.locator('[data-testid^="mulligan-card-"]')).toHaveCount(3);
      await expect(guestPage.locator('[data-testid^="mulligan-card-"]')).toHaveCount(5);
      await expect(guestPage.locator('[data-card-id="__coin"]')).toBeDisabled();
      await guestPage.locator('[data-testid="mulligan-confirm"]').click();
      await expect(guestPage.locator('[data-testid="mulligan-modal"]')).toContainText("Aguardando o oponente");
      await hostPage.locator('[data-testid="mulligan-confirm"]').click();
      await expect(hostPage.locator('[data-testid="mulligan-modal"]')).toBeHidden({ timeout: 10_000 });
      await expect(guestPage.locator('[data-testid="mulligan-modal"]')).toBeHidden({ timeout: 10_000 });
      await expect(hostPage.locator("[data-hand-card]")).toHaveCount(4);
      await expect(guestPage.locator("[data-hand-card]")).toHaveCount(5);
      await expect(hostPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled();
      await expect(guestPage.locator('[data-testid="battle-end-turn"]')).toBeDisabled();

      expect(hostPageErrors).toEqual([]);
      expect(hostConsoleErrors).toEqual([]);
      expect(guestPageErrors).toEqual([]);
      expect(guestConsoleErrors).toEqual([]);
    } finally {
      await hostContext.close();
      await guestContext.close();
    }
  });
});
