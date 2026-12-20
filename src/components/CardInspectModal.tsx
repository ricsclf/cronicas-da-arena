import type { CardDef } from "@factions/types";
import { editorialService } from "@editorial/service";
import type { CardAuditEntry, CardEditorialMeta, EditorialCardDef } from "@editorial/types";
import { ArcaneCard } from "@components/ArcaneCard";
import { Badge } from "@components/Badge";
import { Button } from "@components/Button";
import { Modal } from "@components/Modal";
import { cardRarity, RARITY_INFO } from "@services/progression";

export interface CardInspectAction {
  label: string;
  disabled?: boolean;
  hint?: string;
  onConfirm: () => void;
}

export interface CardInspectModalProps {
  card: CardDef | EditorialCardDef | null;
  onClose: () => void;
  /** Quando presente (carta da mão), mostra confirmar/cancelar. Sem ação = só leitura. */
  action?: CardInspectAction | null;
}

function isEditorialCard(card: CardDef | EditorialCardDef): card is EditorialCardDef {
  return "editorial" in card && Boolean((card as EditorialCardDef).editorial);
}

export function CardInspectModal({ card, onClose, action }: CardInspectModalProps) {
  const presented: EditorialCardDef | CardDef | null = card
    ? isEditorialCard(card)
      ? card
      : editorialService.getCardPresentation(card) ?? card
    : null;
  const editorial: CardEditorialMeta | null =
    presented && isEditorialCard(presented) ? presented.editorial : null;
  const audit: CardAuditEntry | null = presented
    ? (isEditorialCard(presented) && presented.audit
        ? presented.audit
        : editorialService.getCardAuditEntry(presented.id)) ?? null
    : null;

  return (
    <Modal open={Boolean(presented)} title={presented?.name ?? ""} onClose={onClose} className="is-card-inspect">
      {presented && (
        <div className="g5c-inspect-layout">
          <div className="g5c-inspect-info">
            <div className="g5c-row g5c-inspect-badges">
              <Badge tone="gold">{editorialService.getFactionLabel(presented.race)}</Badge>
              <Badge tone="lunar">{RARITY_INFO[cardRarity(presented.id)].name}</Badge>
              <Badge tone="gold">{presented.cost} Elixir</Badge>
              {editorial?.role && <Badge tone="lunar">{editorial.role}</Badge>}
              {editorial && editorial.artStatus !== "Aprovada" && (
                <Badge tone="crimson">{editorial.artStatus}</Badge>
              )}
            </div>

            <p className="g5c-modal-copy g5c-inspect-copy">
              {presented.detail || presented.text || "Sem habilidade."}
            </p>

            {audit && (
              <div className="g5c-modal-detail g5c-inspect-taxonomy">
                <strong>Taxonomia:</strong> {audit.taxonomy.speciesOrigin} ·{" "}
                {audit.taxonomy.politicalFaction} ·{" "}
                {audit.taxonomy.institution} ({audit.taxonomy.era})
              </div>
            )}

            {editorial && (
              <div className="g5c-row g5c-row--between g5c-inspect-meta">
                <span>Afinidade: {editorial.encyclopedia.affinity}</span>
                <a
                  className="g5c-codex-link"
                  href={editorialService.getCodexUrl(editorial.encyclopedia.canonId)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ler no Codex ↗
                </a>
              </div>
            )}

            {action && (
              <div className="g5c-modal-actions g5c-inspect-actions">
                {action.hint && (
                  <p className="g5c-modal-copy g5c-inspect-hint">
                    {action.hint}
                  </p>
                )}
                <div className="g5c-inspect-action-btns">
                  <Button variant="ghost" onClick={onClose} data-testid="inspect-cancel">
                    Cancelar
                  </Button>
                  <Button
                    variant="gold"
                    disabled={action.disabled}
                    onClick={action.onConfirm}
                    data-testid="inspect-confirm-play"
                  >
                    {action.label}
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="g5c-inspect-art">
            <ArcaneCard card={presented} variant="inspect" showEffect={false} />
          </div>
        </div>
      )}
    </Modal>
  );
}
