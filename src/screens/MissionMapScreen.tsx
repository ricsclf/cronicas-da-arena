import { useSyncExternalStore, useState } from "react";
import { Badge } from "@components/Badge";
import { Button } from "@components/Button";
import { EDITORIAL_TUTORIAL_PHASES } from "@editorial/catalog";
import { editorialService } from "@editorial/service";
import {
  buildMissionBoard,
  summarizeMissionBoard,
  type MissionCardView,
  type MissionPeriod,
  type MissionPlaceId,
  type MissionPlaceView,
} from "@services/missionBoard";
import { navigationService } from "@services/navigation";
import { progressionService } from "@services/progression";

const GROUP_ORDER: readonly MissionPeriod[] = ["story", "daily", "weekly"];
const GROUP_TITLE: Record<MissionPeriod, string> = {
  story: "História",
  daily: "Diárias",
  weekly: "Semanais",
};
const PERIOD_LABEL: Record<MissionPeriod, string> = {
  story: "História",
  daily: "Diária",
  weekly: "Semanal",
};

function MissionCard({
  mission,
  onPlayStory,
}: {
  mission: MissionCardView;
  onPlayStory: (phase: number) => void;
}) {
  const pct = mission.goal > 0 ? Math.round((mission.current / mission.goal) * 100) : 0;
  const tone = mission.done ? "gold" : mission.period === "story" ? "heroic" : "lunar";
  return (
    <article
      className={`g5c-mission-card ${mission.done ? "is-done" : ""} ${mission.locked ? "is-locked" : ""}`.trim()}
      data-mission-key={mission.key}
      data-period={mission.period}
      data-done={mission.done ? "true" : "false"}
    >
      <div className="g5c-mission-card-head">
        <Badge tone={tone}>
          {mission.done ? "✓ " : ""}
          {PERIOD_LABEL[mission.period]}
        </Badge>
        <span className="g5c-mission-reward">{mission.reward}</span>
      </div>

      <h4 className="g5c-mission-card-title">{mission.title}</h4>
      {mission.detail && <p className="g5c-mission-card-detail">{mission.detail}</p>}

      <div
        className="g5c-mission-progress"
        role="progressbar"
        aria-label={`Progresso de ${mission.title}`}
        aria-valuemin={0}
        aria-valuemax={mission.goal}
        aria-valuenow={mission.current}
        aria-valuetext={`${mission.current} de ${mission.goal}`}
      >
        <span style={{ width: `${pct}%` }} />
      </div>

      <div className="g5c-mission-card-foot">
        <span className={mission.done ? "g5c-mission-missing is-done" : "g5c-mission-missing"}>
          {mission.missing}
        </span>
        <strong className="g5c-mission-count">
          {mission.current}/{mission.goal}
        </strong>
      </div>

      {mission.storyPhase !== null && (
        <div className="g5c-mission-card-action">
          <Button
            size="sm"
            variant={mission.done ? "ghost" : "primary"}
            disabled={mission.locked}
            data-testid={`mission-story-${mission.storyPhase}`}
            onClick={() => onPlayStory(mission.storyPhase!)}
          >
            {mission.locked
              ? `🔒 Conclua a Fase ${mission.storyPhase - 1}`
              : mission.done
                ? `Rejogar Fase ${mission.storyPhase}`
                : `Jogar Fase ${mission.storyPhase}`}
          </Button>
        </div>
      )}
    </article>
  );
}

const atlasPins: Record<MissionPlaceId, [number, number, string]> = {
  verdemora: [20, 75, "Verdemora"],
  santuarios: [80, 75, "Terras Etéreas"],
  ferrolume: [38, 24, "Ferrolume"],
  velaria: [42, 52, "Solária"],
  "terras-livres": [80, 29, "Orcs"],
};

