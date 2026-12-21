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
      <svg className="g5c-mission-map-art" viewBox="0 0 800 520" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id="g5c-map-sky" cx="50%" cy="46%" r="70%">
            <stop offset="0%" stopColor="#16314a" />
            <stop offset="55%" stopColor="#0c1c2f" />
            <stop offset="100%" stopColor="#06101d" />
          </radialGradient>
          <radialGradient id="g5c-map-land-fill" cx="45%" cy="35%" r="80%">
            <stop offset="0%" stopColor="rgba(63,112,106,0.32)" />
            <stop offset="100%" stopColor="rgba(18,40,58,0.35)" />
          </radialGradient>
          <pattern id="g5c-map-stars" width="80" height="80" patternUnits="userSpaceOnUse">
            <circle cx="14" cy="22" r="1.1" fill="rgba(234,210,150,0.32)" />
            <circle cx="58" cy="61" r="0.9" fill="rgba(234,210,150,0.24)" />
            <circle cx="70" cy="14" r="0.7" fill="rgba(234,210,150,0.22)" />
          </pattern>
        </defs>

        <rect width="800" height="520" fill="url(#g5c-map-sky)" />
        <rect width="800" height="520" fill="url(#g5c-map-stars)" />

        {/* Astrolábio ao centro: mapa de missões é esquemático, não é geografia canônica. */}
        <g opacity="0.55">
          <circle cx="400" cy="260" r="246" fill="none" stroke="rgba(234,210,150,0.2)" strokeWidth="1" />
          <circle cx="400" cy="260" r="212" fill="none" stroke="rgba(234,210,150,0.18)" strokeWidth="1" strokeDasharray="3 9" />
          <circle cx="400" cy="260" r="163" fill="none" stroke="rgba(234,210,150,0.14)" strokeWidth="1" />
          <path d="M400 14V506M154 260H646" stroke="rgba(234,210,150,0.12)" strokeWidth="1" />
          <path d="M229 89L571 431M571 89L229 431" stroke="rgba(234,210,150,0.08)" strokeWidth="1" />
          <image
            href="/assets/imperial/astrolabio.webp"
            x="292"
            y="152"
            width="216"
            height="216"
            opacity="0.4"
            preserveAspectRatio="xMidYMid meet"
          />
        </g>

        {/* Massas de terra estilizadas */}
        <g fill="url(#g5c-map-land-fill)" stroke="rgba(234,210,150,0.3)" strokeWidth="1.2">
          <path d="M56 78C98 18 232 8 302 52c34 28 28 86-12 114-44 30-140 34-192 12C58 154 38 112 56 78Z" />
          <path d="M500 62c42-40 160-48 222-14 36 28 32 86-6 116-44 34-134 38-190 14-38-18-62-76-26-116Z" />
          <path d="M116 322c54-58 190-74 290-78 144 2 256 38 284 98 24 56-10 126-64 150-98 24-370 22-464-2-62-34-92-114-46-168Z" />
          <path d="M346 238c28-8 66-6 86 4 12 24 4 54-20 68-26-6-56-22-66-46-2-10 0-20 0-26Z" opacity="0.5" />
        </g>

        {/* Rotas ilustrativas entre os lugares */}
        <g fill="none" stroke="rgba(234,210,150,0.45)" strokeWidth="1.6" strokeDasharray="3 8" strokeLinecap="round">
          <path d="M208 94Q300 146 400 234" />
          <path d="M592 94Q500 146 400 234" />
          <path d="M400 234Q300 296 208 406" />
          <path d="M400 234Q500 296 592 406" />
          <path d="M208 406Q400 478 592 406" />
        </g>

      </svg>

      {places.map((place) => {
        const selected = selectedId === place.id;
        const complete = place.doneCount === place.missionCount;
        return (
          <button
            key={place.id}
            type="button"
            className={`g5c-map-pin ${selected ? "is-selected" : ""} ${complete ? "is-complete" : ""}`.trim()}
            style={{ left: `${place.x}%`, top: `${place.y}%` }}
            aria-pressed={selected}
            aria-label={`${place.label}: ${place.doneCount} de ${place.missionCount} missões concluídas`}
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
            <span className="g5c-map-pin-label">{place.label}</span>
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
          hint={`${summary.storyTotal - summary.storyDone} fases restantes do tutorial`}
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

          <MapPins places={board} selectedId={selected.id} onSelect={setChosenPlace} />

          <p className="g5c-missions-map-note">
            Mapa esquemático: posições e rotas são ilustrativas, não fixam a geografia do mundo.
            Diárias e semanais contam em qualquer arena; cada lugar reúne as missões ligadas à sua gente.
          </p>
        </div>

        <aside
          className="g5c-panel g5c-mission-place"
          aria-live="polite"
          data-testid="mission-place-detail"
          data-place={selected.id}
        >
          <div className="g5c-mission-place-banner">
            <img src={selected.scenarioSrc} alt="" />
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
