import { useSyncExternalStore } from "react";
import { FACTION_IDS } from "@factions/index";
import {
  IconBanner,
  IconCards,
  IconChevron,
  IconCrystal,
  IconGrimoire,
  IconHelm,
  IconOpenBook,
  IconScroll,
  IconSwords,
} from "@components/AsterianIcons";
import { FactionCrest } from "@components/FactionCrest";
import { editorialService } from "@editorial/service";
import { buildMissionBoard, summarizeMissionBoard } from "@services/missionBoard";
import { navigationService } from "@services/navigation";
import { progressionService } from "@services/progression";

const MENU_LINKS = [
  { id: "modes", label: "Jogar", Icon: IconSwords, isPlay: true },
  { id: "missions", label: "Missões", Icon: IconScroll, isPlay: false },
  { id: "heroes", label: "Heróis e Povos", Icon: IconHelm, isPlay: false },
  { id: "decks", label: "Decks", Icon: IconCards, isPlay: false },
  { id: "collection", label: "Coleção", Icon: IconGrimoire, isPlay: false },
  { id: "gacha", label: "Invocações", Icon: IconCrystal, isPlay: false },
  { id: "pass", label: "Passe de Batalha", Icon: IconBanner, isPlay: false },
  { id: "rules", label: "Regras e Códice", Icon: IconOpenBook, isPlay: false },
] as const;

export function HomeScreen() {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const { selectedFaction } = useSyncExternalStore(
    navigationService.subscribe,
    navigationService.getSnapshot,
  );
  const progSnap = useSyncExternalStore(
    progressionService.subscribe,
    progressionService.getSnapshot,
  );

  const place = editorialService.getFactionNarrative(selectedFaction);
  const board = buildMissionBoard(progSnap.prog);
  const missionSummary = summarizeMissionBoard(board);
  const nextMission = board
    .flatMap((p) => p.missions)
    .find((m) => m.period !== "story" && !m.done);

  const displayName = place.name === "Anões" ? "Ferrolume" : place.name;
  const displayRealm =
    place.name === "Anões" ? "Cidadelas das Nove Forjas" : place.realm;

  const step = (dir: number) => {
    const idx = FACTION_IDS.indexOf(selectedFaction);
    navigationService.selectFaction(
      FACTION_IDS[(idx + dir + FACTION_IDS.length) % FACTION_IDS.length],
    );
  };

  return (
    <section className="ast-home" data-screen="home">
      <div className="ast-home-hero">
        <h1 className="ast-home-logo">
          <span className="ast-sr-only">The Fall of Asterian</span>
          <img src="/assets/logo-the-fall-of-asterian.png" alt="The Fall of Asterian" />
        </h1>

        <nav className="ast-home-menu" aria-label="Menu principal">
          {MENU_LINKS.map(({ id, label, Icon, isPlay }) => (
            <button
              key={id}
              type="button"
              data-nav={id}
              className={`ast-nav-row ${isPlay ? "is-play" : ""}`.trim()}
              onClick={() => navigationService.navigate(id)}
            >
              <Icon size={isPlay ? 28 : 20} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="ast-realm-block" role="group" aria-label="Alternar povo em destaque">
          <FactionCrest faction={selectedFaction} size={46} />

          <div className="ast-realm-row">
            <button
              type="button"
              className="ast-realm-arrow"
              aria-label="Povo anterior"
              onClick={() => step(-1)}
            >
              <IconChevron dir="left" size={22} />
            </button>

            <div className="ast-realm-title" aria-live="polite">
              <span className="ast-realm-line" aria-hidden="true" />
              <span>{displayName}</span>
              <span className="ast-realm-line is-right" aria-hidden="true" />
            </div>

            <button
              type="button"
              className="ast-realm-arrow"
              aria-label="Próximo povo"
              onClick={() => step(1)}
            >
              <IconChevron dir="right" size={22} />
            </button>
          </div>

          <span className="ast-realm-sub">{displayRealm}</span>

          <div className="ast-realm-diamonds">
            {FACTION_IDS.map((id) => {
              const active = selectedFaction === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-home-faction={id}
                  className={`ast-diamond-btn ${active ? "is-active" : ""}`.trim()}
                  aria-label={editorialService.getFactionLabel(id)}
                  aria-pressed={active}
                  onClick={() => navigationService.selectFaction(id)}
                />
              );
            })}
          </div>
        </div>
      </div>

      <aside className="ast-missions-aside" aria-label="Resumo das missões">
        <button
          type="button"
          className="ast-missions-card"
          data-testid="home-missions-summary"
          onClick={() => navigationService.navigate("missions")}
        >
          <span className="ast-missions-kicker">Missões em andamento</span>
          <span className="ast-missions-tallies">
            <span>Diárias <strong>{missionSummary.dailyDone}/{missionSummary.dailyTotal}</strong></span>
            <span>Semanais <strong>{missionSummary.weeklyDone}/{missionSummary.weeklyTotal}</strong></span>
            <span>História <strong>{missionSummary.storyDone}/{missionSummary.storyTotal}</strong></span>
          </span>
          <span className="ast-missions-next">
            {nextMission
              ? `Próxima: ${nextMission.title} (${nextMission.current}/${nextMission.goal})`
              : "Diárias e semanais completas"}
          </span>
          <span className="ast-missions-cta">Abrir mapa de missões</span>
        </button>
      </aside>
    </section>
  );
}
