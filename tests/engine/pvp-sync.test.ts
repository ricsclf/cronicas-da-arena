import { describe, expect, it } from "vitest";
import { defaultDeckIds } from "../../src/engine/deck";
import { CARDS_BY_FACTION } from "../../src/factions/index";
import {
  adoptPvpSnapshot,
  buildPvpSnapshot,
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
  type PvpWireState,
} from "../../src/multiplayer/pvp";
import { createAudioService, type StorageLike } from "../../src/services/audio";
import { createBattleController } from "../../src/services/battle";
import { isLocalEmulatorAllowed, parseLocalHostPort, parseLocalOrigin } from "../../src/services/localEmulator";
import { createProgressionService, DECKS_KEY, PROG_KEY } from "../../src/services/progression";

class MemoryStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function makePvpClient() {
  const storage = new MemoryStorage();
  const audio = createAudioService({
    storage,
    createAudioElement: () => null,
    createAudioContext: () => null,
    bindGlobalEvents: false,
  });
  const progression = createProgressionService({ storage });
  progression.redeemVeteranPack();
  const battle = createBattleController({ audio, progression });
  return { battle, audio };
}

describe("P2.2 PvP Realtime Sync", () => {
  it("gera, normaliza e valida códigos de sala PvP de 4 caracteres", () => {
    const code = generateRoomCode(() => 0);
    expect(code).toHaveLength(4);
    expect(isValidRoomCode(code)).toBe(true);
    expect(normalizeRoomCode(" k7m-9!x ")).toBe("K7M9");
    expect(isValidRoomCode("1O0I")).toBe(false); // 0, 1, O, I excluídos do alfabeto anti-ambiguidade
  });

  it("sincroniza rodada completa Host <-> Guest sem compra dupla em reconexão", () => {
    const hostClient = makePvpClient();
    const guestClient = makePvpClient();
    const wireLog: PvpWireState[] = [];

    hostClient.battle.startMatch(
      { mode: "pvp", faction: "elf", heroId: "sylvaris", roomCode: "AB23" },
      {
        pvpRole: "host",
        aiDelayMs: 0,
        opponentRace: "human",
        opponentHeroId: "aldric",
        rng: () => 0.2,
        onPublishPvpState: (wire) => {
          wireLog.push(wire);
        },
      },
    );

    // Host publicou v1 inicial
    expect(wireLog).toHaveLength(1);
    const v1 = wireLog[0];
    expect(v1.activeRole).toBe("host");
    expect(v1.awaitingStart).toBeNull();

    // Guest entra adotando v1
    guestClient.battle.startMatch(
      { mode: "pvp", faction: "human", heroId: "aldric", roomCode: "AB23" },
      {
        pvpRole: "guest",
        aiDelayMs: 0,
        initialWireState: v1,
        rng: () => 0.4,
        onPublishPvpState: (wire) => {
          wireLog.push(wire);
        },
      },
    );

    expect(guestClient.battle.getSnapshot().phase).toBe("heroSelect");
    expect(guestClient.battle.getSnapshot().state?.player.race).toBe("human");
    expect(guestClient.battle.getSnapshot().state?.ai.race).toBe("elf");
    expect(guestClient.battle.getSnapshot().state?.player.hand).toHaveLength(0);

    // Heróis simultâneos: guest guarda, host publica, guest aplica e
    // compra as cartas; host adota já no mulligan.
    expect(guestClient.battle.confirmHeroChoice("aldric")).toBe(true);
    expect(hostClient.battle.confirmHeroChoice("sylvaris")).toBe(true);
    expect(guestClient.battle.adoptRemoteSnapshot(wireLog[wireLog.length - 1])).toBe(true);
    expect(guestClient.battle.getSnapshot().phase).toBe("mulligan");
    expect(hostClient.battle.adoptRemoteSnapshot(wireLog[wireLog.length - 1])).toBe(true);
    expect(guestClient.battle.getSnapshot().state?.player.hand).toHaveLength(5); // 4 + Moeda
    expect(hostClient.battle.getSnapshot().state?.player.hand).toHaveLength(3);

    // Mulligan sincronizado: guest guarda a escolha, host publica, guest
    // aplica e publica o estado final; host adota e começa com 4 cartas.
    expect(guestClient.battle.confirmMulligan([])).toBe(true);
    expect(guestClient.battle.getSnapshot().mulliganWaiting).toBe(true);
    expect(hostClient.battle.confirmMulligan([])).toBe(true);
    expect(guestClient.battle.adoptRemoteSnapshot(wireLog[wireLog.length - 1])).toBe(true);
    expect(guestClient.battle.getSnapshot().phase).toBe("remote-waiting");
    expect(hostClient.battle.adoptRemoteSnapshot(wireLog[wireLog.length - 1])).toBe(true);
    expect(hostClient.battle.getSnapshot().phase).toBe("player");
    expect(hostClient.battle.getSnapshot().state?.player.hand).toHaveLength(4);

    // Host joga uma carta jogável da mão -> publica o movimento
    const hostHand = hostClient.battle.getSnapshot().state!.player.hand;
    const hostElixir = hostClient.battle.getSnapshot().state!.player.elixir;
    const playableIdx = hostHand.findIndex((c) => c.kind === "minion" && c.cost <= hostElixir);
    if (playableIdx >= 0) {
      expect(hostClient.battle.playHandCard(playableIdx)).toBe(true);
      const afterPlayWire = wireLog[wireLog.length - 1];
      expect(guestClient.battle.adoptRemoteSnapshot(afterPlayWire)).toBe(true);
      expect(guestClient.battle.getSnapshot().state!.ai.board.length).toBeGreaterThanOrEqual(1);
    }

    // Host encerra sem capanga pronto (recém-jogado não ataca): o turno
    // passa após a confirmação e publica awaitingStart = "guest".
    expect(hostClient.battle.passTurn()).toBe(true);
    expect(hostClient.battle.passTurn()).toBe(true);
    expect(hostClient.battle.getSnapshot().phase).toBe("remote-waiting");
    const passWire = wireLog[wireLog.length - 1];
    expect(passWire.awaitingStart).toBe("guest");

    // Guest adota -> começa turno dele 1x (compra 1 carta) e publica confirmação (awaitingStart = null)
    const guestHandBefore = guestClient.battle.getSnapshot().state!.player.hand.length;
    expect(guestClient.battle.adoptRemoteSnapshot(passWire)).toBe(true);
    expect(guestClient.battle.getSnapshot().phase).toBe("player");
    expect(guestClient.battle.getSnapshot().state!.player.hand.length).toBe(guestHandBefore + 1);

    const confirmWire = wireLog[wireLog.length - 1];
    expect(confirmWire.awaitingStart).toBeNull();

    // Reconexão usando confirmWire mantém a mão exatamente igual (sem segunda compra!)
    const reconnected = adoptPvpSnapshot(confirmWire, "guest");
    expect(reconnected.shouldStartMyTurn).toBe(false);
    expect(reconnected.state.player.hand.length).toBe(guestHandBefore + 1);

    // Host adota confirmação de volta e buildPvpSnapshot preserva perspectiva simétrica
    expect(hostClient.battle.adoptRemoteSnapshot(confirmWire)).toBe(true);
    expect(hostClient.battle.getSnapshot().phase).toBe("remote-waiting");
    const rebuilt = buildPvpSnapshot(
      hostClient.battle.getSnapshot().state!,
      "host",
      confirmWire.v,
      1,
      [],
      null,
    );
    expect(rebuilt.host.race).toBe("elf");
    expect(rebuilt.guest.race).toBe("human");

    hostClient.battle.resetMatch();
    guestClient.battle.resetMatch();
    hostClient.audio.destroy();
    guestClient.audio.destroy();
  });

  it("restringe URLs e hosts de emulador estritamente ao ambiente local", () => {
    expect(isLocalEmulatorAllowed({ hostname: "127.0.0.1" })).toBe(true);
    expect(isLocalEmulatorAllowed({ hostname: "localhost" })).toBe(true);
    expect(isLocalEmulatorAllowed({ hostname: "jogo-de-cartas-pvp.web.app" })).toBe(false);
    expect(isLocalEmulatorAllowed({ hostname: "evil.example.com", isDev: true })).toBe(false);

    expect(parseLocalHostPort("127.0.0.1:9000", 9000)).toEqual({ host: "127.0.0.1", port: 9000 });
    expect(parseLocalHostPort("http://localhost:9099", 9099)).toEqual({ host: "localhost", port: 9099 });
    expect(parseLocalHostPort("evil.com:9000", 9000)).toBeNull();
    expect(parseLocalOrigin("http://127.0.0.1:9000/rooms")).toBe("http://127.0.0.1:9000");
    expect(parseLocalOrigin("https://evil.com:9000")).toBeNull();
  });

  it("evita recompensa PvP duplicada na mesma partida e habilita nova contagem na revanche", () => {
    const makeTrackedClient = () => {
      const storage = new MemoryStorage();
      const audio = createAudioService({
        storage,
        createAudioElement: () => null,
        createAudioContext: () => null,
        bindGlobalEvents: false,
      });
      const progression = createProgressionService({ storage });
      progression.redeemVeteranPack();
      const battle = createBattleController({ audio, progression });
      return { storage, audio, progression, battle };
    };

    const host = makeTrackedClient();
    const guest = makeTrackedClient();
    const wires: PvpWireState[] = [];

    host.battle.startMatch(
      { mode: "pvp", faction: "elf", heroId: "sylvaris", roomCode: "ZZ99" },
      {
        pvpRole: "host",
        opponentRace: "human",
        opponentHeroId: "aldric",
        rng: () => 0.25,
        onPublishPvpState: (w) => wires.push(w),
      },
    );

    guest.battle.startMatch(
      { mode: "pvp", faction: "human", heroId: "aldric", roomCode: "ZZ99" },
      {
        pvpRole: "guest",
        initialWireState: wires[wires.length - 1],
        rng: () => 0.35,
        onPublishPvpState: (w) => wires.push(w),
      },
    );

    // Host abandona partida 1 -> Guest vence e contabiliza 1 vitória PvP
    expect(host.battle.forfeitPvpMatch()).toBe(true);
    const forfeitWire = wires[wires.length - 1];
    expect(forfeitWire.over).toBe(true);
    expect(guest.battle.adoptRemoteSnapshot(forfeitWire)).toBe(true);

    expect(guest.progression.getSnapshot().prog.lastPvpEnd).toBe("ZZ99:1");
    expect(guest.progression.getSnapshot().prog.pass.ach.pvpWins).toBe(1);
    const xpAfterWin1 = guest.progression.getSnapshot().prog.pass.xp;

    // Reconexão / novo cliente carregando mesmo snapshot encerrado não duplica recompensa
    const reloadedGuest = createProgressionService({ storage: guest.storage });
    const dupCheck = reloadedGuest.recordMatchResult({
      mode: "pvp",
      race: "human",
      won: true,
      pvpMatchKey: "ZZ99:1",
      minionsPlayed: 0,
      spellsPlayed: 0,
      powersUsed: 0,
      heroDamageDealt: 0,
    });
    expect(dupCheck.duplicate).toBe(true);
    expect(reloadedGuest.getSnapshot().prog.pass.ach.pvpWins).toBe(1);
    expect(reloadedGuest.getSnapshot().prog.pass.xp).toBe(xpAfterWin1);

    // Host inicia revanche (matchId = 2) -> versão monotônica + contabiliza nova vitória ao encerrar
    expect(host.battle.startPvpRematch()).toBe(true);
    const rematchWire = wires[wires.length - 1];
    expect(rematchWire.matchId).toBe(2);
    expect(rematchWire.v).toBeGreaterThan(forfeitWire.v);
    expect(guest.battle.adoptRemoteSnapshot(rematchWire)).toBe(true);
    expect(guest.battle.getSnapshot().phase).toBe("heroSelect");

    expect(host.battle.forfeitPvpMatch()).toBe(true);
    const forfeitWire2 = wires[wires.length - 1];
    expect(guest.battle.adoptRemoteSnapshot(forfeitWire2)).toBe(true);
    expect(guest.progression.getSnapshot().prog.lastPvpEnd).toBe("ZZ99:2");
    expect(guest.progression.getSnapshot().prog.pass.ach.pvpWins).toBe(2);

    host.battle.resetMatch();
    guest.battle.resetMatch();
    host.audio.destroy();
    guest.audio.destroy();
  });

  it("persiste e restaura coleção, decks customizados, progresso e configurações de áudio", () => {
    const storage = new MemoryStorage();
    const prog = createProgressionService({ storage });
    prog.redeemVeteranPack();
    const validIds = defaultDeckIds("elf");
    expect(prog.saveDeck("elf", validIds).ok).toBe(true);

    // Restaura em nova instância com coleção + decks da nuvem
    const targetStorage = new MemoryStorage();
    const restoredProg = createProgressionService({ storage: targetStorage });
    restoredProg.applyCloudProgress(JSON.parse(storage.getItem(PROG_KEY)!));
    restoredProg.applyCloudDecks(JSON.parse(storage.getItem(DECKS_KEY)!));
    expect(restoredProg.getSnapshot().prog.gold).toBe(10000);
    expect(restoredProg.getDeckIds("elf")).toEqual(validIds);

    // Garante que deck com carta não possuída é rejeitado pela validação de nuvem
    const unownedCard = CARDS_BY_FACTION.elf.find((c) => c.kind === "minion" && !validIds.includes(c.id))!;
    restoredProg.applyCloudDecks({
      elf: {
        minions: { [unownedCard.id]: 1 },
        spells: {},
      },
    });
    expect(restoredProg.getSnapshot().customDecks.elf).toBeUndefined();

    const audio = createAudioService({
      storage: targetStorage,
      createAudioElement: () => null,
      createAudioContext: () => null,
      bindGlobalEvents: false,
    });
    audio.applyRemotePrefs({ music: 0.4, sfx: 0.75, muted: false });
    expect(audio.getPrefs().music).toBeCloseTo(0.4, 2);
    expect(audio.getPrefs().sfx).toBeCloseTo(0.75, 2);
    audio.destroy();
  });

  it("normaliza arrays vazios e chaves null omitidos pelo Firebase RTDB em adoptPvpSnapshot", () => {
    const hostClient = makePvpClient();
    let capturedWire: PvpWireState | null = null;
    hostClient.battle.startMatch(
      { mode: "pvp", faction: "elf", heroId: "sylvaris", roomCode: "RT12" },
      {
        pvpRole: "host",
        opponentRace: "human",
        opponentHeroId: "aldric",
        rng: () => 0.2,
        onPublishPvpState: (w) => {
          capturedWire = w;
        },
      },
    );

    expect(capturedWire).not.toBeNull();
    // Simula comportamento real do Firebase RTDB ao remover arrays vazios e chaves null
    const rtdbStripped = JSON.parse(JSON.stringify(capturedWire)) as Record<string, unknown>;
    delete rtdbStripped.awaitingStart;
    delete rtdbStripped.log;
    for (const sideKey of ["host", "guest"]) {
      const p = rtdbStripped[sideKey] as Record<string, unknown>;
      delete p.board;
      delete p.graveyard;
      delete p.bcEvents;
      delete p.structure;
      delete p.hasteAuraUid;
    }

    const adopted = adoptPvpSnapshot(rtdbStripped as unknown as PvpWireState, "guest");
    expect(adopted.shouldStartMyTurn).toBe(false);
    expect(adopted.combatLog).toEqual([]);
    expect(adopted.state.player.board).toEqual([]);
    expect(adopted.state.player.graveyard).toEqual([]);
    expect(adopted.state.player.bcEvents).toEqual([]);
    expect(adopted.state.player.structure).toBeNull();
    expect(adopted.state.ai.board).toEqual([]);
    expect(adopted.state.ai.graveyard).toEqual([]);

    hostClient.battle.resetMatch();
    hostClient.audio.destroy();
  });
});
