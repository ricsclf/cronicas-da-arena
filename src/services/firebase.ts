import { HEROES_BY_ID } from "@factions/index";
import type { FactionId } from "@factions/types";
import { audioService, type AudioPrefs } from "@services/audio";
import { isLocalEmulatorAllowed, parseLocalHostPort } from "@services/localEmulator";
import { navigationService } from "@services/navigation";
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

  let rtdbEmulatorConnected = false;
  let authEmulatorConnected = false;

  function resolveEmulatorHostPort(envKey: string, queryKey: string, defaultPort: number): { host: string; port: number } | null {
    const metaEnv = (import.meta as { env?: Record<string, string | undefined>; dev?: boolean }).env;
    if (!isLocalEmulatorAllowed({ isDev: Boolean(metaEnv?.DEV) })) {
      return null;
    }
    let raw = metaEnv?.[envKey]?.trim() || "";
    if (!raw && typeof window !== "undefined") {
      try {
        const param = new URLSearchParams(window.location.search).get(queryKey);
        if (param) raw = param.trim();
      } catch {
        // ignore URL parse error
      }
    }
    return parseLocalHostPort(raw, defaultPort);
  }

  let initPromise: ReturnType<typeof doEnsureInitialized> | null = null;
  function ensureInitialized() {
    if (!initPromise) initPromise = doEnsureInitialized().then((r) => { if (!r) initPromise = null; return r; });
    return initPromise;
  }
  async function doEnsureInitialized() {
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
      // Sessão salva no aparelho (Ricardo, 2026-12-19): persistência local
      // explícita antes de qualquer login, pra atualizar a página sem relogar.
      if (typeof authMod.setPersistence === "function" && authMod.browserLocalPersistence) {
        await authMod.setPersistence(authInstance, authMod.browserLocalPersistence).catch(() => {});
      }
      dbInstance = dbMod.getDatabase(app);

      const authTarget = resolveEmulatorHostPort("VITE_FIREBASE_AUTH_EMULATOR_HOST", "authEmulator", 9099);
      if (authTarget && !authEmulatorConnected && typeof authMod.connectAuthEmulator === "function") {
        authMod.connectAuthEmulator(authInstance, `http://${authTarget.host}:${authTarget.port}`, {
          disableWarnings: true,
        });
        authEmulatorConnected = true;
      }

      const rtdbTarget = resolveEmulatorHostPort("VITE_FIREBASE_DATABASE_EMULATOR_HOST", "rtdbEmulator", 9000);
      if (rtdbTarget && !rtdbEmulatorConnected && typeof dbMod.connectDatabaseEmulator === "function") {
        dbMod.connectDatabaseEmulator(dbInstance, rtdbTarget.host, rtdbTarget.port);
        rtdbEmulatorConnected = true;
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

  let autosyncStarted = false;
  let autosyncTimer: ReturnType<typeof setTimeout> | null = null;
  function startAutosync() {
    if (autosyncStarted) return;
    autosyncStarted = true;
    progressionService.subscribe(() => {
      if (!snapshot.user) return;
      if (autosyncTimer) clearTimeout(autosyncTimer);
      autosyncTimer = setTimeout(() => {
        if (snapshot.user) void syncProfileToCloud(snapshot.user.uid, progressionService.getSnapshot().prog);
      }, 1500);
    });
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
          config?: {
            heroes?: Record<FactionId, string>;
            decks?: unknown;
            decksUpdatedAt?: unknown;
            audio?: Partial<AudioPrefs>;
          };
          criadoEm?: number;
        };
        if (val.progresso) {
          progressionService.applyCloudProgress(val.progresso);
        } else {
          await syncProfileToCloud(user.uid, progressionService.getSnapshot().prog);
        }
        if (val.config && typeof val.config === "object") {
          // Deck mais novo vence: sem isso, a nuvem antiga apagava o deck
          // salvo neste aparelho ao reiniciar (autosync não subia decks).
          const cloudDecksAt =
            typeof val.config.decksUpdatedAt === "number" ? val.config.decksUpdatedAt : 0;
          const localSnap = progressionService.getSnapshot();
          const localHasDecks = Object.keys(localSnap.customDecks).length > 0;
          if (
            (val.config.decks || cloudDecksAt > 0) &&
            (!localHasDecks || cloudDecksAt > localSnap.decksUpdatedAt)
          ) {
            progressionService.applyCloudDecks(val.config.decks ?? {}, cloudDecksAt);
          } else if (localHasDecks) {
            // Local é o mais novo (ou nuvem sem carimbo): sobe em vez de apagar.
            await syncProfileToCloud(user.uid, progressionService.getSnapshot().prog);
          }
          if (val.config.audio) {
            audioService.applyRemotePrefs(val.config.audio);
          }
          if (val.config.heroes && typeof val.config.heroes === "object") {
            const validHeroes: Partial<Record<FactionId, string>> = {};
            Object.entries(val.config.heroes).forEach(([r, hid]) => {
              if (typeof hid === "string" && HEROES_BY_ID[hid]?.race === r) {
                validHeroes[r as FactionId] = hid;
              }
            });
            navigationService.applySelectedHeroes(validHeroes);
          }
        } else if (Object.keys(progressionService.getSnapshot().customDecks).length > 0) {
          await syncProfileToCloud(user.uid, progressionService.getSnapshot().prog);
        }
        emit({
          syncStatus: "synced",
          createdAt: typeof val.criadoEm === "number" ? val.criadoEm : null,
          error: null,
        });
        startAutosync();
      } else {
        const nowTs = Date.now();
        const progSnap = progressionService.getSnapshot();
        const prog = progSnap.prog;
        const nome = user.displayName || (user.email ? user.email.split("@")[0] : "Jogador");
        await dbApi.set(userRef, {
          nome,
          email: user.email ?? "",
          criadoEm: nowTs,
          moedas: prog.gold,
          colecao: { totalCartas: Object.keys(prog.owned).length },
          missoes: { concluidas: prog.stats.missions },
          conquistas: { desbloqueadas: Object.keys(prog.pass.ach.done).length },
          config: {
            heroes: navigationService.getSnapshot().selectedHeroByFaction,
            decks: progSnap.customDecks,
            decksUpdatedAt: progSnap.decksUpdatedAt,
            audio: audioService.getSnapshot().prefs,
          },
          progresso: prog,
        });
        emit({ syncStatus: "synced", createdAt: nowTs, error: null });
        startAutosync();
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
      const deckSnap = progressionService.getSnapshot();
      await dbApi.update(userRef, {
        progresso: prog,
        "config/decks":
          Object.keys(deckSnap.customDecks).length > 0 ? deckSnap.customDecks : null,
        "config/decksUpdatedAt": deckSnap.decksUpdatedAt,
        moedas: prog.gold,
        "colecao/totalCartas": Object.keys(prog.owned).length,
        "missoes/concluidas": prog.stats.missions,
        "conquistas/desbloqueadas": Object.keys(prog.pass.ach.done).length,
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
      // Sincroniza antes de sair e limpa o local: o próximo usuário do
      // aparelho não herda o progresso de quem saiu.
      if (snapshot.user) await this.syncProfileNow().catch(() => false);
      progressionService.resetProgress();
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
      const audioPrefs = audioService.getSnapshot().prefs;
      try {
        await dbApi.update(dbApi.ref(dbInstance, `users/${snapshot.user.uid}/config`), {
          heroes,
          decks: Object.keys(customDecks).length > 0 ? customDecks : null,
          decksUpdatedAt: progressionService.getSnapshot().decksUpdatedAt,
          audio: audioPrefs,
        });
        const ok = await syncProfileToCloud(snapshot.user.uid, progressionService.getSnapshot().prog);
        if (!ok) emit({ syncStatus: "offline-error", error: "Falha ao sincronizar o progresso." });
        return ok;
      } catch (err) {
        emit({ syncStatus: "offline-error", error: friendlyFirebaseError(err) });
        return false;
      }
    },

    async syncProfileNow(): Promise<boolean> {
      return this.syncSelectedHeroesAndDecks(navigationService.getSnapshot().selectedHeroByFaction);
    },

    getCurrentUid(): string | null {
      return authInstance?.currentUser?.uid ?? snapshot.user?.uid ?? null;
    },

    async getIdToken(): Promise<string | null> {
      const ctx = await ensureInitialized();
      if (!ctx) return null;
      if (typeof (ctx.auth as { authStateReady?: () => Promise<void> }).authStateReady === "function") {
        await (ctx.auth as { authStateReady: () => Promise<void> }).authStateReady().catch(() => {});
      }
      if (!ctx.auth.currentUser) return null;
      try {
        return await ctx.auth.currentUser.getIdToken();
      } catch {
        return null;
      }
    },

    clearError(): void {
      if (snapshot.error) emit({ error: null });
    },
  };
}

export const firebaseService = createFirebaseService();
export type FirebaseService = ReturnType<typeof createFirebaseService>;
