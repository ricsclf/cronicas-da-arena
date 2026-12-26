import { useState, useSyncExternalStore } from "react";
import { HERO_IDS_BY_FACTION } from "@factions/index";
import { orderedFactions } from "@factions/narrative";
import {
  ArcaneCard,
  DEFAULT_ARCANE_LAYERS,
  type ArcaneCardLayers,
} from "@components/ArcaneCard";
import { Badge } from "@components/Badge";
import { CardInspectModal } from "@components/CardInspectModal";
import { editorialService } from "@editorial/service";
import type { EditorialCardDef } from "@editorial/types";

type RulesTab = "overview" | "factions" | "heroes" | "keywords" | "lore" | "prototypes";

const PROTOTYPE_CARD_IDS = ["h14", "e7", "d6", "v8", "w2"] as const;

const LAYER_LABELS: ReadonlyArray<readonly [keyof ArcaneCardLayers, string]> = [
  ["illustration", "1. Ilustração Pura"],
  ["frame", "2. Moldura Imperial"],
  ["cost", "3. Medalhão Elixir"],
  ["metadata", "4. Metadados"],
  ["attributes", "5. Atributos & Efeitos"],
];

export function RulesScreen() {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const [tab, setTab] = useState<RulesTab>("overview");
  const [protoLayers, setProtoLayers] = useState<ArcaneCardLayers>({ ...DEFAULT_ARCANE_LAYERS });
  const [inspected, setInspected] = useState<EditorialCardDef | null>(null);

  const factions = orderedFactions();
  const clockPeriods = editorialService.getClockPeriods();
  const keywords = editorialService.getKeywords();
  const timelineEvents = editorialService.getTimelineEvents();
  const traditions = editorialService.getTraditions();
  const openQuestions = editorialService.getOpenQuestions();

  function toggleLayer(layerKey: keyof ArcaneCardLayers) {
    setProtoLayers((prev) => ({ ...prev, [layerKey]: !prev[layerKey] }));
  }

  return (
    <section className="g5c-screen" data-screen="rules">
      <div className="g5c-screen-head">
        <div>
          <p className="g5c-kicker">Códice da Arena · Ano 137 pós-Queda</p>
          <h1 className="g5c-title">Regras, Povos e Heróis</h1>
        </div>
        <a
          className="g5c-codex-link"
          href={editorialService.getCodexUrl("evt-imperio-asterion")}
          target="_blank"
          rel="noopener noreferrer"
        >
          Explorar Codex de Asterian ↗
        </a>
      </div>

      <div className="g5c-row" role="tablist" aria-label="Abas de regras">
        {(
          [
            ["overview", "Básico & Relógio"],
            ["factions", "5 Povos"],
            ["heroes", "10 Heróis"],
            ["keywords", "Palavras-Chave"],
            ["lore", "Cronologia & Tradições"],
            ["prototypes", "Protótipos · 5 Povos"],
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
              com limite de 4 capangas em campo e até 30 cartas para puxar (reembaralhando o baralho); da 31ª compra em diante, sem carta, a fadiga causa 1, depois 2, 3… de dano crescente. A partida não tem tempo nem limite de turnos: só acaba quando um herói zera a vida.
              O relógio avança <strong>+3h por rodada</strong> segundo a{" "}
              <a
                href={editorialService.getCodexUrl("mag-ressonancia-cosmica")}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "var(--gold-highlight)" }}
              >
                Ressonância Cósmica
              </a>
              , alternando Dia (06h–17:59) e Noite (18h–05:59).
            </p>
            <p className="g5c-modal-copy" style={{ margin: 0 }}>
              <strong>Abertura:</strong> depois da entrada na arena, os dois escolhem o herói ao mesmo
              tempo sabendo a raça do oponente, sem ver a escolha dele; só então vêm as cartas. Quem começa recebe <strong>3 cartas</strong> aleatórias; quem joga em
              segundo recebe <strong>4 cartas + Moeda</strong> extra. Antes do primeiro turno, cada jogador pode
              trocar qualquer quantidade das cartas iniciais uma única vez (<strong>mulligan</strong>); a Moeda não
              entra na troca. Cada jogador compra 1 carta no início de todo turno, inclusive no primeiro: quem
              começa joga com 4 cartas, e quem joga em segundo, com 5 + Moeda. Os dois começam com{" "}
              <strong>1 de elixir base</strong> (+1 a cada turno próprio, teto 9; cada carta élfica custa 1 a menos para os Elfos às 06h e 09h, até o mínimo de 0).
              Jogue cartas e use o poder do herói antes de entrar na <strong>Fase de ataques</strong>.
              Depois, escolha cada atacante e seu alvo. Atacar e passar resolve os ataques restantes.
              A <strong>Moeda</strong> custa 0, pode ficar guardada e dá <strong>+1 de elixir só no turno jogado</strong>.
            </p>
            <p className="g5c-modal-copy" style={{ margin: 0 }}>
              Nos capangas, a <strong>DEF é um escudo</strong>: ela absorve o dano antes da Vida e se
              consome ao absorver — não regenera sozinha. Exemplo: capanga com DEF 2 e Vida 4 que sofre
              5 de dano fica com DEF 0 e Vida 1.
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
                <div key={fid} className="g5c-modal-detail" style={{ margin: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div className="g5c-row g5c-row--between">
                    <strong style={{ color: f.accent }}>{f.name}</strong>
                    <Badge tone="gold">{f.realm}</Badge>
                  </div>
                  <p style={{ margin: 0, fontSize: "0.88rem" }}>{f.quote}</p>
                  <div style={{ fontSize: "0.83rem" }}>
                    <strong>{f.passiveTitle}:</strong> {f.passiveText}
                  </div>
                  <div className="g5c-row g5c-row--between" style={{ marginTop: 4 }}>
                    <span style={{ fontSize: "0.75rem", opacity: 0.78 }}>{f.civilOrg}</span>
                    <a
                      className="g5c-codex-link"
                      href={editorialService.getCodexUrl(f.encyclopedia.canonId)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Ler no Codex ↗
                    </a>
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
              const canonId = hn?.encyclopedia.canonId ?? "evt-imperio-asterion";
              return (
                <div key={hid} className="g5c-modal-detail" style={{ margin: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div className="g5c-row g5c-row--between">
                    <strong>{h?.name ?? hid}</strong>
                    <Badge tone={hn?.tier === "heroic" ? "heroic" : "gold"}>
                      {hn?.tier === "heroic" ? "Heroico" : "Base"}
                    </Badge>
                  </div>
                  <div style={{ fontSize: "0.84rem", color: "var(--gold-highlight)" }}>
                    {h?.powerName}
                  </div>
                  <p style={{ margin: 0, fontSize: "0.85rem" }}>{h?.powerText}</p>
                  <div className="g5c-row g5c-row--between" style={{ marginTop: 4 }}>
                    <span style={{ fontSize: "0.74rem", opacity: 0.76 }}>{hn?.org}</span>
                    <a
                      className="g5c-codex-link"
                      href={editorialService.getCodexUrl(canonId)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Ler no Codex ↗
                    </a>
                  </div>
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
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {timelineEvents.map((ev) => (
                <div key={ev.period} className="g5c-modal-detail" style={{ margin: 0 }}>
                  <div className="g5c-row g5c-row--between">
                    <strong style={{ color: "var(--gold-highlight)" }}>{ev.period}</strong>
                    <a
                      className="g5c-codex-link"
                      href={editorialService.getCodexUrl(ev.canonId)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Ler no Codex ↗
                    </a>
                  </div>
                  <p style={{ margin: "6px 0 4px" }}>{ev.fact}</p>
                  <span style={{ fontSize: "0.83rem", opacity: 0.82 }}>{ev.tension}</span>
                </div>
              ))}
            </div>

            <div>
              <h2 className="g5c-kicker" style={{ marginBottom: 8 }}>
                Tradições, Religiões e Cosmologia
              </h2>
              <div className="g5c-grid-2">
                {traditions.map((tr) => (
                  <div key={tr.id} className="g5c-modal-detail" style={{ margin: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                    <div className="g5c-row g5c-row--between">
                      <strong style={{ color: "var(--gold-highlight)" }}>{tr.title}</strong>
                      <Badge tone="lunar">{tr.category}</Badge>
                    </div>
                    <p style={{ margin: 0, fontSize: "0.84rem" }}>{tr.summary}</p>
                    <div>
                      <a
                        className="g5c-codex-link"
                        href={editorialService.getCodexUrl(tr.canonId)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Verbete no Codex ↗
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="g5c-modal-detail" style={{ margin: 0 }}>
              <strong style={{ color: "var(--gold-highlight)" }}>Questões Canônicas em Aberto</strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: "0.84rem", display: "flex", flexDirection: "column", gap: 4 }}>
                {openQuestions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === "prototypes" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="g5c-row g5c-row--between">
              <div>
                <strong style={{ color: "var(--gold-highlight)" }}>
                  Protótipos em Iconografia Arcana Imperial (5 Povos)
                </strong>
                <p className="g5c-modal-copy" style={{ margin: "4px 0 0", fontSize: "0.86rem" }}>
                  Renderização centralizada em 5 camadas independentes (<code>ArcaneCard</code>), sem alterar atributos nem efeitos.
                </p>
              </div>
            </div>

            <div className="g5c-row" role="group" aria-label="Camadas visíveis dos protótipos">
              {LAYER_LABELS.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  data-layer-toggle={key}
                  aria-pressed={protoLayers[key]}
                  className={`g5c-pill-btn ${protoLayers[key] ? "is-active" : ""}`.trim()}
                  onClick={() => toggleLayer(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="g5c-prototype-grid">
              {PROTOTYPE_CARD_IDS.map((cid) => {
                const card = editorialService.getCardPresentation(cid);
                if (!card) return null;
                const audit = editorialService.getCardAuditEntry(cid);
                return (
                  <div key={cid} className="g5c-prototype-item" data-prototype-card={cid}>
                    <div
                      role="button"
                      tabIndex={0}
                      style={{ cursor: "pointer" }}
                      onClick={() => setInspected(card)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setInspected(card);
                        }
                      }}
                    >
                      <ArcaneCard card={card} variant="showcase" layers={protoLayers} showEffect />
                    </div>
                    <div className="g5c-prototype-notes">
                      <div>
                        <strong>Espécie/Origem:</strong> {audit?.taxonomy.speciesOrigin}
                      </div>
                      <div>
                        <strong>Instituição:</strong> {audit?.taxonomy.institution}
                      </div>
                      <div>
                        <strong>Auditoria (N/V/C):</strong>{" "}
                        {audit?.compatibility.narrative} / {audit?.compatibility.visual} /{" "}
                        {audit?.compatibility.conceptual}
                      </div>
                      <div>
                        <a
                          className="g5c-codex-link"
                          href={editorialService.getCodexUrl(card.editorial.encyclopedia.canonId)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Ler no Codex ↗
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <CardInspectModal card={inspected} onClose={() => setInspected(null)} />
    </section>
  );
}
