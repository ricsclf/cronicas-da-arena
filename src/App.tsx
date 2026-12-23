import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { PAUSE_CONTEXT_INFO } from "@factions/narrative";
import { editorialService } from "@editorial/service";
import { Button } from "@components/Button";
import { CinematicBackdrop } from "@components/CinematicBackdrop";
import { ConfirmModal, Modal } from "@components/Modal";
import { ToastHost } from "@components/ToastHost";
import { TopBar } from "@components/TopBar";
import { pvpController } from "@multiplayer/pvp";
import { HomeScreen } from "@screens/HomeScreen";
import { audioService } from "@services/audio";
import { battleController } from "@services/battle";
import { firebaseService } from "@services/firebase";
import { navigationService, type ScreenId } from "@services/navigation";
import { progressionService } from "@services/progression";
import { visualPrefsService } from "@services/visualPrefs";

const loadModes = () => import("@screens/ModesScreen");
const loadHeroes = () => import("@screens/HeroSelectScreen");
const loadCollection = () => import("@screens/CollectionScreen");
const loadDecks = () => import("@screens/DecksScreen");
const loadMissions = () => import("@screens/MissionMapScreen");

const ModesScreen = lazy(() => loadModes().then((m) => ({ default: m.ModesScreen })));
const HeroSelectScreen = lazy(() => loadHeroes().then((m) => ({ default: m.HeroSelectScreen })));
const CollectionScreen = lazy(() => loadCollection().then((m) => ({ default: m.CollectionScreen })));
const DecksScreen = lazy(() => loadDecks().then((m) => ({ default: m.DecksScreen })));
const GachaScreen = lazy(() => import("@screens/GachaScreen").then((m) => ({ default: m.GachaScreen })));
const BattlePassScreen = lazy(() => import("@screens/BattlePassScreen").then((m) => ({ default: m.BattlePassScreen })));
const DailyLoginScreen = lazy(() => import("@screens/DailyLoginScreen").then((m) => ({ default: m.DailyLoginScreen })));
const MissionMapScreen = lazy(() => loadMissions().then((m) => ({ default: m.MissionMapScreen })));
const RulesScreen = lazy(() => import("@screens/RulesScreen").then((m) => ({ default: m.RulesScreen })));
const SettingsScreen = lazy(() => import("@screens/SettingsScreen").then((m) => ({ default: m.SettingsScreen })));
const AccountScreen = lazy(() => import("@screens/AccountScreen").then((m) => ({ default: m.AccountScreen })));
const PvpScreen = lazy(() => import("@screens/PvpScreen").then((m) => ({ default: m.PvpScreen })));
const BattleScreen = lazy(() => import("@screens/BattleScreen").then((m) => ({ default: m.BattleScreen })));

function renderScreen(screen: ScreenId) {
  switch (screen) {
    case "home":
      return <HomeScreen />;
    case "modes":
      return <ModesScreen />;
    case "heroes":
      return <HeroSelectScreen />;
    case "collection":
      return <CollectionScreen />;
    case "decks":
      return <DecksScreen />;
    case "gacha":
      return <GachaScreen />;
    case "pass":
      return <BattlePassScreen />;
    case "daily":
      return <DailyLoginScreen />;
    case "missions":
      return <MissionMapScreen />;
    case "rules":
      return <RulesScreen />;
    case "settings":
      return <SettingsScreen />;
    case "account":
      return <AccountScreen />;
    case "pvp":
      return <PvpScreen />;
    case "match":
      return <BattleScreen />;
  }
}

// Mount inside Suspense so a fallback never signals a completed boot.
function FirstScreenReady() {
  useEffect(() => {
    const splash = document.getElementById("eclipse");
    if (!splash || splash.classList.contains("ready")) return;
    splash.querySelector("progress")!.value = 3;
    splash.querySelector("span")!.textContent = "Tudo pronto";
    splash.classList.add("ready");
    splash.setAttribute("aria-hidden", "true");
    window.setTimeout(() => splash.remove(), 400);
  }, []);
  return null;
}

function ScreenFallback() {
  return (
    <div className="g5c-screen" style={{ paddingTop: 40, textAlign: "center", opacity: 0.78 }}>
      Carregando cenário...
    </div>
  );
}

