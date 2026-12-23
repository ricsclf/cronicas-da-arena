import { memo, useSyncExternalStore } from "react";
import type { CardDef } from "@factions/types";
import { editorialService } from "@editorial/service";
import { ArcaneCard } from "@components/ArcaneCard";
import { cardRarity, RARITY_INFO } from "@services/progression";

export interface CardTileProps {
  card: CardDef;
  owned: boolean;
  inDeck?: boolean;
  onClick?: () => void;
  onInspect?: () => void;
  actionLabel?: string;
}

export const CardTile = memo(function CardTile({ card, owned, inDeck = false, onClick, onInspect, actionLabel }: CardTileProps) {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion, editorialService.getVersion);
  const presented = editorialService.getCardPresentation(card) ?? card;
  const rarity = cardRarity(card.id);
  const rarityMeta = RARITY_INFO[rarity];

  return (
    <div
      role="button"
      tabIndex={0}
      className={`g5c-card-tile is-arcane-wrapper ${!owned ? "is-locked" : ""} ${inDeck ? "is-in-deck" : ""}`.trim()}
      data-card-id={card.id}
      data-in-deck={inDeck ? "1" : undefined}
      onClick={onClick}
      onContextMenu={(e) => {
        const inspectTarget = onInspect ?? onClick;
        if (!inspectTarget) return;
        e.preventDefault();
        inspectTarget();
      }}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && onClick) {
          e.preventDefault();
          onClick();
        }
      }}
      title={`${presented.name} — ${rarityMeta.name}`}
    >
      {inDeck && <span className="g5c-card-in-deck-pill">✓ No deck</span>}
      {onInspect && (
        <button
          type="button"
          className="g5c-card-tile-inspect"
          aria-label={`Ver detalhes de ${presented.name}`}
          title={`Ver detalhes de ${presented.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onInspect();
          }}
        >
          ?
        </button>
      )}
      <ArcaneCard card={card} variant="tile" actionLabel={actionLabel} />
    </div>
  );
});
