import { useState, useSyncExternalStore } from "react";
import { FACTION_IDS, HERO_IDS_BY_FACTION } from "@factions/index";
import type { FactionId } from "@factions/types";
import { editorialService } from "@editorial/service";
import { Badge } from "@components/Badge";
import { Button } from "@components/Button";
import {
  isAuthoritativeMode,
  isPvpEnabledForEnvironment,
  isValidCodeForMode,
  normalizeCodeForMode,
  pvpController,
} from "@multiplayer/pvp";
import { navigationService } from "@services/navigation";
import { progressionService } from "@services/progression";
import { toastService } from "@services/toast";

export function PvpScreen() {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const nav = useSyncExternalStore(navigationService.subscribe, navigationService.getSnapshot);
  useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot);
  const pvp = useSyncExternalStore(pvpController.subscribe, pvpController.getSnapshot);

  const initialRace: FactionId = progressionService.isRaceUnlocked(nav.selectedFaction)
    ? nav.selectedFaction
    : "elf";
  const [race, setRace] = useState<FactionId>(initialRace);
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const heroId = nav.selectedHeroByFaction[race];

  const isAuthMode = pvp.mode === "authoritative" || isAuthoritativeMode();
  const pvpEnabled = isPvpEnabledForEnvironment();
  const codeLen = isAuthMode ? 6 : 4;

  return (
    <section className="g5c-screen" data-screen="pvp">
      <div className="g5c-screen-head">
        <div>
          <p className="g5c-kicker">Duelo em Tempo Real · Firebase RTDB</p>
          <h1 className="g5c-title">PvP Online</h1>
        </div>
        <Badge tone="lunar">{pvpEnabled ? `Sala de ${codeLen} Caracteres` : "Restrito a Testes"}</Badge>
      </div>

      {!pvpEnabled && (
        <div className="g5c-modal-detail" role="status" data-testid="pvp-restricted-notice">
          <strong>PvP Online restrito ao ambiente de testes:</strong> a criação e entrada em salas públicas permanecem
          desativadas nesta versão até a publicação da infraestrutura autoritativa dedicada. Para testar localmente com
          emulador, utilize os parâmetros de desenvolvimento ou a suíte automatizada.
        </div>
      )}

      <article className="g5c-panel" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div>
          <strong style={{ color: "var(--gold-highlight)" }}>Povo &amp; Herói padrão para o Duelo</strong>
          <div className="g5c-row" style={{ marginTop: 8 }}>
            {FACTION_IDS.map((r) => {
              const unlocked = progressionService.isRaceUnlocked(r);
              const label = editorialService.getFactionLabel(r);
              return (
                <button
                  key={r}
                  type="button"
                  className={`g5c-pill-btn ${race === r ? "is-active" : ""}`.trim()}
                  onClick={() => {
                    if (!unlocked) {
                      toastService.show(`Desbloqueie ${label} no tutorial primeiro.`, "warn");
                      return;
                    }
                    setRace(r);
                    navigationService.selectFaction(r);
                  }}
                >
                  {!unlocked && <span aria-hidden="true">🔒</span>}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="g5c-row" style={{ marginTop: 8 }}>
            {HERO_IDS_BY_FACTION[race].map((hid) => {
              const h = editorialService.getHeroPresentationDef(hid);
              const hName = h?.name ?? hid;
              const hUnlocked = progressionService.isHeroUnlocked(hid);
              return (
                <button
                  key={hid}
                  type="button"
                  className={`g5c-pill-btn ${heroId === hid ? "is-active" : ""}`.trim()}
                  disabled={!hUnlocked}
                  onClick={() => navigationService.selectHero(hid)}
                >
                  {hUnlocked ? hName : `🔒 ${hName}`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="g5c-grid-2">
          <div className="g5c-modal-detail" style={{ margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
            <h2 className="g5c-modal-title" style={{ fontSize: "1.08rem" }}>
              Criar Nova Sala
            </h2>
            <p style={{ margin: 0, fontSize: "0.88rem" }}>
              Gera um código único de 4 caracteres em <code>rooms/&lt;código&gt;</code> para convidar um adversário.
            </p>
            <Button
              variant="gold"
              data-testid="pvp-create-room"
              disabled={!pvpEnabled || pvp.status === "creating"}
              onClick={async () => {
                const deckIds = progressionService.getDeckIds(race);
                const res = await pvpController.createRoom({ race, heroId, deckIds });
                if (!res.ok) toastService.show(pvpController.getSnapshot().message || "Erro ao criar sala.", "warn");
              }}
            >
              {pvp.status === "creating" ? "Criando..." : "Criar Sala PvP"}
            </Button>
          </div>

          <div className="g5c-modal-detail" style={{ margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
            <h2 className="g5c-modal-title" style={{ fontSize: "1.08rem" }}>
              Entrar com Código
            </h2>
            <input
              className="g5c-input"
              data-testid="pvp-room-input"
              type="text"
              maxLength={codeLen}
              placeholder={isAuthMode ? "Ex.: K7M9P2" : "Ex.: K7M9"}
              aria-label="Código da sala PvP"
              value={roomCodeInput}
              onChange={(e) => setRoomCodeInput(normalizeCodeForMode(e.target.value, isAuthMode))}
            />
            <Button
              variant="primary"
              data-testid="pvp-join-room"
              disabled={!pvpEnabled || !isValidCodeForMode(roomCodeInput, isAuthMode) || pvp.status === "joining"}
              onClick={async () => {
                const deckIds = progressionService.getDeckIds(race);
                const res = await pvpController.joinRoom(roomCodeInput, { race, heroId, deckIds });
                if (!res.ok) toastService.show(pvpController.getSnapshot().message || "Não entrou na sala.", "warn");
              }}
            >
              {pvp.status === "joining" ? "Conectando..." : "Entrar na Sala"}
            </Button>
          </div>
        </div>

        {(pvp.roomCode || pvp.message) && (
          <div className="g5c-modal-detail" style={{ margin: 0, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div>
              {pvp.roomCode && (
                <div data-testid="pvp-room-code" style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--gold-highlight)" }}>
                  Sala {pvp.roomCode}
                </div>
              )}
              <div>{pvp.message}</div>
            </div>
            <div className="g5c-row">
              {pvp.status === "connected" && (
                <Button
                  variant="gold"
                  size="sm"
                  data-testid="pvp-enter-battle"
                  onClick={() => {
                    if (isAuthMode && !pvp.authoritativeView) {
                      toastService.show("Aguardando sincronização inicial do servidor...", "info");
                      return;
                    }
                    if (!isAuthMode && pvp.role === "guest" && !pvp.initialRemoteState) {
                      toastService.show("Aguardando o anfitrião iniciar a partida...", "info");
                      return;
                    }
                    navigationService.startMatch({
                      mode: "pvp",
                      faction: pvp.race,
                      heroId: pvp.heroId,
                      roomCode: pvp.roomCode ?? undefined,
                    });
                  }}
                >
                  Entrar na Arena PvP
                </Button>
              )}
              {pvp.roomCode && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => void pvpController.leaveRoom()}
                >
                  Sair da Sala
                </Button>
              )}
            </div>
          </div>
        )}
      </article>
    </section>
  );
}
