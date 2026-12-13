import { useSyncExternalStore } from "react";
import { FACTION_IDS, FACTION_LABELS } from "@factions/index";
import { FACTION_NARRATIVE, WORLD_META } from "@factions/narrative";
import { navigationService } from "@services/navigation";

const HOME_MENU_ITEMS = [
  { id: "modes" as const, label: "Jogar", primary: true },
  { id: "heroes" as const, label: "Heróis & Povos" },
  { id: "decks" as const, label: "Decks" },
  { id: "collection" as const, label: "Coleção" },
  { id: "gacha" as const, label: "Invocações" },
  { id: "pass" as const, label: "Passe de Batalha" },
  { id: "rules" as const, label: "Regras & Códice" },
  { id: "settings" as const, label: "Configurações" },
];

export function HomeScreen() {
  const nav = useSyncExternalStore(navigationService.subscribe, navigationService.getSnapshot);
  const currentFaction = FACTION_NARRATIVE[nav.selectedFaction];

  return (
    <section className="g5c-home-layout" data-screen="home">
      <div>
        <p className="g5c-home-kicker">{WORLD_META.kicker}</p>
        <h1 className="g5c-home-title">{WORLD_META.title}</h1>
        <p className="g5c-home-sub">{currentFaction.quote}</p>
      </div>

      <nav className="g5c-ow-nav" aria-label="Menu principal">
        {HOME_MENU_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            data-nav={item.id}
            className={`g5c-ow-item ${item.primary ? "is-primary" : ""}`.trim()}
            onClick={() => navigationService.navigate(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="g5c-home-showcase-bar">
        <span className="g5c-home-showcase-label">
          Cenário em destaque: {currentFaction.name} · {currentFaction.realm}
        </span>
        <div className="g5c-row" role="group" aria-label="Alternar povo em destaque">
          {FACTION_IDS.map((race) => (
            <button
              key={race}
              type="button"
              data-home-faction={race}
              className={`g5c-pill-btn ${nav.selectedFaction === race ? "is-active" : ""}`.trim()}
              aria-pressed={nav.selectedFaction === race}
              onClick={() => navigationService.selectFaction(race)}
            >
              {FACTION_LABELS[race]}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
