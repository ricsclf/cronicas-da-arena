import { useState, useSyncExternalStore } from "react";
import {
  IconBack,
  IconBell,
  IconCoin,
  IconGear,
  IconPause,
  IconShard,
  IconVolume,
  IconVolumeOff,
} from "@components/AsterianIcons";
import { AvatarBadge } from "@components/AvatarBadge";
import { ProfileModal } from "@components/ProfileModal";
import { editorialService } from "@editorial/service";
import { audioService } from "@services/audio";
import { firebaseService } from "@services/firebase";
import { navigationService } from "@services/navigation";
import { profileService } from "@services/profile";
import { passLevel, passXpForLevel, progressionService } from "@services/progression";

export function TopBar() {
  const nav = useSyncExternalStore(navigationService.subscribe, navigationService.getSnapshot);
  const progSnap = useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot);
  const audioSnap = useSyncExternalStore(audioService.subscribe, audioService.getSnapshot);
  const acctSnap = useSyncExternalStore(firebaseService.subscribe, firebaseService.getSnapshot);
  const profile = useSyncExternalStore(profileService.subscribe, profileService.getSnapshot);
  const [profileOpen, setProfileOpen] = useState(false);

  const prog = progSnap.prog;
  const lv = passLevel(prog.pass.xp);
  const curBase = passXpForLevel(lv);
  const nextBase = passXpForLevel(lv + 1);
  const xpPct =
    nextBase > curBase
      ? Math.min(100, Math.round(((prog.pass.xp - curBase) / (nextBase - curBase)) * 100))
      : 0;

  const canClaimDaily =
    progressionService.dailyLoginClaimable() || progressionService.newbieClaimable();
  let hasUnclaimedPass = false;
  for (let i = 1; i <= lv; i++) {
    if (!prog.pass.claimed[String(i)]) {
      hasUnclaimedPass = true;
      break;
    }
  }
  const hasNotification = canClaimDaily || hasUnclaimedPass;

  const inMatch = nav.screen === "match" && nav.activeMatch !== null;
  const accountLabel = acctSnap.user
    ? acctSnap.user.displayName || acctSnap.user.email || "Conta conectada"
    : acctSnap.status === "connecting" || acctSnap.status === "idle"
      ? "Conectando..."
      : "Visitante";

  const avatar = profileService.getAvatarDef(profile.avatarId);
  const frame = profileService.getFrameDef(profile.frameId);
  const shardFaction = nav.selectedFaction;
  const shardCount = prog.frag[shardFaction] ?? 0;
  const shardLabel = editorialService.getFragName(shardFaction);

  return (
    <>
      <header className="ast-topbar">
        <div className="ast-topbar-left">
          {nav.screen !== "home" && (
            <button
              type="button"
              className="ast-topbar-back"
              data-testid="topbar-back"
              aria-label="Voltar"
              onClick={() => navigationService.goBack()}
            >
              <IconBack size={16} />
              <span className="ast-topbar-back-text">Voltar</span>
            </button>
          )}

          <button
            type="button"
            className="ast-profile-chip"
            data-testid="topbar-account"
            aria-label={`Perfil de ${accountLabel}, nível ${lv}`}
            title="Abrir perfil e personalização"
            onClick={() => setProfileOpen(true)}
          >
            <AvatarBadge avatar={avatar} frame={frame} size={38} />
            <span className="ast-profile-meta">
              <span className="ast-player-name">{accountLabel}</span>
              <span className="ast-player-lv-row">
                <span>Nv. {lv}</span>
                <span className="ast-xp-bar" aria-hidden="true">
                  <span className="ast-xp-fill" style={{ width: `${xpPct}%` }} />
                </span>
              </span>
            </span>
          </button>
        </div>

        <div className="ast-topbar-right">
          <div className="ast-currency-group">
            <button
              type="button"
              className="ast-currency-pill ast-currency-pill--gold"
              data-testid="topbar-gold"
              title={`${prog.gold} de ouro — ver recompensas`}
              onClick={() => navigationService.navigate("missions")}
            >
              <IconCoin size={16} />
              <span>{prog.gold.toLocaleString("pt-BR")}</span>
              <span className="ast-currency-plus" aria-hidden="true">+</span>
            </button>

            <button
              type="button"
              className="ast-currency-pill ast-currency-pill--shard"
              data-testid="topbar-shards"
              title={`${shardCount} ${shardLabel} — ir para Invocações`}
              onClick={() => navigationService.navigate("gacha")}
            >
              <IconShard size={16} />
              <span>{shardCount.toLocaleString("pt-BR")}</span>
              <span className="ast-currency-plus" aria-hidden="true">+</span>
            </button>
          </div>

          {!inMatch && (
            <button
              type="button"
              className={`ast-icon-btn ${canClaimDaily ? "is-active is-claimable" : ""}`.trim()}
              data-testid="topbar-daily"
              data-claimable={canClaimDaily ? "true" : "false"}
              aria-label={
                hasNotification
                  ? "Recompensas e notificações — disponível para resgatar"
                  : "Recompensas e Login Diário"
              }
              title={canClaimDaily ? "Login Diário — recompensa disponível" : "Login Diário e notificações"}
              onClick={() => navigationService.navigate("daily")}
            >
              <IconBell size={18} />
              {canClaimDaily && <span className="ast-sr-only">Resgatar</span>}
              {hasNotification && <span className="ast-notif-dot" aria-hidden="true" />}
            </button>
          )}

          <button
            type="button"
            className="ast-icon-btn ast-topbar-mute-btn"
            data-testid="topbar-mute"
            aria-pressed={audioSnap.prefs.muted}
            aria-label={audioSnap.prefs.muted ? "Ativar áudio" : "Silenciar áudio"}
            title={audioSnap.prefs.muted ? "Ativar áudio" : "Silenciar áudio"}
            onClick={() => audioService.toggleMute()}
          >
            {audioSnap.prefs.muted ? <IconVolumeOff size={18} /> : <IconVolume size={18} />}
          </button>

          {!inMatch && (
            <button
              type="button"
              className="ast-icon-btn"
              data-nav="settings"
              aria-label="Configurações"
              title="Configurações e áudio"
              onClick={() => navigationService.navigate("settings")}
            >
              <IconGear size={18} />
            </button>
          )}

          {inMatch && (
            <button
              type="button"
              className="ast-pause-btn"
              data-testid="topbar-pause"
              onClick={() => navigationService.togglePause()}
            >
              <IconPause size={15} />
              <span>Pausa</span>
            </button>
          )}
        </div>
      </header>

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </>
  );
}
