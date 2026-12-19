import { useSyncExternalStore } from "react";
import { DIFFICULTIES } from "@factions/index";
import { MODE_CARD_ART } from "@factions/narrative";
import type { DifficultyId } from "@factions/types";
import { editorialService } from "@editorial/service";
import { isPvpEnabledForEnvironment } from "@multiplayer/pvp";
import { Badge } from "@components/Badge";
import { Button } from "@components/Button";
import { navigationService } from "@services/navigation";
import { progressionService } from "@services/progression";

export function ModesScreen() {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const nav = useSyncExternalStore(navigationService.subscribe, navigationService.getSnapshot);
  const progSnap = useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot);
  const diffs: DifficultyId[] = ["facil", "medio", "dificil"];

  const playFaction = progressionService.isRaceUnlocked(nav.selectedFaction)
    ? nav.selectedFaction
    : "elf";
  const playHero = nav.selectedHeroByFaction[playFaction];
  const tutorialPhases = editorialService.getTutorialPhases();
  const pvpEnabled = isPvpEnabledForEnvironment();

  return (
    <section className="g5c-screen" data-screen="modes">
      <div className="g5c-screen-head">
        <div>
          <p className="g5c-kicker">Escolha sua Frente</p>
          <h1 className="g5c-title">Modos de Jogo</h1>
        </div>
      </div>

      <div className="g5c-grid-2">
        <article className="g5c-mode-card">
          <div>
            <img className="g5c-mode-thumb" src={MODE_CARD_ART.ai} alt="Batalha vs IA" />
            <div className="g5c-row g5c-row--between" style={{ marginTop: 12 }}>
              <h2 className="g5c-modal-title" style={{ fontSize: "1.15rem" }}>
                Batalha vs IA
              </h2>
              <Badge tone="gold">{editorialService.getFactionLabel(playFaction)}</Badge>
            </div>
            <p className="g5c-modal-copy" style={{ fontSize: "0.95rem" }}>
              Duelo completo de 12 cartas, 30 de vida e relógio compartilhado contra a inteligência artificial.
            </p>
            <div className="g5c-row" role="group" aria-label="Dificuldade da IA">
              {diffs.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`g5c-pill-btn ${nav.difficulty === d ? "is-active" : ""}`.trim()}
                  aria-pressed={nav.difficulty === d}
                  onClick={() => navigationService.setDifficulty(d)}
                >
                  {DIFFICULTIES[d].name}
                </button>
              ))}
            </div>
          </div>

          <div className="g5c-row">
            <Button
              variant="gold"
              data-testid="modes-start-ai"
              onClick={() =>
                navigationService.startMatch({
                  mode: "ai",
                  faction: playFaction,
                  heroId: playHero,
                  difficulty: nav.difficulty,
                })
              }
            >
              Iniciar vs IA ({DIFFICULTIES[nav.difficulty].name})
            </Button>
            <Button variant="ghost" onClick={() => navigationService.navigate("heroes")}>
              Trocar Herói →
            </Button>
          </div>
        </article>

        <article className="g5c-mode-card">
          <div>
            <img className="g5c-mode-thumb" src={MODE_CARD_ART.pvp} alt="PvP Online" />
            <div className="g5c-row g5c-row--between" style={{ marginTop: 12 }}>
              <h2 className="g5c-modal-title" style={{ fontSize: "1.15rem" }}>
                PvP Online
              </h2>
              <Badge tone="lunar">{pvpEnabled ? "Sala de 4 dígitos" : "Restrito a testes"}</Badge>
            </div>
            <p className="g5c-modal-copy" style={{ fontSize: "0.95rem" }}>
              {pvpEnabled
                ? "Crie ou entre em uma sala por código usando seu deck personalizado e enfrente outro jogador."
                : "Modo multijogador online restrito ao ambiente de testes enquanto a infraestrutura autoritativa de produção permanece desativada."}
            </p>
          </div>

          <div className="g5c-row">
            <Button variant="primary" data-testid="modes-open-pvp" onClick={() => navigationService.navigate("pvp")}>
              Abrir Sala PvP →
            </Button>
          </div>
        </article>
      </div>

      <article className="g5c-panel">
        <div className="g5c-row g5c-row--between" style={{ marginBottom: 12 }}>
          <div>
            <p className="g5c-kicker">Desbloqueio de Povos</p>
            <h2 className="g5c-modal-title" style={{ fontSize: "1.15rem" }}>
              Tutorial em 5 Fases
            </h2>
          </div>
          <img
            src={MODE_CARD_ART.tutorial}
            alt="Tutorial"
            style={{ width: 92, height: 52, objectFit: "cover", borderRadius: 8 }}
          />
        </div>

        <div className="g5c-grid-2">
          {tutorialPhases.map((phase) => {
            const done = Boolean(progSnap.prog.tut[`p${phase.n}`]);
            const locked = phase.n > 1 && !progSnap.prog.tut[`p${phase.n - 1}`] && !done;
            const defaultHero = nav.selectedHeroByFaction[phase.race];
            return (
              <div
                key={phase.n}
                className="g5c-modal-detail"
                style={{ margin: 0, display: "flex", flexDirection: "column", gap: 8 }}
              >
                <div className="g5c-row g5c-row--between">
                  <strong>{phase.title}</strong>
                  <Badge tone={done ? "gold" : "lunar"}>{done ? "✓ Concluída" : phase.statusLabel}</Badge>
                </div>
                <span style={{ fontSize: "0.86rem" }}>{phase.focus}</span>
                <span style={{ fontSize: "0.8rem", color: "var(--gold-highlight)" }}>{phase.rewardSummary}</span>
                <div>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={locked}
                    onClick={() =>
                      navigationService.startMatch({
                        mode: "tutorial",
                        faction: phase.race,
                        heroId: defaultHero,
                        tutorialPhase: phase.n,
                      })
                    }
                  >
                    {locked ? `🔒 Conclua a Fase ${phase.n - 1}` : `Jogar Fase ${phase.n}`}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </article>
    </section>
  );
}
