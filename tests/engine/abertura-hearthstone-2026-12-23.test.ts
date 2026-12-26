// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import {
  COIN_CARD_ID,
  aiShouldUseCoin,
  applyHeroChoice,
  applyMulligan,
  chooseAiMulliganIndices,
  createCoinCard,
  createGame,
  createMinionFromCard,
  defaultDeckIds,
  drawOpeningCard,
  endTurn,
  isCoinCard,
  playCard,
  runAiTurn,
  startAttackPhase,
  startTurn,
  useHeroPower,
} from "../../src/engine/index";
import type { GameState } from "../../src/engine/index";
import type { CardDef, FactionId } from "../../src/factions/types";
import { CARDS_BY_ID } from "../../src/factions/index";
import { editorialService } from "../../src/editorial/service";
import {
  adoptPvpSnapshot,
  buildPvpSnapshot,
  type PvpWireState,
} from "../../src/multiplayer/pvp";
import { normalizePublicView } from "../../src/multiplayer/authoritativeClient";
import {
  applyMatchIntent,
  createAuthoritativeMatch,
  createDefaultServerEconomy,
  joinAuthoritativeMatch,
  redeemVeteranPackOnEconomy,
} from "../../src/server/authoritativeEngine";
import { projectPlayerHand, projectPublicView } from "../../src/server/projection";
import { createAudioService, type StorageLike } from "../../src/services/audio";
import { battleController, createBattleController } from "../../src/services/battle";
import { createProgressionService } from "../../src/services/progression";
import { BattleScreen } from "../../src/screens/BattleScreen";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
HTMLCanvasElement.prototype.getContext = (() => null) as never;
HTMLMediaElement.prototype.play = (() => Promise.resolve()) as never;
HTMLMediaElement.prototype.pause = (() => undefined) as never;
HTMLMediaElement.prototype.load = (() => undefined) as never;

