import { useSyncExternalStore } from "react";
import { audioService } from "@services/audio";
import { firebaseService } from "@services/firebase";
import { navigationService } from "@services/navigation";
import { progressionService } from "@services/progression";

export function TopBar() {
  const nav = useSyncExternalStore(navigationService.subscribe, navigationService.getSnapshot);
  const progSnap = useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot);
  const audioSnap = useSyncExternalStore(audioService.subscribe, audioService.getSnapshot);
  const acctSnap = useSyncExternalStore(firebaseService.subscribe, firebaseService.getSnapshot);

  const canClaimDaily =
    progressionService.dailyLoginClaimable() || progressionService.newbieClaimable();
  const inMatch = nav.screen === "match" && nav.activeMatch !== null;
  const accountLabel = acctSnap.user
    ? acctSnap.user.displayName || acctSnap.user.email || "Conta conectada"
    : acctSnap.status === "connecting" || acctSnap.status === "idle"
      ? "Conectando..."
      : "Visitante";

  return (
    <header className="g5c-topbar">
      <div className="g5c-top-left">
        <button
          type="button"
          className="g5c-brand-btn"
          onClick={() => navigationService.navigate("home")}
          title="The Fall of Asterian — Início"
        >
          <img src="/assets/logo-the-fall-of-asterian.png" alt="The Fall of Asterian" />
        </button>

        {nav.screen !== "home" && (
          <button
            type="button"
            className="g5c-pill-btn"
            data-testid="topbar-back"
            onClick={() => navigationService.goBack()}
          >
            ← Voltar
          </button>
        )}
      </div>

      <div className="g5c-top-right">
        <span className="g5c-resource-pill" data-testid="topbar-gold">
          <span aria-hidden="true">🪙</span>
          <span>{progSnap.prog.gold} Ouro</span>
        </span>

        {!inMatch && (
          <button
            type="button"
            className="g5c-pill-btn g5c-topbar-missions"
            data-testid="topbar-missions"
            onClick={() => navigationService.navigate("missions")}
            title="Mapa de Missões"
          >
            <span aria-hidden="true">🧭</span>
            <span>Missões</span>
          </button>
        )}

        {!inMatch && (
          <button
            type="button"
            className={`g5c-pill-btn g5c-daily-btn${canClaimDaily ? " is-claimable" : ""}`}
            data-testid="topbar-daily"
            data-claimable={canClaimDaily ? "true" : "false"}
            aria-label={
              canClaimDaily
                ? "Login Diário — recompensa disponível para resgatar"
                : "Login Diário"
            }
            title={canClaimDaily ? "Recompensa disponível — clique para resgatar" : "Login Diário"}
            onClick={() => navigationService.navigate("daily")}
          >
            <span aria-hidden="true">🎁</span>
            <span>Login Diário</span>
            {canClaimDaily && <span className="g5c-daily-cta">Resgatar</span>}
          </button>
        )}

        <button
          type="button"
          className="g5c-pill-btn"
          data-testid="topbar-account"
          onClick={() => navigationService.navigate("account")}
        >
          <span>{accountLabel}</span>
        </button>

        <button
          type="button"
          className="g5c-pill-btn"
          data-testid="topbar-mute"
          aria-pressed={audioSnap.prefs.muted}
          onClick={() => audioService.toggleMute()}
          title={audioSnap.prefs.muted ? "Ativar áudio" : "Silenciar áudio"}
        >
          <span>{audioSnap.prefs.muted ? "🔇 Mudo" : "🔊 Som"}</span>
        </button>

        {inMatch && (
          <button
            type="button"
            className="g5c-pill-btn is-active"
            data-testid="topbar-pause"
            onClick={() => navigationService.togglePause()}
          >
            <span>⏸ Pausa (Esc)</span>
          </button>
        )}
      </div>
    </header>
  );
}
