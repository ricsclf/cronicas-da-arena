import { useState, useSyncExternalStore } from "react";
import { FACTION_IDS } from "@factions/index";
import type { FactionId } from "@factions/types";
import { editorialService } from "@editorial/service";
import type { EditorialCardDef } from "@editorial/types";
import { CardInspectModal } from "@components/CardInspectModal";
import { Button } from "@components/Button";
import { CardTile } from "@components/CardTile";
import { navigationService } from "@services/navigation";
import { progressionService } from "@services/progression";

export function CollectionScreen() {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const nav = useSyncExternalStore(navigationService.subscribe, navigationService.getSnapshot);
  const progSnap = useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot);
  const [race, setRace] = useState<FactionId>(nav.selectedFaction);
  const [kindFilter, setKindFilter] = useState<"all" | "minion" | "spell">("all");
  const [ownershipFilter, setOwnershipFilter] = useState<"all" | "owned" | "missing">("all");
  const [inspected, setInspected] = useState<EditorialCardDef | null>(null);

  const raceCards = editorialService.getCardsByFaction(race);
  const filtered = raceCards.filter((card) => {
    if (kindFilter !== "all" && card.kind !== kindFilter) return false;
    const isOwned = Boolean(progSnap.prog.owned[card.id]);
    if (ownershipFilter === "owned" && !isOwned) return false;
    if (ownershipFilter === "missing" && isOwned) return false;
    return true;
  });

  return (
    <section className="g5c-screen" data-screen="collection">
      <div className="g5c-screen-head">
        <div>
          <p className="g5c-kicker">Grimório de Asterian</p>
          <h1 className="g5c-title">
            Coleção ({progressionService.ownedTotal()}/140 cartas)
          </h1>
        </div>
        <Button variant="primary" onClick={() => navigationService.navigate("decks")}>
          Ir para Montador de Decks →
        </Button>
      </div>

      <div className="g5c-panel" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="g5c-row" role="tablist" aria-label="Filtrar coleção por povo">
          {FACTION_IDS.map((r) => (
            <button
              key={r}
              type="button"
              data-collection-faction={r}
              className={`g5c-pill-btn ${race === r ? "is-active" : ""}`.trim()}
              aria-pressed={race === r}
              onClick={() => setRace(r)}
            >
              {editorialService.getFactionLabel(r)} ({progressionService.ownedInRace(r)}/28)
            </button>
          ))}
        </div>

        <div className="g5c-row g5c-row--between">
          <div className="g5c-row">
            {(["all", "minion", "spell"] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={`g5c-pill-btn ${kindFilter === k ? "is-active" : ""}`.trim()}
                onClick={() => setKindFilter(k)}
              >
                {k === "all" ? "Todas" : k === "minion" ? "Capangas" : "Feitiços"}
              </button>
            ))}
          </div>

          <div className="g5c-row">
            {(["all", "owned", "missing"] as const).map((o) => (
              <button
                key={o}
                type="button"
                className={`g5c-pill-btn ${ownershipFilter === o ? "is-active" : ""}`.trim()}
                onClick={() => setOwnershipFilter(o)}
              >
                {o === "all" ? "Tudo" : o === "owned" ? "Possuídas" : "Faltando"}
              </button>
            ))}
          </div>
        </div>

        <div className="g5c-grid-cards">
          {filtered.map((card) => (
            <CardTile
              key={card.id}
              card={card}
              owned={Boolean(progSnap.prog.owned[card.id])}
              onClick={() => setInspected(card)}
            />
          ))}
        </div>
      </div>

      <CardInspectModal card={inspected} onClose={() => setInspected(null)} />
    </section>
  );
}
