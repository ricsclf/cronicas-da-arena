import { describe, expect, it } from "vitest";
import { createStartedGame as createGame, confirmBattleOpening } from "./opening-helper";
import { readFileSync } from "node:fs";
import { drainEvents, startAttackPhase, useHeroPower } from "@engine/index";
import { restoreStructure } from "../../src/engine/structures";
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
  const progression = createProgressionService({ storage });
  progression.redeemVeteranPack();
  progression.applyCloudProgress({
    ...progression.getSnapshot().prog,
    heroes: { helena: 1, kaelith: 1, dracula: 1, luna: 1, brunhilda: 1 },
  });
  const battle = createBattleController({ audio, progression });
  return { battle, audio };
}

function enemyMinion(uid: number, extra: Record<string, unknown> = {}) {
  return {
    uid, defId: "h1", name: `Inimigo ${uid}`, race: "human" as const, cost: 3,
    atk: 4, def: 0, hp: 10, maxHp: 10, baseAtk: 4, baseDef: 0, baseHp: 10,
    isSoul: false, taunt: false, counter: false, spellImmune: false,
    shieldNext: false, painMirror: false, generator: false, infiltratorTurns: 0,
    angelGuard: false, feedsOnDeath: false, deathSummon: null, oracleWatch: false,
    titanWard: false, structKeeper: false, structRepairEnd: false, tempTurn: null,
    canAttack: false, playedTurnStamp: 0, deathGain: false, deathWatchTurn: 0,
    diesAtEndOfTurn: false, isAlpha: false, doubleAttack: false,
    usedExtraAttack: false, tempDouble: null, lastMidnightDay: 0,
    moonBuffed: false, tempMoon: null, ...extra,
  };
}

