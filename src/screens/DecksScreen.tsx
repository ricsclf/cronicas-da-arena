import { useEffect, useState, useSyncExternalStore } from "react";
import { CARDS_BY_ID, FACTION_IDS } from "@factions/index";
import type { FactionId } from "@factions/types";
import { editorialService } from "@editorial/service";
import type { EditorialCardDef } from "@editorial/types";
import { Badge } from "@components/Badge";
import { Button } from "@components/Button";
import { CardInspectModal } from "@components/CardInspectModal";
import { CardTile } from "@components/CardTile";
import { navigationService } from "@services/navigation";
import { progressionService, validateDeckSelection } from "@services/progression";
import { toastService } from "@services/toast";

export function DecksScreen() {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion, editorialService.getVersion);
  const progSnap = useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot, progressionService.getSnapshot);
  const [race, setRace] = useState<FactionId>(() => navigationService.getSnapshot().selectedFaction);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => progressionService.getDeckIds(navigationService.getSnapshot().selectedFaction));
  const [inspected, setInspected] = useState<EditorialCardDef | null>(null);

  useEffect(() => {
    setSelectedIds(progressionService.getDeckIds(race));
    // Só ao trocar de raça: emits de progressão não descartam edição não salva.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [race]);

  const unlocked = progressionService.isRaceUnlocked(race);
  const check = validateDeckSelection(race, selectedIds, progSnap.prog.owned);
  const cards = editorialService.getCardsByFaction(race);
  const raceLabel = editorialService.getFactionLabel(race);
  const selectedSet = new Set(selectedIds);

  function toggleCard(id: string) {
    if (!unlocked) {
      toastService.show(`Conclua o tutorial para editar o deck dos ${raceLabel}.`, "warn");
      return;
    }
    const card = CARDS_BY_ID[id];
    if (!card) return;

    if (selectedSet.has(id)) {
      setSelectedIds(selectedIds.filter((x) => x !== id));
      return;
    }

    const limit = card.kind === "minion" ? 8 : 4;
    const currentCount = selectedIds.filter((x) => CARDS_BY_ID[x]?.kind === card.kind).length;
    if (currentCount >= limit) {
      toastService.show(
        `Limite atingido: máximo de ${limit} ${card.kind === "minion" ? "capangas" : "feitiços"}.`,
        "warn",
      );
      return;
    }
    setSelectedIds([...selectedIds, id]);
  }

  return (
    <section className="g5c-screen" data-screen="decks">
      <div className="g5c-screen-head">
        <div>
          <p className="g5c-kicker">Regra de Baralho: 8 Capangas + 4 Feitiços</p>
          <h1 className="g5c-title">Montador de Decks</h1>
        </div>
        <Button variant="ghost" onClick={() => navigationService.navigate("collection")}>
          Ver Coleção Completa →
        </Button>
      </div>

      <div className="g5c-panel" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="g5c-row g5c-row--between">
          <div className="g5c-row">
            {FACTION_IDS.map((r) => (
              <button
                key={r}
                type="button"
                data-deck-faction={r}
                className={`g5c-pill-btn ${race === r ? "is-active" : ""}`.trim()}
                onClick={() => setRace(r)}
              >
                {!progressionService.isRaceUnlocked(r) && <span aria-hidden="true">🔒</span>}
                <span>{editorialService.getFactionLabel(r)}</span>
              </button>
            ))}
          </div>

          <div className="g5c-row">
            <Badge tone={check.minions === 8 ? "gold" : "crimson"}>
              Capangas {check.minions}/8
            </Badge>
            <Badge tone={check.spells === 4 ? "gold" : "crimson"}>
              Feitiços {check.spells}/4
            </Badge>
          </div>
        </div>

        <div className="g5c-row">
          <Button
            variant="gold"
            disabled={!unlocked || !check.valid}
            onClick={() => {
              const res = progressionService.saveDeck(race, selectedIds);
              toastService.show(res.ok ? `Deck de ${raceLabel} salvo!` : res.error || "Erro", res.ok ? "success" : "error");
            }}
          >
            Salvar Deck (12 cartas)
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              const def = progressionService.resetDeckToDefault(race);
              setSelectedIds(def);
              toastService.show(`Deck padrão de ${raceLabel} restaurado.`, "info");
            }}
          >
            Restaurar Padrão
          </Button>
          {!check.valid && check.error && (
            <span style={{ fontSize: "0.85rem", color: "#ffc2c8" }}>{check.error}</span>
          )}
        </div>

        <p style={{ margin: 0, fontSize: "0.9rem", opacity: 0.85 }}>
          Todas as cartas da raça estão disponíveis: clique numa carta do deck para tirar e numa de fora para colocar (8 capangas + 4 feitiços).
        </p>
        {(["minion", "spell"] as const).map((kind) => (
          <div key={kind}>
            <h2 style={{ margin: "0 0 8px", fontSize: "1rem" }}>
              {kind === "minion" ? `Capangas (${cards.filter((c) => c.kind === "minion").length} disponíveis)` : `Feitiços (${cards.filter((c) => c.kind === "spell").length} disponíveis)`}
            </h2>
            <div className="g5c-grid-cards">
              {cards.filter((card) => card.kind === kind).map((card) => (
            <CardTile
              key={card.id}
              card={card}
              owned
              inDeck={selectedSet.has(card.id)}
              onClick={() => toggleCard(card.id)}
                onInspect={() => setInspected(card)}
              />
              ))}
            </div>
          </div>
        ))}
      </div>
      <CardInspectModal card={inspected} onClose={() => setInspected(null)} />
    </section>
  );
}
