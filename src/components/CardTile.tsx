import type { CardDef } from "@factions/types";
import { FACTION_LABELS } from "@factions/index";
import { cardRarity, RARITY_INFO } from "@services/progression";

export interface CardTileProps {
  card: CardDef;
  owned: boolean;
  inDeck?: boolean;
  onClick?: () => void;
  actionLabel?: string;
}

export function CardTile({ card, owned, inDeck = false, onClick, actionLabel }: CardTileProps) {
  const rarity = cardRarity(card.id);
  const rarityMeta = RARITY_INFO[rarity];

  return (
    <button
      type="button"
      className={`g5c-card-tile ${!owned ? "is-locked" : ""} ${inDeck ? "is-in-deck" : ""}`.trim()}
      data-card-id={card.id}
      onClick={onClick}
      title={`${card.name} — ${rarityMeta.name}`}
    >
      <div className="g5c-card-art-wrap">
        <img
          src={card.artPath ?? `/previa/art/race-${card.race}.webp`}
          alt={card.name}
          loading="lazy"
        />
        <span className="g5c-card-cost" aria-label={`Custo ${card.cost} elixir`}>
          {card.cost}
        </span>
        {inDeck && <span className="g5c-card-in-deck-pill">No deck</span>}
      </div>

      <div className="g5c-card-name">{card.name}</div>

      <div className="g5c-card-meta">
        <span>
          {FACTION_LABELS[card.race]} · {card.kind === "minion" ? "Capanga" : "Feitiço"}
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