describe("visual anões + borda dourada (Ricardo, 2026-12-19)", () => {
  it("Thorgar: invocação e ativação da Torre emitem kind=tower, ativação marcada (laser)", () => {
    const st = createGame({ playerRace: "dwarf", playerHeroId: "thorgar", aiRace: "human" });
    st.player.elixir = 9;
    st.ai.board = [enemyMinion(901), enemyMinion(902)] as never;
    expect(useHeroPower(st, st.player)).toBe(true);
    const summon = drainEvents(st).find((e) => e.type === "structSummon");
    expect(summon).toMatchObject({ type: "structSummon", kind: "tower", side: "player" });

    startAttackPhase(st, "player");
    const act = drainEvents(st).find((e) => e.type === "structAct");
    expect(act).toMatchObject({ type: "structAct", kind: "tower", activation: true });
    // regra intacta: 2 de dano em todos, 1 cristal gasto
    expect(st.ai.board.map((m) => m.hp)).toEqual([8, 8]);
    expect(st.player.structure?.durability).toBe(2);
  });

  it("Brunhilda: Forja emite kind=forge (animação diferente da Torre), regra intacta", () => {
    const st = createGame({ playerRace: "dwarf", playerHeroId: "brunhilda", aiRace: "human" });
    st.player.elixir = 9;
    st.ai.board = [enemyMinion(911)] as never;
    expect(useHeroPower(st, st.player)).toBe(true);
    const summon = drainEvents(st).find((e) => e.type === "structSummon");
    expect(summon).toMatchObject({ type: "structSummon", kind: "forge", side: "player" });

    startAttackPhase(st, "player");
    const act = drainEvents(st).find((e) => e.type === "structAct");
    expect(act).toMatchObject({ type: "structAct", kind: "forge", activation: true });
    expect(st.player.shield).toBe(3);
    expect(st.ai.board[0].atk).toBe(3); // −1 ATK
    expect(st.player.structure?.durability).toBe(2);
  });

  it("reparo de estrutura NÃO é ativação (não dispara laser/brasas)", () => {
    const st = createGame({ playerRace: "dwarf", playerHeroId: "thorgar", aiRace: "human" });
    st.player.elixir = 9;
    expect(useHeroPower(st, st.player)).toBe(true);
    st.player.structure!.durability = 1;
    drainEvents(st);
    expect(restoreStructure(st, st.player, 1, "teste")).toBe(1);
    const ev = drainEvents(st).find((e) => e.type === "structAct");
    expect(ev).toMatchObject({ type: "structAct", kind: "tower" });
    expect(ev && "activation" in ev ? ev.activation : undefined).toBeUndefined();
  });

  it("controller: poder do Thorgar gera structureFx summon/tower; encerrar gera activate/tower (laser)", () => {
    const { battle, audio } = makeBattle();
    battle.startMatch(
      { mode: "ai", faction: "dwarf", heroId: "thorgar", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0.25 },
    );
    confirmBattleOpening(battle);
    const st = battle.getSnapshot().state!;
    st.player.elixir = 9;
    st.ai.board = [enemyMinion(921)] as never;
    expect(battle.triggerHeroPower()).toBe(true);
    expect(battle.getSnapshot().structureFx).toContainEqual(
      expect.objectContaining({ kind: "tower", owner: "ally", phase: "summon" }),
    );
    expect(battle.passTurn()).toBe(true); // abre fase de ataques: Torre ativa
    expect(battle.getSnapshot().structureFx).toContainEqual(
      expect.objectContaining({ kind: "tower", owner: "ally", phase: "activate" }),
    );
    expect(st.ai.board[0].hp).toBe(8);
    battle.resetMatch();
    expect(battle.getSnapshot().structureFx).toEqual([]);
    audio.destroy();
  });

  it("controller: poder da Brunhilda gera structureFx summon/forge (diferente do Thorgar)", () => {
    const { battle, audio } = makeBattle();
    battle.startMatch(
      { mode: "ai", faction: "dwarf", heroId: "brunhilda", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0.25 },
    );
    confirmBattleOpening(battle);
    battle.getSnapshot().state!.player.elixir = 9;
    expect(battle.triggerHeroPower()).toBe(true);
    expect(battle.getSnapshot().structureFx).toContainEqual(
      expect.objectContaining({ kind: "forge", owner: "ally", phase: "summon" }),
    );
    battle.resetMatch();
    audio.destroy();
  });

  it("tela: borda dourada só na fase de ataques, estrutura-carta, laser esquerda→direita", () => {
    const screen = readFileSync("src/screens/BattleScreen.tsx", "utf8");
    // classe can-attack e selo só com attackPhase + canAttack, lado aliado
    expect(screen).toContain('side === "ally" && attackPhase && minion.canAttack ? "can-attack"');
    expect(screen).toContain("g5c-can-attack-badge");
    // estrutura como carta: nome, arte, efeito e cristais
    expect(screen).toContain("g5c-structure-effect");
    expect(screen).toContain("g5c-structure-crystals");
    expect(screen).toContain("data-structure-fx");
    // laser na raia atingida + animações distintas por herói
    expect(screen).toContain('data-testid="tower-laser"');
    expect(screen).toContain('data-testid="forge-embers"');
    expect(screen).toContain("is-hero-summon-");

    const css = readFileSync("src/styles/battle.css", "utf8");
    expect(css).toContain(".g5c-battle-shell .g5c-unit.can-attack");
    expect(css).toContain("g5c-can-attack-pulse");
    expect(css).toContain("border: 4px solid #ffe066");
    // laser fino varrendo da esquerda para a direita
    expect(css).toContain(".g5c-tower-laser-beam");
    expect(css).toContain("height: 3px");
    expect(css).toContain("transform-origin: left center");
    expect(css).toContain("g5c-tower-laser-sweep");
    // invocações diferentes: torre sobe (ciano), forja bate (laranja)
    expect(css).toContain("g5c-summon-tower");
    expect(css).toContain("g5c-summon-forge");
    expect(css).toContain("is-hero-summon-tower");
    expect(css).toContain("is-hero-summon-forge");
    // tema escuro mantido nas novas peças
    expect(css).toContain("rgba(12, 16, 28, 0.98)");
  });
});
