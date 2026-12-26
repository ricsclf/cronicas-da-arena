import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createGame,
  endTurn,
  playCard,
  resolveAttackPhase,
  runAiTurn,
  startAttackPhase,
  startTurn,
  useHeroPower,
} from "@engine/index";
import { CARDS_BY_ID } from "../../src/factions/index";
import type { PvpWireState } from "../../src/multiplayer/pvp";
import { createAudioService, type StorageLike } from "../../src/services/audio";
import { createBattleController } from "../../src/services/battle";
import { createProgressionService } from "../../src/services/progression";
import { tutorialCoachStep } from "../../src/services/tutorialCoach";

// Pacote agrupado (Ricardo, 2026-12-22): cartas da planilha (Sinal 5,
// Sentinela 3, custo 1–2/elfos 2–3), PvP vendo cada movimento do
// oponente um por um e tutoriais revistos.

describe("cartas da planilha (2026-12-22)", () => {
  it("custo/ATK/DEF/VIDA conferem com a planilha", () => {
    const v = (id: string) => {
      const c = CARDS_BY_ID[id];
      return [c.cost, c.atk, c.def, c.hp];
    };
    expect(CARDS_BY_ID.ws3.cost).toBe(5); // Sinal dos Tambores 3 → 5
    expect(v("d2")).toEqual([2, 3, 2, 2]); // Sentinela da Mina (balanceado 25/12)
    expect(v("h1")).toEqual([1, 2, 2, 1]); // Recruta da Milícia
    expect(v("h13")).toEqual([2, 2, 3, 2]); // Batedor de Fronteira (balanceado 25/12)
    expect(v("e1")).toEqual([1, 2, 2, 1]); // Batedor da Floresta
    expect(v("e13")).toEqual([2, 2, 2, 3]); // Broto Espinhoso (balanceado 25/12)
    expect(v("e2")).toEqual([2, 4, 0, 4]); // Sentinela Élfica
    expect(v("w1")).toEqual([1, 2, 2, 1]); // Jovem da Estacada
    expect(v("w13")).toEqual([2, 3, 1, 2]); // Aprendiz do Clã
    expect(v("w2")).toEqual([2, 4, 2, 2]); // Vigia da Estacada
    expect(v("v1")).toEqual([1, 2, 2, 1]); // Iniciado do Véu
    expect(v("d1")).toEqual([1, 2, 2, 1]); // Aprendiz de Forja
    // Efeitos mantidos.
    expect(CARDS_BY_ID.d2.structDefGain).toBe(true);
    expect(CARDS_BY_ID.d1.bc).toBeUndefined();
    expect(CARDS_BY_ID.h13.bc).toBeTruthy();
  });
});

class MemoryStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function makeClient() {
  const storage = new MemoryStorage();
  const audio = createAudioService({
    storage,
    createAudioElement: () => null,
    createAudioContext: () => null,
    bindGlobalEvents: false,
  });
  const progression = createProgressionService({ storage });
  progression.redeemVeteranPack();
  return createBattleController({ audio, progression });
}

