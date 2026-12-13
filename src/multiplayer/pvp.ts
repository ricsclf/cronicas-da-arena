import type { FactionId } from "@factions/types";
import { firebaseService } from "@services/firebase";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export type PvpRole = "host" | "guest";
export type PvpStatus = "idle" | "creating" | "waiting" | "joining" | "connected" | "error";

export interface PvpSnapshot {
  status: PvpStatus;
  roomCode: string | null;
  role: PvpRole | null;
  race: FactionId;
  heroId: string;
  opponentConnected: boolean;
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

export function createPvpController() {
  let state: PvpSnapshot = {
    status: "idle",
    roomCode: null,
    role: null,
    race: "elf",
    heroId: "sylvaris",
    opponentConnected: false,
    message: null,
  };

  let unsubscribeRoom: (() => void) | null = null;
  const listeners = new Set<() => void>();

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

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    getSnapshot(): PvpSnapshot {
      return state;
    },

    async createRoom(opts: { race: FactionId; heroId: string; deckIds: string[] }): Promise<{ ok: boolean; code?: string }> {
      cleanupRoomListener();
      const code = generateRoomCode();
      emit({
        status: "creating",
        roomCode: code,
        role: "host",
        race: opts.race,
        heroId: opts.heroId,
        opponentConnected: false,
        message: "Preparando sala PvP...",
      });

      const rtdb = await firebaseService.getDatabase();
      if (!rtdb) {
        emit({
          status: "error",
          message: "Não foi possível conectar ao Firebase Realtime Database. Verifique a internet.",
        });
        return { ok: false };
      }

      try {
        const roomRef = rtdb.api.ref(rtdb.db, `rooms/${code}`);
        await rtdb.api.set(roomRef, {
          v: 0,
          createdAt: Date.now(),
          hostRace: opts.race,
          hostHero: opts.heroId,
          hostDeckCount: opts.deckIds.length,
          hostPresent: true,
          guestPresent: false,
        });

        const guestRef = rtdb.api.ref(rtdb.db, `rooms/${code}/guestPresent`);
        unsubscribeRoom = rtdb.api.onValue(guestRef, (snap) => {
          const present = Boolean(snap.val());
          emit({
            status: present ? "connected" : "waiting",
            opponentConnected: present,
            message: present
              ? `Oponente conectado na sala ${code}!`
              : `Sala ${code} pronta. Compartilhe o código com seu adversário.`,
          });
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

    async joinRoom(rawCode: string, opts: { race: FactionId; heroId: string }): Promise<{ ok: boolean }> {
      const code = normalizeRoomCode(rawCode);
      if (!isValidRoomCode(code)) {
        emit({ status: "error", message: "Informe um código válido de 4 caracteres." });
        return { ok: false };
      }
      cleanupRoomListener();
      emit({
        status: "joining",
        roomCode: code,
        role: "guest",
        race: opts.race,
        heroId: opts.heroId,
        opponentConnected: false,
        message: `Conectando à sala ${code}...`,
      });

      const rtdb = await firebaseService.getDatabase();
      if (!rtdb) {
        emit({
          status: "error",
          message: "Firebase Realtime Database indisponível neste momento.",
        });
        return { ok: false };
      }

      try {
        const roomRef = rtdb.api.ref(rtdb.db, `rooms/${code}`);
        const snap = await rtdb.api.get(roomRef);
        if (!snap.exists()) {
          emit({
            status: "error",
            roomCode: null,
            role: null,
            message: `Sala ${code} não encontrada.`,
          });
          return { ok: false };
        }
        await rtdb.api.update(roomRef, {
          guestRace: opts.race,
          guestHero: opts.heroId,
          guestPresent: true,
        });
        emit({
          status: "connected",
          roomCode: code,
          opponentConnected: true,
          message: `Conectado à sala ${code}!`,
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

    async leaveRoom(): Promise<void> {
      const code = state.roomCode;
      const role = state.role;
      cleanupRoomListener();
      if (code && role) {
        const rtdb = await firebaseService.getDatabase().catch(() => null);
        if (rtdb) {
          const field = role === "host" ? "hostPresent" : "guestPresent";
          await rtdb.api.set(rtdb.api.ref(rtdb.db, `rooms/${code}/${field}`), false).catch(() => {});
        }
      }
      emit({
        status: "idle",
        roomCode: null,
        role: null,
        opponentConnected: false,
        message: null,
      });
    },
  };
}

export const pvpController = createPvpController();
