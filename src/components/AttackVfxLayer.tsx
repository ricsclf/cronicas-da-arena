import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { AttackFxAnchor, AttackFxItem, AttackFxVariant } from "@services/battle";
import { VFX_PALETTES } from "@vfx/palettes";
import type { AttackArchetype, AttackImpact, VfxPaletteId } from "@vfx/types";
import "@styles/card-vfx.css";

interface Point {
  x: number;
  y: number;
}

interface ResolvedStrike {
  id: number;
  kind: AttackFxItem["kind"];
  variant: AttackFxVariant;
  archetype?: AttackArchetype;
  palette?: VfxPaletteId;
  intensity?: 1 | 2 | 3;
  impact?: AttackImpact;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Caminho em zigue-zague determinístico (semente = id do golpe) para os relâmpagos. */
function boltPath(seed: number): string {
  const segments = 9;
  let d = "M 0 10";
  for (let i = 1; i <= segments; i++) {
    const x = (i / segments) * 100;
    if (i === segments) {
      d += " L 100 10";
      break;
    }
    const wobble = ((seed * 17 + i * 29) % 11) - 5;
    const y = 10 + wobble * 1.35;
    d += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return d;
}

function anchorKey(anchor: AttackFxAnchor): string {
  return anchor.kind === "minion" ? `minion:${anchor.uid}` : `hero:${anchor.side}`;
}

function centerIn(el: Element, relativeTo: DOMRect): Point | null {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 && rect.height <= 0) return null;
  return {
    x: rect.left + rect.width / 2 - relativeTo.left,
    y: rect.top + rect.height / 2 - relativeTo.top,
  };
}

/**
 * Camada visual dos ataques (#61): lê a posição real dos capangas/heróis no
 * DOM e desenha um raio origem→alvo por cima da arena. Não interfere nas
 * classes de animação existentes (is-attacking, is-countering etc.) nem no
 * estado do motor — só lê `attackFx` e mede os elementos.
 */
export function AttackVfxLayer({ strikes }: { strikes: AttackFxItem[] }) {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const cacheRef = useRef(new Map<string, Point>());
  const resolvedRef = useRef(new Map<number, ResolvedStrike>());
  const [resolved, setResolved] = useState<ResolvedStrike[]>([]);

  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const shell = layer.parentElement;
    if (!shell) return;

    const layerRect = layer.getBoundingClientRect();
    const cache = cacheRef.current;

    // Mantém as últimas posições: um alvo que morreu no passo do dano ainda
    // pode ser referenciado pelo poder de herói que chega no passo seguinte.
    for (const el of shell.querySelectorAll<HTMLElement>("[data-unit-uid]")) {
      const uid = el.getAttribute("data-unit-uid");
      if (!uid) continue;
      // O golpe sai da ARTE da carta (não do avatar do herói).
      const art = el.querySelector<HTMLElement>(".g5c-unit-art") ?? el;
      const point = centerIn(art, layerRect);
      if (point) cache.set(`minion:${uid}`, point);
    }
    for (const el of shell.querySelectorAll<HTMLElement>("[data-hero-avatar]")) {
      const side = el.getAttribute("data-hero-avatar");
      if (!side) continue;
      const point = centerIn(el, layerRect);
      if (point) cache.set(`hero:${side}`, point);
    }

    const activeIds = new Set(strikes.map((s) => s.id));
    let changed = false;
    for (const id of [...resolvedRef.current.keys()]) {
      if (!activeIds.has(id)) {
        resolvedRef.current.delete(id);
        changed = true;
      }
    }

    for (const strike of strikes) {
      if (resolvedRef.current.has(strike.id)) continue;
      const source = cache.get(anchorKey(strike.source));
      const target = cache.get(anchorKey(strike.target));
      if (!source || !target) continue;
      resolvedRef.current.set(strike.id, {
        id: strike.id,
        kind: strike.kind,
        variant: strike.variant,
        archetype: strike.archetype,
        palette: strike.palette,
        intensity: strike.intensity,
        impact: strike.impact,
        x1: source.x,
        y1: source.y,
        x2: target.x,
        y2: target.y,
      });
      changed = true;
    }

    if (changed || resolvedRef.current.size !== resolved.length) {
      setResolved([...resolvedRef.current.values()]);
    }
  }, [strikes, resolved.length]);

  return (
    <div
      ref={layerRef}
      className="g5c-attack-fx-layer"
      data-testid="attack-vfx-layer"
      aria-hidden="true"
    >
      {resolved.map((strike) => {
        const dx = strike.x2 - strike.x1;
        const dy = strike.y2 - strike.y1;
        const length = Math.max(1, Math.hypot(dx, dy));
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        const pal = strike.palette ? VFX_PALETTES[strike.palette] : null;
        const style: CSSProperties = {
          left: strike.x1,
          top: strike.y1,
          width: length,
          transform: `rotate(${angle}deg)`,
          ...(pal
            ? ({
                "--g5c-attack-core": pal.core,
                "--g5c-attack-primary": pal.primary,
                "--g5c-attack-glow": `rgba(${pal.glowRgb}, 0.78)`,
              } as CSSProperties)
            : {}),
        };
        return (
          <div
            key={strike.id}
            className={`g5c-attack-fx g5c-attack-fx--${strike.kind} g5c-attack-fx--${strike.variant}`}
            data-strike-id={strike.id}
            data-strike-kind={strike.kind}
            data-strike-variant={strike.variant}
            data-strike-archetype={strike.archetype}
            data-strike-intensity={strike.intensity}
            data-strike-impact={strike.impact}
            style={style}
          >
            <span className="g5c-attack-fx-origin" />
            <span className="g5c-attack-fx-charge" />
            <span className="g5c-attack-fx-glow" />
            <span className="g5c-attack-fx-beam" />
            <span className="g5c-attack-fx-fork g5c-attack-fx-fork--a" />
            <span className="g5c-attack-fx-fork g5c-attack-fx-fork--b" />
            <svg
              className="g5c-attack-fx-zigzag"
              viewBox="0 0 100 20"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path className="g5c-attack-fx-bolt" d={boltPath(strike.id)} />
              <path className="g5c-attack-fx-bolt g5c-attack-fx-bolt--ghost" d={boltPath(strike.id + 3)} />
            </svg>
            <span className="g5c-attack-fx-head" />
            <span className="g5c-attack-fx-impact" />
          </div>
        );
      })}
    </div>
  );
}
