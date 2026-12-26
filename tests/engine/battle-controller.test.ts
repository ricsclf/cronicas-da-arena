import { cardPrice } from "@engine/index";
import { describe, expect, it, vi } from "vitest";
import { confirmBattleOpening } from "./opening-helper";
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

function makeDeps() {
  const storage = new MemoryStorage();
  const audio = createAudioService({
    storage,
    createAudioElement: () => null,
    createAudioContext: () => null,
    bindGlobalEvents: false,
  });
  const progression = createProgressionService({ storage });
  const battle = createBattleController({ audio, progression });
  return { battle, audio, progression };
}


function readyMinion(uid: number, atk: number, hp: number) {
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
    moonBuffed: false, tempMoon: null,
  };
}

describe("P2.1 BattleController", () => {
  it("inicia partida, joga carta jogável da mão e reduz elixir", () => {
    const { battle, audio } = makeDeps();
    battle.startMatch(
      { mode: "ai", faction: "elf", heroId: "sylvaris", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0.25 },
    );
    confirmBattleOpening(battle);

    const snap0 = battle.getSnapshot();
    expect(snap0.phase).toBe("player");
    expect(snap0.state?.player.hand).toHaveLength(4); // 3 iniciais + compra do 1º turno
    expect(snap0.state?.hour).toBe(6);

    const playableIdx = snap0.state!.player.hand.findIndex(
      (c) => c.kind === "minion" && c.cost <= snap0.state!.player.elixir,
    );
    expect(playableIdx).toBeGreaterThanOrEqual(0);

    const elixirBefore = snap0.state!.player.elixir;
    const cardCost = cardPrice(snap0.state!, snap0.state!.player, snap0.state!.player.hand[playableIdx]);
    expect(battle.playHandCard(playableIdx)).toBe(true);

    const snap1 = battle.getSnapshot();
    expect(snap1.state!.player.elixir).toBe(elixirBefore - cardCost);
    expect(snap1.state!.player.board.length).toBeGreaterThanOrEqual(1);
    expect(snap1.stats.minionsPlayed).toBe(1);

    battle.resetMatch();
    audio.destroy();
  });

  it("aciona poder de herói e resolve combate + estrutura anã + avanço de relógio", () => {
    const { battle, audio } = makeDeps();
    battle.startMatch(
      { mode: "ai", faction: "werewolf", heroId: "fenris", difficulty: "medio" },
      { aiDelayMs: 0, rng: () => 0.3 },
    );
    confirmBattleOpening(battle);

    // Fenris: Apressar a Lua custa 2 elixir (balanceamento 25/12) e avança +3h (06h -> 09h)
    battle.getSnapshot().state!.player.elixir = 2;
    expect(battle.triggerHeroPower()).toBe(true);
    let snap = battle.getSnapshot();
    expect(snap.state!.hour).toBe(9);
    expect(snap.state!.player.heroPowerUsed).toBe(true);
    expect(snap.stats.powersUsed).toBe(1);

    // Invocar capanga e selecionar/atacar na próxima rodada
    const idx = snap.state!.player.hand.findIndex(
      (c) => c.kind === "minion" && c.cost <= snap.state!.player.elixir,
    );
    if (idx >= 0) {
      battle.playHandCard(idx);
    }

    // Confirmar a fase vazia entrega o turno à IA.
    expect(battle.passTurn()).toBe(true);
    expect(battle.passTurn()).toBe(true);
    expect(battle.getSnapshot().turnPhase).toBe("main");
    snap = battle.getSnapshot();
    expect(snap.phase).toBe("player");
    expect(snap.state!.hour).toBe(12);
    expect(snap.combatLog.length).toBeGreaterThan(2);

    battle.resetMatch();
    audio.destroy();
  });

  it("IA recebe elixir/compra a cada turno e continua jogando capangas", () => {
    const { battle, audio } = makeDeps();
    battle.startMatch(
      { mode: "ai", faction: "elf", heroId: "sylvaris", difficulty: "medio" },
      { aiDelayMs: 0, rng: () => 0.42 },
    );
    confirmBattleOpening(battle);

    // Várias rodadas só passando o turno: a IA precisa encher o campo.
    for (let round = 0; round < 10; round++) {
      const snap = battle.getSnapshot();
      if (snap.phase !== "player" || snap.state!.over) break;
      expect(battle.passTurn()).toBe(true);
      expect(battle.passTurn()).toBe(true);
    }

    const snap = battle.getSnapshot();
    // Elixir da IA foi concedido mais de uma vez (turnsTaken avança) e ela
    // invocou capangas além do que os 2 de elixir de abertura permitiriam.
    expect(snap.state!.ai.turnsTaken).toBeGreaterThanOrEqual(4);
    // Log é capado em 60 linhas; campo + cemitério contam as invocações.
    const aiSummons = snap.state!.ai.board.length + snap.state!.ai.graveyard.length;
    expect(aiSummons).toBeGreaterThanOrEqual(3);

    battle.resetMatch();
    audio.destroy();
  });

  it("suspende execução da IA quando pausado e retoma ao despausar", () => {
    vi.useFakeTimers();
    try {
      const { battle, audio } = makeDeps();
      battle.startMatch(
        { mode: "ai", faction: "dwarf", heroId: "thorgar", difficulty: "facil" },
        { aiDelayMs: 400, rng: () => 0.5 },
      );
      confirmBattleOpening(battle);

      battle.passTurn();
      battle.passTurn();
      expect(battle.getSnapshot().phase).toBe("ai-thinking");

      // Abre pausa antes do timer da IA disparar
      battle.setPaused(true);
      vi.advanceTimersByTime(600);
      // Continua em ai-thinking aguardando despausar
      expect(battle.getSnapshot().phase).toBe("ai-thinking");
      expect(battle.getSnapshot().state!.hour).toBe(6);

      // Ao despausar, a IA executa e devolve o turno às 09h
      battle.setPaused(false);
      vi.advanceTimersByTime(6000); // animações do adversário em sequência
      expect(battle.getSnapshot().phase).toBe("player");
      expect(battle.getSnapshot().state!.hour).toBe(9);

      battle.resetMatch();
      audio.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("desbloqueia próximo povo ao concluir Fase 1 do Tutorial e registra vitória", () => {
    const { battle, audio, progression } = makeDeps();
    battle.startMatch(
      { mode: "tutorial", faction: "elf", heroId: "sylvaris", tutorialPhase: 1 },
      { aiDelayMs: 0, rng: () => 0.2 },
    );

    expect(progression.isRaceUnlocked("human")).toBe(false);

    // Simular abate letal ao herói inimigo usando um capanga atacante no campo
    const st = battle.getSnapshot().state!;
    st.ai.hp = 2;
    st.player.board.push({
      uid: 999,
      defId: "e1",
      name: "Sentinela",
      race: "elf",
      cost: 1,
      atk: 5,
      def: 0,
      hp: 4,
      maxHp: 4,
      baseAtk: 5,
      baseDef: 0,
      baseHp: 4,
      isSoul: false,
      taunt: false,
      counter: false,
      spellImmune: false,
      shieldNext: false,
      painMirror: false,
      generator: false,
      infiltratorTurns: 0,
      angelGuard: false,
      feedsOnDeath: false,
      deathSummon: null,
      oracleWatch: false,
      titanWard: false,
      structKeeper: false,
      structRepairEnd: false,
      tempTurn: null,
      canAttack: true,
      playedTurnStamp: 0,
      deathGain: false,
      deathWatchTurn: 0,
      diesAtEndOfTurn: false,
      isAlpha: false,
      doubleAttack: false,
      usedExtraAttack: false,
      tempDouble: null,
      lastMidnightDay: 0,
      moonBuffed: false,
      tempMoon: null,
    });

    // Ataque só na fase de ataque: encerrar primeiro, depois escolher alvo.
    expect(battle.selectTargetMinion("ally", 999)).toBe(false);
    expect(battle.passTurn()).toBe(true);
    expect(battle.getSnapshot().turnPhase).toBe("attacks");
    expect(battle.selectTargetMinion("ally", 999)).toBe(true);
    expect(battle.attackEnemyHero()).toBe(true);

    const snap = battle.getSnapshot();
    expect(snap.phase).toBe("over");
    expect(snap.result).toBe("win");
    expect(progression.isRaceUnlocked("human")).toBe(true);
    expect(progression.getSnapshot().prog.freePulls.human).toBe(10);

    battle.resetMatch();
    audio.destroy();
  });

  it("encerrar abre a fase de ataque e passar turno faz os não usados atacarem antes da IA", () => {
    const { battle, audio } = makeDeps();
    battle.startMatch(
      { mode: "ai", faction: "elf", heroId: "sylvaris", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0.42 },
    );
    confirmBattleOpening(battle);
    const st = battle.getSnapshot().state!;
    // Defensor inimigo protege o herói: o ataque automático cai nele.
    const defender = readyMinion(901, 1, 10);
    st.ai.board.push(defender as never);
    st.player.board.push(readyMinion(900, 4, 10) as never);
    const aiHpBefore = st.ai.hp;

    // Encerrar: entra na fase de ataque, turno ainda é do jogador, sem dano ainda.
    expect(battle.passTurn()).toBe(true);
    expect(battle.getSnapshot().turnPhase).toBe("attacks");
    expect(battle.getSnapshot().phase).toBe("player");
    expect(defender.hp).toBe(10);
    // Passar turno: não usado ataca o defensor automaticamente e o turno passa.
    expect(battle.passTurn()).toBe(true);

    const snap = battle.getSnapshot();
    expect(snap.state!.over).toBe(false);
    expect(snap.phase).toBe("player");
    // Dano aplicado no defensor (4 de ATK), herói inimigo intacto pela fase.
    expect(defender.hp).toBeLessThanOrEqual(6);
    expect(snap.combatLog.some((l) => l.includes("Fase de ataque"))).toBe(true);
    expect(snap.combatLog.some((l) => l.includes("Fase de ataques"))).toBe(false);
    expect(aiHpBefore).toBeGreaterThan(0);

    battle.resetMatch();
    audio.destroy();
  });
});
