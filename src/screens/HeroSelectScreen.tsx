import { useSyncExternalStore } from "react";
import { FACTION_IDS, HERO_IDS_BY_FACTION } from "@factions/index";
import { editorialService } from "@editorial/service";
import { Badge } from "@components/Badge";
import { Button } from "@components/Button";
import { HeroPortrait } from "@components/HeroPortrait";
import { navigationService } from "@services/navigation";
import { progressionService } from "@services/progression";
import { toastService } from "@services/toast";

export function HeroSelectScreen() {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const nav = useSyncExternalStore(navigationService.subscribe, navigationService.getSnapshot);
  useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot);

  const race = nav.selectedFaction;
  const raceMeta = editorialService.getFactionNarrative(race);
  const raceUnlocked = progressionService.isRaceUnlocked(race);
  const heroIds = HERO_IDS_BY_FACTION[race];
  const activeHeroId = nav.selectedHeroByFaction[race];
  const hero = editorialService.getHeroPresentationDef(activeHeroId);
  const heroNarr = editorialService.getHeroNarrative(activeHeroId);

  return (
    <section className="g5c-screen is-hero-split" data-screen="heroes">
      <div>
        <p className="g5c-kicker">
          {raceMeta.name} · {raceMeta.militaryOrg}
        </p>
        <h1 className="g5c-title">{hero?.name}</h1>
      </div>

      <div className="g5c-row" role="radiogroup" aria-label="Seleção dos 5 povos">
        {FACTION_IDS.map((r) => {
          const unlocked = progressionService.isRaceUnlocked(r);
          return (
            <button
              key={r}
              type="button"
              data-faction-select={r}
              className={`g5c-pill-btn ${race === r ? "is-active" : ""}`.trim()}
              aria-pressed={race === r}
              onClick={() => navigationService.selectFaction(r)}
            >
              {!unlocked && <span aria-hidden="true">🔒</span>}
              <span>{editorialService.getFactionLabel(r)}</span>
            </button>
          );
        })}
      </div>

      <div className="g5c-row" aria-label="Heróis do povo">
        {heroIds.map((hid) => {
          const h = editorialService.getHeroPresentationDef(hid);
          const hName = h?.name ?? hid;
          const hUnlocked = progressionService.isHeroUnlocked(hid);
          return (
            <button
              key={hid}
              type="button"
              data-hero-select={hid}
              className={`g5c-pill-btn ${activeHeroId === hid ? "is-active" : ""}`.trim()}
              aria-pressed={activeHeroId === hid}
              onClick={() => {
                if (!hUnlocked) {
                  toastService.show(
                    `${hName} está bloqueado. Desbloqueie nas Invocações ou Loja de Fragmentos.`,
                    "warn",
                  );
                  return;
                }
                navigationService.selectHero(hid);
              }}
            >
              <HeroPortrait heroId={hid} variant="thumb" className="g5c-hero-mini-thumb" />
              <span>{!hUnlocked ? `🔒 ${hName}` : hName}</span>
            </button>
          );
        })}
      </div>

      <div className="g5c-panel" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="g5c-row g5c-row--between">
          <Badge tone={heroNarr?.tier === "heroic" ? "heroic" : "gold"}>
            {heroNarr?.tier === "heroic" ? "Heroico" : "Herói Base"} · {heroNarr?.org}
          </Badge>
          <div className="g5c-row">
            {heroNarr.artStatus !== "Aprovada" && (
              <Badge tone="lunar">Arte provisória</Badge>
            )}
            {!raceUnlocked && <Badge tone="crimson">🔒 Povo Bloqueado</Badge>}
          </div>
        </div>

        <p style={{ margin: 0, color: "var(--gold-highlight)", fontWeight: 700 }}>{hero?.powerName}</p>
        <p className="g5c-modal-copy" style={{ margin: 0, fontSize: "0.96rem" }}>
          {hero?.powerText}
        </p>

        <div className="g5c-modal-detail" style={{ margin: "4px 0 0" }}>
          <strong>Passiva · {raceMeta.passiveTitle}:</strong> {hero?.passive}
        </div>

        <div className="g5c-row" style={{ marginTop: 8 }}>
          {raceUnlocked ? (
            <Button
              variant="gold"
              size="lg"
              data-testid="heroes-start-match"
              onClick={() =>
                navigationService.startMatch({
                  mode: "ai",
                  faction: race,
                  heroId: activeHeroId,
                  difficulty: nav.difficulty,
                })
              }
            >
              Entrar em Combate
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={() => navigationService.navigate("modes")}
            >
              Desbloquear no Tutorial (Fase {raceMeta.unlockPhase}) →
            </Button>
          )}
          <Button variant="ghost" onClick={() => navigationService.navigate("decks")}>
            Editar Deck ({raceMeta.name})
          </Button>
          <a
            className="g5c-codex-link"
            href={editorialService.getCodexUrl(
              heroNarr?.encyclopedia.canonId ?? raceMeta.encyclopedia.canonId,
            )}
            target="_blank"
            rel="noopener noreferrer"
          >
            Ler no Codex ↗
          </a>
        </div>
      </div>
    </section>
  );
}
