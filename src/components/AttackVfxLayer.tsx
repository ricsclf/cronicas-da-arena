import { useLayoutEffect, useRef, useState } from "react";
import type { AttackFxAnchor, AttackFxItem } from "@services/battle";

interface Point {
  x: number;
  y: number;
}

interface ResolvedStrike {
  id: number;
  kind: AttackFxItem["kind"];
  x1: number;
  y1: number;
  x2: number;
  y2: number;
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
      const point = centerIn(el, layerRect);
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
        return (
          <div
            key={strike.id}
            className={`g5c-attack-fx g5c-attack-fx--${strike.kind}`}
            data-strike-id={strike.id}
            data-strike-kind={strike.kind}
            style={{
              left: strike.x1,
              top: strike.y1,
              width: length,
              transform: `rotate(${angle}deg)`,
            }}
          >
            <span className="g5c-attack-fx-origin" />
            <span className="g5c-attack-fx-glow" />
            <span className="g5c-attack-fx-beam" />
            <span className="g5c-attack-fx-fork g5c-attack-fx-fork--a" />
            <span className="g5c-attack-fx-fork g5c-attack-fx-fork--b" />
            <span className="g5c-attack-fx-head" />
            <span className="g5c-attack-fx-impact" />
          </div>
        );
      })}
    </div>
  );
}
