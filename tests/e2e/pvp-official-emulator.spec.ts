import { expect, test } from "@playwright/test";

const RTDB_HOST = process.env.FIREBASE_EMULATOR_RTDB || "";
const AUTH_HOST = process.env.FIREBASE_EMULATOR_AUTH || "";
const RTDB_NAMESPACE = "jogo-de-cartas-pvp-default-rtdb";
const EMULATORS_READY = Boolean(RTDB_HOST && AUTH_HOST);

function rtdbUrl(path: string, authToken?: string): string {
  const clean = path.replace(/^\/+/, "");
  const query = new URLSearchParams({ ns: RTDB_NAMESPACE });
  if (authToken) query.set("auth", authToken);
  return `http://${RTDB_HOST}/${clean}.json?${query.toString()}`;
}

type EmulatorRoom = {
  status?: string;
  presence?: { host?: boolean; guest?: boolean };
  rematch?: { host?: boolean; guest?: boolean };
  hostDeck?: string[];
  guestDeck?: string[];
  state?: {
    v: number;
    matchId: number;
    awaitingStart: "host" | "guest" | null;
    over: boolean;
    day: number;
    hour: number;
    host: { hand: unknown[]; deck: unknown[]; hp: number };
    guest: { hand: unknown[]; deck: unknown[]; hp: number };
  };
};

async function fetchRoom(code: string): Promise<EmulatorRoom | null> {
  const res = await fetch(rtdbUrl(`rooms/${code}`));
  if (!res.ok) return null;
  return (await res.json()) as EmulatorRoom | null;
}

