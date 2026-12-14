import type { GameState, PlayerState } from "@engine/types";
import type { FactionId } from "@factions/types";
import { firebaseService } from "@services/firebase";
import { isLocalEmulatorAllowed, parseLocalOrigin } from "@services/localEmulator";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export type PvpRole = "host" | "guest";
export type PvpStatus = "idle" | "creating" | "waiting" | "joining" | "connected" | "error";

export interface PvpWireAction {
  kind: string;
  detail: string;
}

export interface PvpWireState {
  v: number;
  matchId: number;
  activeRole: PvpRole;
  awaitingStart: PvpRole | null;
  over: boolean;
  day: number;
  hour: number;
  turnCount: number;
  turnStamp: number;
  uidCounter: number;
  midnightWarnedDay: number;
  host: PlayerState;
  guest: PlayerState;
  log: string[];
  lastAction?: PvpWireAction | null;
}

export interface PvpSnapshot {
  status: PvpStatus;
  roomCode: string | null;
  role: PvpRole | null;
  race: FactionId;
  heroId: string;
  opponentRace: FactionId | null;
  opponentHeroId: string | null;
  opponentDeckIds: string[] | null;
  opponentConnected: boolean;
  rematch: { host: boolean; guest: boolean };
  initialRemoteState: PvpWireState | null;
  message: string | null;
}

export function generateRoomCode(rng: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += ROOM_CODE_ALPHABET.charAt(Math.floor(rng() * ROOM_CODE_ALPHABET.length));
  }
  return out;
}

export function normalizeRoomCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
}

export function isValidRoomCode(code: string): boolean {
  return /^[A-HJ-NP-Z2-9]{4}$/.test(code);
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

export function otherPvpRole(role: PvpRole): PvpRole {
  return role === "host" ? "guest" : "host";
}

export function buildPvpSnapshot(
  state: GameState,
  myRole: PvpRole,
  prevVersion: number,
  matchId: number,
  combatLog: string[],
  awaitingStart: PvpRole | null,
  lastAction: PvpWireAction | null = null,
): PvpWireState {
  const hostPlayer = deepClone(myRole === "host" ? state.player : state.ai);
  const guestPlayer = deepClone(myRole === "host" ? state.ai : state.player);

  return {
    v: prevVersion + 1,
    matchId,
    activeRole: state.activeSide === "player" ? myRole : otherPvpRole(myRole),
    awaitingStart,
    over: Boolean(state.over),
    day: state.day,
    hour: state.hour,
    turnCount: state.turnCount,
    turnStamp: state.turnStamp,
    uidCounter: state.uidCounter,
    midnightWarnedDay: state.midnightWarnedDay,
    host: hostPlayer,
    guest: guestPlayer,
    log: combatLog.slice(-60),
    lastAction,
  };
}

function normalizePlayerState(raw: PlayerState, side: "player" | "ai", isRemote: boolean): PlayerState {
  const cloned = deepClone(raw);
  cloned.side = side;
  cloned.isAI = false;
  cloned.isRemote = isRemote;
  cloned.deckList = Array.isArray(cloned.deckList) ? cloned.deckList : [];
  cloned.deck = Array.isArray(cloned.deck) ? cloned.deck : [];
  cloned.hand = Array.isArray(cloned.hand) ? cloned.hand : [];
  cloned.board = Array.isArray(cloned.board) ? cloned.board : [];
  cloned.bcEvents = Array.isArray(cloned.bcEvents) ? cloned.bcEvents : [];
  cloned.graveyard = Array.isArray(cloned.graveyard) ? cloned.graveyard : [];
  cloned.hasteAuraUid = cloned.hasteAuraUid ?? null;
  cloned.pvpRole = cloned.pvpRole ?? null;
  cloned.structure = cloned.structure ?? null;
  return cloned;
}

export function adoptPvpSnapshot(
  wire: PvpWireState,
  myRole: PvpRole,
): { state: GameState; shouldStartMyTurn: boolean; combatLog: string[] } {
  const localPlayer = normalizePlayerState(myRole === "host" ? wire.host : wire.guest, "player", false);
  const remotePlayer = normalizePlayerState(myRole === "host" ? wire.guest : wire.host, "ai", true);

  const state: GameState = {
    uidCounter: wire.uidCounter,
    player: localPlayer,
    ai: remotePlayer,
    day: wire.day,
    hour: wire.hour,
    turnCount: wire.turnCount,
    over: Boolean(wire.over),
    started: true,
    turnStamp: wire.turnStamp,
    activeSide: wire.activeRole === myRole ? "player" : "ai",
    difficulty: "medio",
    tutorial: false,
    pvp: true,
    midnightWarnedDay: wire.midnightWarnedDay,
    pendingTarget: null,
    lastSummonedUid: null,
    aiTurnLosses: [],
    events: [],
    _spellDmg: false,
    _mirroring: false,
    _replayingBC: false,
  };

  return {
    state,
    shouldStartMyTurn: (wire.awaitingStart ?? null) === myRole && !wire.over,
    combatLog: Array.isArray(wire.log) ? [...wire.log] : [],
  };
}

export interface PvpRoomTransport {
  setRoom(code: string, data: Record<string, unknown>): Promise<void>;
  getRoom(code: string): Promise<Record<string, unknown> | null>;
  updateRoom(code: string, patch: Record<string, unknown>): Promise<void>;
  setPresence(code: string, role: PvpRole, present: boolean): Promise<void>;
  registerDisconnect?: (code: string, role: PvpRole) => Promise<void>;
  watchRoom(code: string, onData: (data: Record<string, unknown> | null) => void): () => void;
}

const PVP_SESSION_KEY = "g5c_pvp_session";

function savePvpSession(code: string, role: PvpRole): void {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.setItem(PVP_SESSION_KEY, JSON.stringify({ code, role }));
    }
  } catch {
    // ignore storage failures
  }
}

