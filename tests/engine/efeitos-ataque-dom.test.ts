// @vitest-environment jsdom
import { confirmBattleOpening } from "./opening-helper";
import { describe, expect, it, vi } from "vitest";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { battleController } from "../../src/services/battle";
import { BattleScreen } from "../../src/screens/BattleScreen";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
HTMLCanvasElement.prototype.getContext = (() => null) as never;
HTMLMediaElement.prototype.play = (() => Promise.resolve()) as never;
HTMLMediaElement.prototype.pause = (() => undefined) as never;

function minion(uid: number, atk: number, hp: number, extra: Record<string, unknown> = {}) {
  return {
    uid, defId: "e1", name: `Capanga ${uid}`, race: "elf" as const, cost: 1,
    atk, def: 0, hp, maxHp: hp, baseAtk: atk, baseDef: 0, baseHp: hp,
    isSoul: false, taunt: false, counter: false, spellImmune: false,
    shieldNext: false, painMirror: false, generator: false, infiltratorTurns: 0,
    angelGuard: false, feedsOnDeath: false, deathSummon: null, oracleWatch: false,
    titanWard: false, structKeeper: false, structRepairEnd: false, tempTurn: null,
    canAttack: true, playedTurnStamp: 0, deathGain: false, deathWatchTurn: 0,
    diesAtEndOfTurn: false, isAlpha: false, doubleAttack: false,
    usedExtraAttack: false, tempDouble: null, lastMidnightDay: 0,
    moonBuffed: false, tempMoon: null, ...extra,
  };
}

function rect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    x: left, y: top, left, top, width, height,
    right: left + width, bottom: top + height, toJSON: () => ({}),
  } as DOMRect;
}

describe("Camada DOM dos raios de ataque (#61)", () => {
  it("desenha raios origem→alvo e mantém a classe is-attacking do atacante", async () => {
    vi.useFakeTimers();
    const originalRect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      if (this.classList.contains("g5c-attack-fx-layer")) return rect(0, 0, 1000, 700);
      const unit = this.getAttribute("data-unit-uid")
        ? this
        : this.classList.contains("g5c-unit-art")
          ? this.closest("[data-unit-uid]")
          : null;
      const uid = unit?.getAttribute("data-unit-uid");
      if (uid) {
        const n = Number(uid);
        return rect(100 + (n % 2) * 500, 220 + (n % 3) * 90, 120, 140);
      }
      const hero = this.getAttribute("data-hero-avatar");
      if (hero) return rect(430, hero === "enemy" ? 30 : 620, 48, 48);
      return originalRect.call(this);
    };

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    try {
      battleController.resetMatch();
      battleController.startMatch(
        { mode: "ai", faction: "elf", heroId: "sylvaris", difficulty: "facil" },
        { aiDelayMs: 0, rng: () => 0 },
      );
      confirmBattleOpening(battleController);
      const st = battleController.getSnapshot().state!;
      st.player.board.push(minion(7600, 4, 20) as never);
      st.ai.board.push(minion(7601, 3, 20, { canAttack: false }) as never);
      battleController.passTurn();
      expect(battleController.selectTargetMinion("ally", 7600)).toBe(true);
      expect(battleController.selectTargetMinion("enemy", 7601)).toBe(true);
      expect(battleController.getSnapshot().attackFx.length).toBeGreaterThanOrEqual(2);

      await act(async () => {
        root.render(React.createElement(BattleScreen));
      });

      expect(container.querySelectorAll("[data-hero-avatar]")).toHaveLength(2);
      const layer = container.querySelector('[data-testid="attack-vfx-layer"]');
      expect(layer).not.toBeNull();
      const attackRay = container.querySelector('.g5c-attack-fx[data-strike-kind="attack"]');
      const counterRay = container.querySelector('.g5c-attack-fx[data-strike-kind="counter"]');
      expect(attackRay).not.toBeNull();
      expect(counterRay).not.toBeNull();
      expect((attackRay as HTMLElement).dataset.strikeVariant).toBe("nature");
      expect((counterRay as HTMLElement).dataset.strikeVariant).toBe("nature");
      expect((attackRay as HTMLElement).style.width).not.toBe("");
      expect((attackRay as HTMLElement).style.transform).toContain("rotate");
      // O atacante continua com a animação de sempre (lunge) — o raio é uma camada extra.
      const attacker = container.querySelector('.g5c-unit[data-unit-uid="7600"]');
      expect(attacker?.className).toContain("is-attacking");
      expect(container.querySelector(".g5c-attack-fx-beam")).not.toBeNull();
    } finally {
      await act(async () => { root.unmount(); });
      battleController.resetMatch();
      container.remove();
      HTMLElement.prototype.getBoundingClientRect = originalRect;
      vi.useRealTimers();
    }
  });
});
