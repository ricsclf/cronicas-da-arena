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

function SwordIcon() {
  return (
    <svg className="arcane-attr-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M15.5 3.5L16.5 4.5L7.5 13.5L6.5 12.5L15.5 3.5ZM15.5 3.5L13 4L5.5 11.5L8.5 14.5L16 7L16.5 4.5M5 13L7 15M4 16L6 14"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg className="arcane-attr-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M10 3L15.5 5.3V9.7C15.5 13.3 13.1 16.1 10 17.2C6.9 16.1 4.5 13.3 4.5 9.7V5.3L10 3Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg className="arcane-attr-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M10 16.3C10 16.3 4 12.4 4 7.9C4 5.9 5.5 4.4 7.3 4.4C8.5 4.4 9.4 5 10 6C10.6 5 11.5 4.4 12.7 4.4C14.5 4.4 16 5.9 16 7.9C16 12.4 10 16.3 10 16.3Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ArcaneCard({
  card,
  variant = "tile",
  layers,
  actionLabel,
  showEffect = true, // grito/passiva visível na carta antes de clicar (Ricardo, 2026-12-19)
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

  const originLine = audit
    ? `${audit.taxonomy.speciesOrigin.replace(/\s*\([^)]*\)/g, "").toUpperCase()} · ${audit.taxonomy.institution.toUpperCase()}`
    : `${factionLabel.toUpperCase()} · ${card.kind === "minion" ? "CAPANGA" : "FEITIÇO"}`;

  const effectText = (presented?.text ?? card.text ?? "").trim();
  const hasEffect = showEffect && effectText.length > 0;

  return (
    <div
      className={`arcane-card arcane-card--${variant}`}
      data-card-component="ArcaneCard"
      data-faction={card.race}
      data-rarity={rarity}
    >
      {/* Camada 1: Ilustração Integral (~85% da carta com arco astronômico) */}
      <div className="arcane-layer arcane-layer--illustration" data-layer="illustration">
        {vis.illustration && (
          <>
            <div className="arcane-card-halo" aria-hidden="true" />
            <img className="arcane-card-art-img" src={artPath} alt={displayName} loading="lazy" />
            <div className="arcane-card-vignette" aria-hidden="true" />
          </>
        )}
      </div>

      {/* Camada 2: Moldura — Filete Metálico Fino + Arco Superior */}
      {vis.frame && (
        <div className="arcane-layer arcane-layer--frame" data-layer="frame" aria-hidden="true">
          <svg className="arcane-frame-svg" viewBox="0 0 240 360" preserveAspectRatio="none">
            <defs>
              <linearGradient id={`g-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#DFC082" stopOpacity="0.88" />
                <stop offset="50%" stopColor="var(--ac-accent)" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#DFC082" stopOpacity="0.88" />
              </linearGradient>
            </defs>
            {/* Filete metálico externo e interno sem relevo exagerado */}
            <rect
              x="2"
              y="2"
              width="236"
              height="356"
              rx="10"
              fill="none"
              stroke={`url(#g-${uid})`}
              strokeWidth="1.05"
            />
            <rect
              x="7"
              y="7"
              width="226"
              height="346"
              rx="7"
              fill="none"
              stroke={`url(#g-${uid})`}
              strokeOpacity="0.42"
              strokeWidth="0.75"
            />
            {/* Arco astronômico superior enquadrando a ilustração */}
            <path
              d="M 14 252 L 14 78 A 106 62 0 0 1 226 78 L 226 252"
              fill="none"
              stroke={`url(#g-${uid})`}
              strokeOpacity="0.72"
              strokeWidth="0.95"
            />
            {/* Geometria sacra nos 4 cantos (arcos + estrelas de 4 pontas) */}
            <g stroke={`url(#g-${uid})`} strokeWidth="0.8" fill="none" opacity="0.72">
              <path d="M 7 24 Q 24 24 24 7" />
              <path d="M 233 24 Q 216 24 216 7" />
              <path d="M 7 336 Q 24 336 24 353" />
              <path d="M 233 336 Q 216 336 216 353" />
            </g>
            <g fill="#B48F4B" opacity="0.78">
              <path d="M16 12 L17 15 L20 16 L17 17 L16 20 L15 17 L12 16 L15 15 Z" />
              <path d="M224 12 L225 15 L228 16 L225 17 L224 20 L223 17 L220 16 L223 15 Z" />
              <path d="M16 340 L17 343 L20 344 L17 345 L16 348 L15 345 L12 344 L15 343 Z" />
              <path d="M224 340 L225 343 L228 344 L225 345 L224 348 L223 345 L220 344 L223 343 Z" />
            </g>
            {/* Estrela cardinal no divisor central (acima do nome) */}
            <path
              d="M120 247 L121.6 250.4 L125 252 L121.6 253.6 L120 257 L118.4 253.6 L115 252 L118.4 250.4 Z"
              fill="#B48F4B"
              opacity="0.9"
            />
            {/* Estrela cardinal discreta no ápice inferior */}
            <path
              d="M120 347 L122 351 L126 353 L122 355 L120 359 L118 355 L114 353 L118 351 Z"
              fill="#B48F4B"
              opacity="0.85"
            />
          </svg>
        </div>
      )}

      {/* Camada 3: Pequeno Círculo de Custo Centralizado no Topo */}
      {vis.cost && (
        <div className="arcane-layer arcane-layer--cost" data-layer="cost">
          <span className="arcane-cost-medallion g5c-card-cost" aria-label={`Custo ${card.cost} elixir`}>
            {card.cost}
          </span>
        </div>
      )}

      {/* Camada 4: Nome em Versalete, Origem/Facção e Marcador Geométrico de Raridade */}
      {vis.metadata && (
        <div className="arcane-layer arcane-layer--metadata" data-layer="metadata">
          <div className="arcane-title-row">
            <span
              className="arcane-rarity-gem"
              style={{ color: rarityMeta.color }}
              title={`Raridade: ${rarityMeta.name}`}
              aria-label={`Raridade ${rarityMeta.name}`}
            >
              ✦
            </span>
            <span className="arcane-card-title g5c-card-name">{displayName}</span>
            <span className="arcane-rarity-gem" style={{ color: rarityMeta.color }} aria-hidden="true">
              ✦
            </span>
          </div>
          <div className="arcane-hairline-divider" aria-hidden="true" />
          <div className="arcane-card-sub">{originLine}</div>
          {extraFooter && <div className="arcane-extra-footer">{extraFooter}</div>}
        </div>
      )}

      {/* Camada 5: Três Símbolos Minimalistas + Área Discreta de Habilidade quando necessária */}
      {vis.attributes && (
        <div className="arcane-layer arcane-layer--attributes" data-layer="attributes">
          <div className="arcane-hairline-divider" aria-hidden="true" />
          {card.kind === "minion" ? (
            <div className="arcane-stats-row g5c-card-stats">
              <span className="arcane-attr-item" aria-label={`Ataque ${card.atk ?? 0}`}>
                <SwordIcon />
                <span>{card.atk ?? 0}</span>
              </span>
              <span className="arcane-attr-item" aria-label={`Defesa ${card.def ?? 0}`}>
                <ShieldIcon />
                <span>{card.def ?? 0}</span>
              </span>
              <span className="arcane-attr-item" aria-label={`Vida ${card.hp ?? 0}`}>
                <HeartIcon />
                <span>{card.hp ?? 0}</span>
              </span>
            </div>
          ) : (
            <div className="arcane-stats-row">
              <span className="arcane-spell-sigil">
                ✦ {actionLabel ?? (audit?.taxonomy.cosmicAffinity ?? "FEITIÇO")}
              </span>
            </div>
          )}

          {hasEffect && <div className="arcane-effect-box">{effectText}</div>}
        </div>
      )}
    </div>
  );
}