function MapPins({
  places,
  selectedId,
  onSelect,
}: {
  places: MissionPlaceView[];
  selectedId: MissionPlaceId;
  onSelect: (id: MissionPlaceId) => void;
}) {
  return (
    <div className="g5c-mission-map">
      <img className="g5c-mission-map-art" src="/assets/atlas-missoes.webp" alt="" draggable={false} />
      <span className="atlas-mist" aria-hidden="true" />
      <span className="atlas-embers" aria-hidden="true" />
      <span className="atlas-tide" aria-hidden="true" />

      {places.map((place) => {
        const [x, y, name] = atlasPins[place.id];
        const selected = selectedId === place.id;
        const complete = place.doneCount === place.missionCount;
        return (
          <button
            key={place.id}
            type="button"
            className={`g5c-map-pin ${selected ? "is-selected" : ""} ${complete ? "is-complete" : ""}`.trim()}
            style={{ left: `${x}%`, top: `${y}%` }}
            aria-pressed={selected}
            aria-label={`${name === place.label ? name : name + " · " + place.label}: ${place.doneCount} de ${place.missionCount} missões concluídas`}
            data-testid={`mission-map-place-${place.id}`}
            data-place={place.id}
            onClick={() => onSelect(place.id)}
          >
            <span className="g5c-map-pin-medallion">
              <img src={place.scenarioSrc} alt="" draggable={false} />
            </span>
            <span className="g5c-map-pin-count" aria-hidden="true">
              {complete ? "✓" : `${place.doneCount}/${place.missionCount}`}
            </span>
            <span className="g5c-map-pin-label">{name}</span>
          </button>
        );
      })}
    </div>
  );
}

function SummaryCard({
  label,
  hint,
  done,
  total,
  accent,
}: {
  label: string;
  hint: string;
  done: number;
  total: number;
  accent: string;
}) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const complete = total > 0 && done >= total;
  return (
    <article
      className={`g5c-mission-summary-card ${complete ? "is-complete" : ""}`.trim()}
      aria-label={`${label}: ${done} de ${total} concluídas`}
      data-summary={label.toLowerCase()}
      style={{ ["--mission-summary-accent" as string]: accent }}
    >
      <div className="g5c-mission-summary-top">
        <span className="g5c-mission-summary-label">{label}</span>
        <strong className="g5c-mission-summary-count">
          {done}
          <span>/{total}</span>
        </strong>
      </div>
      <div className="g5c-mission-summary-bar" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>
      <small className="g5c-mission-summary-hint">
        {complete ? "✓ Tudo concluído" : hint}
      </small>
    </article>
  );
}