function PauseAudioSettings({ onBack }: { onBack: () => void }) {
  const audioSnap = useSyncExternalStore(audioService.subscribe, audioService.getSnapshot);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="g5c-slider-row">
        <label htmlFor="pause-vol-music">Música</label>
        <input
          id="pause-vol-music"
          type="range"
          min={0}
          max={100}
          value={Math.round(audioSnap.prefs.music * 100)}
          onChange={(e) => audioService.setVolume("music", Number(e.target.value) / 100)}
        />
        <output>{Math.round(audioSnap.prefs.music * 100)}%</output>
      </div>
      <div className="g5c-slider-row">
        <label htmlFor="pause-vol-sfx">Efeitos</label>
        <input
          id="pause-vol-sfx"
          type="range"
          min={0}
          max={100}
          value={Math.round(audioSnap.prefs.sfx * 100)}
          onChange={(e) => audioService.setVolume("sfx", Number(e.target.value) / 100)}
        />
        <output>{Math.round(audioSnap.prefs.sfx * 100)}%</output>
      </div>
      <div className="g5c-row">
        <Button variant="ghost" onClick={onBack}>
          ← Voltar à Pausa
        </Button>
      </div>
    </div>
  );
}

export function App() {
  const nav = useSyncExternalStore(navigationService.subscribe, navigationService.getSnapshot);
  const vfxQuality = useSyncExternalStore(visualPrefsService.subscribe, visualPrefsService.getSnapshot);
  const [pauseTab, setPauseTab] = useState<"menu" | "settings" | "rules">("menu");
  const stageRef = useRef<HTMLElement | null>(null);
  const activeMatchRef = useRef<typeof nav.activeMatch>(null);

  const inBattleView = nav.screen === "match" && nav.activeMatch !== null;
  const effectiveScreen: ScreenId = nav.screen === "match" && !nav.activeMatch ? "home" : nav.screen;
  const showHeroOnBackdrop = effectiveScreen === "heroes";
  const heroId = nav.selectedHeroByFaction[nav.selectedFaction];
  const pauseCtx = nav.activeMatch ? PAUSE_CONTEXT_INFO[nav.activeMatch.mode] : PAUSE_CONTEXT_INFO.ai;

  useEffect(() => {
    progressionService.checkResets();
  }, [effectiveScreen]);

  useEffect(() => {
    if (nav.screen === "match" && !nav.activeMatch) {
      navigationService.navigate("home");
    }
  }, [nav.screen, nav.activeMatch]);

  // Pré-carrega os chunks mais acessados quando o navegador estiver ocioso
  useEffect(() => {
    if (typeof window === "undefined") return;
    const warm = () => {
      void loadModes();
      void loadHeroes();
      void loadDecks();
      void loadCollection();
      void loadMissions();
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(warm, { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(warm, 900);
    return () => window.clearTimeout(timer);
  }, []);

  // Sessão salva (Ricardo, 2026-12-19): restaura o login já na abertura,
  // em qualquer tela — atualizar a página não desloga.
  useEffect(() => {
    void firebaseService.connectSession();
  }, []);

  useEffect(() => {
    if (nav.activeMatch && nav.activeMatch !== activeMatchRef.current) {
      activeMatchRef.current = nav.activeMatch;
      if (nav.activeMatch.mode === "pvp") {
        const pvpSnap = pvpController.getSnapshot();
        if (pvpSnap.mode === "authoritative" && pvpSnap.authoritativeView) {
          battleController.startMatch(nav.activeMatch, {
            pvpRole: pvpSnap.role ?? "host",
            opponentRace: pvpSnap.opponentRace ?? undefined,
            opponentHeroId: pvpSnap.opponentHeroId ?? undefined,
            authoritativeView: pvpSnap.authoritativeView,
            onSendIntent: (intent) => pvpController.sendAuthoritativeIntent(intent),
          });
        } else {
          battleController.startMatch(nav.activeMatch, {
            pvpRole: pvpSnap.role ?? "host",
            opponentRace: pvpSnap.opponentRace ?? undefined,
            opponentHeroId: pvpSnap.opponentHeroId ?? undefined,
            opponentDeckIds: pvpSnap.opponentDeckIds ?? undefined,
            initialWireState: pvpSnap.initialRemoteState,
            onPublishPvpState: (wire) => {
              void pvpController.publishState(wire);
            },
          });
        }
      } else {
        battleController.startMatch(nav.activeMatch);
      }
    } else if (!nav.activeMatch && activeMatchRef.current) {
      activeMatchRef.current = null;
      battleController.resetMatch();
    }
  }, [nav.activeMatch]);

  useEffect(() => {
    if (nav.activeMatch?.mode !== "pvp") return;
    const unsubWire = pvpController.subscribeRemoteState((wire) => {
      battleController.adoptRemoteSnapshot(wire);
    });
    const unsubAuth = pvpController.subscribeAuthoritativeView((view) => {
      battleController.adoptAuthoritativeView(view);
    });
    const unsubRoom = pvpController.subscribe(() => {
      const pvp = pvpController.getSnapshot();
      const b = battleController.getSnapshot();
      if (
        pvp.mode === "legacy-rtdb" &&
        pvp.role === "host" &&
        pvp.rematch.host &&
        pvp.rematch.guest &&
        b.phase === "over"
      ) {
        void pvpController.clearRematch();
        battleController.startPvpRematch();
      }
    });
    return () => {
      unsubWire();
      unsubAuth();
      unsubRoom();
    };
  }, [nav.activeMatch?.mode]);

  useEffect(() => {
    battleController.setPaused(nav.pauseOpen || nav.abandonModalOpen);
  }, [nav.pauseOpen, nav.abandonModalOpen]);

  useEffect(() => {
    if (!nav.pauseOpen) setPauseTab("menu");
  }, [nav.pauseOpen]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    gsap.killTweensOf(el);
    if (vfxQuality === "off" || inBattleView) {
      el.style.opacity = "";
      el.style.transform = "";
      return;
    }
    const tween = gsap.fromTo(
      el,
      { opacity: 0.01, y: vfxQuality === "high" ? 10 : 4 },
      { opacity: 1, y: 0, duration: 0.22, ease: "power2.out", clearProps: "transform,opacity" },
    );
    return () => {
      tween.kill();
      el.style.opacity = "";
      el.style.transform = "";
    };
  }, [effectiveScreen, vfxQuality, inBattleView]);

  return (
    <div className="g5c-shell">
      {!inBattleView && (
        <>
          <CinematicBackdrop
            faction={nav.selectedFaction}
            heroId={heroId}
            showHero={showHeroOnBackdrop}
            dimmed={effectiveScreen !== "home" && effectiveScreen !== "heroes"}
          />
          <TopBar />
        </>
      )}

      {inBattleView ? (
        <Suspense fallback={<ScreenFallback />}>
          <BattleScreen />
          <FirstScreenReady />
        </Suspense>
      ) : (
        <main ref={stageRef} className="g5c-stage">
          <Suspense fallback={<ScreenFallback />}>
            {renderScreen(effectiveScreen)}
            <FirstScreenReady />
          </Suspense>
        </main>
      )}

      {nav.activeMatch && (
        <Modal
          open={nav.pauseOpen}
          title={pauseTab === "menu" ? "Menu de Pausa" : pauseTab === "settings" ? "Configurações Rápidas" : "Regras e Cartas"}
          onClose={() => navigationService.togglePause(false)}
        >
          {pauseTab === "menu" && (
            <>
              <p className="g5c-modal-copy" style={{ marginTop: 0 }}>
                {pauseCtx.statusText}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <Button
                  variant="gold"
                  data-testid="pause-continue"
                  onClick={() => navigationService.togglePause(false)}
                >
                  Continuar partida
                </Button>
                <Button variant="primary" onClick={() => setPauseTab("settings")}>
                  Configurações
                </Button>
                <Button variant="primary" onClick={() => setPauseTab("rules")}>
                  Regras e cartas
                </Button>
                <Button
                  variant="danger"
                  data-testid="pause-abandon"
                  onClick={() => navigationService.requestAbandon("home")}
                >
                  Abandonar partida
                </Button>
              </div>
            </>
          )}

          {pauseTab === "settings" && (
            <PauseAudioSettings onBack={() => setPauseTab("menu")} />
          )}

          {pauseTab === "rules" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {Object.entries(editorialService.getKeywords()).slice(0, 6).map(([k, desc]) => (
                <div key={k} className="g5c-modal-detail" style={{ margin: 0 }}>
                  <strong style={{ color: "var(--gold-highlight)" }}>{k}:</strong> {desc}
                </div>
              ))}
              <div className="g5c-row">
                <Button variant="ghost" onClick={() => setPauseTab("menu")}>
                  ← Voltar à Pausa
                </Button>
              </div>
            </div>
          )}
        </Modal>
      )}

      <ConfirmModal
        open={nav.abandonModalOpen}
        title={pauseCtx.abandonTitle}
        body={pauseCtx.abandonBody}
        detail={pauseCtx.abandonDetail}
        cancelLabel="Continuar batalha"
        confirmLabel="Abandonar batalha"
        onCancel={() => navigationService.cancelAbandon()}
        onConfirm={() => {
          if (nav.activeMatch?.mode === "pvp") {
            const snap = pvpController.getSnapshot();
            if (snap.mode === "authoritative") {
              void pvpController.sendAuthoritativeIntent({ type: "abandon" }).finally(() => {
                void pvpController.leaveRoom();
              });
            } else {
              battleController.forfeitPvpMatch();
              void pvpController.leaveRoom();
            }
          }
          navigationService.confirmAbandon();
        }}
      />

      <ToastHost />
    </div>
  );
}

export default App;
