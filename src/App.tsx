import { useMemo, useState } from "react";
import {
  ALL_CARDS,
  CARDS_BY_FACTION,
  FACTION_IDS,
  FACTION_LABELS,
  HEROES_BY_ID,
  HERO_IDS_BY_FACTION,
  KEYWORDS,
  type FactionId,
} from "@factions/index";

interface ArenaFrameMeta {
  hour: number;
  code: string;
  label: string;
  timestampSec: number;
  path: string;
  bytes: number;
}

import cycleManifest from "../public/assets/arena/cycle-manifest.json";

const ARENA_FRAMES = cycleManifest as ArenaFrameMeta[];

export function App() {
  const [selectedHour, setSelectedHour] = useState<number>(6);
  const [selectedFaction, setSelectedFaction] = useState<FactionId>("human");

  const activeFrame = useMemo(
    () => ARENA_FRAMES.find((f) => f.hour === selectedHour) ?? ARENA_FRAMES[0],
    [selectedHour]
  );

  const factionCards = CARDS_BY_FACTION[selectedFaction];
  const factionHeroes = HERO_IDS_BY_FACTION[selectedFaction].map((id) => HEROES_BY_ID[id]);

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "radial-gradient(circle at 50% 0%, #172B47 0%, var(--bg-deep) 68%)",
        padding: "24px clamp(16px, 4vw, 48px) 48px",
        maxWidth: 1360,
        margin: "0 auto",
      }}
    >
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          paddingBottom: 18,
          borderBottom: "var(--border-gold)",
        }}
      >
        <div>
          <p
            style={{
              margin: 0,
              fontSize: 12,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "var(--gold-imperial)",
            }}
          >
            Fase 0 · Prova de Arquitetura (Vite + React + TypeScript)
          </p>
          <h1
            style={{
              margin: "4px 0 0",
              fontFamily: "var(--font-display)",
              fontSize: "clamp(1.35rem, 2.5vw, 2rem)",
              color: "var(--ivory-bright)",
            }}
          >
            Guerra das Cinco Coroas — Catálogo & Ciclo 24h WebP
          </h1>
        </div>

        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            fontSize: 14,
            color: "var(--ivory)",
          }}
        >
          <span>{FACTION_IDS.length} povos</span>
          <span>·</span>
          <span>{Object.keys(HEROES_BY_ID).length} heróis</span>
          <span>·</span>
          <span>{ALL_CARDS.length} cartas</span>
          <span>·</span>
          <span>{Object.keys(KEYWORDS).length} palavras-chave</span>
        </div>
      </header>

      {/* Demonstração do crossfade de 8 keyframes WebP (substitui busca travada no MP4 4K) */}
      <section
        aria-label="Ciclo de Horários da Arena"
        style={{
          marginTop: 24,
          background: "var(--surface-primary)",
          border: "var(--border-gold)",
          borderRadius: 12,
          overflow: "hidden",
          boxShadow: "var(--shadow-panel)",
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            aspectRatio: "16 / 7",
            minHeight: 220,
            background: "#070E18",
            overflow: "hidden",
          }}
        >
          {ARENA_FRAMES.map((frame) => {
            const isActive = frame.hour === activeFrame?.hour;
            return (
              <img
                key={frame.code}
                src={frame.path}
                alt={`Arena em ${frame.code} — ${frame.label}`}
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  opacity: isActive ? 1 : 0,
                  transition: "opacity var(--dur-sky) var(--ease-ui)",
                  pointerEvents: "none",
                }}
              />
            );
          })}
          <div
            style={{
              position: "absolute",
              left: 16,
              bottom: 14,
              background: "rgba(11, 20, 34, 0.86)",
              border: "var(--border-gold)",
              borderRadius: 8,
              padding: "6px 12px",
              fontSize: 14,
            }}
          >
            <strong style={{ color: "var(--gold-highlight)", fontFamily: "var(--font-display)" }}>
              {activeFrame?.code} · {activeFrame?.label}
            </strong>{" "}
            <span style={{ opacity: 0.85 }}>
              ({((activeFrame?.bytes ?? 0) / 1024).toFixed(0)} KB WebP)
            </span>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Selecionar horário do relógio"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            padding: 14,
            background: "var(--bg-deep)",
            borderTop: "var(--border-gold)",
          }}
        >
          {ARENA_FRAMES.map((frame) => {
            const active = frame.hour === selectedHour;
            return (
              <button
                key={frame.code}
                type="button"
                role="tab"
                aria-selected={active}
                data-hour-btn={frame.code}
                onClick={() => setSelectedHour(frame.hour)}
                style={{
                  cursor: "pointer",
                  padding: "7px 13px",
                  borderRadius: 999,
                  border: active ? "var(--border-gold-strong)" : "var(--border-gold)",
                  background: active ? "var(--surface-secondary)" : "var(--surface-primary)",
                  color: active ? "var(--gold-highlight)" : "var(--ivory)",
                  fontFamily: "var(--font-ui)",
                  fontWeight: 600,
                  fontSize: 14,
                }}
              >
                {frame.code} · {frame.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Validação visual dos 10 heróis e catálogo por facção */}
      <section style={{ marginTop: 28 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
          }}
        >
          <h2 style={{ margin: 0, fontFamily: "var(--font-display)", color: "var(--gold-highlight)" }}>
            Heróis & Cartas Desacoplados ({FACTION_LABELS[selectedFaction]})
          </h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {FACTION_IDS.map((fid) => {
              const active = fid === selectedFaction;
              return (
                <button
                  key={fid}
                  type="button"
                  data-faction-tab={fid}
                  onClick={() => setSelectedFaction(fid)}
                  style={{
                    cursor: "pointer",
                    padding: "7px 14px",
                    borderRadius: 8,
                    border: active ? "var(--border-gold-strong)" : "var(--border-gold)",
                    background: active ? "var(--surface-secondary)" : "var(--surface-primary)",
                    color: active ? "var(--gold-highlight)" : "var(--ivory)",
                    fontFamily: "var(--font-ui)",
                    fontWeight: 600,
                  }}
                >
                  {FACTION_LABELS[fid]} ({CARDS_BY_FACTION[fid].length})
                </button>
              );
            })}
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 14,
            marginBottom: 22,
          }}
        >
          {factionHeroes.map((hero) => (
            <article
              key={hero.id}
              data-hero-card={hero.id}
              style={{
                display: "flex",
                gap: 14,
                padding: 14,
                background: "var(--surface-primary)",
                border: "var(--border-gold)",
                borderRadius: 10,
                boxShadow: "var(--shadow-panel)",
              }}
            >
              <img
                src={hero.img}
                alt={hero.name}
                style={{
                  width: 72,
                  height: 72,
                  objectFit: "cover",
                  borderRadius: 8,
                  border: "var(--border-gold)",
                  flexShrink: 0,
                }}
              />
              <div style={{ minWidth: 0 }}>
                <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 16, color: "var(--ivory-bright)" }}>
                  {hero.name}
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--gold-imperial)" }}>
                  {hero.powerName}
                </p>
                <p style={{ margin: "6px 0 0", fontSize: 13, lineHeight: 1.35, opacity: 0.9 }}>
                  {hero.passive}
                </p>
              </div>
            </article>
          ))}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))",
            gap: 12,
          }}
        >
          {factionCards.map((card) => (
            <article
              key={card.id}
              data-card-id={card.id}
              style={{
                background: "var(--surface-primary)",
                border: "var(--border-gold)",
                borderRadius: 10,
                padding: 10,
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 6 }}>
                <strong style={{ fontSize: 14, color: "var(--ivory-bright)" }}>{card.name}</strong>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: "var(--elixir-amber)",
                    flexShrink: 0,
                  }}
                >
                  {card.cost}⚡
                </span>
              </div>
              {card.artPath && (
                <img
                  src={card.artPath}
                  alt={card.name}
                  loading="lazy"
                  style={{
                    width: "100%",
                    aspectRatio: "4 / 3",
                    objectFit: "cover",
                    borderRadius: 6,
                    background: "var(--bg-deep)",
                  }}
                />
              )}
              <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.3, opacity: 0.9 }}>
                {card.kind === "minion"
                  ? `${card.atk ?? 0} ATK · ${card.def ?? 0} DEF · ${card.hp ?? 0} HP${card.text ? ` — ${card.text}` : ""}`
                  : card.text}
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