function readPvpSession(): { code: string; role: PvpRole } | null {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return null;
    const raw = window.sessionStorage.getItem(PVP_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { code?: unknown; role?: unknown };
    if (
      typeof parsed.code === "string" &&
      (parsed.role === "host" || parsed.role === "guest")
    ) {
      return { code: parsed.code, role: parsed.role };
    }
  } catch {
    // ignore invalid session JSON
  }
  return null;
}

function clearPvpSession(): void {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.removeItem(PVP_SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

function resolveHttpEmulatorUrl(): string | null {
  if (typeof window === "undefined") return null;
  const metaEnv = (import.meta as { env?: Record<string, unknown> }).env;
  if (!isLocalEmulatorAllowed({ isDev: Boolean(metaEnv?.DEV) })) return null;
  try {
    const param = new URLSearchParams(window.location.search).get("pvpEmulator");
    return parseLocalOrigin(param);
  } catch {
    return null;
  }
}

async function assertHttpOk(res: Response, fallback: string): Promise<void> {
  if (res.ok) return;
  let detail = fallback;
  try {
    const body = (await res.json()) as { error?: string };
    if (body?.error) detail = body.error;
  } catch {
    // keep fallback
  }
  throw new Error(detail);
}

function createHttpEmulatorTransport(baseUrl: string): PvpRoomTransport {
  return {
    async setRoom(code, data) {
      const res = await fetch(`${baseUrl}/rooms/${code}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      await assertHttpOk(res, `Falha ao criar sala ${code} no emulador.`);
    },

    async getRoom(code) {
      const res = await fetch(`${baseUrl}/rooms/${code}.json`);
      await assertHttpOk(res, `Falha ao ler sala ${code} no emulador.`);
      const val = (await res.json()) as Record<string, unknown> | null;
      return val && typeof val === "object" ? val : null;
    },

    async updateRoom(code, patch) {
      const res = await fetch(`${baseUrl}/rooms/${code}.json`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      await assertHttpOk(res, `Falha ao atualizar sala ${code} no emulador.`);
    },

    async setPresence(code, role, present) {
      const res = await fetch(`${baseUrl}/rooms/${code}/presence/${role}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(present),
      });
      await assertHttpOk(res, `Falha ao atualizar presença em ${code}.`);
    },

    watchRoom(code, onData) {
      let stopped = false;
      let lastSerialized = "";

      const poll = async () => {
        if (stopped) return;
        try {
          const res = await fetch(`${baseUrl}/rooms/${code}.json`);
          if (!res.ok || stopped) return;
          const val = (await res.json()) as Record<string, unknown> | null;
          if (stopped) return;
          const serialized = JSON.stringify(val ?? null);
          if (serialized !== lastSerialized) {
            lastSerialized = serialized;
            onData(val && typeof val === "object" ? val : null);
          }
        } catch {
          // ignore transient poll error
        }
      };

      void poll();
      const timer = setInterval(() => {
        void poll();
      }, 180);

      return () => {
        stopped = true;
        clearInterval(timer);
      };
    },
  };
}

async function resolveRoomTransport(): Promise<PvpRoomTransport | null> {
  const emulatorUrl = resolveHttpEmulatorUrl();
  if (emulatorUrl) {
    return createHttpEmulatorTransport(emulatorUrl);
  }

  const rtdb = await firebaseService.getDatabase();
  if (!rtdb) return null;

  return {
    async setRoom(code, data) {
      await rtdb.api.set(rtdb.api.ref(rtdb.db, `rooms/${code}`), data);
    },
    async getRoom(code) {
      const snap = await rtdb.api.get(rtdb.api.ref(rtdb.db, `rooms/${code}`));
      return snap.exists() ? (snap.val() as Record<string, unknown>) : null;
    },
    async updateRoom(code, patch) {
      await rtdb.api.update(rtdb.api.ref(rtdb.db, `rooms/${code}`), patch);
    },
    async setPresence(code, role, present) {
      await rtdb.api.set(rtdb.api.ref(rtdb.db, `rooms/${code}/presence/${role}`), present);
    },
    async registerDisconnect(code, role) {
      if (typeof rtdb.api.onDisconnect === "function") {
        await rtdb.api.onDisconnect(rtdb.api.ref(rtdb.db, `rooms/${code}/presence/${role}`)).set(false);
      }
    },
    watchRoom(code, onData) {
      return rtdb.api.onValue(rtdb.api.ref(rtdb.db, `rooms/${code}`), (snap) => {
        onData(snap.val() as Record<string, unknown> | null);
      });
    },
  };
}

export function createPvpController(customTransport?: PvpRoomTransport) {
  let state: PvpSnapshot = {
    status: "idle",
    roomCode: null,
    role: null,
    race: "elf",
    heroId: "sylvaris",
    opponentRace: null,
    opponentHeroId: null,
    opponentDeckIds: null,
    opponentConnected: false,
    rematch: { host: false, guest: false },
    initialRemoteState: null,
    message: null,
  };

  let activeTransport: PvpRoomTransport | null = customTransport ?? null;
  let lastSeenVersion = 0;
  let unsubscribeRoom: (() => void) | null = null;
  const listeners = new Set<() => void>();
  const remoteStateListeners = new Set<(wire: PvpWireState) => void>();

  async function ensureTransport(): Promise<PvpRoomTransport | null> {
    if (customTransport) return customTransport;
    if (activeTransport) return activeTransport;
    activeTransport = await resolveRoomTransport();
    return activeTransport;
  }

  function emit(patch?: Partial<PvpSnapshot>) {
    if (patch) state = { ...state, ...patch };
    listeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // isolate subscriber errors
      }
    });
  }

  function cleanupRoomListener() {
    if (unsubscribeRoom) {
      try {
        unsubscribeRoom();
      } catch {
        // ignore
      }
      unsubscribeRoom = null;
    }
  }

  function handleRoomSnapshot(raw: Record<string, unknown> | null) {
    if (!raw) return;
    const role = state.role;
    if (!role) return;

    const presence = (raw.presence as Record<string, unknown> | undefined) || {};
    const opponentPresent =
      role === "host"
        ? Boolean(presence.guest || raw.guestPresent)
        : Boolean(presence.host || raw.hostPresent);

    const oppRace = (role === "host" ? raw.guestRace : raw.hostRace) as FactionId | undefined;
    const oppHero = (role === "host" ? raw.guestHero : raw.hostHero) as string | undefined;
    const oppDeck = (role === "host" ? raw.guestDeck : raw.hostDeck) as string[] | undefined;

    const rawRematch = (raw.rematch as Record<string, unknown> | undefined) || {};
    const nextRematch = {
      host: Boolean(rawRematch.host),
      guest: Boolean(rawRematch.guest),
    };

    const wire = raw.state as PvpWireState | undefined;
    const alreadyStarted =
      (raw.status === "playing" || raw.status === "finished") && Boolean(wire);
    if (wire && typeof wire.v === "number" && wire.v > lastSeenVersion) {
      lastSeenVersion = wire.v;
      emit({ initialRemoteState: wire });
      remoteStateListeners.forEach((cb) => {
        try {
          cb(wire);
        } catch {
          // isolate remote listener error
        }
      });
    }

    emit({
      status: opponentPresent || alreadyStarted ? "connected" : "waiting",
      opponentConnected: opponentPresent,
      opponentRace: oppRace ?? state.opponentRace,
      opponentHeroId: oppHero ?? state.opponentHeroId,
      opponentDeckIds: Array.isArray(oppDeck) ? oppDeck : state.opponentDeckIds,
      rematch: nextRematch,
      message: opponentPresent
        ? `Oponente conectado na sala ${state.roomCode}!`
        : alreadyStarted
          ? `Reconectado à sala ${state.roomCode}. Aguardando retorno do oponente...`
          : `Sala ${state.roomCode} pronta. Compartilhe o código com seu adversário.`,
    });
  }

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    subscribeRemoteState(listener: (wire: PvpWireState) => void): () => void {
      remoteStateListeners.add(listener);
      return () => {
        remoteStateListeners.delete(listener);
      };
    },

    getSnapshot(): PvpSnapshot {
      return state;
    },

    getLastVersion(): number {
      return lastSeenVersion;
    },

    markVersion(version: number): void {
      if (version > lastSeenVersion) lastSeenVersion = version;
    },

    async createRoom(opts: { race: FactionId; heroId: string; deckIds: string[] }): Promise<{ ok: boolean; code?: string }> {
      cleanupRoomListener();
      lastSeenVersion = 0;
      const code = generateRoomCode();
      emit({
        status: "creating",
        roomCode: code,
        role: "host",
        race: opts.race,
        heroId: opts.heroId,
        opponentRace: null,
        opponentHeroId: null,
        opponentDeckIds: null,
        opponentConnected: false,
        rematch: { host: false, guest: false },
        initialRemoteState: null,
        message: "Preparando sala PvP...",
      });

      const transport = await ensureTransport();
      if (!transport) {
        emit({
          status: "error",
          message: "Não foi possível conectar ao Firebase Realtime Database. Verifique a internet.",
        });
        return { ok: false };
      }

      try {
        await transport.setRoom(code, {
          v: 0,
          createdAt: Date.now(),
          status: "waiting",
          hostRace: opts.race,
          hostHero: opts.heroId,
          hostDeck: opts.deckIds,
          presence: { host: true, guest: false },
        });
        await transport.registerDisconnect?.(code, "host").catch(() => {});
        savePvpSession(code, "host");

        unsubscribeRoom = transport.watchRoom(code, (raw) => {
          handleRoomSnapshot(raw);
        });

        emit({
          status: "waiting",
          roomCode: code,
          message: `Sala ${code} criada. Aguardando adversário...`,
        });
        return { ok: true, code };
      } catch (err) {
        emit({
          status: "error",
          message: err instanceof Error ? err.message : "Erro ao criar sala PvP.",
        });
        return { ok: false };
      }
    },

    async joinRoom(rawCode: string, opts: { race: FactionId; heroId: string; deckIds?: string[] }): Promise<{ ok: boolean }> {
      const code = normalizeRoomCode(rawCode);
      if (!isValidRoomCode(code)) {
        emit({ status: "error", message: "Informe um código válido de 4 caracteres." });
        return { ok: false };
      }
      const savedSession = readPvpSession();
      if (savedSession && savedSession.code === code && savedSession.role === "host") {
        return this.reconnectRoom(code, "host");
      }

      cleanupRoomListener();
      lastSeenVersion = 0;
      emit({
        status: "joining",
        roomCode: code,
        role: "guest",
        race: opts.race,
        heroId: opts.heroId,
        opponentRace: null,
        opponentHeroId: null,
        opponentDeckIds: null,
        opponentConnected: false,
        rematch: { host: false, guest: false },
        initialRemoteState: null,
        message: `Conectando à sala ${code}...`,
      });

      const transport = await ensureTransport();
      if (!transport) {
        emit({
          status: "error",
          message: "Firebase Realtime Database indisponível neste momento.",
        });
        return { ok: false };
      }

      try {
        const roomData = await transport.getRoom(code);
        if (!roomData) {
          emit({
            status: "error",
            roomCode: null,
            role: null,
            message: `Sala ${code} não encontrada.`,
          });
          return { ok: false };
        }

        const alreadyPlaying =
          (roomData.status === "playing" || roomData.status === "finished") && Boolean(roomData.state);
        if (alreadyPlaying) {
          await transport.updateRoom(code, { "presence/guest": true });
          const existingRace = (roomData.guestRace as FactionId | undefined) ?? opts.race;
          const existingHero = (roomData.guestHero as string | undefined) ?? opts.heroId;
          emit({ race: existingRace, heroId: existingHero });
        } else {
          await transport.updateRoom(code, {
            guestRace: opts.race,
            guestHero: opts.heroId,
            guestDeck: opts.deckIds ?? [],
            "presence/guest": true,
          });
        }
        await transport.registerDisconnect?.(code, "guest").catch(() => {});
        savePvpSession(code, "guest");

        unsubscribeRoom = transport.watchRoom(code, (raw) => {
          handleRoomSnapshot(raw);
        });

        handleRoomSnapshot(roomData);
        emit({
          status: "connected",
          roomCode: code,
          opponentConnected: true,
          message: alreadyPlaying ? `Reconectado à sala ${code}!` : `Conectado à sala ${code}!`,
        });
        return { ok: true };
      } catch (err) {
        emit({
          status: "error",
          message: err instanceof Error ? err.message : "Erro ao entrar na sala PvP.",
        });
        return { ok: false };
      }
    },

    async reconnectRoom(rawCode: string, role: PvpRole): Promise<{ ok: boolean }> {
      const code = normalizeRoomCode(rawCode);
      if (!isValidRoomCode(code)) {
        emit({ status: "error", message: "Informe um código válido de 4 caracteres." });
        return { ok: false };
      }
      cleanupRoomListener();
      lastSeenVersion = 0;

      const transport = await ensureTransport();
      if (!transport) {
        emit({ status: "error", message: "Firebase Realtime Database indisponível neste momento." });
        return { ok: false };
      }

      try {
        const roomData = await transport.getRoom(code);
        if (!roomData) {
          emit({ status: "error", roomCode: null, role: null, message: `Sala ${code} não encontrada.` });
          return { ok: false };
        }

        const myRace = ((role === "host" ? roomData.hostRace : roomData.guestRace) as FactionId | undefined) ?? state.race;
        const myHero = ((role === "host" ? roomData.hostHero : roomData.guestHero) as string | undefined) ?? state.heroId;

        emit({
          status: "joining",
          roomCode: code,
          role,
          race: myRace,
          heroId: myHero,
          opponentRace: null,
          opponentHeroId: null,
          opponentDeckIds: null,
          opponentConnected: false,
          rematch: { host: false, guest: false },
          initialRemoteState: null,
          message: `Reconectando à sala ${code}...`,
        });

        await transport.setPresence(code, role, true);
        await transport.registerDisconnect?.(code, role).catch(() => {});
        savePvpSession(code, role);
        unsubscribeRoom = transport.watchRoom(code, (raw) => {
          handleRoomSnapshot(raw);
        });

        handleRoomSnapshot(roomData);
        return { ok: true };
      } catch (err) {
        emit({
          status: "error",
          message: err instanceof Error ? err.message : "Erro ao reconectar na sala PvP.",
        });
        return { ok: false };
      }
    },

    async requestRematch(): Promise<void> {
      const code = state.roomCode;
      const role = state.role;
      if (!code || !role) return;
      const transport = await ensureTransport().catch(() => null);
      if (!transport) return;
      await transport.updateRoom(code, { [`rematch/${role}`]: true }).catch(() => {});
    },

    async clearRematch(): Promise<void> {
      const code = state.roomCode;
      if (!code) return;
      const transport = await ensureTransport().catch(() => null);
      if (!transport) return;
      await transport.updateRoom(code, { rematch: { host: false, guest: false } }).catch(() => {});
    },

    async publishState(wire: PvpWireState): Promise<void> {
      const code = state.roomCode;
      if (!code) return;
      if (wire.v > lastSeenVersion) lastSeenVersion = wire.v;
      const transport = await ensureTransport().catch(() => null);
      if (!transport) return;
      const patch: Record<string, unknown> = {
        state: wire,
        status: wire.over ? "finished" : "playing",
      };
      if (wire.lastAction?.kind === "rematch") {
        patch.rematch = { host: false, guest: false };
      }
      await transport.updateRoom(code, patch).catch(() => {});
    },

    async leaveRoom(): Promise<void> {
      const code = state.roomCode;
      const role = state.role;
      cleanupRoomListener();
      clearPvpSession();
      lastSeenVersion = 0;
      if (code && role) {
        const transport = await ensureTransport().catch(() => null);
        if (transport) {
          await transport.setPresence(code, role, false).catch(() => {});
        }
      }
      emit({
        status: "idle",
        roomCode: null,
        role: null,
        opponentRace: null,
        opponentHeroId: null,
        opponentDeckIds: null,
        opponentConnected: false,
        rematch: { host: false, guest: false },
        initialRemoteState: null,
        message: null,
      });
    },
  };
}

export const pvpController = createPvpController();
export type PvpController = ReturnType<typeof createPvpController>;
