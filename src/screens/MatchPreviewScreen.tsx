import { useSyncExternalStore } from "react";
import { FACTION_LABELS, HEROES_BY_ID } from "@factions/index";
import { ARENA_HOURS_MANIFEST, PAUSE_CONTEXT_INFO } from "@factions/narrative";
import { Badge } from "@components/Badge";
import { Button } from "@components/Button";
import { navigationService } from "@services/navigation";

export function MatchPreviewScreen() {
  const nav = useSyncExternalStore(navigationService.subscribe, navigationService.getSnapshot);
  const match = nav.activeMatch;
  if (!match) return null;

  const hero = HEROES_BY_ID[match.heroId];
  const currentFrame =
    ARENA_HOURS_MANIFEST.find((h) => h.id === nav.matchHour) ?? ARENA_HOURS_MANIFEST[7];
  const ctxMeta = PAUSE_CONTEXT_INFO[match.mode];

  return (
    <section className="g5c-screen" data-screen="match">
      <div className="g5c-screen-head">
        <div>
          <p className="g5c-kicker">
            {ctxMeta.label} · {FACTION_LABELS[match.faction]}
          </p>
          <h1 className="g5c-title">
            {hero?.name} — Pátio do Marco
          </h1>
        </div>
        <div className="g5c-row">
          <Badge tone="gold" data-testid="match-hour-badge">
            {currentFrame.label}
          </Badge>
          <Button variant="primary" data-testid="match-open-pause" onClick={() => navigationService.togglePause(true)}>
            Pausa (Esc)
          </Button>
        </div>
      </div>

      <div className="g5c-arena-frame">
        <img src={currentFrame.src} alt={`Arena Pátio do Marco — ${currentFrame.label}`} />
        <div className="g5c-arena-overlay-hud">
          <div className="g5c-row g5c-row--between">
            <Badge tone="lunar">{ctxMeta.badge}</Badge>
            <Badge tone="gold">{hero?.powerName}</Badge>
          </div>
          <div className="g5c-row">
            {ARENA_HOURS_MANIFEST.map((h) => (
              <button
                key={h.id}
                type="button"
                data-match-hour={h.id}
                className={`g5c-pill-btn ${nav.matchHour === h.id ? "is-active" : ""}`.trim()}
                onClick={() => navigationService.setMatchHour(h.id, h.period)}
              >
                {h.id}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="g5c-panel">
        <p className="g5c-modal-copy" style={{ margin: 0, fontSize: "0.95rem" }}>
          Prévia da partida ativa na arquitetura v2 (motor P1.1 integrado em P2.1). Pressione <strong>Esc</strong> ou clique em <strong>Pausa</strong> para abrir o menu de pausa e confirmação de abandono.
        </p>
      </div>
    </section>
  );
}
