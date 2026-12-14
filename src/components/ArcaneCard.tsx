import { useId } from "react";
import type { CardDef } from "@factions/types";
import { editorialService } from "@editorial/service";
import type { EditorialCardDef } from "@editorial/types";
import { cardRarity, RARITY_INFO } from "@services/progression";

export interface ArcaneCardLayers {
  illustration: boolean;
  frame: boolean;
  cost: boolean;
  metadata: boolean;
  attributes: boolean;
}

export const DEFAULT_ARCANE_LAYERS: ArcaneCardLayers = {
  illustration: true,
  frame: true,
  cost: true,
  metadata: true,
  attributes: true,
};

export interface ArcaneCardProps {
  card: CardDef | EditorialCardDef;
  variant?: "tile" | "inspect" | "showcase";
  layers?: Partial<ArcaneCardLayers>;
  actionLabel?: string;
  showEffect?: boolean;
  extraFooter?: string;
}

export function ArcaneCard({
  card,
  variant = "tile",
  layers,
  actionLabel,
  showEffect = variant !== "tile",
  extraFooter,
}: ArcaneCardProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const presented = ("editorial" in card ? card : editorialService.getCardPresentation(card)) ?? null;
  const displayName = presented?.name ?? card.name;
  const artPath = presented?.artPath ?? card.artPath ?? `/previa/art/race-${card.race}.webp`;
  const factionLabel = editorialService.getFactionLabel(card.race);
  const audit = editorialService.getCardAuditEntry(card.id);
  const rarity = cardRarity(card.id);
  const rarityMeta = RARITY_INFO[rarity];
  const vis: ArcaneCardLayers = { ...DEFAULT_ARCANE_LAYERS, ...layers };

  const taxonomySubtitle =
    variant === "tile"
      ? `${factionLabel} · ${card.kind === "minion" ? "Capanga" : "Feitiço"}`
      : `${audit?.taxonomy.politicalFaction ?? factionLabel} · ${audit?.taxonomy.institution ?? (card.kind === "minion" ? "Capanga" : "Feitiço")}`;

  const effectText = presented?.text ?? card.text;

  return (
    <div
      className={`arcane-card arcane-card--${variant}`}
      data-card-component="ArcaneCard"
      data-faction={card.race}
      data-rarity={rarity}
    >
      {/* Camada 1: Ilustração Pura */}
      <div className="arcane-layer arcane-layer--illustration" data-layer="illustration">
        {vis.illustration && (
          <>
            <div className="arcane-card-halo" aria-hidden="true" />
            <img className="arcane-card-art-img" src={artPath} alt={displayName} loading="lazy" />
            <div className="arcane-card-vignette" aria-hidden="true" />
          </>
        )}
      </div>

      {/* Camada 2: Moldura Arcana Imperial (SVG vetorial separado da ilustração) */}
      {vis.frame && (
        <div className="arcane-layer arcane-layer--frame" data-layer="frame" aria-hidden="true">
          <svg className="arcane-frame-svg" viewBox="0 0 240 340" preserveAspectRatio="none">
            <defs>
              <linearGradient id={`g-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#EAD296" stopOpacity="0.88" />
                <stop offset="50%" stopColor="var(--ac-accent)" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#EAD296" stopOpacity="0.9" />
              </linearGradient>
            </defs>
            <rect
              x="2"
              y="2"
              width="236"
              height="336"
              rx="8"
              fill="none"
              stroke={`url(#g-${uid})`}
              strokeWidth="1.4"
            />
            <rect
              x="7"
              y="7"
              width="226"
              height="326"
              rx="5"
              fill="none"
              stroke={`url(#g-${uid})`}
              strokeOpacity="0.45"
              strokeWidth="0.9"
            />
            {/* Estrelas cardinais inspiradas na Iconografia Arcana Imperial */}
            <path d="M120 3 L123 8 L128 11 L123 14 L120 19 L117 14 L112 11 L117 8 Z" fill="#EAD296" opacity="0.85" />
            <path d="M120 321 L122.5 326 L127 328.5 L122.5 331 L120 336 L117.5 331 L113 328.5 L117.5 326 Z" fill="#EAD296" opacity="0.78" />
            <circle cx="14" cy="14" r="2.2" fill="var(--ac-accent)" opacity="0.8" />
            <circle cx="226" cy="14" r="2.2" fill="var(--ac-accent)" opacity="0.8" />
            <circle cx="14" cy="326" r="2.2" fill="var(--ac-accent)" opacity="0.8" />
            <circle cx="226" cy="326" r="2.2" fill="var(--ac-accent)" opacity="0.8" />
          </svg>
        </div>
      )}

      {/* Camada 3: Medalhão de Custo */}
      {vis.cost && (
        <div className="arcane-layer arcane-layer--cost" data-layer="cost">
          <span className="arcane-cost-medallion g5c-card-cost" aria-label={`Custo ${card.cost} elixir`}>
            {card.cost}
          </span>
        </div>
      )}

      {/* Camada 4: Metadados & Cartela */}
      {vis.metadata && (
        <div className="arcane-layer arcane-layer--metadata" data-layer="metadata">
          <div className="arcane-card-title g5c-card-name">{displayName}</div>
          <div className="arcane-card-sub">{taxonomySubtitle}</div>
          <div className="arcane-layer-footer-meta">
            <span style={{ color: rarityMeta.color, fontWeight: 700 }}>{rarityMeta.name}</span>
            {extraFooter && <span style={{ color: "rgba(230,215,180,0.8)" }}>{extraFooter}</span>}
          </div>
        </div>
      )}

      {/* Camada 5: Atributos & Efeitos */}
      {vis.attributes && (
        <div className="arcane-layer arcane-layer--attributes" data-layer="attributes">
          {card.kind === "minion" ? (
            <div className="arcane-stats-row g5c-card-stats">
              <span className="arcane-stat-pip">ATK {card.atk ?? 0}</span>
              <span className="arcane-stat-pip">DEF {card.def ?? 0}</span>
              <span className="arcane-stat-pip">VIDA {card.hp ?? 0}</span>
            </div>
          ) : (
            <div className="arcane-stats-row">
              <span className="arcane-stat-pip is-spell">
                FEITIÇO · {actionLabel ?? (audit?.taxonomy.cosmicAffinity ?? "Efeito imediato")}
              </span>
            </div>
          )}

          {showEffect && (
            <div className="arcane-effect-box">
              {effectText || "Combatente tático sem texto adicional."}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
