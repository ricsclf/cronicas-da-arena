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
import { DECK_SLOTS_PER_RACE, progressionService, validateDeckSelection } from "@services/progression";
import { toastService } from "@services/toast";

export function DecksScreen() {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion, editorialService.getVersion);
  const progSnap = useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot, progressionService.getSnapshot);
  const [race, setRace] = useState<FactionId>(() => navigationService.getSnapshot().selectedFaction);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => progressionService.getDeckIds(navigationService.getSnapshot().selectedFaction));
  const [editingSlot, setEditingSlot] = useState<number>(() => progressionService.getDeckSlots(navigationService.getSnapshot().selectedFaction).activeSlot);
  const [tab, setTab] = useState<"deck" | "all">("all");
  const [inspected, setInspected] = useState<EditorialCardDef | null>(null);

  useEffect(() => {
    setSelectedIds(progressionService.getDeckIds(race));
    setEditingSlot(progressionService.getDeckSlots(race).activeSlot);
    // Só ao trocar de raça: emits de progressão não descartam edição não salva.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [race]);

  const unlocked = progressionService.isRaceUnlocked(race);
  const check = validateDeckSelection(race, selectedIds, progSnap.prog.owned);
  const cards = editorialService.getCardsByFaction(race);
  const raceLabel = editorialService.getFactionLabel(race);
  const selectedSet = new Set(selectedIds);
  const { activeSlot, slots } = progressionService.getDeckSlots(race);
  const deckCards = selectedIds
    .map((id) => cards.find((c) => c.id === id))
    .filter((c): c is EditorialCardDef => Boolean(c));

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

  function selectSlot(slot: number) {
    if (!unlocked) {
      toastService.show(`Conclua o tutorial para editar o deck dos ${raceLabel}.`, "warn");
      return;
    }
    if (slots[slot]) {
      const res = progressionService.selectDeckSlot(race, slot);
      if (res.ok && res.ids) {
        setEditingSlot(slot);
        setSelectedIds(res.ids);
        toastService.show(`Deck ${slot + 1} de ${raceLabel} em uso.`, "success");
      } else {
        toastService.show(res.error || "Erro", "error");
      }
      return;
    }
    // Slot vazio: abre limpo para montar; só vira deck em uso ao salvar.
    setEditingSlot(slot);
    setSelectedIds([]);
    setTab("all");
    toastService.show(`Deck ${slot + 1} vazio: monte as 12 cartas e salve.`, "info");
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

        <div className="g5c-row" role="tablist" aria-label="Decks salvos da raça">
          {Array.from({ length: DECK_SLOTS_PER_RACE }, (_, slot) => (
            <button
              key={slot}
              type="button"
              data-deck-slot={slot}
              className={`g5c-pill-btn ${editingSlot === slot ? "is-active" : ""}`.trim()}
              onClick={() => selectSlot(slot)}
            >
              <span>Deck {slot + 1}</span>
              <span className="g5c-deck-slot-tag">
                {slots[slot] ? (activeSlot === slot ? "★ em uso" : "salvo") : "vazio"}
              </span>
            </button>
          ))}
        </div>

        <div className="g5c-row">
          <Button
            variant="gold"
            disabled={!unlocked || !check.valid}
            onClick={() => {
              const res = progressionService.saveDeck(race, selectedIds, editingSlot);
              toastService.show(
                res.ok ? `Deck ${editingSlot + 1} de ${raceLabel} salvo e em uso!` : res.error || "Erro",
                res.ok ? "success" : "error",
              );
            }}
          >
            Salvar Deck {editingSlot + 1} (12 cartas)
          </Button>
          <Button
            variant="ghost"
            disabled={!unlocked || selectedIds.length === 0}
            onClick={() => {
              setSelectedIds([]);
              toastService.show(`Deck ${editingSlot + 1} limpo: monte e salve.`, "info");
            }}
          >
            Limpar Deck
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              const def = progressionService.resetDeckToDefault(race, editingSlot);
              setSelectedIds(def);
              toastService.show(`Deck padrão de ${raceLabel} restaurado no Deck ${editingSlot + 1}.`, "info");
            }}
          >
            Restaurar Padrão
          </Button>
          {!check.valid && check.error && (
            <span style={{ fontSize: "0.85rem", color: "#ffc2c8" }}>{check.error}</span>
          )}
        </div>

        <div className="g5c-row" role="tablist" aria-label="Cartas do deck ou todas as cartas">
          <button
            type="button"
            data-deck-tab="deck"
            className={`g5c-pill-btn ${tab === "deck" ? "is-active" : ""}`.trim()}
            onClick={() => setTab("deck")}
          >
            Meu Deck ({selectedIds.length}/12)
          </button>
          <button
            type="button"
            data-deck-tab="all"
            className={`g5c-pill-btn ${tab === "all" ? "is-active" : ""}`.trim()}
            onClick={() => setTab("all")}
          >
            Todas as Cartas
          </button>
        </div>

        {tab === "deck" ? (
          deckCards.length === 0 ? (
            <p style={{ margin: 0, fontSize: "0.9rem", opacity: 0.85 }}>
              Nenhuma carta no Deck {editingSlot + 1} ainda. Vá em Todas as Cartas, clique para ler ampliada e colocar.
            </p>
          ) : (
            <div>
              <p style={{ margin: "0 0 8px", fontSize: "0.9rem", opacity: 0.85 }}>
                Cartas usadas no Deck {editingSlot + 1} de {raceLabel} — clique numa carta para ler o grito de guerra/passiva ampliado e decidir tirar.
              </p>
              <div className="g5c-grid-cards">
                {deckCards.map((card) => (
                  <CardTile
                    key={card.id}
                    card={card}
                    owned
                    inDeck
                    onClick={() => setInspected(card)}
                    onInspect={() => setInspected(card)}
                  />
                ))}
              </div>
            </div>
          )
        ) : (
          <>
            <p style={{ margin: 0, fontSize: "0.9rem", opacity: 0.85 }}>
              Todas as cartas da raça estão disponíveis: carta com selo ✓ No deck já está no Deck {editingSlot + 1}; clique para ler o grito de guerra/passiva ampliado e decidir colocar ou tirar (8 capangas + 4 feitiços).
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
                      onClick={() => setInspected(card)}
                      onInspect={() => setInspected(card)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
      <CardInspectModal
        card={inspected}
        onClose={() => setInspected(null)}
        action={
          inspected
            ? {
                label: selectedSet.has(inspected.id) ? "Tirar do deck" : "Colocar no deck",
                hint: selectedSet.has(inspected.id)
                  ? `Já está no Deck ${editingSlot + 1}.`
                  : `Ainda não está no Deck ${editingSlot + 1}.`,
                onConfirm: () => {
                  toggleCard(inspected.id);
                  setInspected(null);
                },
              }
            : null
        }
      />
    </section>
  );
}
