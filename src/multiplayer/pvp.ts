import type {
  GameEvent,
  GameState,
  MinionInstance,
  OpeningPhase,
  PlayerState,
  StructureState,
  TurnPhase,
} from "@engine/types";
import type { FactionId } from "@factions/types";
import {
  createAuthoritativePvpClient,
  mergePublicAndPrivateView,
  normalizePrivateHand,
  normalizePublicView,
  resolveAuthoritativeServerUrl,
  type MergedMatchView,
} from "@multiplayer/authoritativeClient";
import type { AuthoritativePrivateHandView, AuthoritativePublicView, MatchIntent } from "@server/types";
import { firebaseService } from "@services/firebase";
import { isLocalEmulatorAllowed, parseLocalOrigin } from "@services/localEmulator";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export type PvpRole = "host" | "guest";
export type PvpStatus = "idle" | "creating" | "waiting" | "joining" | "connected" | "error";
export type PvpMode = "legacy-rtdb" | "authoritative";

export interface PvpWireAction {
  kind: string;
  detail: string;
}

/** Estado visível de um lado num passo da ação (sem mão/deck inteiros). */
export interface PvpWirePlayerStep {
  hp: number;
  maxHp: number;
  elixir: number;
  shield: number;
  heroPowerUsed: boolean;
  handCount: number;
  deckCount: number;
  board: MinionInstance[];
  structure: StructureState | null;
}

/**
 * Um movimento da ação de quem jogou (Ricardo, 2026-12-22: no PvP ele
 * precisa ver cada movimento do oponente, um por um). O evento vem na
 * perspectiva de quem agiu (player = autor, enemy = outro) e o snapshot
 * compacto é o campo logo depois daquele evento; quem recebe inverte os
 * lados e reproduz passo a passo antes de mostrar o estado final.
 */
export interface PvpWireStep {
  ev: GameEvent;
  day: number;
  hour: number;
  turnPhase: TurnPhase;
  over: boolean;
  host: PvpWirePlayerStep;
  guest: PvpWirePlayerStep;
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
  turnPhase?: TurnPhase;
  openingPhase?: OpeningPhase;
  uidCounter: number;
  midnightWarnedDay: number;
  host: PlayerState;
  guest: PlayerState;
  log: string[];
  lastAction?: PvpWireAction | null;
  /** Quem executou a ação dos passos (o outro lado reproduz). */
  actionActorRole?: PvpRole | null;
  actionSteps?: PvpWireStep[] | null;
}

export interface PvpSnapshot {
  mode: PvpMode;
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
  authoritativeView: MergedMatchView | null;
  message: string | null;
}

export function isAuthoritativeMode(): boolean {
  return Boolean(resolveAuthoritativeServerUrl());
}

export function isPvpEnabledForEnvironment(): boolean {
  // PvP liberado por Ricardo (2026-12-17): fluxo de sala existente no online.
  return true;
  if (isAuthoritativeMode()) return true;
  if (resolveHttpEmulatorUrl()) return true;
  if (typeof window !== "undefined" && isLocalEmulatorAllowed()) {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("rtdbEmulator") || params.get("pvpTest") === "1") {
        return true;
      }
    } catch {
      // ignore
    }
  }
  return false;
}

export function generateRoomCode(rng: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += ROOM_CODE_ALPHABET.charAt(Math.floor(rng() * ROOM_CODE_ALPHABET.length));
  }
  return out;
}

export function normalizeCodeForMode(input: string, authoritative = isAuthoritativeMode()): string {
  const maxLen = authoritative ? 6 : 4;
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, maxLen);
}

export function isValidCodeForMode(code: string, authoritative = isAuthoritativeMode()): boolean {
  return authoritative ? /^[A-HJ-NP-Z2-9]{6}$/.test(code) : /^[A-HJ-NP-Z2-9]{4}$/.test(code);
}

export function normalizeRoomCode(input: string): string {
  return normalizeCodeForMode(input, false);
}

