import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { PAUSE_CONTEXT_INFO } from "@factions/narrative";
import { KEYWORDS } from "@factions/index";
import { Button } from "@components/Button";
import { CinematicBackdrop } from "@components/CinematicBackdrop";
import { ConfirmModal, Modal } from "@components/Modal";
import { ToastHost } from "@components/ToastHost";
import { TopBar } from "@components/TopBar";
import { AccountScreen } from "@screens/AccountScreen";
import { BattlePassScreen } from "@screens/BattlePassScreen";
import { BattleScreen } from "@screens/BattleScreen";
import { CollectionScreen } from "@screens/CollectionScreen";
import { DailyLoginScreen } from "@screens/DailyLoginScreen";
import { DecksScreen } from "@screens/DecksScreen";
import { GachaScreen } from "@screens/GachaScreen";
import { HeroSelectScreen } from "@screens/HeroSelectScreen";
import { HomeScreen } from "@screens/HomeScreen";
import { ModesScreen } from "@screens/ModesScreen";
import { PvpScreen } from "@screens/PvpScreen";
import { RulesScreen } from "@screens/RulesScreen";
import { SettingsScreen } from "@screens/SettingsScreen";
import { audioService } from "@services/audio";
import { battleController } from "@services/battle";
import { navigationService, type ScreenId } from "@services/navigation";
import { visualPrefsService } from "@services/visualPrefs";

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

export function App() {
  const nav = useSyncExternalStore(navigationService.subscribe, navigationService.getSnapshot);
  const vfxQuality = useSyncExternalStore(visualPrefsService.subscribe, visualPrefsService.getSnapshot);
  const audioSnap = useSyncExternalStore(audioService.subscribe, audioService.getSnapshot);
  const [pauseTab, setPauseTab] = useState<"menu" | "settings" | "rules">("menu");
  const stageRef = useRef<HTMLElement | null>(null);
  const activeMatchRef = useRef<typeof nav.activeMatch>(null);

  const inBattleView = nav.screen === "match" && nav.activeMatch !== null;
  const showHeroOnBackdrop = nav.screen === "home" || nav.screen === "heroes";
  const heroId = nav.selectedHeroByFaction[nav.selectedFaction];
  const pauseCtx = nav.activeMatch ? PAUSE_CONTEXT_INFO[nav.activeMatch.mode] : PAUSE_CONTEXT_INFO.ai;

  useEffect(() => {
    if (nav.activeMatch && nav.activeMatch !== activeMatchRef.current) {
      activeMatchRef.current = nav.activeMatch;
      battleController.startMatch(nav.activeMatch);
    } else if (!nav.activeMatch && activeMatchRef.current) {
      activeMatchRef.current = null;
      battleController.resetMatch();
    }
  }, [nav.activeMatch]);

  useEffect(() => {
    battleController.setPaused(nav.pauseOpen || nav.abandonModalOpen);
  }, [nav.pauseOpen, nav.abandonModalOpen]);

  useEffect(() => {
    if (!nav.pauseOpen) setPauseTab("menu");
  }, [nav.pauseOpen]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || vfxQuality === "off" || inBattleView) return;
    gsap.fromTo(
      el,
      { opacity: 0.01, y: vfxQuality === "high" ? 10 : 4 },
      { opacity: 1, y: 0, duration: 0.24, ease: "power2.out", clearProps: "transform" },
    );
  }, [nav.screen, vfxQuality, inBattleView]);

  return (
    <div className="g5c-shell">
      {!inBattleView && (
        <>
          <CinematicBackdrop
            faction={nav.selectedFaction}
            heroId={heroId}
            showHero={showHeroOnBackdrop}
            dimmed={nav.screen !== "home" && nav.screen !== "heroes"}
          />
          <TopBar />
        </>
      )}

      {inBattleView ? (
        <BattleScreen />
      ) : (
        <main ref={stageRef} className="g5c-stage">
          {renderScreen(nav.screen)}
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
                <Button variant="ghost" onClick={() => setPauseTab("menu")}>
                  ← Voltar à Pausa
                </Button>
              </div>
            </div>
          )}

          {pauseTab === "rules" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {Object.entries(KEYWORDS).slice(0, 6).map(([k, desc]) => (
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
        onConfirm={() => navigationService.confirmAbandon()}
      />

      <ToastHost />
    </div>
  );
}

export default App;
