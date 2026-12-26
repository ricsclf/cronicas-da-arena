// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import {
  applyHeroChoice,
  applyMulligan,
  chooseAiHero,
  createGame,
  defaultDeckIds,
  elfPassiveBonus,
  isCoinCard,
} from "../../src/engine/index";
import { CARDS_BY_ID } from "../../src/factions/index";
import { editorialService } from "../../src/editorial/service";
import type { PvpWireState } from "../../src/multiplayer/pvp";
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
  return { battle: createBattleController({ audio, progression }), audio };
}

afterEach(() => {
  vi.useRealTimers();
  battleController.resetMatch();
});

describe("Pacote Elfos/buffs/heróis (Ricardo, 2026-12-23)", () => {
  it("passiva élfica desconta às 06h e 09h sem aumentar elixir", () => {
    expect([6, 9, 12, 15, 18, 21, 0, 3].map(elfPassiveBonus)).toEqual([1, 1, 0, 0, 0, 0, 0, 0]);
    for (const [hour, elixir] of [[6, 1], [9, 1], [12, 1], [15, 1], [21, 1]] as const) {
      const state = createGame({
        playerRace: "elf",
        aiRace: "human",
        playerDeckIds: defaultDeckIds("elf"),
        aiDeckIds: defaultDeckIds("human"),
        startingHour: hour,
        rng: seededRng(100 + hour),
      });
      expect(applyHeroChoice(state, "player", "sylvaris", seededRng(7))).toBe(true);
      expect(applyMulligan(state, "player", [], seededRng(8))).toBe(true);
      expect(state.player.elixir).toBe(elixir);
    }
    expect(editorialService.getHeroPresentationDef("sylvaris")?.passive).toContain("Alvorecer");
  });

  it("custos recalculados mantêm corpos/efeitos; curas em área seguem custo 2", () => {
    const costs: Record<string, number> = {
      h11: 5, // Capitão de Assalto (balanceado 25/12)
      h10: 8, // Guardião da Muralha
      e15: 4, // Espião da Floresta
      e12: 7, // Titã da Floresta
      w15: 5, // Chamador de Guerra
      hs5: 3, // Incentivo de Guerra
      es6: 3, // Cântico de Guerra
      es9: 5, // Bênção da Lua
      ws5: 3, // Canto/Uivo de Guerra
      vs5: 3, // Fervor da Ascensão/Sede de Guerra
    };
    for (const [id, cost] of Object.entries(costs)) expect(CARDS_BY_ID[id].cost).toBe(cost);
    // Titã: 9/5/7 ATK/DEF/VIDA e grito +3/+3 nos outros aliados.
    expect([CARDS_BY_ID.e12.atk, CARDS_BY_ID.e12.def, CARDS_BY_ID.e12.hp]).toEqual([9, 5, 7]);
    expect(CARDS_BY_ID.e12.text).toContain("+3 de ATK e +3 de DEF");
    for (const id of ["hs10", "es10", "ws10", "vs10", "ds10"]) {
      expect(CARDS_BY_ID[id].cost).toBe(2);
    }
  });

  it("heróis antes das cartas; IA escolhe counter sabendo a raça e respeita desbloqueio", () => {
    const state = createGame({
      playerRace: "dwarf",
      aiRace: "vampire",
      playerDeckIds: defaultDeckIds("dwarf"),
      aiDeckIds: defaultDeckIds("vampire"),
      rng: seededRng(41),
    });
    expect(state.openingPhase).toBe("heroSelect");
    expect(state.player.hand).toHaveLength(0);
    expect(state.ai.hand).toHaveLength(0);
    // Exemplo do Ricardo: Eteriano contra Anões prefere Noctis.
    expect(state.ai.heroId).toBe("noctis");
    expect(state.ai.heroChoiceDone).toBe(true);
    expect(applyHeroChoice(state, "player", "brunhilda", seededRng(42), ["thorgar"])).toBe(false);
    expect(state.player.hand).toHaveLength(0);
    expect(applyHeroChoice(state, "player", "thorgar", seededRng(42), ["thorgar"])).toBe(true);
    expect(state.openingPhase).toBe("mulligan");
    expect(state.player.hand).toHaveLength(3);
    expect(state.ai.hand).toHaveLength(5);

    expect(chooseAiHero("dwarf", "vampire", ["thorgar", "brunhilda"])).toBe("brunhilda");
    expect(chooseAiHero("dwarf", "vampire", ["thorgar"])).toBe("thorgar");
    expect(chooseAiHero("elf", "dwarf", ["sylvaris", "kaelith"])).toBe("kaelith");
  });

  it("PvP simultâneo: guest primeiro não compra; host confirma e revela uma vez", () => {
    const state = createGame({
      playerRace: "human",
      aiRace: "dwarf",
      playerDeckIds: defaultDeckIds("human"),
      aiDeckIds: defaultDeckIds("dwarf"),
      pvp: true,
      rng: seededRng(51),
    });
    expect(applyHeroChoice(state, "ai", "brunhilda", seededRng(52))).toBe(true);
    expect(state.openingPhase).toBe("heroSelect");
    expect(state.player.hand).toHaveLength(0);
    expect(state.ai.hand).toHaveLength(0);
    expect(applyHeroChoice(state, "ai", "thorgar", seededRng(53))).toBe(false);
    expect(applyHeroChoice(state, "player", "aldric", seededRng(54))).toBe(true);
    expect(state.openingPhase).toBe("mulligan");
    expect(state.player.hand).toHaveLength(3);
    expect(state.ai.hand).toHaveLength(5);
    expect(state.ai.hand.filter(isCoinCard)).toHaveLength(1);
  });

  it("timer curto confirma o herói padrão seguro", () => {
    vi.useFakeTimers();
    const client = makeClient();
    client.battle.startMatch(
      { mode: "ai", faction: "human", heroId: "aldric", difficulty: "medio" },
      { opponentRace: "dwarf", rng: seededRng(61), aiDelayMs: 0 },
    );
    expect(client.battle.getSnapshot().phase).toBe("heroSelect");
    expect(client.battle.getSnapshot().heroDeadline).toBeNull();
    client.battle.beginHeroSelection();
    expect(client.battle.getSnapshot().heroDeadline).not.toBeNull();
    vi.advanceTimersByTime(20_000);
    expect(client.battle.getSnapshot().phase).toBe("mulligan");
    expect(client.battle.getSnapshot().state?.player.heroId).toBe("aldric");
    expect(client.battle.getSnapshot().state?.player.hand).toHaveLength(3);
    client.battle.resetMatch();
    client.audio.destroy();
  });

  it("guest publica a escolha se o host demorar; reconexão não duplica cartas/Moeda", () => {
    vi.useFakeTimers();
    const host = makeClient();
    const guest = makeClient();
    const wires: PvpWireState[] = [];
    const publish = (wire: PvpWireState) => wires.push(wire);
    host.battle.startMatch(
      { mode: "pvp", faction: "human", heroId: "aldric", roomCode: "HERO" },
      {
        pvpRole: "host",
        opponentRace: "dwarf",
        opponentDeckIds: defaultDeckIds("dwarf"),
        rng: seededRng(71),
        onPublishPvpState: publish,
      },
    );
    guest.battle.startMatch(
      { mode: "pvp", faction: "dwarf", heroId: "thorgar", roomCode: "HERO" },
      {
        pvpRole: "guest",
        initialWireState: wires[0],
        rng: seededRng(72),
        onPublishPvpState: publish,
      },
    );
    expect(guest.battle.confirmHeroChoice("thorgar")).toBe(true);
    expect(wires).toHaveLength(1);
    vi.advanceTimersByTime(10_000);
    expect(wires).toHaveLength(2);
    expect(wires[1].openingPhase).toBe("heroSelect");
    expect(wires[1].guest.heroChoiceDone).toBe(true);
    expect(wires[1].guest.hand).toHaveLength(0);

    expect(host.battle.adoptRemoteSnapshot(wires[1])).toBe(true);
    expect(host.battle.confirmHeroChoice("aldric")).toBe(true);
    const mulliganWire = wires[wires.length - 1];
    expect(mulliganWire.openingPhase).toBe("mulligan");
    expect(mulliganWire.host.hand).toHaveLength(3);
    expect(mulliganWire.guest.hand).toHaveLength(5);
    expect(guest.battle.adoptRemoteSnapshot(mulliganWire)).toBe(true);
    expect(guest.battle.getSnapshot().phase).toBe("mulligan");
    expect(guest.battle.getSnapshot().state?.player.hand.filter(isCoinCard)).toHaveLength(1);
    expect(guest.battle.adoptRemoteSnapshot(mulliganWire)).toBe(false);
    expect(guest.battle.getSnapshot().state?.player.hand).toHaveLength(5);
    host.battle.resetMatch();
    guest.battle.resetMatch();
    host.audio.destroy();
    guest.audio.destroy();
  });

  it("autoritativo mascara o herói escolhido até os dois confirmarem", () => {
    const economy = () => {
      const eco = redeemVeteranPackOnEconomy(createDefaultServerEconomy()).next;
      eco.heroes = { helena: 1, brunhilda: 1 };
      return eco;
    };
    let match = joinAuthoritativeMatch(
      createAuthoritativeMatch({
        hostUid: "host-heroi",
        race: "human",
        heroId: "aldric",
        deckIds: defaultDeckIds("human"),
        economy: economy(),
        matchId: "HEROIS23",
      }),
      {
        guestUid: "guest-heroi",
        race: "dwarf",
        heroId: "thorgar",
        deckIds: defaultDeckIds("dwarf"),
        economy: economy(),
      },
    );
    match = applyMatchIntent(
      match,
      "host-heroi",
      { type: "chooseHero", heroId: "helena" },
      economy(),
    );
    let pub = projectPublicView(match);
    expect(pub.openingPhase).toBe("heroSelect");
    expect(pub.host?.heroId).toBe("aldric"); // mascarado na visão pública
    expect(pub.host?.heroChoiceDone).toBe(true);
    expect(projectPlayerHand(match, "host-heroi")?.heroId).toBe("helena");
    expect(pub.host?.handCount).toBe(0);

    match = applyMatchIntent(
      match,
      "guest-heroi",
      { type: "chooseHero", heroId: "brunhilda" },
      economy(),
    );
    pub = projectPublicView(match);
    expect(pub.openingPhase).toBe("mulligan");
    expect(pub.host?.heroId).toBe("helena");
    expect(pub.guest?.heroId).toBe("brunhilda");
    expect(pub.host?.handCount).toBe(3);
    expect(pub.guest?.handCount).toBe(5);
  });

  it("UI: animação de entrada primeiro, depois heróis, só então mulligan", async () => {
    vi.useFakeTimers();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    try {
      battleController.resetMatch();
      battleController.startMatch(
        { mode: "ai", faction: "elf", heroId: "sylvaris", difficulty: "medio" },
        { opponentRace: "human", rng: seededRng(81), aiDelayMs: 0 },
      );
      await act(async () => root.render(React.createElement(BattleScreen)));
      expect(container.querySelector('[data-testid="arena-intro-overlay"]')).not.toBeNull();
      expect(container.querySelector('[data-testid="hero-select-modal"]')).toBeNull();
      expect(container.querySelector('[data-testid="mulligan-modal"]')).toBeNull();

      await act(async () => {
        (container.querySelector('[data-testid="arena-intro-skip"]') as HTMLButtonElement).click();
      });
      await act(async () => {
        vi.advanceTimersByTime(900);
      });
      expect(container.querySelector('[data-testid="arena-intro-overlay"]')).toBeNull();
      expect(container.querySelector('[data-testid="hero-select-modal"]')).not.toBeNull();
      expect(container.querySelector('[data-testid="mulligan-modal"]')).toBeNull();
      expect(container.textContent).toContain("Herói oculto");

      await act(async () => {
        (container.querySelector('[data-testid="hero-select-confirm"]') as HTMLButtonElement).click();
      });
      expect(container.querySelector('[data-testid="hero-select-modal"]')).toBeNull();
      expect(container.querySelector('[data-testid="mulligan-modal"]')).not.toBeNull();
    } finally {
      await act(async () => root.unmount());
      container.remove();
    }
  });
});