export function isValidRoomCode(code: string): boolean {
  return isValidCodeForMode(code, false);
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

export function otherPvpRole(role: PvpRole): PvpRole {
  return role === "host" ? "guest" : "host";
}

function playerStep(p: PlayerState): PvpWirePlayerStep {
  return deepClone({
    hp: p.hp,
    maxHp: p.maxHp,
    elixir: p.elixir,
    shield: p.shield,
    heroPowerUsed: p.heroPowerUsed,
    handCount: p.hand.length,
    deckCount: p.deck.length,
    board: p.board,
    structure: p.structure,
  });
}

export function buildPvpSnapshot(
  state: GameState,
  myRole: PvpRole,
  prevVersion: number,
  matchId: number,
  combatLog: string[],
  awaitingStart: PvpRole | null,
  lastAction: PvpWireAction | null = null,
  actionSteps: Array<{ ev: GameEvent; snap: GameState }> | null = null,
): PvpWireState {
  const hostPlayer = deepClone(myRole === "host" ? state.player : state.ai);
  const guestPlayer = deepClone(myRole === "host" ? state.ai : state.player);

  // Passos gravados na perspectiva de quem agiu (player = autor): o lado
  // do autor vai para host/guest conforme o papel dele na sala.
  const wireSteps: PvpWireStep[] | null = actionSteps?.length
    ? actionSteps.slice(0, 80).map(({ ev, snap }) => ({
        ev: deepClone(ev),
        day: snap.day,
        hour: snap.hour,
        turnPhase: snap.turnPhase,
        over: Boolean(snap.over),
        host: playerStep(myRole === "host" ? snap.player : snap.ai),
        guest: playerStep(myRole === "host" ? snap.ai : snap.player),
      }))
    : null;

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
    turnPhase: state.turnPhase,
    openingPhase: state.openingPhase ?? "playing",
    uidCounter: state.uidCounter,
    midnightWarnedDay: state.midnightWarnedDay,
    host: hostPlayer,
    guest: guestPlayer,
    log: combatLog.slice(-60),
    lastAction,
    actionActorRole: wireSteps ? myRole : null,
    actionSteps: wireSteps,
  };
}

/** Inverte os lados de um evento: autor (player) vira oponente (enemy). */
export function flipPvpEvent(ev: GameEvent): GameEvent {
  const flip = (side: "player" | "enemy"): "player" | "enemy" => (side === "player" ? "enemy" : "player");
  switch (ev.type) {
    case "dmgHero":
    case "sunHero":
    case "healHero":
    case "spellCast":
    case "summon":
    case "structSummon":
    case "structAct":
    case "structGone":
      return { ...ev, side: flip(ev.side) };
    case "attack":
      return { ...ev, attackerSide: flip(ev.attackerSide) };
    case "ability":
      return {
        ...ev,
        side: flip(ev.side),
        targets: ev.targets?.map((t) =>
          t.kind === "hero" ? { kind: "hero" as const, side: flip(t.side) } : t,
        ),
      };
    case "gameOver":
      return {
        ...ev,
        result: ev.result === "win" ? "lose" : ev.result === "lose" ? "win" : "draw",
      };
    default:
      return { ...ev };
  }
}

function normalizePlayerState(
  raw: PlayerState,
  side: "player" | "ai",
  isRemote: boolean,
  openingPhase: OpeningPhase,
): PlayerState {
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
  // Snapshots antigos não tinham abertura/mulligan: partida já em andamento.
  cloned.mulliganDone =
    typeof cloned.mulliganDone === "boolean" ? cloned.mulliganDone : openingPhase !== "mulligan";
  cloned.heroChoiceDone =
    typeof cloned.heroChoiceDone === "boolean" ? cloned.heroChoiceDone : openingPhase !== "heroSelect";
  cloned.cardsRescued = typeof cloned.cardsRescued === "number" ? cloned.cardsRescued : cloned.hand.length;
  cloned.fatigue = typeof cloned.fatigue === "number" ? cloned.fatigue : 0;
  cloned.turnsTaken = typeof cloned.turnsTaken === "number" ? cloned.turnsTaken : 0;
  cloned.elixir = typeof cloned.elixir === "number" ? cloned.elixir : 0;
  cloned.shield = typeof cloned.shield === "number" ? cloned.shield : 0;
  cloned.heroPowerUsed = Boolean(cloned.heroPowerUsed);
  cloned.isSecond = Boolean(cloned.isSecond);
  cloned.skipNextElixirGrant = Boolean(cloned.skipNextElixirGrant);
  cloned.sunPaidOpening = Boolean(cloned.sunPaidOpening);
  return cloned;
}

