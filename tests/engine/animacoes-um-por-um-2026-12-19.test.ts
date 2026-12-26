import { describe, expect, it, vi } from "vitest";
import { createStartedGame as createGame, confirmBattleOpening } from "./opening-helper";
import { readFileSync } from "node:fs";
import { CARDS_BY_ID } from "../../src/factions";
import { playCard } from "@engine/index";
import { createAudioService, type StorageLike } from "../../src/services/audio";
import { createBattleController } from "../../src/services/battle";
import { createProgressionService } from "../../src/services/progression";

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
    uid, defId: "v1", name: `Eteriano ${uid}`, race: "vampire" as const, cost: 1,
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

describe("Animações uma por uma + Golpe Brutal (Ricardo, 2026-12-19)", () => {
  it("Golpe Brutal custa 3 e causa 3 de dano, 5 à meia-noite", () => {
    expect(CARDS_BY_ID.ws8.cost).toBe(3);
    for (const [hour, expected] of [[12, 3], [0, 5]] as const) {
      const s = createGame({ playerRace: "werewolf", aiRace: "human", difficulty: "medio", rng: () => 0.5 });
      s.hour = hour;
      s.player.hand = [{ ...CARDS_BY_ID.ws8 }];
      s.player.elixir = 9;
      s.ai.board = [{ ...readyMinion(900, 1), race: "human" as const, def: 0, hp: 20, maxHp: 20 }];
      expect(playCard(s, "player", 0, 900, { rng: () => 0.5, autoPickTargets: false })).toBe(true);
      expect(s.ai.board[0].hp).toBe(20 - expected);
    }
  });

  it("turno da IA reproduz um por um: vida cai em passos, carta revelada antes do efeito", () => {
    vi.useFakeTimers();
    try {
      const battle = makeBattle();
      battle.startMatch(
        { mode: "ai", faction: "werewolf", heroId: "korgath", difficulty: "medio" },
        { aiDelayMs: 520, rng: () => 0.5, opponentRace: "vampire", opponentHeroId: "noctis" },
      );
      confirmBattleOpening(battle);
      const st = battle.getSnapshot().state!;
      st.player.hp = 25;
      st.player.board = [];
      st.ai.board = [readyMinion(901, 6), readyMinion(902, 5)] as never;
      st.ai.hand = [{ ...CARDS_BY_ID.vs2 }]; // Nova: 3 em todos os inimigos
      st.ai.elixir = 9;
      st.ai.deck = st.ai.deck.slice(0, 5);

      expect(battle.passTurn()).toBe(true);
      expect(battle.passTurn()).toBe(true);

      const hpSeen: number[] = [];
      let revealSeen = false;
      let revealHp: number | null = null;
      for (let t = 0; t < 30000 && battle.getSnapshot().phase !== "player"; t += 100) {
        vi.advanceTimersByTime(100);
        const snap = battle.getSnapshot();
        hpSeen.push(snap.state!.player.hp);
        if (snap.opponentReveal && !revealSeen) {
          revealSeen = true;
          revealHp = snap.state!.player.hp;
          expect(snap.opponentReveal.card.id).toBe("vs2");
        }
      }
      const snap = battle.getSnapshot();
      expect(snap.phase).toBe("player");
      expect(snap.animating).toBe(false);
      // Carta do oponente apareceu ANTES do dano do feitiço (vida ainda 25)
      expect(revealSeen).toBe(true);
      expect(revealHp).toBe(25);
      // Vida caiu em passos (feitiço 3, ataques 6 e 5), não de uma vez
      const drops = [...new Set(hpSeen)];
      expect(drops[0]).toBe(25);
      expect(drops.length).toBeGreaterThanOrEqual(3);
      expect(snap.state!.player.hp).toBeLessThan(25);
      battle.resetMatch();
    } finally {
      vi.useRealTimers();
    }
  });

  it("ataques automáticos ao passar turno animam um por um", () => {
    vi.useFakeTimers();
    try {
      const battle = makeBattle();
      battle.startMatch(
        { mode: "ai", faction: "werewolf", heroId: "korgath", difficulty: "facil" },
        { aiDelayMs: 520, rng: () => 0.5, opponentRace: "vampire", opponentHeroId: "noctis" },
      );
      confirmBattleOpening(battle);
      const st = battle.getSnapshot().state!;
      st.player.board = [readyMinion(911, 4), readyMinion(912, 4)] as never;
      st.ai.board = [];
      st.ai.hand = [];
      const aiHpBefore = st.ai.hp;
      expect(battle.passTurn()).toBe(true); // abre fase de ataque
      vi.advanceTimersByTime(2000);
      expect(battle.passTurn()).toBe(true); // passa: automáticos um por um
      const hpSeen: number[] = [];
      for (let t = 0; t < 30000 && battle.getSnapshot().phase !== "player"; t += 100) {
        vi.advanceTimersByTime(100);
        hpSeen.push(battle.getSnapshot().state!.ai.hp);
      }
      const drops = [...new Set(hpSeen)];
      // Dois ataques de 4: vida do herói inimigo cai em dois passos
      expect(drops).toContain(aiHpBefore - 4);
      expect(battle.getSnapshot().state!.ai.hp).toBeLessThanOrEqual(aiHpBefore - 8);
      battle.resetMatch();
    } finally {
      vi.useRealTimers();
    }
  });

  it("tela mostra deck virado do oponente só com a quantidade", () => {
    const src = readFileSync("src/screens/BattleScreen.tsx", "utf8");
    expect(src).toContain('data-testid="enemy-deck"');
    expect(src).toContain('data-testid="enemy-hand-backs"');
    expect(src).toContain('data-testid="opponent-reveal"');
    expect(src).toContain("state.ai.deck.length");
    // Não vaza nome/conteúdo das cartas da mão/deck do oponente
    expect(src).not.toContain("state.ai.hand.map");
    expect(src).not.toContain("state.ai.deck.map");
  });
});
