import { useSyncExternalStore } from "react";
import type { CardDef } from "@factions/types";
import { editorialService } from "@editorial/service";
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
  const factionLabel = editorialService.getFactionLabel(card.race);
  const rarity = cardRarity(card.id);
  const rarityMeta = RARITY_INFO[rarity];

  return (
    <button
      type="button"
      className={`g5c-card-tile ${!owned ? "is-locked" : ""} ${inDeck ? "is-in-deck" : ""}`.trim()}
      data-card-id={card.id}
      onClick={onClick}
      title={`${presented.name} — ${rarityMeta.name}`}
    >
      <div className="g5c-card-art-wrap">
        <img
          src={presented.artPath ?? `/previa/art/race-${card.race}.webp`}
          alt={presented.name}
          loading="lazy"
        />
        <span className="g5c-card-cost" aria-label={`Custo ${card.cost} elixir`}>
          {card.cost}
        </span>
        {inDeck && <span className="g5c-card-in-deck-pill">No deck</span>}
      </div>

      <div className="g5c-card-name">{presented.name}</div>

      <div className="g5c-card-meta">
        <span>
          {factionLabel} · {card.kind === "minion" ? "Capanga" : "Feitiço"}
        </span>
        <span style={{ color: rarityMeta.color, fontWeight: 700 }}>{rarityMeta.name}</span>
      </div>

      {card.kind === "minion" ? (
        <div className="g5c-card-stats">
          <span>ATK {card.atk ?? 0}</span>
          <span>DEF {card.def ?? 0}</span>
          <span>VIDA {card.hp ?? 0}</span>
        </div>
      ) : (
        <div className="g5c-card-meta" style={{ fontStyle: "italic" }}>
          <span>Efeito imediato</span>
          {actionLabel && <span>{actionLabel}</span>}
        </div>
      )}
    </button>
  );
}
