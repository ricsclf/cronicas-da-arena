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
            className="g5c-pill-btn g5c-topbar-back"
            data-testid="topbar-back"
            aria-label="Voltar"
            onClick={() => navigationService.goBack()}
          >
            <span aria-hidden="true">←</span>
            <span className="g5c-topbar-label">Voltar</span>
          </button>
        )}
      </div>

      <div className="g5c-top-right">
        <span
          className="g5c-resource-pill"
          data-testid="topbar-gold"
          title={`${progSnap.prog.gold} de ouro`}
        >
          <span aria-hidden="true">🪙</span>
          <span>
            {progSnap.prog.gold} <span className="g5c-topbar-label">Ouro</span>
          </span>
        </span>

        {!inMatch && (
          <button
            type="button"
            className="g5c-pill-btn g5c-topbar-missions"
            data-testid="topbar-missions"
            onClick={() => navigationService.navigate("missions")}
            title="Mapa de Missões"
            aria-label="Abrir mapa de missões"
          >
            <span aria-hidden="true">🧭</span>
            <span className="g5c-topbar-label">Missões</span>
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
            <span className="g5c-topbar-label">Login Diário</span>
            {canClaimDaily && <span className="g5c-daily-cta">Resgatar</span>}
          </button>
        )}

        <button
          type="button"
          className="g5c-pill-btn"
          data-testid="topbar-account"
          aria-label={`Conta: ${accountLabel}`}
          title={`Conta: ${accountLabel}`}
          onClick={() => navigationService.navigate("account")}
        >
          <span className="g5c-account-icon" aria-hidden="true">👤</span>
          <span className="g5c-topbar-label">{accountLabel}</span>
        </button>

        <button
          type="button"
          className="g5c-pill-btn"
          data-testid="topbar-mute"
          aria-pressed={audioSnap.prefs.muted}
          aria-label={audioSnap.prefs.muted ? "Ativar áudio" : "Silenciar áudio"}
          onClick={() => audioService.toggleMute()}
          title={audioSnap.prefs.muted ? "Ativar áudio" : "Silenciar áudio"}
        >
          <span aria-hidden="true">{audioSnap.prefs.muted ? "🔇" : "🔊"}</span>
          <span className="g5c-topbar-label">{audioSnap.prefs.muted ? "Mudo" : "Som"}</span>
        </button>

        {nav.screen === "home" && (
          <button
            type="button"
            className="g5c-pill-btn g5c-topbar-settings"
            data-nav="settings"
            aria-label="Configurações"
            title="Configurações"
            onClick={() => navigationService.navigate("settings")}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3.2" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>
        )}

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
