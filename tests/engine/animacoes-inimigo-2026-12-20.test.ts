// @vitest-environment jsdom
import { confirmBattleOpening } from "./opening-helper";
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { CARDS_BY_ID } from "../../src/factions";
import { createAudioService, type StorageLike } from "../../src/services/audio";
import { createBattleController, battleController } from "../../src/services/battle";
import { createProgressionService } from "../../src/services/progression";
import { BattleScreen } from "../../src/screens/BattleScreen";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// jsdom não tem canvas: o palco 2.5D só precisa não quebrar.
HTMLCanvasElement.prototype.getContext = (() => null) as never;
HTMLMediaElement.prototype.play = (() => Promise.resolve()) as never;
HTMLMediaElement.prototype.pause = (() => undefined) as never;

class MemoryStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(key: string): string | null { return this.map.get(key) ?? null; }
  setItem(key: string, value: string): void { this.map.set(key, value); }
}

function makeBattle() {
  const storage = new MemoryStorage();
  const audio = createAudioService({
    storage,
    createAudioElement: () => null,
    createAudioContext: () => null,
    bindGlobalEvents: false,
  });
  return createBattleController({ audio, progression: createProgressionService({ storage }) });
}

function readyMinion(uid: number, atk: number) {
  return {
    uid, defId: "d1", name: `Anão ${uid}`, race: "dwarf" as const, cost: 1,
    atk, def: 0, hp: 9, maxHp: 9, baseAtk: atk, baseDef: 0, baseHp: 9,
    isSoul: false, taunt: false, counter: false, spellImmune: false,
    shieldNext: false, painMirror: false, generator: false, infiltratorTurns: 0,
    angelGuard: false, feedsOnDeath: false, deathSummon: null, oracleWatch: false,
    titanWard: false, structKeeper: false, structRepairEnd: false, tempTurn: null,
    canAttack: true, playedTurnStamp: 0, deathGain: false, deathWatchTurn: 0,
    diesAtEndOfTurn: false, isAlpha: false, doubleAttack: false,
    usedExtraAttack: false, tempDouble: null, lastMidnightDay: 0,
    moonBuffed: false, tempMoon: null,
  };
}

describe("Animações do inimigo visíveis (Ricardo, 2026-12-20)", () => {
  it("carta inimiga aparece ANTES do efeito: capanga fora do campo durante a revelação", () => {
    vi.useFakeTimers();
    try {
      const battle = makeBattle();
      battle.startMatch(
        { mode: "ai", faction: "human", heroId: "aldric", difficulty: "medio" },
        { aiDelayMs: 520, rng: () => 0.5, opponentRace: "dwarf", opponentHeroId: "thorgar" },
      );
      confirmBattleOpening(battle);
      const st = battle.getSnapshot().state!;
      st.ai.board = [];
      st.ai.hand = [{ ...CARDS_BY_ID.d1 }]; // Aprendiz de Forja, custo 1
      st.ai.elixir = 9;
      st.player.board = [];

      expect(battle.passTurn()).toBe(true);
      expect(battle.passTurn()).toBe(true);

      let revealBoardSizes: number[] = [];
      let minionEnteredAfterReveal = false;
      let revealSeen = false;
      for (let t = 0; t < 60000 && battle.getSnapshot().phase !== "player"; t += 100) {
        vi.advanceTimersByTime(100);
        const snap = battle.getSnapshot();
        if (snap.opponentReveal) {
          revealSeen = true;
          revealBoardSizes.push(snap.state!.ai.board.length);
        }
        if (revealSeen && snap.state!.ai.board.length > 0) minionEnteredAfterReveal = true;
      }
      expect(revealSeen).toBe(true);
      // Durante a revelação o capanga ainda NÃO estava em campo.
      expect(revealBoardSizes).toContain(0);
      expect(minionEnteredAfterReveal).toBe(true);
      expect(battle.getSnapshot().phase).toBe("player");
      battle.resetMatch();
    } finally {
      vi.useRealTimers();
    }
  });

  it("ataque inimigo anima o capanga (unitAnimation side=enemy) e a vida cai depois", () => {
    vi.useFakeTimers();
    try {
      const battle = makeBattle();
      battle.startMatch(
        { mode: "ai", faction: "human", heroId: "aldric", difficulty: "medio" },
        { aiDelayMs: 520, rng: () => 0.5, opponentRace: "dwarf", opponentHeroId: "thorgar" },
      );
      confirmBattleOpening(battle);
      const st = battle.getSnapshot().state!;
      st.player.hp = 30;
      st.player.board = [];
      st.ai.board = [readyMinion(951, 6)] as never;
      st.ai.hand = [];
      st.ai.deck = st.ai.deck.slice(0, 5);

      expect(battle.passTurn()).toBe(true);
      expect(battle.passTurn()).toBe(true);
      let attackAnimHp: number | null = null;
      for (let t = 0; t < 60000 && battle.getSnapshot().phase !== "player"; t += 50) {
        vi.advanceTimersByTime(50);
        const snap = battle.getSnapshot();
        const anim = snap.unitAnimations.find((a) => a.side === "enemy" && a.kind === "attack");
        if (anim && attackAnimHp === null) attackAnimHp = snap.state!.player.hp;
      }
      expect(attackAnimHp).not.toBeNull();
      // A animação do atacante aparece antes/no passo do dano, e o dano entra.
      expect(battle.getSnapshot().state!.player.hp).toBeLessThan(30);
      battle.resetMatch();
    } finally {
      vi.useRealTimers();
    }
  });

  it("DOM: revelação e capanga inimigo animado aparecem na tela durante o turno da IA", async () => {
    vi.useFakeTimers();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    try {
      battleController.startMatch(
        { mode: "ai", faction: "human", heroId: "aldric", difficulty: "medio" },
        { aiDelayMs: 520, rng: () => 0.5, opponentRace: "dwarf", opponentHeroId: "thorgar" },
      );
      confirmBattleOpening(battleController);
      const st = battleController.getSnapshot().state!;
      st.ai.board = [readyMinion(961, 5)] as never;
      st.ai.hand = [{ ...CARDS_BY_ID.d1 }];
      st.ai.elixir = 9;
      st.player.board = [];
      await act(async () => { root.render(React.createElement(BattleScreen)); });
      await act(async () => { battleController.passTurn(); battleController.passTurn(); });

      let revealDom = false;
      let enemyAnimDom = false;
      for (let t = 0; t < 60000; t += 100) {
        await act(async () => { vi.advanceTimersByTime(100); });
        if (container.querySelector('[data-testid="opponent-reveal"]')) revealDom = true;
        if (container.querySelector('[data-board-side="enemy"][data-anim]')) enemyAnimDom = true;
        const s = battleController.getSnapshot();
        if (s.phase === "player" && !s.animating && t > 1000) break;
      }
      expect(revealDom).toBe(true);
      expect(enemyAnimDom).toBe(true);
    } finally {
      await act(async () => { root.unmount(); });
      battleController.resetMatch();
      vi.useRealTimers();
    }
  });

  it("CSS: revelação em camada alta e movimento reduzido não apaga a animação", () => {
    const css = readFileSync("src/styles/battle.css", "utf8");
    expect(css).toContain(".g5c-opponent-reveal");
    expect(css).toMatch(/\.g5c-opponent-reveal \{[^}]*z-index: 60/);
    expect(css).toContain("translateY(46px)");
    // Nada de animation-duration .01s nas animações de batalha.
    expect(css).not.toMatch(/is-attacking[\s\S]{0,200}animation-duration: \.01s/);
  });
});