export function adoptPvpSnapshot(
  wire: PvpWireState,
  myRole: PvpRole,
): { state: GameState; shouldStartMyTurn: boolean; combatLog: string[] } {
  const openingPhase: OpeningPhase =
    wire.openingPhase === "heroSelect" || wire.openingPhase === "mulligan" ? wire.openingPhase : "playing";
  const localPlayer = normalizePlayerState(
    myRole === "host" ? wire.host : wire.guest,
    "player",
    false,
    openingPhase,
  );
  const remotePlayer = normalizePlayerState(
    myRole === "host" ? wire.guest : wire.host,
    "ai",
    true,
    openingPhase,
  );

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
    turnPhase: wire.turnPhase === "attacks" ? "attacks" : "main",
    openingPhase,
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
    mode: isAuthoritativeMode() ? "authoritative" : "legacy-rtdb",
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
    authoritativeView: null,
    message: null,
  };

  let activeTransport: PvpRoomTransport | null = customTransport ?? null;
  let lastSeenVersion = 0;
  let lastAuthAppliedVersion = -1;
  let unsubscribeRoom: (() => void) | null = null;
  let unsubAuthPublic: (() => void) | null = null;
  let unsubAuthHand: (() => void) | null = null;
  let authPublic: AuthoritativePublicView | null = null;
  let authHand: AuthoritativePrivateHandView | null = null;
  let activeAuthUid: string | null = null;

  const listeners = new Set<() => void>();
  const remoteStateListeners = new Set<(wire: PvpWireState) => void>();
  const authoritativeViewListeners = new Set<(view: MergedMatchView) => void>();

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
    if (unsubAuthPublic) {
      try {
        unsubAuthPublic();
      } catch {
        // ignore
      }
      unsubAuthPublic = null;
    }
    if (unsubAuthHand) {
      try {
        unsubAuthHand();
      } catch {
        // ignore
      }
      unsubAuthHand = null;
    }
    authPublic = null;
    authHand = null;
    activeAuthUid = null;
    lastAuthAppliedVersion = -1;
  }

  function syncAuthoritativeState() {
    if (!authPublic || !activeAuthUid) return;
    const role: PvpRole = authPublic.hostUid === activeAuthUid ? "host" : "guest";
    const oppView = role === "host" ? authPublic.guest : authPublic.host;
    const opponentPresent = Boolean(authPublic.guestUid);

    let merged: MergedMatchView | null = state.authoritativeView;
    if (authHand && authHand.v === authPublic.v && authPublic.v > lastAuthAppliedVersion) {
      const nextMerged = mergePublicAndPrivateView(authPublic, authHand, activeAuthUid);
      if (nextMerged) {
        lastAuthAppliedVersion = authPublic.v;
        merged = nextMerged;
        authoritativeViewListeners.forEach((cb) => {
          try {
            cb(nextMerged);
          } catch {
            // isolate subscriber errors
          }
        });
      }
    }

    emit({
      mode: "authoritative",
      role,
      status: opponentPresent ? "connected" : "waiting",
      opponentConnected: opponentPresent,
      opponentRace: oppView?.race ?? state.opponentRace,
      opponentHeroId: oppView?.heroId ?? state.opponentHeroId,
      rematch: {
        host: Boolean(authPublic.rematch.host),
        guest: Boolean(authPublic.rematch.guest),
      },
      authoritativeView: merged,
      message: opponentPresent
        ? `Sala ${authPublic.matchId} pronta (modo autoritativo).`
        : `Sala autoritativa ${authPublic.matchId} criada. Aguardando adversário...`,
    });
  }

  async function watchAuthoritativeRoom(matchId: string, uid: string): Promise<boolean> {
    const rtdb = await firebaseService.getDatabase();
    if (!rtdb) return false;
    activeAuthUid = uid;

    unsubAuthPublic = rtdb.api.onValue(rtdb.api.ref(rtdb.db, `matches_public/${matchId}`), (snap) => {
      const parsed = normalizePublicView(snap.val());
      if (parsed) {
        authPublic = parsed;
        syncAuthoritativeState();
      }
    });

    unsubAuthHand = rtdb.api.onValue(rtdb.api.ref(rtdb.db, `matches_hands/${matchId}/${uid}`), (snap) => {
      const parsed = normalizePrivateHand(snap.val());
      if (parsed) {
        authHand = parsed;
        syncAuthoritativeState();
      }
    });

    return true;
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

    subscribeAuthoritativeView(listener: (view: MergedMatchView) => void): () => void {
      authoritativeViewListeners.add(listener);
      return () => {
        authoritativeViewListeners.delete(listener);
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

    async sendAuthoritativeIntent(intent: MatchIntent): Promise<{ ok: boolean; error?: string }> {
      const serverUrl = resolveAuthoritativeServerUrl();
      const code = state.roomCode;
      if (!serverUrl || !code) {
        return { ok: false, error: "Servidor autoritativo não configurado." };
      }
      const token = await firebaseService.getIdToken();
      const uid = firebaseService.getCurrentUid();
      if (!token || !uid) {
        return { ok: false, error: "Faça login antes de enviar jogadas autoritativas." };
      }
      try {
        const client = createAuthoritativePvpClient({
          baseUrl: serverUrl,
          getIdToken: () => firebaseService.getIdToken(),
          requireLocalDev: isLocalEmulatorAllowed(),
        });
        const res = await client.sendIntent(code, intent);
        authPublic = res.publicView;
        if (res.privateHand) {
          authHand = res.privateHand;
        }
        activeAuthUid = uid;
        syncAuthoritativeState();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Ação rejeitada pelo servidor." };
      }
    },

    async createRoom(opts: { race: FactionId; heroId: string; deckIds: string[] }): Promise<{ ok: boolean; code?: string }> {
      if (!customTransport && !isPvpEnabledForEnvironment()) {
        emit({
          status: "error",
          message: "PvP Online restrito ao ambiente de testes até a ativação do servidor autoritativo.",
        });
        return { ok: false };
      }
      cleanupRoomListener();
      lastSeenVersion = 0;

      const serverUrl = resolveAuthoritativeServerUrl();
      if (serverUrl && !customTransport) {
        emit({
          mode: "authoritative",
          status: "creating",
          roomCode: null,
          role: "host",
          race: opts.race,
          heroId: opts.heroId,
          opponentRace: null,
          opponentHeroId: null,
          opponentDeckIds: null,
          opponentConnected: false,
          rematch: { host: false, guest: false },
          initialRemoteState: null,
          authoritativeView: null,
          message: "Criando sala no servidor autoritativo...",
        });

        const token = await firebaseService.getIdToken();
        const uid = firebaseService.getCurrentUid();
        if (!token || !uid) {
          emit({
            status: "error",
            message: "Entre ou crie uma conta na tela Conta para jogar no modo autoritativo.",
          });
          return { ok: false };
        }

        try {
          const client = createAuthoritativePvpClient({
            baseUrl: serverUrl,
            getIdToken: () => firebaseService.getIdToken(),
            requireLocalDev: isLocalEmulatorAllowed(),
          });
          const created = await client.createMatch({
            race: opts.race,
            heroId: opts.heroId,
            deckIds: opts.deckIds,
          });
          savePvpSession(created.matchId, "host");
          emit({
            mode: "authoritative",
            status: "waiting",
            roomCode: created.matchId,
            role: "host",
            message: `Sala autoritativa ${created.matchId} criada. Aguardando adversário...`,
          });
          await watchAuthoritativeRoom(created.matchId, uid);
          return { ok: true, code: created.matchId };
        } catch (err) {
          emit({
            status: "error",
            message: err instanceof Error ? err.message : "Erro ao criar sala autoritativa.",
          });
          return { ok: false };
        }
      }

      const code = generateRoomCode();
      emit({
        mode: "legacy-rtdb",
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
        authoritativeView: null,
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
      if (!customTransport && !isPvpEnabledForEnvironment()) {
        emit({
          status: "error",
          message: "PvP Online restrito ao ambiente de testes até a ativação do servidor autoritativo.",
        });
        return { ok: false };
      }
      const serverUrl = resolveAuthoritativeServerUrl();
      if (serverUrl && !customTransport) {
        const code = normalizeCodeForMode(rawCode, true);
        if (!isValidCodeForMode(code, true)) {
          emit({ status: "error", message: "Informe um código válido de 6 caracteres." });
          return { ok: false };
        }
        cleanupRoomListener();
        lastSeenVersion = 0;

        emit({
          mode: "authoritative",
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
          authoritativeView: null,
          message: `Conectando à sala autoritativa ${code}...`,
        });

        const token = await firebaseService.getIdToken();
        const uid = firebaseService.getCurrentUid();
        if (!token || !uid) {
          emit({
            status: "error",
            message: "Entre ou crie uma conta na tela Conta para entrar em sala autoritativa.",
          });
          return { ok: false };
        }

        const savedSession = readPvpSession();
        if (savedSession && savedSession.code === code) {
          emit({
            mode: "authoritative",
            roomCode: code,
            role: savedSession.role,
            message: `Reconectando à sala autoritativa ${code}...`,
          });
          const okWatch = await watchAuthoritativeRoom(code, uid);
          if (!okWatch) {
            emit({ status: "error", message: "Firebase RTDB indisponível na reconexão." });
            return { ok: false };
          }
          return { ok: true };
        }

        try {
          const client = createAuthoritativePvpClient({
            baseUrl: serverUrl,
            getIdToken: () => firebaseService.getIdToken(),
            requireLocalDev: isLocalEmulatorAllowed(),
          });
          const joined = await client.joinMatch(code, {
            race: opts.race,
            heroId: opts.heroId,
            deckIds: opts.deckIds ?? [],
          });
          savePvpSession(code, "guest");
          emit({ roomCode: code, role: "guest" });
          authPublic = joined.publicView;
          authHand = joined.privateHand;
          activeAuthUid = uid;
          syncAuthoritativeState();
          await watchAuthoritativeRoom(code, uid);
          return { ok: true };
        } catch (err) {
          emit({
            status: "error",
            message: err instanceof Error ? err.message : "Erro ao entrar na sala autoritativa.",
          });
          return { ok: false };
        }
      }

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
      if (state.mode === "authoritative" && resolveAuthoritativeServerUrl()) {
        await this.sendAuthoritativeIntent({ type: "requestRematch" });
        return;
      }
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
      const prevMode = state.mode;
      cleanupRoomListener();
      clearPvpSession();
      lastSeenVersion = 0;
      if (prevMode === "legacy-rtdb" && code && role) {
        const transport = await ensureTransport().catch(() => null);
        if (transport) {
          await transport.setPresence(code, role, false).catch(() => {});
        }
      }
      emit({
        mode: isAuthoritativeMode() ? "authoritative" : "legacy-rtdb",
        status: "idle",
        roomCode: null,
        role: null,
        opponentRace: null,
        opponentHeroId: null,
        opponentDeckIds: null,
        opponentConnected: false,
        rematch: { host: false, guest: false },
        initialRemoteState: null,
        authoritativeView: null,
        message: null,
      });
    },
  };
}

export const pvpController = createPvpController();
export type PvpController = ReturnType<typeof createPvpController>;