function seededRng(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

function clone(id: string, patch: Partial<CardDef> = {}): CardDef {
  return { ...CARDS_BY_ID[id], ...patch };
}

function markerCards(prefix: string, count: number): CardDef[] {
  return Array.from({ length: count }, (_, index) =>
    clone("h1", { name: `${prefix}-${index}` }),
  );
}

function confirmHeroes(state: GameState): void {
  if (!state.ai.heroChoiceDone) {
    expect(applyHeroChoice(state, "ai", state.ai.heroId, seededRng(10))).toBe(true);
  }
  if (!state.player.heroChoiceDone) {
    expect(applyHeroChoice(state, "player", state.player.heroId, seededRng(11))).toBe(true);
  }
  expect(state.openingPhase).toBe("mulligan");
}

function makePvpOpening(): GameState {
  const state = createGame({
    playerRace: "human",
    playerHeroId: "aldric",
    playerDeckIds: defaultDeckIds("human"),
    aiRace: "dwarf",
    aiHeroId: "thorgar",
    aiDeckIds: defaultDeckIds("dwarf"),
    pvp: true,
    rng: seededRng(20261223),
  });
  confirmHeroes(state);
  return state;
}

function confirmBoth(state: GameState): void {
  expect(applyMulligan(state, "player", [], seededRng(11))).toBe(true);
  expect(applyMulligan(state, "ai", [], seededRng(12))).toBe(true);
  expect(state.openingPhase).toBe("playing");
}

class MemoryStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function makeBattleClient() {
  const storage = new MemoryStorage();
  const audio = createAudioService({
    storage,
    createAudioElement: () => null,
    createAudioContext: () => null,
    bindGlobalEvents: false,
  });
  const progression = createProgressionService({ storage });
  progression.redeemVeteranPack();
  return { battle: createBattleController({ audio, progression }), audio };
}

describe("Abertura estilo Hearthstone + custos corrigidos (Ricardo, 2026-12-23)", () => {
  it("P1 recebe 3 e joga com 4; P2 recebe 4 + Moeda e joga com 5 + Moeda", () => {
    const state = createGame({
      playerRace: "human",
      playerHeroId: "aldric",
      playerDeckIds: defaultDeckIds("human"),
      aiRace: "dwarf",
      aiHeroId: "thorgar",
      aiDeckIds: defaultDeckIds("dwarf"),
      rng: seededRng(42),
    });

    expect(state.openingPhase).toBe("heroSelect");
    expect(state.player.hand).toHaveLength(0);
    expect(state.ai.hand).toHaveLength(0);
    confirmHeroes(state);
    expect(state.player.hand).toHaveLength(3);
    expect(state.player.deck).toHaveLength(9);
    expect(state.player.cardsRescued).toBe(3);
    expect(state.player.mulliganDone).toBe(false);
    expect(state.player.elixir).toBe(0);

    // Contra a IA, ela já confirmou o mulligan determinístico na criação.
    expect(state.ai.hand).toHaveLength(5);
    expect(state.ai.hand.filter((card) => !isCoinCard(card))).toHaveLength(4);
    expect(state.ai.hand.filter(isCoinCard)).toHaveLength(1);
    expect(state.ai.deck).toHaveLength(8);
    expect(state.ai.cardsRescued).toBe(4);
    expect(state.ai.mulliganDone).toBe(true);
    expect(state.ai.elixir).toBe(0);

    expect(applyMulligan(state, "player", [], seededRng(43))).toBe(true);
    expect(state.openingPhase).toBe("playing");
    expect(state.activeSide).toBe("player");
    expect(state.player.hand).toHaveLength(4);
    expect(state.player.cardsRescued).toBe(4);
    expect(state.player.elixir).toBe(1);
    expect(state.ai.hand).toHaveLength(5);
    expect(state.ai.cardsRescued).toBe(4);
    expect(state.ai.elixir).toBe(1);

    startTurn(state, "ai", { rng: seededRng(44) });
    expect(state.ai.hand).toHaveLength(6); // 5 do deck + Moeda
    expect(state.ai.hand.filter((card) => !isCoinCard(card))).toHaveLength(5);
    expect(state.ai.cardsRescued).toBe(5);
    expect(state.ai.elixir).toBe(1); // sem bônus automático do P2
  });

  it("cartas iniciais são aleatórias do deck inteiro, sem filtro de custo ≤3", () => {
    const state = makePvpOpening();
    const cheap = clone("h1", { name: "barata" });
    const expensive = clone("h6", { name: "cara", cost: 9 });
    state.player.hand = [];
    state.player.deck = [cheap, expensive];
    state.player.cardsRescued = 0;

    const drawn = drawOpeningCard(state, state.player, () => 0.99);
    expect(drawn).toBe(expensive);
    expect(state.player.hand).toEqual([expensive]);
    expect(state.player.cardsRescued).toBe(1);
  });

  it("mulligan zero/algumas/todas não recompra a mesma cópia física nem conta substituta", () => {
    const zero = makePvpOpening();
    const zeroHand = markerCards("zero-mao", 3);
    zero.player.hand = zeroHand;
    zero.player.deck = markerCards("zero-deck", 9);
    zero.player.cardsRescued = 3;
    expect(applyMulligan(zero, "player", [], () => 0)).toBe(true);
    expect(zero.player.hand).toEqual(zeroHand);
    expect(zero.player.cardsRescued).toBe(3);
    expect(applyMulligan(zero, "player", [0], () => 0)).toBe(false);

    const some = makePvpOpening();
    const someHand = markerCards("algumas-mao", 3);
    const someDeck = markerCards("algumas-deck", 9);
    some.player.hand = someHand;
    some.player.deck = someDeck;
    some.player.cardsRescued = 3;
    expect(applyMulligan(some, "player", [0, 2], () => 0)).toBe(true);
    expect(some.player.hand[0]).toBe(someHand[1]);
    expect(some.player.hand).not.toContain(someHand[0]);
    expect(some.player.hand).not.toContain(someHand[2]);
    expect(some.player.deck).toContain(someHand[0]);
    expect(some.player.deck).toContain(someHand[2]);
    expect(some.player.hand).toHaveLength(3);
    expect(some.player.deck).toHaveLength(9);
    expect(some.player.cardsRescued).toBe(3);

    const all = makePvpOpening();
    const allHand = markerCards("todas-mao", 4);
    const coin = createCoinCard("dwarf");
    all.ai.hand = [...allHand, coin];
    all.ai.deck = markerCards("todas-deck", 8);
    all.ai.cardsRescued = 4;
    // Inclui o índice da Moeda de propósito: ela fica fora da troca.
    expect(applyMulligan(all, "ai", [0, 1, 2, 3, 4], () => 0)).toBe(true);
    expect(all.ai.hand).toHaveLength(5);
    expect(all.ai.hand[4]).toBe(coin);
    for (const returned of allHand) {
      expect(all.ai.hand).not.toContain(returned);
      expect(all.ai.deck).toContain(returned);
    }
    expect(all.ai.deck).toHaveLength(8);
    expect(all.ai.cardsRescued).toBe(4);
  });

  it("nada joga durante o mulligan", () => {
    const state = makePvpOpening();
    const handBefore = state.player.hand.length;
    const turnBefore = state.turnCount;
    expect(playCard(state, "player", 0)).toBe(false);
    expect(useHeroPower(state, state.player)).toBe(false);
    startTurn(state, "player", { rng: seededRng(1) });
    expect(state.player.hand).toHaveLength(handBefore);
    expect(state.player.elixir).toBe(0);
    expect(startAttackPhase(state, "player")).toBe(false);
    endTurn(state, "player");
    expect(state.turnCount).toBe(turnBefore);
  });

  it("Moeda pode ser guardada, dá +1 só no turno usado e não conta para fadiga", () => {
    const state = makePvpOpening();
    confirmBoth(state);
    startTurn(state, "ai", { rng: seededRng(21) });
    expect(state.ai.elixir).toBe(1);
    expect(state.ai.cardsRescued).toBe(5);

    // Guarda no primeiro turno; no segundo, base 2 e Moeda leva a 3.
    endTurn(state, "ai");
    startTurn(state, "player", { rng: seededRng(22) });
    expect(state.player.elixir).toBe(2);
    endTurn(state, "player");
    startTurn(state, "ai", { rng: seededRng(23) });
    expect(state.ai.elixir).toBe(2);
    expect(state.ai.cardsRescued).toBe(6);

    const coinIndex = state.ai.hand.findIndex(isCoinCard);
    expect(coinIndex).toBeGreaterThanOrEqual(0);
    const coin = state.ai.hand[coinIndex];
    expect(coin.id).toBe(COIN_CARD_ID);
    expect(coin.cost).toBe(0);
    expect(coin.text).toBe("Ganhe +1 de elixir neste turno.");
    state.events = [];
    expect(playCard(state, "ai", coinIndex)).toBe(true);
    expect(state.ai.elixir).toBe(3);
    expect(state.ai.cardsRescued).toBe(6);
    expect(state.ai.hand.some(isCoinCard)).toBe(false);
    expect(state.events).toContainEqual(
      expect.objectContaining({ type: "spellCast", name: "Moeda", cardId: COIN_CARD_ID }),
    );

    endTurn(state, "ai");
    startTurn(state, "player", { rng: seededRng(24) });
    endTurn(state, "player");
    startTurn(state, "ai", { rng: seededRng(25) });
    expect(state.ai.elixir).toBe(3); // turno 3, sem resíduo da Moeda

    // Mesmo no limite de fadiga, jogar a Moeda não compra carta nem fere.
    state.ai.hand.push(createCoinCard(state.ai.race));
    state.ai.cardsRescued = 30;
    state.ai.fatigue = 0;
    const hpBefore = state.ai.hp;
    expect(playCard(state, "ai", state.ai.hand.length - 1)).toBe(true);
    expect(state.ai.hp).toBe(hpBefore);
    expect(state.ai.fatigue).toBe(0);
    expect(state.ai.cardsRescued).toBe(30);
  });

  it("passiva élfica não aumenta elixir às 06h para P1 ou P2, sem bônus à noite", () => {
    const elfFirst = createGame({
      playerRace: "elf",
      aiRace: "human",
      playerDeckIds: defaultDeckIds("elf"),
      aiDeckIds: defaultDeckIds("human"),
      rng: seededRng(31),
    });
    confirmHeroes(elfFirst);
    expect(applyMulligan(elfFirst, "player", [], seededRng(32))).toBe(true);
    expect(elfFirst.player.elixir).toBe(1); // sem elixir adicional
    expect(elfFirst.ai.elixir).toBe(1);

    const elfSecond = createGame({
      playerRace: "human",
      aiRace: "elf",
      playerDeckIds: defaultDeckIds("human"),
      aiDeckIds: defaultDeckIds("elf"),
      rng: seededRng(33),
    });
    confirmHeroes(elfSecond);
    expect(applyMulligan(elfSecond, "player", [], seededRng(34))).toBe(true);
    expect(elfSecond.player.elixir).toBe(1);
    expect(elfSecond.ai.elixir).toBe(1);
    startTurn(elfSecond, "ai", { rng: seededRng(35) });
    expect(elfSecond.ai.elixir).toBe(1); // não concede de novo no startTurn

    const elfNight = createGame({
      playerRace: "elf",
      aiRace: "human",
      playerDeckIds: defaultDeckIds("elf"),
      aiDeckIds: defaultDeckIds("human"),
      startingHour: 21,
      rng: seededRng(36),
    });
    confirmHeroes(elfNight);
    expect(applyMulligan(elfNight, "player", [], seededRng(37))).toBe(true);
    expect(elfNight.player.elixir).toBe(1);
    expect(elfNight.ai.elixir).toBe(1);
  });

  it("IA faz mulligan determinístico buscando curva e ignora a Moeda", () => {
    const state = makePvpOpening();
    const withCosts = (costs: number[], kind: CardDef["kind"] = "minion") => {
      state.ai.hand = [
        ...costs.map((cost, index) =>
          clone(kind === "spell" ? "hs1" : "h1", { name: `custo-${cost}-${index}`, cost, kind }),
        ),
        createCoinCard("dwarf"),
      ];
      return chooseAiMulliganIndices(state.ai);
    };

    expect(withCosts([1, 2, 4, 5])).toEqual([]);
    expect(withCosts([1, 5, 5, 6])).toEqual([2, 3]);
    expect(withCosts([3, 4, 5, 5])).toEqual([2, 3]);
    expect(withCosts([6, 7, 5, 5])).toEqual([0, 1, 2, 3]);
    expect(withCosts([4, 4, 5, 5], "spell")).toEqual([0, 1, 2, 3]);
  });

  it("IA guarda a Moeda sem desbloqueio relevante e usa para curva/desbloqueio", () => {
    const state = createGame({
      playerRace: "human",
      aiRace: "dwarf",
      playerDeckIds: defaultDeckIds("human"),
      aiDeckIds: defaultDeckIds("dwarf"),
      rng: seededRng(51),
    });
    confirmHeroes(state);
    expect(applyMulligan(state, "player", [], seededRng(52))).toBe(true);
    startTurn(state, "ai", { rng: seededRng(53) });

    const coin = createCoinCard("dwarf");
    const minion = (cost: number) => clone("d4", { cost, bc: undefined, text: "" });

    state.ai.board = [];
    state.ai.turnsTaken = 1;
    state.ai.elixir = 1;
    state.ai.hand = [coin, minion(2)];
    expect(aiShouldUseCoin(state)).toBe(true);

    state.ai.elixir = 3;
    state.ai.hand = [coin, minion(2), minion(2)];
    expect(aiShouldUseCoin(state)).toBe(true); // curva 2 + 2 com Moeda

    state.ai.board = [createMinionFromCard(state, minion(2))];
    state.ai.turnsTaken = 5;
    state.ai.elixir = 3;
    state.ai.hand = [coin, minion(3), minion(4)];
    expect(aiShouldUseCoin(state)).toBe(false); // já tem jogada; guarda

    state.ai.board = [];
    state.ai.turnsTaken = 1;
    state.ai.elixir = 1;
    state.ai.hand = [coin, minion(2)];
    const actions = runAiTurn(state, { rng: seededRng(54) });
    expect(actions).toContainEqual({ kind: "play", detail: COIN_CARD_ID });
    expect(state.ai.hand.some(isCoinCard)).toBe(false);
    expect(state.ai.board.length).toBeGreaterThanOrEqual(1);
  });
});

describe("Abertura no PvP de produção, autoritativo, tutoriais e UI", () => {
  it("PvP sincroniza mulligan guest→host→guest, reconexão não duplica e Moeda é revelada", () => {
    const host = makeBattleClient();
    const guest = makeBattleClient();
    const wires: PvpWireState[] = [];
    const publish = (wire: PvpWireState) => wires.push(wire);

    host.battle.startMatch(
      { mode: "pvp", faction: "human", heroId: "aldric", roomCode: "AB23" },
      {
        pvpRole: "host",
        opponentRace: "dwarf",
        opponentHeroId: "thorgar",
        opponentDeckIds: defaultDeckIds("dwarf"),
        rng: seededRng(61),
        aiDelayMs: 0,
        onPublishPvpState: publish,
      },
    );
    expect(wires).toHaveLength(1);
    expect(wires[0].openingPhase).toBe("heroSelect");
    expect(wires[0].host.hand).toHaveLength(0);
    expect(wires[0].guest.hand).toHaveLength(0);

    guest.battle.startMatch(
      { mode: "pvp", faction: "dwarf", heroId: "thorgar", roomCode: "AB23" },
      {
        pvpRole: "guest",
        initialWireState: wires[0],
        rng: seededRng(62),
        aiDelayMs: 0,
        onPublishPvpState: publish,
      },
    );
    expect(guest.battle.getSnapshot().phase).toBe("heroSelect");
    expect(guest.battle.getSnapshot().state?.player.hand).toHaveLength(0);

    // Guest escolhe o herói primeiro: guarda localmente, sem publicar.
    expect(guest.battle.confirmHeroChoice("thorgar")).toBe(true);
    expect(guest.battle.getSnapshot().heroWaiting).toBe(true);
    expect(wires).toHaveLength(1);
    expect(host.battle.confirmHeroChoice("aldric")).toBe(true);
    expect(wires).toHaveLength(2);
    expect(wires[1].openingPhase).toBe("heroSelect");
    expect(wires[1].host.heroChoiceDone).toBe(true);
    expect(wires[1].guest.heroChoiceDone).toBe(false);
    expect(wires[1].host.hand).toHaveLength(0);

    // Guest adota, aplica o herói guardado e só então as cartas são compradas.
    expect(guest.battle.adoptRemoteSnapshot(wires[1])).toBe(true);
    expect(wires).toHaveLength(3);
    expect(wires[2].openingPhase).toBe("mulligan");
    expect(wires[2].host.hand).toHaveLength(3);
    expect(wires[2].guest.hand).toHaveLength(5);
    expect(guest.battle.getSnapshot().phase).toBe("mulligan");
    expect(host.battle.adoptRemoteSnapshot(wires[2])).toBe(true);
    expect(host.battle.getSnapshot().phase).toBe("mulligan");

    // Mulligan: guest escolhe primeiro e guarda até o host confirmar.
    expect(guest.battle.confirmMulligan([0])).toBe(true);
    expect(guest.battle.getSnapshot().mulliganWaiting).toBe(true);
    expect(wires).toHaveLength(3);
    expect(host.battle.confirmMulligan([])).toBe(true);
    expect(host.battle.getSnapshot().mulliganWaiting).toBe(true);
    expect(wires).toHaveLength(4);
    expect(wires[3].host.mulliganDone).toBe(true);
    expect(wires[3].guest.mulliganDone).toBe(false);

    expect(guest.battle.adoptRemoteSnapshot(wires[3])).toBe(true);
    expect(wires).toHaveLength(5);
    expect(wires[4].openingPhase).toBe("playing");
    expect(wires[4].host.hand).toHaveLength(4);
    expect(wires[4].guest.hand).toHaveLength(5);
    expect(wires[4].host.elixir).toBe(1);
    expect(wires[4].guest.elixir).toBe(1);
    expect(wires[4].guest.skipNextElixirGrant).toBe(true);
    expect(guest.battle.getSnapshot().phase).toBe("remote-waiting");
    expect(guest.battle.getSnapshot().state?.player.hand).toHaveLength(5);
    expect(guest.battle.getSnapshot().state?.player.cardsRescued).toBe(4);

    expect(host.battle.adoptRemoteSnapshot(wires[4])).toBe(true);
    expect(host.battle.getSnapshot().phase).toBe("player");
    expect(host.battle.getSnapshot().state?.player.hand).toHaveLength(4);
    expect(host.battle.getSnapshot().state?.ai.hand).toHaveLength(5);
    expect(host.battle.getSnapshot().state?.ai.skipNextElixirGrant).toBe(true);

    // Readoptar o mesmo snapshot/reconectar não compra nem duplica Moeda.
    expect(host.battle.adoptRemoteSnapshot(wires[4])).toBe(false);
    const reconnectedGuest = adoptPvpSnapshot(wires[4], "guest");
    expect(reconnectedGuest.state.player.hand).toHaveLength(5);
    expect(reconnectedGuest.state.player.hand.filter(isCoinCard)).toHaveLength(1);
    expect(reconnectedGuest.shouldStartMyTurn).toBe(false);

    // Host passa; guest começa comprando para 6 no total, ainda com base 1.
    expect(host.battle.passTurn()).toBe(true);
    expect(host.battle.passTurn()).toBe(true);
    const passWire = wires[wires.length - 1];
    expect(passWire.awaitingStart).toBe("guest");
    expect(guest.battle.adoptRemoteSnapshot(passWire)).toBe(true);
    expect(guest.battle.getSnapshot().phase).toBe("player");
    expect(guest.battle.getSnapshot().state?.player.hand).toHaveLength(6);
    expect(guest.battle.getSnapshot().state?.player.elixir).toBe(1);
    expect(guest.battle.getSnapshot().state?.player.cardsRescued).toBe(5);
    const confirmWire = wires[wires.length - 1];
    expect(confirmWire.awaitingStart).toBeNull();
    expect(host.battle.adoptRemoteSnapshot(confirmWire)).toBe(true);

    // Moeda do guest vai no snapshot com passo spellCast identificável.
    const guestHand = guest.battle.getSnapshot().state!.player.hand;
    const coinIndex = guestHand.findIndex(isCoinCard);
    expect(coinIndex).toBeGreaterThanOrEqual(0);
    expect(guest.battle.playHandCard(coinIndex)).toBe(true);
    const coinWire = wires[wires.length - 1];
    expect(coinWire.lastAction).toEqual(
      expect.objectContaining({ kind: "spell", detail: COIN_CARD_ID }),
    );
    expect(coinWire.actionSteps?.some((step) => step.ev.type === "spellCast" && step.ev.cardId === COIN_CARD_ID)).toBe(true);
    expect(coinWire.guest.hand).toHaveLength(5);
    expect(coinWire.guest.elixir).toBe(2);
    expect(editorialService.getCardPresentation(COIN_CARD_ID)?.name).toBe("Moeda");
    expect(editorialService.getCardPresentation(COIN_CARD_ID)?.text).toContain("+1 de elixir");

    expect(host.battle.adoptRemoteSnapshot(coinWire)).toBe(true);
    expect(host.battle.getSnapshot().state?.ai.hand).toHaveLength(5);
    expect(host.battle.getSnapshot().state?.ai.hand.some(isCoinCard)).toBe(false);
    expect(host.battle.getSnapshot().state?.ai.elixir).toBe(2);

    host.battle.resetMatch();
    guest.battle.resetMatch();
    host.audio.destroy();
    guest.audio.destroy();
  });

  it("snapshot antigo sem campos da abertura carrega como partida em andamento", () => {
    const state = makePvpOpening();
    confirmBoth(state);
    const wire = buildPvpSnapshot(state, "host", 0, 1, [], null) as unknown as Record<string, unknown>;
    delete wire.openingPhase;
    for (const role of ["host", "guest"] as const) {
      const player = wire[role] as Record<string, unknown>;
      delete player.mulliganDone;
      delete player.cardsRescued;
      delete player.fatigue;
      delete player.turnsTaken;
      delete player.elixir;
      delete player.shield;
      delete player.heroPowerUsed;
      delete player.isSecond;
      delete player.skipNextElixirGrant;
      delete player.sunPaidOpening;
    }

    const adopted = adoptPvpSnapshot(wire as unknown as PvpWireState, "host");
    expect(adopted.state.openingPhase).toBe("playing");
    expect(adopted.state.player.mulliganDone).toBe(true);
    expect(adopted.state.ai.mulliganDone).toBe(true);
    expect(adopted.state.player.cardsRescued).toBe(adopted.state.player.hand.length);
    expect(adopted.state.ai.cardsRescued).toBe(adopted.state.ai.hand.length);
    expect(adopted.state.player.fatigue).toBe(0);
    expect(adopted.state.player.turnsTaken).toBe(0);
    expect(adopted.state.player.elixir).toBe(0);
    expect(adopted.state.player.shield).toBe(0);
    expect(adopted.state.player.heroPowerUsed).toBe(false);
    expect(adopted.state.player.isSecond).toBe(false);
    expect(adopted.state.player.skipNextElixirGrant).toBe(false);
    expect(adopted.state.player.sunPaidOpening).toBe(false);

    const normalized = normalizePublicView({
      matchId: "OLD",
      hostUid: "host",
      guestUid: "guest",
      host: { race: "human", heroId: "aldric", handCount: 4 },
      guest: { race: "dwarf", heroId: "thorgar", handCount: 5 },
    });
    expect(normalized?.openingPhase).toBe("playing");
    expect(normalized?.host?.mulliganDone).toBe(false);
    expect(normalized?.guest?.handCount).toBe(5);
  });

  it("autoritativo aceita mulligan de qualquer lado, bloqueia o resto e revanche reabre", () => {
    const economy = () => redeemVeteranPackOnEconomy(createDefaultServerEconomy()).next;
    let match = joinAuthoritativeMatch(
      createAuthoritativeMatch({
        hostUid: "host-abertura",
        race: "human",
        heroId: "aldric",
        deckIds: defaultDeckIds("human"),
        economy: economy(),
        matchId: "ABERTURA23",
      }),
      {
        guestUid: "guest-abertura",
        race: "dwarf",
        heroId: "thorgar",
        deckIds: defaultDeckIds("dwarf"),
        economy: economy(),
      },
    );

    let pub = projectPublicView(match);
    expect(pub.openingPhase).toBe("heroSelect");
    expect(pub.host?.handCount).toBe(0);
    expect(pub.guest?.handCount).toBe(0);
    expect(() => applyMatchIntent(match, "host-abertura", { type: "passTurn" })).toThrow(/herói/);
    match = applyMatchIntent(match, "guest-abertura", { type: "chooseHero", heroId: "thorgar" });
    pub = projectPublicView(match);
    expect(pub.openingPhase).toBe("heroSelect");
    expect(pub.guest?.heroChoiceDone).toBe(true);
    match = applyMatchIntent(match, "host-abertura", { type: "chooseHero", heroId: "aldric" });
    pub = projectPublicView(match);
    expect(pub.openingPhase).toBe("mulligan");
    expect(pub.host?.handCount).toBe(3);
    expect(pub.guest?.handCount).toBe(5); // 4 + Moeda
    expect(projectPlayerHand(match, "host-abertura")?.hand).toHaveLength(3);
    expect(projectPlayerHand(match, "guest-abertura")?.hand).toHaveLength(5);

    expect(() => applyMatchIntent(match, "host-abertura", { type: "passTurn" })).toThrow(/mulligan/);
    match = applyMatchIntent(match, "guest-abertura", { type: "mulligan", replaceIndices: [0] });
    expect(() =>
      applyMatchIntent(match, "guest-abertura", { type: "mulligan", replaceIndices: [] }),
    ).toThrow(/já confirmou/);
    expect(() => applyMatchIntent(match, "host-abertura", { type: "passTurn" })).toThrow(/mulligan/);

    match = applyMatchIntent(match, "host-abertura", { type: "mulligan", replaceIndices: [] });
    expect(match.state?.openingPhase).toBe("playing");
    expect(match.state?.player.hand).toHaveLength(4);
    expect(match.state?.ai.hand).toHaveLength(5);
    expect(match.state?.player.elixir).toBe(1);
    expect(match.state?.ai.elixir).toBe(1);
    pub = projectPublicView(match);
    expect(pub.openingPhase).toBe("playing");
    expect(pub.host?.handCount).toBe(4);
    expect(pub.guest?.handCount).toBe(5);

    match = applyMatchIntent(match, "host-abertura", { type: "startAttackPhase" });
    match = applyMatchIntent(match, "host-abertura", { type: "passTurn" });
    expect(match.state?.ai.hand).toHaveLength(6);
    expect(match.state?.ai.elixir).toBe(1);
    const coinIndex = match.state!.ai.hand.findIndex(isCoinCard);
    expect(coinIndex).toBeGreaterThanOrEqual(0);
    match = applyMatchIntent(match, "guest-abertura", { type: "playCard", handIndex: coinIndex });
    expect(match.state?.ai.hand).toHaveLength(5);
    expect(match.state?.ai.elixir).toBe(2);
    expect(projectPublicView(match).guest?.handCount).toBe(5);

    match = applyMatchIntent(match, "guest-abertura", { type: "abandon" });
    match = applyMatchIntent(match, "host-abertura", { type: "requestRematch" });
    match = applyMatchIntent(match, "guest-abertura", { type: "requestRematch" });
    expect(match.matchNumber).toBe(2);
    expect(match.state?.openingPhase).toBe("heroSelect");
    expect(match.state?.player.hand).toHaveLength(0);
    expect(match.state?.ai.hand).toHaveLength(0);
    expect(projectPublicView(match).openingPhase).toBe("heroSelect");
  });

  it("tutoriais 1–5 continuam roteirizados, sem mulligan nem Moeda", () => {
    const races: Record<number, FactionId> = {
      1: "elf",
      2: "human",
      3: "vampire",
      4: "werewolf",
      5: "dwarf",
    };
    for (const phase of [1, 2, 3, 4, 5] as const) {
      const state = createGame({ playerRace: races[phase], tutorialPhase: phase });
      expect(state.tutorial).toBe(true);
      expect(state.openingPhase).toBe("playing");
      expect(state.player.hand).toHaveLength(5);
      expect(state.ai.hand).toHaveLength(5);
      expect(state.player.hand.some(isCoinCard)).toBe(false);
      expect(state.ai.hand.some(isCoinCard)).toBe(false);
      expect(state.player.mulliganDone).toBe(true);
      expect(state.ai.mulliganDone).toBe(true);
      expect(applyMulligan(state, "player", [0])).toBe(false);
    }

    const humanTutorial = createGame({ playerRace: "human", tutorialPhase: 2 });
    expect(humanTutorial.player.elixir).toBe(3);
    const elfTutorial = createGame({ playerRace: "elf", tutorialPhase: 1 });
    expect(elfTutorial.ai.elixir).toBe(4);
  });

  it("cinco custos corrigidos mantêm corpo/efeito; Sinal e Sentinela da Mina não mudam", () => {
    const expected = [
      ["h1", "Recruta da Milícia", 1, 2, 2, 1],
      ["h13", "Batedor de Fronteira", 2, 2, 3, 2],
      ["e1", "Batedor da Floresta", 1, 2, 2, 1],
      ["e13", "Broto Espinhoso", 2, 2, 2, 3],
      ["e2", "Sentinela Élfica", 2, 4, 0, 4],
    ] as const;
    for (const [id, name, cost, atk, def, hp] of expected) {
      const card = CARDS_BY_ID[id];
      expect(card.name).toBe(name);
      expect([card.cost, card.atk, card.def, card.hp]).toEqual([cost, atk, def, hp]);
    }
    expect(CARDS_BY_ID.h13.bc).toBe("frontierScout");
    expect(CARDS_BY_ID.e13.bc).toBe("thornSprout");
    expect(CARDS_BY_ID.ws3.cost).toBe(5); // Sinal dos Tambores
    expect(CARDS_BY_ID.d2.name).toBe("Sentinela da Mina");
    expect([CARDS_BY_ID.d2.cost, CARDS_BY_ID.d2.atk, CARDS_BY_ID.d2.def, CARDS_BY_ID.d2.hp]).toEqual([
      2, 3, 2, 2,
    ]);
    expect(CARDS_BY_ID.d2.structDefGain).toBe(true);
    expect(CARDS_BY_ID.d2.taunt).not.toBe(true);
  });

  it("UI mostra seleção/confirmação, Moeda travada e espera; tutorial não mostra modal", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    try {
      battleController.resetMatch();
      battleController.startMatch(
        { mode: "ai", faction: "human", heroId: "aldric", difficulty: "medio" },
        { opponentRace: "dwarf", opponentHeroId: "thorgar", rng: seededRng(71), aiDelayMs: 0 },
      );
      await act(async () => root.render(React.createElement(BattleScreen)));
      expect(container.textContent).toContain("Escolha seu herói");
      expect(container.textContent).toContain("Herói oculto");
      expect(container.querySelector('[data-testid="mulligan-confirm"]')).toBeNull();
      await act(async () => {
        (container.querySelector('[data-testid="hero-select-confirm"]') as HTMLButtonElement).click();
      });
      expect(container.textContent).toContain("Mulligan inicial");
      expect(container.textContent).toContain("Você começa com 3 cartas");
      expect(container.querySelectorAll('[data-testid^="mulligan-card-"]')).toHaveLength(3);
      const first = container.querySelector('[data-testid="mulligan-card-0"]') as HTMLButtonElement;
      await act(async () => first.click());
      expect(first.getAttribute("aria-pressed")).toBe("true");
      expect(container.querySelector('[data-testid="mulligan-confirm"]')?.textContent).toContain(
        "Confirmar troca de 1 carta",
      );
      await act(async () => {
        (container.querySelector('[data-testid="mulligan-confirm"]') as HTMLButtonElement).click();
      });
      expect(container.querySelector('[data-testid="mulligan-confirm"]')).toBeNull();
      expect(battleController.getSnapshot().phase).toBe("player");
      expect(battleController.getSnapshot().state?.player.hand).toHaveLength(4);

      // Guest PvP: 4 cartas trocáveis + Moeda travada; confirmar mostra espera.
      const host = makeBattleClient();
      const wires: PvpWireState[] = [];
      host.battle.startMatch(
        { mode: "pvp", faction: "human", heroId: "aldric", roomCode: "UI23" },
        {
          pvpRole: "host",
          opponentRace: "dwarf",
          opponentHeroId: "thorgar",
          opponentDeckIds: defaultDeckIds("dwarf"),
          rng: seededRng(72),
          onPublishPvpState: (wire) => wires.push(wire),
        },
      );
      await act(async () => {
        battleController.resetMatch();
        battleController.startMatch(
          { mode: "pvp", faction: "dwarf", heroId: "thorgar", roomCode: "UI23" },
        {
          pvpRole: "guest",
          initialWireState: wires[0],
          rng: seededRng(73),
            onPublishPvpState: (wire) => wires.push(wire),
          },
        );
      });
      await act(async () => root.render(React.createElement(BattleScreen)));
      expect(container.textContent).toContain("Escolha seu herói");
      await act(async () => {
        (container.querySelector('[data-testid="hero-select-confirm"]') as HTMLButtonElement).click();
      });
      expect(container.textContent).toContain("Aguardando o oponente escolher");
      expect(host.battle.confirmHeroChoice("aldric")).toBe(true);
      await act(async () => {
        battleController.adoptRemoteSnapshot(wires[wires.length - 1]);
      });
      expect(host.battle.adoptRemoteSnapshot(wires[wires.length - 1])).toBe(true);
      expect(container.textContent).toContain("Você joga em segundo com 4 cartas + Moeda extra");
      const mulliganCards = container.querySelectorAll('[data-testid^="mulligan-card-"]');
      expect(mulliganCards).toHaveLength(5);
      const coinButton = container.querySelector('[data-card-id="__coin"]') as HTMLButtonElement;
      expect(coinButton).not.toBeNull();
      expect(coinButton.disabled).toBe(true);
      expect(coinButton.textContent).toContain("Moeda · fica");
      await act(async () => {
        (container.querySelector('[data-testid="mulligan-confirm"]') as HTMLButtonElement).click();
      });
      expect(container.textContent).toContain("Aguardando o oponente confirmar");
      expect(container.querySelector('[data-testid="mulligan-confirm"]')).toBeNull();

      expect(host.battle.confirmMulligan([])).toBe(true);
      await act(async () => {
        battleController.adoptRemoteSnapshot(wires[wires.length - 1]);
      });
      expect(container.querySelector('[data-testid^="mulligan-card-"]')).toBeNull();
      expect(battleController.getSnapshot().phase).toBe("remote-waiting");
      host.battle.resetMatch();
      host.audio.destroy();

      await act(async () => {
        battleController.resetMatch();
        battleController.startMatch(
          { mode: "tutorial", faction: "elf", heroId: "sylvaris", tutorialPhase: 1 },
          { aiDelayMs: 0 },
        );
      });
      await act(async () => root.render(React.createElement(BattleScreen)));
      expect(container.querySelector('[data-testid="mulligan-confirm"]')).toBeNull();
      expect(container.querySelector('[data-testid^="mulligan-card-"]')).toBeNull();
    } finally {
      await act(async () => root.unmount());
      battleController.resetMatch();
      container.remove();
    }
  });
});
