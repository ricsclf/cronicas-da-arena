import { useState, useSyncExternalStore } from "react";
import { FACTION_IDS } from "@factions/index";
import { editorialService } from "@editorial/service";
import { AvatarBadge } from "@components/AvatarBadge";
import { FactionCrest } from "@components/FactionCrest";
import { Modal } from "@components/Modal";
import { Button } from "@components/Button";
import { firebaseService } from "@services/firebase";
import { navigationService } from "@services/navigation";
import {
  FREE_AVATARS,
  PROFILE_FRAMES,
  PROFILE_TITLES,
  profileService,
} from "@services/profile";
import {
  passLevel,
  passXpForLevel,
  progressionService,
} from "@services/progression";

type ProfileTab = "avatars" | "frames" | "titles" | "crests" | "stats";

export interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileModal({ open, onClose }: ProfileModalProps) {
  const profile = useSyncExternalStore(profileService.subscribe, profileService.getSnapshot);
  const progSnap = useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot);
  const acct = useSyncExternalStore(firebaseService.subscribe, firebaseService.getSnapshot);
  const [tab, setTab] = useState<ProfileTab>("avatars");

  const prog = progSnap.prog;
  const ach = prog.pass.ach;
  const lv = passLevel(prog.pass.xp);
  const curBase = passXpForLevel(lv);
  const nextBase = passXpForLevel(lv + 1);
  const xpPct = nextBase > curBase ? Math.min(100, Math.round(((prog.pass.xp - curBase) / (nextBase - curBase)) * 100)) : 0;

  const avatar = profileService.getAvatarDef(profile.avatarId);
  const frame = profileService.getFrameDef(profile.frameId);
  const title = profileService.getTitleDef(profile.titleId);
  const displayName =
    acct.user?.displayName || acct.user?.email || "Visitante";

  return (
    <Modal open={open} title="Perfil e Personalização" onClose={onClose} className="ast-profile-modal">
      <div className="ast-profile-head">
        <AvatarBadge avatar={avatar} frame={frame} size={64} />
        <div className="ast-profile-identity">
          <div className="ast-profile-name-row">
            <strong>{displayName}</strong>
            <FactionCrest faction={profile.crestFaction} size={24} />
          </div>
          <span className="ast-profile-title-label">{title.label}</span>
          <div className="ast-profile-xp-row">
            <span>Nv. {lv}</span>
            <div className="ast-xp-bar" aria-label={`XP ${prog.pass.xp} de ${nextBase}`}>
              <div className="ast-xp-fill" style={{ width: `${xpPct}%` }} />
            </div>
            <span className="ast-profile-xp-num">
              {prog.pass.xp - curBase}/{nextBase - curBase} XP
            </span>
          </div>
        </div>
      </div>

      <div className="ast-profile-tabs" role="tablist" aria-label="Abas do perfil">
        {(
          [
            ["avatars", "Avatares"],
            ["frames", "Molduras"],
            ["titles", "Títulos"],
            ["crests", "Brasões"],
            ["stats", "Estatísticas"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`ast-tab-btn ${tab === id ? "is-active" : ""}`.trim()}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="ast-profile-body">
        {tab === "avatars" && (
          <div className="ast-avatar-grid">
            {FREE_AVATARS.map((item) => {
              const selected = item.id === profile.avatarId;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-profile-avatar={item.id}
                  className={`ast-avatar-option ${selected ? "is-selected" : ""}`.trim()}
                  onClick={() => profileService.setAvatar(item.id)}
                >
                  <AvatarBadge avatar={item} frame={frame} size={52} />
                  <span className="ast-option-name">{item.name}</span>
                  <span className="ast-option-sub">{editorialService.getFactionLabel(item.faction)}</span>
                </button>
              );
            })}
          </div>
        )}

        {tab === "frames" && (
          <div className="ast-frame-grid">
            {PROFILE_FRAMES.map((item) => {
              const unlocked = item.isUnlocked(prog);
              const selected = item.id === profile.frameId;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!unlocked}
                  className={`ast-frame-option ${selected ? "is-selected" : ""} ${!unlocked ? "is-locked" : ""}`.trim()}
                  onClick={() => profileService.setFrame(item.id, prog)}
                >
                  <AvatarBadge avatar={avatar} frame={item} size={46} />
                  <span className="ast-option-name">{item.name}</span>
                  <span className="ast-option-sub">{unlocked ? (selected ? "Em uso" : "Desbloqueada") : item.unlockLabel}</span>
                </button>
              );
            })}
          </div>
        )}

        {tab === "titles" && (
          <div className="ast-list-grid">
            {PROFILE_TITLES.map((item) => {
              const unlocked = item.isUnlocked(prog);
              const selected = item.id === profile.titleId;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!unlocked}
                  className={`ast-list-option ${selected ? "is-selected" : ""} ${!unlocked ? "is-locked" : ""}`.trim()}
                  onClick={() => profileService.setTitle(item.id, prog)}
                >
                  <span className="ast-option-name">{item.label}</span>
                  <span className="ast-option-sub">{unlocked ? (selected ? "Em uso" : "Selecionar") : item.unlockLabel}</span>
                </button>
              );
            })}
          </div>
        )}

        {tab === "crests" && (
          <div className="ast-avatar-grid">
            {FACTION_IDS.map((fid) => {
              const selected = fid === profile.crestFaction;
              const narr = editorialService.getFactionNarrative(fid);
              return (
                <button
                  key={fid}
                  type="button"
                  className={`ast-avatar-option ${selected ? "is-selected" : ""}`.trim()}
                  onClick={() => profileService.setCrest(fid)}
                >
                  <FactionCrest faction={fid} size={48} />
                  <span className="ast-option-name">{narr.name}</span>
                  <span className="ast-option-sub">{selected ? "Em uso" : "Brasão ativo"}</span>
                </button>
              );
            })}
          </div>
        )}

        {tab === "stats" && (
          <div className="ast-stats-grid">
            <div className="ast-stat-card"><span>Vitórias</span><strong>{ach.wins}</strong></div>
            <div className="ast-stat-card"><span>Vitórias PvP</span><strong>{ach.pvpWins}</strong></div>
            <div className="ast-stat-card"><span>Melhor sequência</span><strong>{ach.bestStreak}</strong></div>
            <div className="ast-stat-card"><span>Cartas na coleção</span><strong>{progressionService.ownedTotal()}/150</strong></div>
            <div className="ast-stat-card"><span>Invocações</span><strong>{ach.pulls}</strong></div>
            <div className="ast-stat-card"><span>Feitiços conjurados</span><strong>{ach.spells}</strong></div>
            <div className="ast-stat-card"><span>Capangas invocados</span><strong>{ach.minions}</strong></div>
            <div className="ast-stat-card"><span>Nível do Passe</span><strong>Nv. {lv}</strong></div>
          </div>
        )}
      </div>

      <div className="ast-profile-foot">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            onClose();
            navigationService.navigate("account");
          }}
        >
          Conta e Sincronização
        </Button>
        <Button variant="primary" size="sm" onClick={onClose}>
          Concluir
        </Button>
      </div>
    </Modal>
  );
}
