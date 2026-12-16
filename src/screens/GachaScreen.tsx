import { useState, useSyncExternalStore } from "react";
import { SECOND_HERO_BY_FACTION } from "@factions/index";
import type { FactionId } from "@factions/types";
import { editorialService } from "@editorial/service";
import type { EditorialCardDef } from "@editorial/types";
import { ArcaneCard } from "@components/ArcaneCard";
import { Badge, ResourceIndicator } from "@components/Badge";
import { Button } from "@components/Button";
import { CardInspectModal } from "@components/CardInspectModal";
import { audioService } from "@services/audio";
import {
  cardRarity,
  progressionService,
  RACE_ORDER,
  RARITY_INFO,
} from "@services/progression";
import { navigationService } from "@services/navigation";
import { toastService } from "@services/toast";

export function GachaScreen() {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const progSnap = useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot);
  const [race, setRace] = useState<FactionId>(() => navigationService.getSnapshot().selectedFaction);
  const [inspected, setInspected] = useState<EditorialCardDef | null>(null);

  const activeRace: FactionId = progressionService.isRaceUnlocked(race) ? race : "elf";
  const activeFactionLabel = editorialService.getFactionLabel(activeRace);
  const activeFragName = editorialService.getFragName(activeRace);
  const activeFactionNarr = editorialService.getFactionNarrative(activeRace);
  const secondHeroId = SECOND_HERO_BY_FACTION[activeRace];
  const secondHero = editorialService.getHeroPresentationDef(secondHeroId);
  const free = progSnap.prog.freePulls[activeRace] || 0;
  const frags = progSnap.prog.frag[activeRace] || 0;

  const shopItems = editorialService.getCardsByFaction(activeRace).filter((c) => {
    const r = cardRarity(c.id);
    return r === "epica" || r === "lendaria";
  });

  function handlePull(count: 1 | 10) {
    const res = progressionService.pullGacha(activeRace, count);
    if (res.ok) {
      audioService.playCue("elixir");
      toastService.show(res.message, "success");
    } else {
      toastService.show(res.message, "warn");
    }
  }

  return (
    <section className="g5c-screen" data-screen="gacha">
      <div className="g5c-screen-head">
        <div>
          <p className="g5c-kicker">Relicário de Asterian</p>
          <h1 className="g5c-title">Invocações &amp; Fragmentos</h1>
        </div>
        <div className="g5c-row">
          <ResourceIndicator icon="🪙" label="Ouro" value={progSnap.prog.gold} />
          <ResourceIndicator icon="◆" label={activeFragName} value={frags} />
        </div>
      </div>

      <div className="g5c-panel" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="g5c-row">
          {RACE_ORDER.map((r) => {
            const unlocked = progressionService.isRaceUnlocked(r);
            const label = editorialService.getFactionLabel(r);
            return (
              <button
                key={r}
                type="button"
                data-gacha-faction={r}
                className={`g5c-pill-btn ${activeRace === r ? "is-active" : ""}`.trim()}
                onClick={() => {
                  if (!unlocked) {
                    toastService.show(`Conclua o tutorial para abrir o banner de ${label}.`, "warn");
                    return;
                  }
                  setRace(r);
                }}
              >
                {!unlocked && <span aria-hidden="true">🔒</span>}
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="g5c-grid-2">
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 className="g5c-modal-title">Banner · {activeFactionLabel}</h2>
            <p className="g5c-modal-copy" style={{ margin: 0, fontSize: "0.94rem" }}>
              Chances: Comum 50% · Incomum 35% · Rara 10% · Épica 4% · Lendária/Heroico 1%.
              Pacote de 10 garante ao menos 1 Épica, Lendária ou Herói Heroico (<b>{secondHero?.name}</b>).
            </p>
            {free > 0 && (
              <Badge tone="heroic">🎁 {free} invocações grátis disponíveis neste banner</Badge>
            )}

            <div className="g5c-row">
              <Button variant="primary" data-testid="gacha-pull-1" onClick={() => handlePull(1)}>
                {free >= 1 ? "🎁 1 Invocação Grátis" : "1 Invocação · 10 Ouro"}
              </Button>
              <Button variant="gold" data-testid="gacha-pull-10" onClick={() => handlePull(10)}>
                {free >= 10 ? "🎁 10 Invocações Grátis" : "10 Invocações · 100 Ouro"}
              </Button>
            </div>
          </div>

          <img
            src={activeFactionNarr.crownArtSrc}
            alt={`Relicário ${activeFactionLabel}`}
            style={{ width: "100%", maxHeight: 210, objectFit: "cover", borderRadius: 12 }}
          />
        </div>

        {progSnap.lastReveal.length > 0 && (
          <div>
            <h3 className="g5c-kicker" style={{ marginBottom: 8 }}>
              Última Invocação
            </h3>
            <div className="g5c-grid-cards">
              {progSnap.lastReveal.map((item, idx) => {
                const hero = item.heroId ? editorialService.getHeroPresentationDef(item.heroId) : null;
                const heroNarr = item.heroId ? editorialService.getHeroNarrative(item.heroId) : null;
                const card = !hero ? editorialService.getCardPresentation(item.id) : null;
                const rarityMeta = RARITY_INFO[item.rarity];
                if (card) {
                  return (
                    <div
                      key={`${item.id}-${idx}`}
                      role="button"
                      tabIndex={0}
                      className="g5c-card-tile is-arcane-wrapper"
                      onClick={() => setInspected(card)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setInspected(card);
                        }
                      }}
                    >
                      <ArcaneCard
                        card={card}
                        variant="tile"
                        extraFooter={item.isNew ? "✨ Nova!" : `+${item.frag} frags`}
                      />
                    </div>
                  );
                }
                return (
                  <div key={`${item.id}-${idx}`} className="g5c-card-tile">
                    <div className="g5c-card-art-wrap">
                      <img
                        src={heroNarr?.thumbSrc ?? hero?.img ?? `/previa/art/race-${item.race}.webp`}
                        alt={hero ? hero.name : item.id}
                      />
                    </div>
                    <div className="g5c-card-name">{hero ? hero.name : item.id}</div>
                    <span style={{ color: rarityMeta.color, fontSize: "0.78rem", fontWeight: 700 }}>
                      ◆ {rarityMeta.name}
                    </span>
                    <span style={{ fontSize: "0.75rem" }}>
                      {item.isNew ? "✨ Novo na coleção!" : `Repetido · +${item.frag} frags`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <h3 className="g5c-kicker" style={{ marginBottom: 8 }}>
            Loja de Troca ({activeFragName}: {frags})
          </h3>
          <div className="g5c-grid-2">
            {secondHero && (
              <div className="g5c-modal-detail" style={{ margin: 0, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <div>
                  <strong style={{ color: "var(--heroic-cyan)" }}>{secondHero.name}</strong>
                  <div style={{ fontSize: "0.8rem" }}>Herói Heroico · 100 fragmentos</div>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={Boolean(progSnap.prog.heroes[secondHero.id])}
                  onClick={() => {
                    const res = progressionService.exchangeFragments(activeRace, {
                      kind: "hero",
                      heroId: secondHero.id,
                    });
                    toastService.show(res.message, res.ok ? "success" : "warn");
                  }}
                >
                  {progSnap.prog.heroes[secondHero.id] ? "✓ Desbloqueado" : "Resgatar (100)"}
                </Button>
              </div>
            )}

            {shopItems.map((card) => {
              const r = cardRarity(card.id);
              const cost = r === "epica" ? 50 : 100;
              const owned = Boolean(progSnap.prog.owned[card.id]);
              return (
                <div
                  key={card.id}
                  className="g5c-modal-detail"
                  style={{ margin: 0, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}
                >
                  <div>
                    <button
                      type="button"
                      style={{
                        background: "transparent",
                        border: "none",
                        padding: 0,
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                      onClick={() => setInspected(card)}
                      title={`Ver detalhes de ${card.name}`}
                    >
                      <strong style={{ color: RARITY_INFO[r].color, textDecoration: "underline dotted" }}>
                        {card.name}
                      </strong>
                    </button>
                    <div style={{ fontSize: "0.8rem" }}>
                      {RARITY_INFO[r].name} · {cost} fragmentos
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={owned}
                    onClick={() => {
                      const res = progressionService.exchangeFragments(activeRace, {
                        kind: "card",
                        cardId: card.id,
                      });
                      toastService.show(res.message, res.ok ? "success" : "warn");
                    }}
                  >
                    {owned ? "✓ Na coleção" : `Resgatar (${cost})`}
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <CardInspectModal card={inspected} onClose={() => setInspected(null)} />
    </section>
  );
}
