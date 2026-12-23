import { readFileSync } from "node:fs";
import { createStartedGame as createGame, confirmBattleOpening } from "./opening-helper";
import { describe, expect, it } from "vitest";
import { drainEvents, useHeroPower } from "@engine/index";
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
  return { battle: createBattleController({ audio, progression }), audio };
}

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

describe("Raios e efeitos de ataque (#61)", () => {
  it("poder de herói em área leva os alvos atingidos no evento ability (sem mudar a regra)", () => {
    const st = createGame({ playerRace: "elf", playerHeroId: "kaelith", aiRace: "human", rng: () => 0.5 });
    st.player.elixir = 5;
    st.ai.board = [minion(7101, 1, 20), minion(7102, 1, 20)] as never;

    expect(useHeroPower(st, st.player)).toBe(true);
    const events = drainEvents(st);
    const ability = events.find((e) => e.type === "ability");
    expect(ability?.targets).toEqual(
      expect.arrayContaining([
        { kind: "minion", uid: 7101 },
        { kind: "minion", uid: 7102 },
      ]),
    );
    // O evento ability vem ANTES do dano: no passo do VFX o alvo ainda está em campo.
    expect(events.findIndex((e) => e.type === "ability")).toBeLessThan(
      events.findIndex((e) => e.type === "dmgMinion"),
    );
    // Regra intacta: Rajada da Reserva usa o elixir gasto (5) − 2 em todos.
    expect(st.ai.board.map((m) => m.hp)).toEqual([17, 17]);
  });

  it("poder que falha não deixa evento ability órfão (sem VFX fantasma)", () => {
    const st = createGame({ playerRace: "elf", playerHeroId: "kaelith", aiRace: "human", rng: () => 0.5 });
    st.player.elixir = 0;
    st.ai.board = [minion(7151, 1, 20)] as never;
    expect(useHeroPower(st, st.player)).toBe(false);
    expect(drainEvents(st).some((e) => e.type === "ability")).toBe(false);
  });

  it("poder de herói com alvo escolhido também traz o alvo no evento", () => {
    const st = createGame({ playerRace: "vampire", playerHeroId: "dracula", aiRace: "human", rng: () => 0.5 });
    st.player.elixir = 9;
    st.ai.board = [minion(7201, 1, 20, { cost: 4 })] as never;

    expect(useHeroPower(st, st.player, 7201)).toBe(true);
    const ability = drainEvents(st).find((e) => e.type === "ability");
    expect(ability?.targets).toContainEqual({ kind: "minion", uid: 7201 });
    expect(ability?.targets?.some((t) => t.kind === "hero")).toBe(false);
    expect(st.ai.board).toHaveLength(0);
  });

  it("ataque de capanga→capanga gera raio de ataque e de contra-ataque com origem/alvo", () => {
    const { battle, audio } = makeBattle();
    battle.startMatch(
      { mode: "ai", faction: "elf", heroId: "sylvaris", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0 },
    );
    confirmBattleOpening(battle);
    const st = battle.getSnapshot().state!;
    st.player.board.push(minion(7300, 4, 20) as never);
    st.ai.board.push(minion(7301, 3, 20, { canAttack: false }) as never);

    expect(battle.passTurn()).toBe(true); // abre a fase de ataque
    expect(battle.selectTargetMinion("ally", 7300)).toBe(true);
    expect(battle.selectTargetMinion("enemy", 7301)).toBe(true);

    const snap = battle.getSnapshot();
    expect(snap.attackFx).toContainEqual(
      expect.objectContaining({
        kind: "attack",
        variant: "nature",
        source: { kind: "minion", uid: 7300 },
        target: { kind: "minion", uid: 7301 },
      }),
    );
    expect(snap.attackFx).toContainEqual(
      expect.objectContaining({
        kind: "counter",
        variant: "nature",
        source: { kind: "minion", uid: 7301 },
        target: { kind: "minion", uid: 7300 },
      }),
    );
    // A animação antiga do atacante continua existindo no mesmo passo.
    expect(snap.unitAnimations.some((a) => a.uid === 7300 && a.kind === "attack")).toBe(true);
    expect(st.ai.board[0].hp).toBe(16);

    battle.resetMatch();
    expect(battle.getSnapshot().attackFx).toEqual([]);
    audio.destroy();
  });

  it("ataque de capanga ao herói liga a origem ao herói adversário", () => {
    const { battle, audio } = makeBattle();
    battle.startMatch(
      { mode: "ai", faction: "elf", heroId: "sylvaris", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0 },
    );
    confirmBattleOpening(battle);
    const st = battle.getSnapshot().state!;
    st.player.board.push(minion(7400, 5, 20) as never);
    st.ai.board = [];
    const hpBefore = st.ai.hp;

    expect(battle.passTurn()).toBe(true);
    expect(battle.selectTargetMinion("ally", 7400)).toBe(true);
    expect(battle.attackEnemyHero()).toBe(true);
    const snap = battle.getSnapshot();
    expect(snap.attackFx).toContainEqual(
      expect.objectContaining({
        kind: "attack",
        source: { kind: "minion", uid: 7400 },
        target: { kind: "hero", side: "enemy" },
      }),
    );
    expect(snap.state!.ai.hp).toBe(hpBefore - 5);
    battle.resetMatch();
    audio.destroy();
  });

  it("poder de herói gera raios partindo do avatar do herói até cada alvo", () => {
    const { battle, audio } = makeBattle();
    battle.startMatch(
      { mode: "ai", faction: "elf", heroId: "kaelith", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0 },
    );
    confirmBattleOpening(battle);
    const st = battle.getSnapshot().state!;
    st.player.elixir = 5;
    st.ai.board = [minion(7501, 1, 20, { canAttack: false }), minion(7502, 1, 20, { canAttack: false })] as never;

    expect(battle.triggerHeroPower()).toBe(true);
    const powers = battle.getSnapshot().attackFx.filter((fx) => fx.kind === "power");
    expect(powers).toHaveLength(2);
    for (const fx of powers) expect(fx.source).toEqual({ kind: "hero", side: "ally" });
    expect(powers.every((fx) => fx.variant === "beam")).toBe(true); // Rajada da Reserva: estilo rajada
    expect(powers.map((fx) => (fx.target.kind === "minion" ? fx.target.uid : -1)).sort()).toEqual([7501, 7502]);
    expect(st.ai.board.map((m) => m.hp)).toEqual([17, 17]);
    battle.resetMatch();
    audio.destroy();
  });

  it("ataque inimigo também gera raio e mantém a animação do capanga inimigo", () => {
    const { battle, audio } = makeBattle();
    battle.startMatch(
      { mode: "ai", faction: "elf", heroId: "sylvaris", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0 },
    );
    confirmBattleOpening(battle);
    const st = battle.getSnapshot().state!;
    st.player.board = [];
    st.ai.board = [minion(7700, 4, 20, { canAttack: true }) as never];
    st.ai.hand = [];
    st.ai.deck = st.ai.deck.slice(0, 15);
    st.player.deck = st.player.deck.slice(0, 15);

    expect(battle.passTurn()).toBe(true); // sem atacantes pronto(s) do jogador: passa para a IA
    const snap = battle.getSnapshot();
    expect(snap.attackFx).toContainEqual(
      expect.objectContaining({
        kind: "attack",
        source: { kind: "minion", uid: 7700 },
        target: { kind: "hero", side: "ally" },
      }),
    );
    expect(snap.unitAnimations.some((a) => a.uid === 7700 && a.side === "enemy" && a.kind === "attack")).toBe(true);
    expect(snap.state!.player.hp).toBeLessThan(30);
    battle.resetMatch();
    audio.destroy();
  });

  it("variantes mudam com o povo atacante e com o tipo do poder", () => {
    // Ataque de capanga humano → estilo sagrado/dourado.
    const human = makeBattle();
    human.battle.startMatch(
      { mode: "ai", faction: "human", heroId: "aldric", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0 },
    );
    confirmBattleOpening(human.battle);
    const hs = human.battle.getSnapshot().state!;
    hs.player.board.push(minion(7800, 4, 20, { race: "human", defId: "h1" }) as never);
    hs.ai.board.push(minion(7801, 1, 20, { canAttack: false }) as never);
    human.battle.passTurn();
    human.battle.selectTargetMinion("ally", 7800);
    human.battle.selectTargetMinion("enemy", 7801);
    expect(human.battle.getSnapshot().attackFx[0]?.variant).toBe("holy");
    human.battle.resetMatch();
    human.audio.destroy();

    // Dominação (Vesperion, Eterianos): eletricidade violeta, diferente da Rajada da Reserva.
    const vamp = makeBattle();
    vamp.battle.startMatch(
      { mode: "ai", faction: "vampire", heroId: "dracula", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0 },
    );
    confirmBattleOpening(vamp.battle);
    const vs = vamp.battle.getSnapshot().state!;
    vs.player.elixir = 9;
    vs.ai.board = [minion(7900, 1, 20, { canAttack: false }) as never];
    expect(vamp.battle.triggerHeroPower()).toBe(true);
    expect(vamp.battle.selectTargetMinion("enemy", 7900)).toBe(true);
    const powers = vamp.battle.getSnapshot().attackFx.filter((fx) => fx.kind === "power");
    expect(powers.length).toBeGreaterThan(0);
    expect(powers.every((fx) => fx.variant === "lightning")).toBe(true);
    vamp.battle.resetMatch();
    vamp.audio.destroy();
  });

  it("a camada de raios fica acima da arena e respeita movimento reduzido", () => {
    const css = readFileSync("src/styles/battle.css", "utf8");
    expect(css).toContain(".g5c-attack-fx-layer");
    expect(css).toContain("@keyframes g5c-attack-beam");
    expect(css).toContain(".g5c-attack-fx--beam");
    expect(css).toContain(".g5c-attack-fx--lightning");
    expect(css).toContain("@keyframes g5c-attack-flicker");
    expect(css).toMatch(/\.g5c-attack-fx-layer \{[^}]*z-index: 38/);
    // Em movimento reduzido encurta, mas não apaga o raio (é informação de quem atacou).
    expect(css).toMatch(/prefers-reduced-motion[\s\S]*\.g5c-attack-fx-beam[\s\S]*animation-duration: 0\.42s/);
  });
});