test.describe("P2.4 Firebase Emulator Suite Oficial (Auth + RTDB)", () => {
  test.skip(
    !EMULATORS_READY,
    "Requer Firebase Emulator Suite via `npm run test:e2e:emulator`.",
  );

  const pvpEntryUrl = `/v2.html?rtdbEmulator=${encodeURIComponent(RTDB_HOST)}&authEmulator=${encodeURIComponent(AUTH_HOST)}#/pvp`;
  const accountEntryUrl = `/v2.html?rtdbEmulator=${encodeURIComponent(RTDB_HOST)}&authEmulator=${encodeURIComponent(AUTH_HOST)}#/account`;

  test("Caso 1 & 3: 2 clientes PvP no RTDB Emulator (turnos, queda simultânea, anti-duplicação, revanche e auditoria)", async ({
    browser,
  }) => {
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

      // 1. Criação da sala pelo Host
      await hostPage.goto(pvpEntryUrl, { waitUntil: "domcontentloaded" });
      await expect(hostPage.locator("h1")).toContainText("PvP Online");
      await hostPage.locator('[data-testid="pvp-create-room"]').click();

      const roomCodeEl = hostPage.locator('[data-testid="pvp-room-code"]');
      await expect(roomCodeEl).toBeVisible({ timeout: 10_000 });
      const roomCodeMatch = (await roomCodeEl.innerText()).match(/([A-Z0-9]{4})/);
      expect(roomCodeMatch).not.toBeNull();
      const roomCode = roomCodeMatch![1];

      await expect.poll(async () => (await fetchRoom(roomCode))?.presence?.host).toBe(true);
      expect((await fetchRoom(roomCode))?.status).toBe("waiting");

      // 2. Entrada do Guest com o código
      await guestPage.goto(pvpEntryUrl, { waitUntil: "domcontentloaded" });
      await guestPage.locator('[data-testid="pvp-room-input"]').fill(roomCode);
      await guestPage.locator('[data-testid="pvp-join-room"]').click();
      await expect(guestPage.locator('[data-testid="pvp-enter-battle"]')).toBeVisible({ timeout: 10_000 });
      await expect.poll(async () => (await fetchRoom(roomCode))?.presence?.guest).toBe(true);

      // 3. Host entra na arena -> publica v1 -> Guest entra na arena
      await expect(hostPage.locator('[data-testid="pvp-enter-battle"]')).toBeVisible({ timeout: 10_000 });
      await hostPage.locator('[data-testid="pvp-enter-battle"]').click();
      await expect(hostPage.locator('[data-screen="match"]')).toBeVisible();
      await expect(hostPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 06:00");
      await expect(hostPage.locator('[data-testid="hero-select-modal"]')).toBeVisible();
      await hostPage.locator('[data-testid="hero-select-confirm"]').click();
      await expect(hostPage.locator('[data-testid="hero-select-modal"]')).toContainText("Aguardando o oponente");

      await expect.poll(async () => (await fetchRoom(roomCode))?.state?.v ?? 0).toBeGreaterThanOrEqual(1);
      await expect(async () => {
        if (!(await guestPage.locator('[data-screen="match"]').isVisible())) {
          await guestPage.locator('[data-testid="pvp-enter-battle"]').click();
        }
        await expect(guestPage.locator('[data-screen="match"]')).toBeVisible({ timeout: 1_000 });
      }).toPass({ timeout: 10_000 });
      await expect(guestPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 06:00");
      await expect(guestPage.locator('[data-testid="hero-select-modal"]')).toBeVisible();
      await guestPage.locator('[data-testid="hero-select-confirm"]').click();
      await expect(hostPage.locator('[data-testid="mulligan-modal"]')).toBeVisible({ timeout: 10_000 });
      await expect(guestPage.locator('[data-testid="mulligan-modal"]')).toBeVisible();
      await expect(guestPage.locator('[data-testid^="mulligan-card-"]')).toHaveCount(5);
      await expect(guestPage.locator('[data-card-id="__coin"]')).toBeDisabled();
      await guestPage.locator('[data-testid="mulligan-confirm"]').click();
      await hostPage.locator('[data-testid="mulligan-confirm"]').click();
      await expect(hostPage.locator('[data-testid="mulligan-modal"]')).toBeHidden({ timeout: 10_000 });
      await expect(guestPage.locator('[data-testid="mulligan-modal"]')).toBeHidden({ timeout: 10_000 });
      await expect(hostPage.locator("[data-hand-card]")).toHaveCount(4);
      await expect(guestPage.locator("[data-hand-card]")).toHaveCount(5);
      await expect(hostPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled();
      await expect(guestPage.locator('[data-testid="battle-end-turn"]')).toBeDisabled();

      // Auditoria empírica (Caso 3): leitura REST anônima expõe mão e deck adversário sob database.rules.json atual
      const anonRoom = await fetchRoom(roomCode);
      expect(Array.isArray(anonRoom?.hostDeck)).toBe(true);
      expect(Array.isArray(anonRoom?.guestDeck)).toBe(true);
      expect(anonRoom?.state?.host.hand.length).toBe(4);
      expect(anonRoom?.state?.guest.hand.length).toBe(5);

      // 4. Sincronização de turno Host -> Guest e confirmação awaitingStart === null
      // Sem capanga pronto, encerrar passa o turno automaticamente.
      await hostPage.locator('[data-testid="battle-end-turn"]').click();
            await expect(hostPage.locator('[data-testid="battle-end-turn"]')).toBeDisabled();
      await expect(guestPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled({ timeout: 10_000 });
      await expect(guestPage.locator("[data-hand-card]")).toHaveCount(6);
      await expect.poll(async () => (await fetchRoom(roomCode))?.state?.awaitingStart ?? null).toBeNull();

      // Guest passa turno -> relógio avança 06:00 -> 09:00 e Host recebe o turno
      // Sem capanga pronto, encerrar passa o turno automaticamente.
      await guestPage.locator('[data-testid="battle-end-turn"]').click();
            await expect(guestPage.locator('[data-testid="battle-end-turn"]')).toBeDisabled();
      await expect(hostPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 09:00", {
        timeout: 10_000,
      });
      await expect(hostPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled({ timeout: 10_000 });
      await expect.poll(async () => (await fetchRoom(roomCode))?.state?.awaitingStart ?? null).toBeNull();

      // 5. Desconexões simultâneas (ambos recarregam e reconectam na mesma sala)
      const roomBeforeDrop = await fetchRoom(roomCode);
      const hostHandBeforeDrop = roomBeforeDrop!.state!.host.hand.length;
      const guestHandBeforeDrop = roomBeforeDrop!.state!.guest.hand.length;
      const hostDeckBeforeDrop = roomBeforeDrop!.state!.host.deck.length;
      const guestDeckBeforeDrop = roomBeforeDrop!.state!.guest.deck.length;

      await Promise.all([
        hostPage.reload({ waitUntil: "domcontentloaded" }),
        guestPage.reload({ waitUntil: "domcontentloaded" }),
      ]);

      await Promise.all([
        hostPage.goto(pvpEntryUrl, { waitUntil: "domcontentloaded" }),
        guestPage.goto(pvpEntryUrl, { waitUntil: "domcontentloaded" }),
      ]);

      await hostPage.locator('[data-testid="pvp-room-input"]').fill(roomCode);
      await guestPage.locator('[data-testid="pvp-room-input"]').fill(roomCode);
      await Promise.all([
        hostPage.locator('[data-testid="pvp-join-room"]').click(),
        guestPage.locator('[data-testid="pvp-join-room"]').click(),
      ]);

      await expect(hostPage.locator('[data-testid="pvp-enter-battle"]')).toBeVisible({ timeout: 10_000 });
      await expect(guestPage.locator('[data-testid="pvp-enter-battle"]')).toBeVisible({ timeout: 10_000 });
      await Promise.all([
        hostPage.locator('[data-testid="pvp-enter-battle"]').click(),
        guestPage.locator('[data-testid="pvp-enter-battle"]').click(),
      ]);

      await expect(hostPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 09:00");
      await expect(guestPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 09:00");
      await expect(hostPage.locator("[data-hand-card]")).toHaveCount(hostHandBeforeDrop);
      await expect(guestPage.locator("[data-hand-card]")).toHaveCount(guestHandBeforeDrop);

      const roomAfterDrop = await fetchRoom(roomCode);
      expect(roomAfterDrop!.state!.host.deck.length).toBe(hostDeckBeforeDrop);
      expect(roomAfterDrop!.state!.guest.deck.length).toBe(guestDeckBeforeDrop);

      // Turno continua sincronizando após queda simultânea
      await expect(hostPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled();
      // Sem capanga pronto, encerrar passa o turno automaticamente.
      await hostPage.locator('[data-testid="battle-end-turn"]').click();
            await expect(guestPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled({ timeout: 10_000 });
      await expect.poll(async () => (await fetchRoom(roomCode))?.state?.awaitingStart ?? null).toBeNull();

      // 6. Abandono do Guest -> Host vence partida 1 -> Recompensa única + anti-duplicação no reload
      await guestPage.keyboard.press("Escape");
      await expect(guestPage.getByRole("dialog", { name: "Menu de Pausa" })).toBeVisible();
      await guestPage.locator('[data-testid="pause-abandon"]').click();
      await expect(guestPage.getByRole("dialog", { name: "Abandonar batalha?" })).toBeVisible();
      await guestPage.getByRole("button", { name: "Abandonar batalha" }).click();
      await expect(guestPage.locator('[data-screen="home"]')).toBeVisible();

      await expect(hostPage.getByRole("dialog", { name: "Vitória de Asterian!" })).toBeVisible({
        timeout: 10_000,
      });

      const hostProgAfterWin1 = await hostPage.evaluate(() =>
        JSON.parse(window.localStorage.getItem("cronicas-da-arena-progresso-v1") || "{}"),
      );
      expect(hostProgAfterWin1.lastPvpEnd).toBe(`${roomCode}:1`);
      expect(hostProgAfterWin1.pass?.ach?.pvpWins).toBe(1);
      const xpAfterWin1 = hostProgAfterWin1.pass?.xp ?? 0;

      // Host recarrega e reconecta à sala encerrada -> recompensa NÃO duplica
      await hostPage.reload({ waitUntil: "domcontentloaded" });
      await hostPage.goto(pvpEntryUrl, { waitUntil: "domcontentloaded" });
      await hostPage.locator('[data-testid="pvp-room-input"]').fill(roomCode);
      await hostPage.locator('[data-testid="pvp-join-room"]').click();
      await expect(hostPage.locator('[data-testid="pvp-enter-battle"]')).toBeVisible({ timeout: 10_000 });
      await hostPage.locator('[data-testid="pvp-enter-battle"]').click();
      await expect(hostPage.getByRole("dialog", { name: "Vitória de Asterian!" })).toBeVisible({
        timeout: 10_000,
      });

      const hostProgAfterReload = await hostPage.evaluate(() =>
        JSON.parse(window.localStorage.getItem("cronicas-da-arena-progresso-v1") || "{}"),
      );
      expect(hostProgAfterReload.lastPvpEnd).toBe(`${roomCode}:1`);
      expect(hostProgAfterReload.pass?.ach?.pvpWins).toBe(1);
      expect(hostProgAfterReload.pass?.xp).toBe(xpAfterWin1);

      // 7. Revanche: Guest volta à sala e ambos clicam "Jogar Novamente" -> matchId = 2
      await hostPage.getByRole("button", { name: "Jogar Novamente" }).click();
      await expect.poll(async () => (await fetchRoom(roomCode))?.rematch?.host).toBe(true);

      await guestPage.goto(pvpEntryUrl, { waitUntil: "domcontentloaded" });
      await guestPage.locator('[data-testid="pvp-room-input"]').fill(roomCode);
      await guestPage.locator('[data-testid="pvp-join-room"]').click();
      await expect(guestPage.locator('[data-testid="pvp-enter-battle"]')).toBeVisible({ timeout: 10_000 });
      await guestPage.locator('[data-testid="pvp-enter-battle"]').click();
      await expect(guestPage.getByRole("dialog", { name: "Derrota no Campo" })).toBeVisible({ timeout: 10_000 });
      await guestPage.getByRole("button", { name: "Jogar Novamente" }).click();

      // Host detecta revanche aceita e inicia Partida 2 automaticamente
      await expect.poll(async () => (await fetchRoom(roomCode))?.state?.matchId).toBe(2);
      await expect(hostPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 06:00", {
        timeout: 10_000,
      });
      await expect(guestPage.locator('[data-testid="battle-clock"]')).toContainText("Dia 1 · 06:00", {
        timeout: 10_000,
      });
      await expect(hostPage.locator('[data-testid="hero-select-modal"]')).toBeVisible({ timeout: 10_000 });
      await expect(guestPage.locator('[data-testid="hero-select-modal"]')).toBeVisible({ timeout: 10_000 });
      await guestPage.locator('[data-testid="hero-select-confirm"]').click();
      await hostPage.locator('[data-testid="hero-select-confirm"]').click();
      await expect(hostPage.locator('[data-testid="mulligan-modal"]')).toBeVisible({ timeout: 10_000 });
      await expect(guestPage.locator('[data-testid="mulligan-modal"]')).toBeVisible({ timeout: 10_000 });
      await guestPage.locator('[data-testid="mulligan-confirm"]').click();
      await hostPage.locator('[data-testid="mulligan-confirm"]').click();
      await expect(hostPage.locator('[data-testid="mulligan-modal"]')).toBeHidden({ timeout: 10_000 });
      await expect(guestPage.locator('[data-testid="mulligan-modal"]')).toBeHidden({ timeout: 10_000 });
      await expect(hostPage.locator("[data-hand-card]")).toHaveCount(4);
      await expect(guestPage.locator("[data-hand-card]")).toHaveCount(5);
      await expect(hostPage.locator('[data-testid="battle-end-turn"]')).toBeEnabled();
      await expect(guestPage.locator('[data-testid="battle-end-turn"]')).toBeDisabled();

      // Partida 2 contabiliza nova vitória separadamente quando Guest abandona novamente
      await guestPage.keyboard.press("Escape");
      await guestPage.locator('[data-testid="pause-abandon"]').click();
      await guestPage.getByRole("button", { name: "Abandonar batalha" }).click();
      await expect(hostPage.getByRole("dialog", { name: "Vitória de Asterian!" })).toBeVisible({
        timeout: 10_000,
      });

      const hostProgAfterWin2 = await hostPage.evaluate(() =>
        JSON.parse(window.localStorage.getItem("cronicas-da-arena-progresso-v1") || "{}"),
      );
      expect(hostProgAfterWin2.lastPvpEnd).toBe(`${roomCode}:2`);
      expect(hostProgAfterWin2.pass?.ach?.pvpWins).toBe(2);

      // Host volta ao lobby e limpa presença
      await hostPage.getByRole("button", { name: "Voltar ao Lobby" }).click();
      await expect(hostPage.locator('[data-screen="home"]')).toBeVisible();
      await expect.poll(async () => (await fetchRoom(roomCode))?.presence?.host).toBe(false);

      expect(hostPageErrors).toEqual([]);
      expect(hostConsoleErrors).toEqual([]);
      expect(guestPageErrors).toEqual([]);
      expect(guestConsoleErrors).toEqual([]);
    } finally {
      await hostContext.close();
      await guestContext.close();
    }
  });

  test("Caso 2: Persistência na nuvem (conta, coleção, decks, áudio, progresso) e isolamento users/$uid", async ({
    browser,
  }) => {
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const emailA = `p24-user-a-${suffix}@example.test`;
    const emailB = `p24-user-b-${suffix}@example.test`;
    const pass = "SenhaForte123";

    const ctxA = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const ctxB = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const ctxC = await browser.newContext({ viewport: { width: 1366, height: 768 } });

    try {
      // Usuário A: cria conta, resgata Pacote Veterano, salva deck, ajusta áudio e sincroniza
      const pageA = await ctxA.newPage();
      await pageA.goto(accountEntryUrl, { waitUntil: "domcontentloaded" });
      await pageA.getByLabel("Nome de jogador").fill("Jogador Teste A");
      await pageA.getByLabel("E-mail para cadastro").fill(emailA);
      await pageA.getByLabel("Senha para cadastro").fill(pass);
      await pageA.getByRole("button", { name: "Criar Conta e Sincronizar" }).click();

      await expect(pageA.locator("h1")).toContainText("Jogador Teste A", { timeout: 10_000 });
      await pageA.locator('[data-testid="veteran-pack-btn"]').click();
      await expect(pageA.locator('[data-testid="topbar-gold"]')).toContainText("10000 Ouro");

      // Configura deck customizado e salva
      await pageA.goto(
        `/v2.html?rtdbEmulator=${encodeURIComponent(RTDB_HOST)}&authEmulator=${encodeURIComponent(AUTH_HOST)}#/decks`,
        { waitUntil: "domcontentloaded" },
      );
      await pageA.getByRole("button", { name: "Salvar Deck (12 cartas)" }).click();

      // Configura volume de música para 40%
      await pageA.goto(
        `/v2.html?rtdbEmulator=${encodeURIComponent(RTDB_HOST)}&authEmulator=${encodeURIComponent(AUTH_HOST)}#/settings`,
        { waitUntil: "domcontentloaded" },
      );
      await pageA.locator('[data-audio-slider="music"]').fill("40");
      await expect(pageA.locator('[data-audio-output="music"]')).toHaveText("40%");

      // Sincroniza tudo em users/$uidA
      await pageA.goto(accountEntryUrl, { waitUntil: "domcontentloaded" });
      const uidMatch = (await pageA.locator("code").first().innerText()).match(/users\/([A-Za-z0-9_-]+)/);
      expect(uidMatch).not.toBeNull();
      const uidA = uidMatch![1];

      await pageA.getByRole("button", { name: "Sincronizar Agora" }).click();
      await expect(pageA.getByText("Perfil sincronizado na nuvem.")).toBeVisible({ timeout: 10_000 });

      // Contexto B limpo (localStorage vazio): faz login com Usuário A e valida restauração completa
      const pageB = await ctxB.newPage();
      await pageB.goto(accountEntryUrl, { waitUntil: "domcontentloaded" });
      await pageB.getByLabel("E-mail para entrar").fill(emailA);
      await pageB.getByLabel("Senha para entrar").fill(pass);
      await pageB.getByRole("button", { name: "Entrar", exact: true }).click();

      await expect(pageB.locator("h1")).toContainText("Jogador Teste A", { timeout: 10_000 });
      await expect
        .poll(async () => {
          return await pageB.evaluate(() => {
            const p = JSON.parse(window.localStorage.getItem("cronicas-da-arena-progresso-v1") || "{}");
            return p.gold ?? 0;
          });
        })
        .toBe(10000);

      await expect(pageB.locator('[data-testid="topbar-gold"]')).toContainText("10000 Ouro");

      const restoredData = await pageB.evaluate(() => ({
        prog: JSON.parse(window.localStorage.getItem("cronicas-da-arena-progresso-v1") || "{}"),
        decks: JSON.parse(window.localStorage.getItem("cronicas-da-arena-decks-v1") || "{}"),
        audio: JSON.parse(window.localStorage.getItem("g5c_audio_prefs") || "{}"),
      }));
      expect(restoredData.prog.veteran).toBe(1);
      expect(Object.keys(restoredData.prog.owned || {}).length).toBeGreaterThanOrEqual(60);
      expect(restoredData.decks.elf).toBeTruthy();
      expect(restoredData.audio.music).toBeCloseTo(0.4, 2);

      // Contexto C (Usuário B): verifica via RTDB Emulator que users/$uidA bloqueia leitura/escrita cross-user
      const pageC = await ctxC.newPage();
      await pageC.goto(accountEntryUrl, { waitUntil: "domcontentloaded" });
      await pageC.getByLabel("Nome de jogador").fill("Usuario B Isolamento");
      await pageC.getByLabel("E-mail para cadastro").fill(emailB);
      await pageC.getByLabel("Senha para cadastro").fill(pass);
      await pageC.getByRole("button", { name: "Criar Conta e Sincronizar" }).click();
      await expect(pageC.locator("h1")).toContainText("Usuario B Isolamento", { timeout: 10_000 });

      const signInBRes = await fetch(
        `http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: emailB, password: pass, returnSecureToken: true }),
        },
      );
      expect(signInBRes.ok).toBe(true);
      const tokenB = ((await signInBRes.json()) as { idToken: string }).idToken;

      const crossRead = await fetch(rtdbUrl(`users/${uidA}`, tokenB));
      expect(crossRead.status).toBe(401);

      const crossWrite = await fetch(rtdbUrl(`users/${uidA}/moedas`, tokenB), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(999999),
      });
      expect(crossWrite.status).toBe(401);
    } finally {
      await ctxA.close();
      await ctxB.close();
      await ctxC.close();
    }
  });
});