export function MissionMapScreen() {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const progSnap = useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot);
  const nav = useSyncExternalStore(navigationService.subscribe, navigationService.getSnapshot);
  const [chosenPlace, setChosenPlace] = useState<MissionPlaceId | null>(null);

  const board = buildMissionBoard(progSnap.prog);
  const summary = summarizeMissionBoard(board);
  const firstActionable = board.find((p) => p.missions.some((m) => !m.done && !m.locked)) ?? board[0];
  const selected = board.find((p) => p.id === chosenPlace) ?? firstActionable;
  const loginClaimable =
    progressionService.dailyLoginClaimable() || progressionService.newbieClaimable();

  const playStory = (phase: number) => {
    const def = EDITORIAL_TUTORIAL_PHASES.find((p) => p.n === phase);
    if (!def) return;
    navigationService.startMatch({
      mode: "tutorial",
      faction: def.race,
      heroId: nav.selectedHeroByFaction[def.race],
      tutorialPhase: def.n,
    });
  };

  return (
    <section className="g5c-screen g5c-missions" data-screen="missions">
      <div className="g5c-screen-head">
        <div>
          <p className="g5c-kicker">Diárias · Semanais · História</p>
          <h1 className="g5c-title">Mapa de Missões</h1>
          <p className="g5c-missions-intro">
            Escolha um lugar no mapa para ver o objetivo, o progresso e a recompensa de cada missão.
          </p>
        </div>
        <Button
          variant={loginClaimable ? "gold" : "primary"}
          data-testid="missions-daily-login"
          onClick={() => navigationService.navigate("daily")}
        >
          {loginClaimable ? "🎁 Resgatar Login Diário" : "🎁 Login Diário"}
        </Button>
      </div>

      <div className="g5c-mission-summary" aria-label="Resumo das missões">
        <SummaryCard
          label="Diárias"
          hint={`${summary.dailyTotal - summary.dailyDone} restantes · renovam todo dia`}
          done={summary.dailyDone}
          total={summary.dailyTotal}
          accent="#ead296"
        />
        <SummaryCard
          label="Semanais"
          hint={`${summary.weeklyTotal - summary.weeklyDone} restantes · renovam na segunda`}
          done={summary.weeklyDone}
          total={summary.weeklyTotal}
          accent="#8cb8e8"
        />
        <SummaryCard
          label="História"
          hint={summary.storyTotal - summary.storyDone === 1 ? "1 fase restante do tutorial" : `${summary.storyTotal - summary.storyDone} fases restantes do tutorial`}
          done={summary.storyDone}
          total={summary.storyTotal}
          accent="#f0b77d"
        />
      </div>

      <div className="g5c-missions-layout">
        <div className="g5c-panel g5c-missions-map-panel">
          <div className="g5c-missions-map-head">
            <div>
              <p className="g5c-kicker">Asterion · Ano 137 pós-Queda</p>
              <h2 className="g5c-modal-title">Onde as missões acontecem</h2>
            </div>
            <span className="g5c-missions-legend" aria-hidden="true">
              <span className="g5c-missions-legend-dot" /> toque em um lugar
            </span>
          </div>

          <MapPins places={board} selectedId={selected.id} onSelect={(id) => {
            setChosenPlace(id);
            if (window.matchMedia("(max-width: 960px)").matches) {
              document.querySelector(".g5c-mission-place")?.scrollIntoView({ block: "start" });
            }
          }} />

          <p className="g5c-missions-map-note">
            Diárias e semanais contam em qualquer arena.
          </p>
        </div>

        <aside
          className="g5c-panel g5c-mission-place"
          aria-live="polite"
          data-testid="mission-place-detail"
          data-place={selected.id}
        >
          <div className="g5c-mission-place-banner">
            <img key={selected.id} src={selected.scenarioSrc} alt="" />
            <div className="g5c-mission-place-veil" />
            <div className="g5c-mission-place-title">
              <p className="g5c-kicker">{selected.people}</p>
              <h2>{selected.label}</h2>
              <span>{selected.realm}</span>
            </div>
            <span className="g5c-mission-place-count">
              {selected.doneCount}/{selected.missionCount} concluídas
            </span>
          </div>

          {GROUP_ORDER.map((period) => {
            const list = selected.missions.filter((m) => m.period === period);
            if (list.length === 0) return null;
            const done = list.filter((m) => m.done).length;
            return (
              <div className="g5c-mission-group" key={period} data-period={period}>
                <h3 className="g5c-mission-group-title">
                  <span>{GROUP_TITLE[period]}</span>
                  <span className="g5c-mission-group-count">
                    {done}/{list.length}
                  </span>
                </h3>
                <div className="g5c-mission-group-list">
                  {list.map((mission) => (
                    <MissionCard key={mission.key} mission={mission} onPlayStory={playStory} />
                  ))}
                </div>
              </div>
            );
          })}

          <div className="g5c-mission-place-actions">
            <Button
              variant="gold"
              data-testid="mission-place-play"
              onClick={() => navigationService.navigate("modes")}
            >
              Jogar para avançar →
            </Button>
            <Button variant="ghost" onClick={() => navigationService.navigate("pass")}>
              Ver Passe de Batalha
            </Button>
          </div>
        </aside>
      </div>
    </section>
  );
}
