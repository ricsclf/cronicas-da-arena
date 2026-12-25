import { describe, expect, it } from "vitest";
import { createStartedGame as createGame, confirmBattleOpening } from "./opening-helper";
import {
  performAttack,
  playCard,
  startAttackPhase,
  useHeroPower,
} from "../../src/engine/index";
import { createAudioService, type StorageLike } from "../../src/services/audio";
import { createBattleController } from "../../src/services/battle";
import { createProgressionService } from "../../src/services/progression";

class MemoryStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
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

describe("Fase de ataque manual (desenho original)", () => {
  it("fluxo inteiro: principal sem ataque, encerrar trava cartas/poder, escolha manual respeita Provocação, passar turno ataca os não usados", () => {
    const { battle, audio } = makeBattle();
    battle.startMatch(
      { mode: "ai", faction: "elf", heroId: "sylvaris", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0 },
    );
    confirmBattleOpening(battle);
    const st = battle.getSnapshot().state!;
    const taunt = minion(802, 1, 20, { taunt: true });
    const other = minion(803, 1, 20);
    st.ai.board.push(taunt as never, other as never);
    const manual = minion(800, 4, 20);
    const unused = minion(801, 3, 20);
    st.player.board.push(manual as never, unused as never);
    const aiHp = st.ai.hp;
    const hour = st.hour;

    // Fase principal: selecionar atacante não funciona, nada ataca.
    expect(battle.getSnapshot().turnPhase).toBe("main");
    expect(battle.selectTargetMinion("ally", 800)).toBe(false);
    expect(battle.attackEnemyHero()).toBe(false);
    expect(taunt.hp).toBe(20);

    // Encerrar turno: abre a fase de ataque, turno NÃO passa.
    expect(battle.passTurn()).toBe(true);
    let snap = battle.getSnapshot();
    expect(snap.turnPhase).toBe("attacks");
    expect(snap.phase).toBe("player");
    expect(snap.state!.hour).toBe(hour);
    expect(taunt.hp).toBe(20);

    // Cartas e poder travados na fase de ataque.
    const handIdx = snap.state!.player.hand.findIndex((c) => c.cost <= snap.state!.player.elixir);
    if (handIdx >= 0) expect(battle.playHandCard(handIdx)).toBe(false);
    expect(battle.triggerHeroPower()).toBe(false);

    // Escolha manual: Provocação é alvo obrigatório; herói protegido.
    expect(battle.selectTargetMinion("ally", 800)).toBe(true);
    expect(battle.selectTargetMinion("enemy", 803)).toBe(false);
    expect(other.hp).toBe(20);
    expect(battle.selectTargetMinion("ally", 800)).toBe(true);
    expect(battle.attackEnemyHero()).toBe(false);
    expect(st.ai.hp).toBe(aiHp);
    expect(battle.selectTargetMinion("ally", 800)).toBe(true);
    expect(battle.selectTargetMinion("enemy", 802)).toBe(true);
    expect(taunt.hp).toBe(16); // dano no alvo escolhido, não aleatório
    expect(manual.canAttack).toBe(false);

    // Passar turno: o não usado ataca sozinho (Provocação), o manual não repete,
    // e só então o turno passa para a IA e volta em fase principal.
    expect(battle.passTurn()).toBe(true);
    snap = battle.getSnapshot();
    expect(taunt.hp).toBeLessThanOrEqual(13);
    expect(snap.phase).toBe("player");
    expect(snap.turnPhase).toBe("main");
    expect(snap.state!.over).toBe(false);

    battle.resetMatch();
    audio.destroy();
  });

  it("ataque duplo permite selecionar o mesmo capanga de novo na fase de ataque", () => {
    const { battle, audio } = makeBattle();
    battle.startMatch(
      { mode: "ai", faction: "werewolf", heroId: "fenris", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0 },
    );
    confirmBattleOpening(battle);
    const st = battle.getSnapshot().state!;
    const defender = minion(902, 0, 30);
    st.ai.board.push(defender as never);
    const double = minion(900, 2, 20, { doubleAttack: true });
    st.player.board.push(double as never);

    expect(battle.passTurn()).toBe(true);
    expect(battle.selectTargetMinion("ally", 900)).toBe(true);
    expect(battle.selectTargetMinion("enemy", 902)).toBe(true);
    expect(defender.hp).toBe(28);
    expect(double.canAttack).toBe(true);
    expect(battle.selectTargetMinion("ally", 900)).toBe(true);
    expect(battle.selectTargetMinion("enemy", 902)).toBe(true);
    expect(defender.hp).toBe(26);
    expect(double.canAttack).toBe(false);

    battle.resetMatch();
    audio.destroy();
  });

  it("sacrificar na fase principal impede o ataque do mesmo capanga (motivo do desenho)", () => {
    const { battle, audio } = makeBattle();
    battle.startMatch(
      { mode: "ai", faction: "vampire", heroId: "noctis", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0 },
    );
    confirmBattleOpening(battle);
    const st = battle.getSnapshot().state!;
    const defender = minion(1002, 0, 30);
    st.ai.board.push(defender as never);
    const victim = minion(1000, 5, 10, { cost: 3 });
    st.player.board.push(victim as never);
    const aiHp = st.ai.hp;

    // Sacrifício Sanguinário na fase principal: alvo é o próprio capanga.
    expect(battle.triggerHeroPower()).toBe(true);
    expect(battle.selectTargetMinion("ally", 1000)).toBe(true);
    expect(st.player.board.some((m) => m.uid === 1000)).toBe(false);
    expect(st.ai.hp).toBe(aiHp - 3);

    // Encerrar sem prontos: turno passa sozinho e o sacrificado não ataca.
    expect(battle.passTurn()).toBe(true);
    expect(defender.hp).toBe(30);

    battle.resetMatch();
    audio.destroy();
  });

  it("estrutura anã resolve uma única vez e, sem prontos, é preciso confirmar a passagem", () => {
    const { battle, audio } = makeBattle();
    battle.startMatch(
      { mode: "ai", faction: "dwarf", heroId: "thorgar", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0 },
    );
    confirmBattleOpening(battle);
    const st = battle.getSnapshot().state!;
    st.player.elixir = 10;
    expect(battle.triggerHeroPower()).toBe(true); // Torre Rúnica
    expect(st.player.structure?.durability).toBe(3);
    const defender = minion(1102, 0, 20);
    st.ai.board.push(defender as never);

    // Estrutura dispara uma única vez. Mesmo sem atacantes é preciso passar.
    expect(battle.passTurn()).toBe(true);
    expect(defender.hp).toBeLessThanOrEqual(18);
    expect(st.player.structure?.durability).toBe(2);
    expect(battle.getSnapshot().turnPhase).toBe("attacks");
    expect(battle.passTurn()).toBe(true);
    expect(battle.getSnapshot().phase).toBe("player");
    expect(battle.getSnapshot().turnPhase).toBe("main");

    battle.resetMatch();
    audio.destroy();
  });

  it("motor: performAttack/playCard/useHeroPower respeitam a fase", () => {
    const st = createGame({ playerRace: "elf", aiRace: "human", rng: () => 0 });
    const attacker = minion(1200, 3, 10);
    st.player.board.push(attacker as never);
    st.player.elixir = 10;

    // Fase principal: ataque proibido.
    expect(performAttack(st, "player", 1200, { type: "hero" })).toBe(false);

    startAttackPhase(st, "player", { rng: () => 0 });
    // Fase de ataque: carta e poder proibidos, ataque liberado.
    expect(playCard(st, "player", 0, undefined, { rng: () => 0 })).toBe(false);
    expect(useHeroPower(st, st.player, undefined, { rng: () => 0 })).toBe(false);
    const aiHp = st.ai.hp;
    expect(performAttack(st, "player", 1200, { type: "hero" })).toBe(true);
    expect(st.ai.hp).toBe(aiHp - 3);
  });
});
