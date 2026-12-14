import { useState, useSyncExternalStore } from "react";
import { HERO_IDS_BY_FACTION } from "@factions/index";
import { orderedFactions } from "@factions/narrative";
import { editorialService } from "@editorial/service";
import { Badge } from "@components/Badge";

type RulesTab = "overview" | "factions" | "heroes" | "keywords" | "lore";

export function RulesScreen() {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const [tab, setTab] = useState<RulesTab>("overview");
  const factions = orderedFactions();
  const clockPeriods = editorialService.getClockPeriods();
  const keywords = editorialService.getKeywords();
  const timelineEvents = editorialService.getTimelineEvents();

  return (
    <section className="g5c-screen" data-screen="rules">
      <div className="g5c-screen-head">
        <div>
          <p className="g5c-kicker">Códice da Arena · Ano 137</p>
          <h1 className="g5c-title">Regras, Povos e Heróis</h1>
        </div>
      </div>

      <div className="g5c-row" role="tablist" aria-label="Abas de regras">
        {(
          [
            ["overview", "Básico & Relógio"],
            ["factions", "5 Povos"],
            ["heroes", "10 Heróis"],
            ["keywords", "Palavras-Chave"],
            ["lore", "Cronologia"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            data-rules-tab={id}
            className={`g5c-pill-btn ${tab === id ? "is-active" : ""}`.trim()}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="g5c-panel" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {tab === "overview" && (
          <>
            <p className="g5c-modal-copy" style={{ margin: 0 }}>
              Cada jogador inicia com <strong>30 de vida</strong> e baralho de <strong>12 cartas</strong> (8 capangas + 4 feitiços),
              com limite de 4 capangas em campo e até 30 cartas resgatadas antes da fadiga.
              O relógio avança <strong>+3h por rodada</strong>, alternando sinergias entre Dia (06h–17:59) e Noite (18h–05:59).
            </p>
            <div className="g5c-grid-2">
              {clockPeriods.map((p) => (
                <div key={p.id} className="g5c-modal-detail" style={{ margin: 0 }}>
                  <strong style={{ color: "var(--gold-highlight)" }}>{p.label}</strong>
                  <div style={{ fontSize: "0.84rem", marginTop: 4 }}>{p.ruleNote}</div>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === "factions" && (
          <div className="g5c-grid-2">
            {factions.map((fid) => {
              const f = editorialService.getFactionNarrative(fid);
              return (
                <div key={fid} className="g5c-modal-detail" style={{ margin: 0 }}>
                  <div className="g5c-row g5c-row--between">
                    <strong style={{ color: f.accent }}>{f.name}</strong>
                    <Badge tone="gold">{f.realm}</Badge>
                  </div>
                  <p style={{ margin: "6px 0", fontSize: "0.88rem" }}>{f.quote}</p>
                  <div style={{ fontSize: "0.83rem" }}>
                    <strong>{f.passiveTitle}:</strong> {f.passiveText}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === "heroes" && (
          <div className="g5c-grid-2">
            {factions.flatMap((fid) => HERO_IDS_BY_FACTION[fid]).map((hid) => {
              const h = editorialService.getHeroPresentationDef(hid);
              const hn = editorialService.getHeroNarrative(hid);
              return (
                <div key={hid} className="g5c-modal-detail" style={{ margin: 0 }}>
                  <div className="g5c-row g5c-row--between">
                    <strong>{h?.name ?? hid}</strong>
                    <Badge tone={hn?.tier === "heroic" ? "heroic" : "gold"}>
                      {hn?.tier === "heroic" ? "Heroico" : "Base"}
                    </Badge>
                  </div>
                  <div style={{ fontSize: "0.84rem", color: "var(--gold-highlight)", marginTop: 4 }}>
                    {h?.powerName}
                  </div>
                  <p style={{ margin: "4px 0 0", fontSize: "0.85rem" }}>{h?.powerText}</p>
                </div>
              );
            })}
          </div>
        )}

        {tab === "keywords" && (
          <div className="g5c-grid-2">
            {Object.entries(keywords).map(([name, desc]) => (
              <div key={name} className="g5c-modal-detail" style={{ margin: 0 }}>
                <strong style={{ color: "var(--gold-highlight)" }}>{name}</strong>
                <div style={{ fontSize: "0.86rem", marginTop: 4 }}>{desc}</div>
              </div>
            ))}
          </div>
        )}

        {tab === "lore" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {timelineEvents.map((ev) => (
              <div key={ev.period} className="g5c-modal-detail" style={{ margin: 0 }}>
                <strong style={{ color: "var(--gold-highlight)" }}>{ev.period}</strong>
                <p style={{ margin: "4px 0" }}>{ev.fact}</p>
                <span style={{ fontSize: "0.83rem", opacity: 0.82 }}>{ev.tension}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
