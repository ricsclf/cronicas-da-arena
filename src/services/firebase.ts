import type { FactionId } from "@factions/types";
import { progressionService, type PlayerProgress } from "@services/progression";

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCmkZh98CmxfTapLNH0I8eGxnH9FEvSmoE",
  authDomain: "jogo-de-cartas-pvp.firebaseapp.com",
  databaseURL: "https://jogo-de-cartas-pvp-default-rtdb.firebaseio.com",
  projectId: "jogo-de-cartas-pvp",
  storageBucket: "jogo-de-cartas-pvp.firebasestorage.app",
  messagingSenderId: "1087336272536",
  appId: "1:1087336272536:web:5c2d30cbab214a3b88b6ed",
} as const;

export interface AccountUserSummary {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export interface AccountSnapshot {
  mode: "guest" | "authenticated";
  status: "idle" | "connecting" | "ready" | "error";
  syncStatus: "local" | "syncing" | "synced" | "offline-error";
  user: AccountUserSummary | null;
  createdAt: number | null;
  error: string | null;
}

function friendlyFirebaseError(err: unknown): string {
  const code = typeof err === "object" && err && "code" in err ? String((err as { code: unknown }).code) : "";
  switch (code) {
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "E-mail ou senha incorretos.";
    case "auth/user-not-found":
      return "Nenhuma conta encontrada com esse e-mail.";
    case "auth/email-already-in-use":
      return "Este e-mail já está cadastrado.";
    case "auth/weak-password":
      return "Use uma senha com pelo menos 6 caracteres.";
    case "auth/invalid-email":
      return "Informe um endereço de e-mail válido.";
    case "auth/popup-closed-by-user":
      return "Login com Google cancelado.";
    case "auth/network-request-failed":
      return "Sem conexão com a internet. Você continua jogando como visitante.";
    default:
      return err instanceof Error && err.message
        ? err.message
        : "Serviço de contas indisponível no momento — o modo visitante segue funcionando.";
  }
}

export function createFirebaseService() {
  let snapshot: AccountSnapshot = {
    mode: "guest",
    status: "idle",
    syncStatus: "local",
    user: null,
    createdAt: null,
    error: null,
  };

  let initialized = false;
  let authApi: typeof import("firebase/auth") | null = null;
  let dbApi: typeof import("firebase/database") | null = null;
  let authInstance: import("firebase/auth").Auth | null = null;
  let dbInstance: import("firebase/database").Database | null = null;

  const listeners = new Set<() => void>();

  function emit(patch?: Partial<AccountSnapshot>) {
    if (patch) {
      snapshot = { ...snapshot, ...patch };
    }
    listeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // isolate subscriber error
      }
    });
  }

  let emulatorConnected = false;

  function resolveRtdbEmulatorTarget(): { host: string; port: number } | null {
    const envHost = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_FIREBASE_DATABASE_EMULATOR_HOST;
    let raw = envHost?.trim() || "";
    if (!raw && typeof window !== "undefined") {
      try {
        const param = new URLSearchParams(window.location.search).get("rtdbEmulator");
        if (param) raw = param.trim();
      } catch {
        // ignore URL parse error
      }
    }
    if (!raw) return null;
    const cleaned = raw.replace(/^https?:\/\//i, "");
    const [host, portStr] = cleaned.split(":");
    const port = Number(portStr || "9000");
    if (!host || !Number.isFinite(port) || port <= 0) return null;
    return { host, port };
  }

  async function ensureInitialized() {
    if (initialized && authInstance && dbInstance && authApi && dbApi) {
      return { authApi, dbApi, auth: authInstance, db: dbInstance };
    }

    emit({ status: "connecting", error: null });
    try {
      const [appMod, authMod, dbMod] = await Promise.all([
        import("firebase/app"),
        import("firebase/auth"),
        import("firebase/database"),
      ]);

      const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(FIREBASE_CONFIG);
      authInstance = authMod.getAuth(app);
      dbInstance = dbMod.getDatabase(app);
      const emulatorTarget = resolveRtdbEmulatorTarget();
      if (emulatorTarget && !emulatorConnected && typeof dbMod.connectDatabaseEmulator === "function") {
        dbMod.connectDatabaseEmulator(dbInstance, emulatorTarget.host, emulatorTarget.port);
        emulatorConnected = true;
      }
      authApi = authMod;
      dbApi = dbMod;

      if (!initialized) {
        initialized = true;
        authMod.onAuthStateChanged(authInstance, (user) => {
          if (!user) {
            emit({
              mode: "guest",
              status: "ready",
              syncStatus: "local",
              user: null,
              createdAt: null,
              error: null,
            });
            return;
          }
          emit({
            mode: "authenticated",
            status: "ready",
            user: {
              uid: user.uid,
              email: user.email,
              displayName: user.displayName,
            },
            error: null,
          });
          void loadOrCreateRemoteProfile(user);
        });
      }

      emit({ status: "ready" });
      return { authApi, dbApi, auth: authInstance, db: dbInstance };
    } catch (err) {
      emit({
        status: "error",
        syncStatus: "offline-error",
        error: friendlyFirebaseError(err),
      });
      return null;
    }
  }

  async function loadOrCreateRemoteProfile(user: import("firebase/auth").User) {
    if (!dbInstance || !dbApi) return;
    emit({ syncStatus: "syncing" });
    try {
      const userRef = dbApi.ref(dbInstance, `users/${user.uid}`);
      const snap = await dbApi.get(userRef);
      if (snap.exists()) {
        const val = snap.val() as {
          progresso?: unknown;
          criadoEm?: number;
        };
        if (val.progresso) {
          progressionService.applyCloudProgress(val.progresso);
        } else {
          await syncProfileToCloud(user.uid, progressionService.getSnapshot().prog);
        }
        emit({
          syncStatus: "synced",
          createdAt: typeof val.criadoEm === "number" ? val.criadoEm : null,
          error: null,
        });
      } else {
        const nowTs = Date.now();
        const prog = progressionService.getSnapshot().prog;
        const nome = user.displayName || (user.email ? user.email.split("@")[0] : "Jogador");
        await dbApi.set(userRef, {
          nome,
          email: user.email ?? "",
          criadoEm: nowTs,
          moedas: prog.gold,
          colecao: { totalCartas: Object.keys(prog.owned).length },
          missoes: { concluidas: prog.stats.missions },
          conquistas: { desbloqueadas: Object.keys(prog.pass.ach.done).length },
          progresso: prog,
        });
        emit({ syncStatus: "synced", createdAt: nowTs, error: null });
      }
    } catch (err) {
      emit({
        syncStatus: "offline-error",
        error: `Falha ao ler/sincronizar perfil: ${friendlyFirebaseError(err)}`,
      });
    }
  }

  async function syncProfileToCloud(uid: string, prog: PlayerProgress): Promise<boolean> {
    if (!dbInstance || !dbApi) return false;
    emit({ syncStatus: "syncing" });
    try {
      const userRef = dbApi.ref(dbInstance, `users/${uid}`);
      await dbApi.update(userRef, {
        progresso: prog,
        moedas: prog.gold,
        "colecao/totalCartas": Object.keys(prog.owned).length,
        "missoes/concluidas": prog.stats.missions,
      });
      emit({ syncStatus: "synced", error: null });
      return true;
    } catch (err) {
      emit({
        syncStatus: "offline-error",
        error: friendlyFirebaseError(err),
      });
      return false;
    }
  }

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    getSnapshot(): AccountSnapshot {
      return snapshot;
    },

    async connectSession(): Promise<boolean> {
      const ctx = await ensureInitialized();
      return Boolean(ctx);
    },

    async getDatabase(): Promise<{
      db: import("firebase/database").Database;
      api: typeof import("firebase/database");
    } | null> {
      const ctx = await ensureInitialized();
      if (!ctx) return null;
      return { db: ctx.db, api: ctx.dbApi };
    },

    async signInWithEmail(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
      const ctx = await ensureInitialized();
      if (!ctx) return { ok: false, error: snapshot.error ?? "Firebase indisponível." };
      try {
        await ctx.authApi.signInWithEmailAndPassword(ctx.auth, email.trim(), password);
        return { ok: true };
      } catch (err) {
        const msg = friendlyFirebaseError(err);
        emit({ error: msg });
        return { ok: false, error: msg };
      }
    },

    async signUpWithEmail(name: string, email: string, password: string): Promise<{ ok: boolean; error?: string }> {
      const cleanName = name.trim();
      if (!cleanName) {
        return { ok: false, error: "Informe um nome de jogador." };
      }
      const ctx = await ensureInitialized();
      if (!ctx) return { ok: false, error: snapshot.error ?? "Firebase indisponível." };
      try {
        const cred = await ctx.authApi.createUserWithEmailAndPassword(ctx.auth, email.trim(), password);
        await ctx.authApi.updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
        emit({
          user: { uid: cred.user.uid, email: cred.user.email, displayName: cleanName },
        });
        return { ok: true };
      } catch (err) {
        const msg = friendlyFirebaseError(err);
        emit({ error: msg });
        return { ok: false, error: msg };
      }
    },

    async signInWithGoogle(): Promise<{ ok: boolean; error?: string }> {
      const ctx = await ensureInitialized();
      if (!ctx) return { ok: false, error: snapshot.error ?? "Firebase indisponível." };
      try {
        const provider = new ctx.authApi.GoogleAuthProvider();
        await ctx.authApi.signInWithPopup(ctx.auth, provider);
        return { ok: true };
      } catch (err) {
        const msg = friendlyFirebaseError(err);
        emit({ error: msg });
        return { ok: false, error: msg };
      }
    },

    async signOut(): Promise<void> {
      if (authInstance && authApi) {
        await authApi.signOut(authInstance).catch(() => {});
      }
      emit({
        mode: "guest",
        syncStatus: "local",
        user: null,
        createdAt: null,
        error: null,
      });
    },

    async syncSelectedHeroesAndDecks(heroes: Record<FactionId, string>): Promise<boolean> {
      if (!snapshot.user || !dbInstance || !dbApi) return false;
      const customDecks = progressionService.getSnapshot().customDecks;
      try {
        await dbApi.update(dbApi.ref(dbInstance, `users/${snapshot.user.uid}/config`), {
          heroes,
          decks: customDecks,
        });
        await syncProfileToCloud(snapshot.user.uid, progressionService.getSnapshot().prog);
        return true;
      } catch (err) {
        emit({ syncStatus: "offline-error", error: friendlyFirebaseError(err) });
        return false;
      }
    },

    clearError(): void {
      if (snapshot.error) emit({ error: null });
    },
  };
}

export const firebaseService = createFirebaseService();
export type FirebaseService = ReturnType<typeof createFirebaseService>;
