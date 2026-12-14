import { useSyncExternalStore } from "react";
import type { CardDef } from "@factions/types";
import { editorialService } from "@editorial/service";
import { ArcaneCard } from "@components/ArcaneCard";
import { cardRarity, RARITY_INFO } from "@services/progression";

export interface CardTileProps {
  card: CardDef;
  owned: boolean;
  inDeck?: boolean;
  onClick?: () => void;
  actionLabel?: string;
}

export function CardTile({ card, owned, inDeck = false, onClick, actionLabel }: CardTileProps) {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const presented = editorialService.getCardPresentation(card) ?? card;
  const rarity = cardRarity(card.id);
  const rarityMeta = RARITY_INFO[rarity];

  return (
    <button
      type="button"
      className={`g5c-card-tile is-arcane-wrapper ${!owned ? "is-locked" : ""} ${inDeck ? "is-in-deck" : ""}`.trim()}
      data-card-id={card.id}
      onClick={onClick}
      title={`${presented.name} — ${rarityMeta.name}`}
    >
      {inDeck && <span className="g5c-card-in-deck-pill">No deck</span>}
      <ArcaneCard card={card} variant="tile" actionLabel={actionLabel} />
    </button>
  );
}