function minion(uid: number, atk: number, hp: number) {
  return {
    uid, defId: "e1", name: `Capanga ${uid}`, race: "elf" as const, cost: 2,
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

/** Host (elfo, instantâneo) + guest (humano, animando) ligados por wires. */
function makePair() {
  const host = makeClient();
  const guest = makeClient();
  const wires: PvpWireState[] = [];
  host.startMatch(
    { mode: "pvp", faction: "elf", heroId: "sylvaris", roomCode: "AB23" },
    {
      pvpRole: "host", aiDelayMs: 0, opponentRace: "human", opponentHeroId: "aldric",
      rng: () => 0.2, onPublishPvpState: (w) => wires.push(w),
    },
  );
  guest.startMatch(
    { mode: "pvp", faction: "human", heroId: "aldric", roomCode: "AB23" },
    {
      pvpRole: "guest", aiDelayMs: 520, initialWireState: wires[0],
      rng: () => 0.4, onPublishPvpState: (w) => wires.push(w),
    },
  );
  // Abertura nova: heróis simultâneos, depois mulligan (mantendo a mão).
  expect(guest.getSnapshot().phase).toBe("heroSelect");
  expect(guest.confirmHeroChoice("aldric")).toBe(true);
  expect(host.confirmHeroChoice("sylvaris")).toBe(true);
  expect(guest.adoptRemoteSnapshot(wires[wires.length - 1])).toBe(true);
  expect(host.adoptRemoteSnapshot(wires[wires.length - 1])).toBe(true);
  expect(guest.getSnapshot().phase).toBe("mulligan");
  expect(guest.confirmMulligan([])).toBe(true); // seleção guardada
  expect(host.confirmMulligan([])).toBe(true); // host publica primeiro
  expect(guest.adoptRemoteSnapshot(wires[wires.length - 1])).toBe(true);
  expect(host.adoptRemoteSnapshot(wires[wires.length - 1])).toBe(true);
  expect(host.getSnapshot().phase).toBe("player");
  expect(guest.getSnapshot().phase).toBe("remote-waiting");
  return { host, guest, wires, lastWire: () => wires[wires.length - 1] };
}

describe("PvP: ver cada movimento do oponente (2026-12-22)", () => {
  afterEach(() => vi.useRealTimers());

  it("carta jogada é revelada ANTES de entrar em campo; depois o efeito aparece", () => {
    vi.useFakeTimers();
    const { host, guest, lastWire } = makePair();
    const hs = host.getSnapshot().state!;
    hs.player.elixir = 9;
    hs.player.hand = [{ ...CARDS_BY_ID.e15 }]; // Espião da Floresta
    expect(host.playHandCard(0)).toBe(true);
    const wire = lastWire();
    expect(wire.actionSteps?.length).toBeGreaterThan(0);
    expect(wire.actionActorRole).toBe("host");

    expect(guest.adoptRemoteSnapshot(wire)).toBe(true);
    const during = guest.getSnapshot();
    // Revelação sobre o estado anterior: carta mostrada, campo ainda sem ela.
    expect(during.animating).toBe(true);
    expect(during.opponentReveal?.card.id).toBe("e15");
    expect(during.state!.ai.board).toHaveLength(0);

    vi.advanceTimersByTime(1200); // passa a revelação: capanga entra
    expect(guest.getSnapshot().state!.ai.board.map((m) => m.defId)).toContain("e15");

    vi.runAllTimers();
    const done = guest.getSnapshot();
    expect(done.animating).toBe(false);
    expect(done.opponentReveal).toBeNull();
    expect(done.state!.ai.board.map((m) => m.defId)).toContain("e15");
    host.resetMatch(); guest.resetMatch();
  });

  it("feitiço e poder de herói do oponente aparecem passo a passo", () => {
    vi.useFakeTimers();
    const { host, guest, lastWire } = makePair();
    const hs = host.getSnapshot().state!;
    hs.player.elixir = 9;
    hs.player.board = [minion(501, 3, 5)] as never;
    hs.player.hand = [{ ...CARDS_BY_ID.es6 }]; // Cântico de Guerra +3 ATK
    expect(host.playHandCard(0)).toBe(true);
    expect(guest.adoptRemoteSnapshot(lastWire())).toBe(true);
    expect(guest.getSnapshot().opponentReveal?.card.id).toBe("es6");
    vi.runAllTimers();
    // Buff aplicado no campo exibido ao fim da reprodução.
    expect(guest.getSnapshot().state!.ai.board[0].atk).toBe(6);

    // Poder de herói (Sylvaris compra 2): selo do poder na reprodução.
    expect(host.triggerHeroPower()).toBe(true);
    const powerWire = lastWire();
    expect(powerWire.actionSteps?.some((s) => s.ev.type === "ability")).toBe(true);
    expect(guest.adoptRemoteSnapshot(powerWire)).toBe(true);
    vi.advanceTimersByTime(50);
    expect(
      guest.getSnapshot().floatingFx.some((f) => f.text.includes("Visão da Floresta")),
    ).toBe(true);
    vi.runAllTimers();
    host.resetMatch(); guest.resetMatch();
  });

  it("ataque manual: atacante avança e a Vida cai no passo do dano", () => {
    vi.useFakeTimers();
    const { host, guest, lastWire } = makePair();
    const hs = host.getSnapshot().state!;
    hs.player.board = [minion(601, 4, 6)] as never;
    expect(host.passTurn()).toBe(true); // abre fase de ataques
    vi.runAllTimers();
    expect(guest.adoptRemoteSnapshot(lastWire())).toBe(true);
    vi.runAllTimers();

    const hpBefore = guest.getSnapshot().state!.player.hp;
    expect(host.selectTargetMinion("ally", 601)).toBe(true);
    expect(host.attackEnemyHero()).toBe(true);
    const wire = lastWire();
    expect(wire.lastAction?.detail).toBe("hero:601"); // atacante, não alvo
    expect(guest.adoptRemoteSnapshot(wire)).toBe(true);
    // Passo do ataque: atacante animado, Vida ainda não caiu.
    expect(
      guest.getSnapshot().unitAnimations.some((a) => a.uid === 601 && a.side === "enemy"),
    ).toBe(true);
    expect(guest.getSnapshot().state!.player.hp).toBe(hpBefore);
    vi.runAllTimers();
    expect(guest.getSnapshot().state!.player.hp).toBe(hpBefore - 4);
    host.resetMatch(); guest.resetMatch();
  });

  it("ataques automáticos ao passar o turno: um por um, na ordem", () => {
    vi.useFakeTimers();
    const { host, guest, lastWire } = makePair();
    const hs = host.getSnapshot().state!;
    hs.player.board = [minion(701, 3, 6), minion(702, 5, 6)] as never;
    expect(host.passTurn()).toBe(true); // fase de ataques
    vi.runAllTimers();
    expect(guest.adoptRemoteSnapshot(lastWire())).toBe(true);
    vi.runAllTimers();

    const hpBefore = guest.getSnapshot().state!.player.hp;
    expect(host.passTurn()).toBe(true); // conclui: os dois atacam sozinhos
    const wire = lastWire();
    const attackSteps = (wire.actionSteps ?? []).filter((s) => s.ev.type === "attack");
    expect(attackSteps).toHaveLength(2);
    expect(guest.adoptRemoteSnapshot(wire)).toBe(true);
    // Primeiro atacante animado; segundo ainda não, Vida ainda cheia.
    const anims = guest.getSnapshot().unitAnimations;
    expect(anims.some((a) => a.uid === 701)).toBe(true);
    expect(anims.some((a) => a.uid === 702)).toBe(false);
    expect(guest.getSnapshot().state!.player.hp).toBe(hpBefore);
    vi.advanceTimersByTime(1000); // primeiro dano cai
    expect(guest.getSnapshot().state!.player.hp).toBeLessThan(hpBefore);
    vi.runAllTimers();
    expect(guest.getSnapshot().state!.player.hp).toBe(hpBefore - 8);
    // Turno passou: guest começa o dele depois de ver tudo.
    expect(guest.getSnapshot().phase).toBe("player");
    host.resetMatch(); guest.resetMatch();
  });
});

describe("PvP: alvo pendente e fila (2026-12-22)", () => {
  afterEach(() => vi.useRealTimers());

  it("grito com alvo: passos acumulam da jogada até a escolha do alvo", () => {
    vi.useFakeTimers();
    const { host, guest, wires, lastWire } = makePair();
    const hs = host.getSnapshot().state!;
    hs.player.elixir = 9;
    hs.ai.board = [minion(801, 2, 10)] as never;
    hs.player.hand = [{ ...CARDS_BY_ID.e16 }]; // Caçador: grito 4 de dano à escolha
    const wiresBefore = wires.length;
    expect(host.playHandCard(0)).toBe(true);
    expect(wires.length).toBe(wiresBefore); // ainda escolhendo o alvo: não publica
    expect(host.selectTargetMinion("enemy", 801)).toBe(true);
    const wire = lastWire();
    const types = (wire.actionSteps ?? []).map((s) => s.ev.type);
    expect(types).toContain("summon");
    expect(types).toContain("dmgMinion");
    expect(guest.adoptRemoteSnapshot(wire)).toBe(true);
    expect(guest.getSnapshot().opponentReveal?.card.id).toBe("e16");
    vi.runAllTimers();
    expect(guest.getSnapshot().state!.player.board[0].hp).toBe(6);
    host.resetMatch(); guest.resetMatch();
  });

  it("snapshot que chega durante a animação entra na fila e reproduz depois", () => {
    vi.useFakeTimers();
    const { host, guest, lastWire } = makePair();
    const hs = host.getSnapshot().state!;
    hs.player.elixir = 9;
    hs.player.hand = [{ ...CARDS_BY_ID.e15 }];
    expect(host.playHandCard(0)).toBe(true);
    const playWire = lastWire();
    expect(host.triggerHeroPower()).toBe(true);
    const powerWire = lastWire();
    expect(guest.adoptRemoteSnapshot(playWire)).toBe(true);
    expect(guest.getSnapshot().animating).toBe(true);
    // Segundo movimento chega no meio da primeira animação: fila, sem pular.
    expect(guest.adoptRemoteSnapshot(powerWire)).toBe(true);
    vi.runAllTimers();
    const done = guest.getSnapshot();
    expect(done.animating).toBe(false);
    expect(done.state!.ai.board.map((m) => m.defId)).toContain("e15");
    expect(done.state!.ai.heroPowerUsed).toBe(true);
    host.resetMatch(); guest.resetMatch();
  });
});

function coachFor(st: ReturnType<typeof createGame>, phase: 1 | 2 | 3 | 4 | 5, attackPhase = false) {
  return tutorialCoachStep({
    phase, aiThinking: false, attackPhase,
    boardEmpty: st.player.board.length === 0, hour: st.hour,
    playerTurns: st.player.turnsTaken, playerBoard: st.player.board.length,
    enemyBoard: st.ai.board.length, handIds: st.player.hand.map((c) => c.id),
    playerBoardIds: st.player.board.map((m) => m.defId), elixir: st.player.elixir,
    heroPowerUsed: st.player.heroPowerUsed,
    hasStructure: Boolean(st.player.structure),
    structureName: st.player.structure?.name,
    structureDurability: st.player.structure?.durability,
    structureMaxDurability: st.player.structure?.maxDurability,
  });
}

function playId(st: ReturnType<typeof createGame>, id: string) {
  const i = st.player.hand.findIndex((c) => c.id === id);
  expect(i, `carta ${id} na mão`).toBeGreaterThanOrEqual(0);
  expect(playCard(st, "player", i), `jogar ${id}`).toBe(true);
}

function endPlayerTurn(st: ReturnType<typeof createGame>) {
  startAttackPhase(st, "player");
  resolveAttackPhase(st, "player");
  endTurn(st, "player");
  startTurn(st, "ai");
  runAiTurn(st);
}

describe("tutoriais revistos (2026-12-22)", () => {
  it("elfo: circula o passar turno; humano/eteriano/orc/anão circulam a habilidade", () => {
    expect(tutorialCoachStep({ phase: 1, aiThinking: false, attackPhase: false, boardEmpty: false, hour: 6, playerTurns: 1, playerBoard: 1, handIds: [] }).highlightTarget).toBe("endTurn");
    const hero = (phase: 1 | 2 | 3 | 4 | 5, extra: object) =>
      tutorialCoachStep({ phase, aiThinking: false, attackPhase: false, boardEmpty: false, hour: 12, playerTurns: 3, playerBoard: 2, enemyBoard: 1, handIds: [], elixir: 5, heroPowerUsed: false, ...extra });
    expect(hero(1, {}).highlightTarget).toBe("heroPower");
    expect(hero(2, {}).highlightTarget).toBe("heroPower");
    expect(hero(3, {}).highlightTarget).toBe("heroPower");
    expect(hero(4, { hour: 21, playerTurns: 2, playerBoard: 1, elixir: 2 }).highlightTarget).toBe("heroPower");
    expect(hero(5, {}).highlightTarget).toBe("heroPower");
    // Eteriano circula o horário ao falar dele.
    expect(tutorialCoachStep({ phase: 3, aiThinking: false, attackPhase: false, boardEmpty: true, hour: 12, playerTurns: 1, playerBoard: 0, handIds: ["v1"] }).highlightTarget).toBe("clock");
  });

  it("humano: 3 de elixir, grito na 2ª rodada, habilidade na 3ª", () => {
    const st = createGame({ playerRace: "human", tutorialPhase: 2 });
    expect(st.player.elixir).toBe(3);
    playId(st, "h1"); // custo 1 (custo original mantido, correção 2026-12-22)
    endPlayerTurn(st);
    expect(st.player.turnsTaken).toBe(2);
    expect(coachFor(st, 2).highlightCardId).toBe("h5");
    playId(st, "h5"); // grito: +5 DEF de dia no Recruta
    expect(st.player.board.find((m) => m.defId === "h1")!.def).toBe(2 + 5);
    endPlayerTurn(st);
    expect(coachFor(st, 2).highlightTarget).toBe("heroPower");
    expect(coachFor(st, 2).message).toContain("Eco de Guerra");
    expect(useHeroPower(st, st.player)).toBe(true); // reativa o grito
    expect(st.player.board.find((m) => m.defId === "h1")!.def).toBe(2 + 5 - 2 + 5); // grito, contra-ataque do elfo, Eco reativa
  });

  it("eteriano: relógio circulado, cura e sacrifício do Noctis pagáveis", () => {
    const st = createGame({ playerRace: "vampire", tutorialPhase: 3 });
    expect(st.hour).toBe(12);
    expect(coachFor(st, 3).highlightTarget).toBe("clock");
    playId(st, "v1"); // custo 1, elixir 1
    expect(coachFor(st, 3).highlightTarget).toBe("clock");
    endPlayerTurn(st);
    expect(st.player.turnsTaken).toBe(2);
    expect(coachFor(st, 3).highlightTarget).toBe("clock");
    endPlayerTurn(st);
    expect(st.player.turnsTaken).toBe(3);
    expect(st.player.elixir).toBeGreaterThanOrEqual(3);
    expect(coachFor(st, 3).highlightCardId).toBe("v3");
    playId(st, "v3");
    expect(coachFor(st, 3).highlightTarget).toBe("heroPower");
    expect(coachFor(st, 3).message).toContain("Sacrifício Sanguinário");
    const v1 = st.player.board.find((m) => m.defId === "v1")!;
    const enemyHp = st.ai.hp;
    expect(useHeroPower(st, st.player, v1.uid)).toBe(true);
    expect(st.ai.hp).toBe(enemyHp - 1); // custo do sacrificado em dano
  });

  it("orc: 18h capanga de 1, 21h poder traz a meia-noite e ataca com buff (sem pular a janela)", () => {
    const st = createGame({ playerRace: "werewolf", tutorialPhase: 4 });
    expect(st.hour).toBe(18);
    expect(st.player.elixir).toBe(1);
    expect(st.player.hand.map((c) => c.id)).not.toContain("ws4"); // sem feitiço +6h
    expect(coachFor(st, 4).highlightCardId).toBe("w1");
    playId(st, "w1"); // custo 1 com 1 de elixir: cabe
    expect(coachFor(st, 4).highlightTarget).toBe("endTurn");
    endPlayerTurn(st);
    expect(st.hour).toBe(21);
    expect(st.player.turnsTaken).toBe(2);
    expect(st.player.elixir).toBe(2);
    expect(coachFor(st, 4).highlightTarget).toBe("heroPower");
    expect(coachFor(st, 4).message).toContain("Apressar a Lua");
    expect(useHeroPower(st, st.player)).toBe(true); // +3h: 21h → 00h
    expect(st.hour).toBe(0);
    const first = st.player.board.find((m) => m.defId === "w1")!;
    expect([first.atk, first.def, first.hp]).toEqual([5, 5, 4]); // 2/2/1 +3/+3/+3
    expect(st.player.elixir).toBe(1);
    expect(coachFor(st, 4).highlightCardId).toBe("w1");
    playId(st, "w1"); // já entra fortalecido à meia-noite
    const second = st.player.board.filter((m) => m.defId === "w1")[1];
    expect(second.atk).toBe(5);
    const enemyHp = st.ai.hp;
    endPlayerTurn(st); // primeiro Orc ataca com o buff
    expect(st.ai.hp).toBeLessThan(enemyHp);
    expect(st.hour).toBe(3); // continua na janela 00h–06h
    expect(coachFor(st, 4).highlightTarget).toBe("clock");
    expect(st.player.elixir).toBeGreaterThanOrEqual(2);
    playId(st, "w2"); // Vigia custo 2, entra com buff
    expect(st.player.board.find((m) => m.defId === "w2")!.atk).toBe(7);
  });
});
