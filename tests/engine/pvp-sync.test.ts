import { describe, expect, it } from "vitest";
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
        initialWireState: v1,
        rng: () => 0.4,
        onPublishPvpState: (wire) => {
          wireLog.push(wire);
        },
      },
    );

    expect(guestClient.battle.getSnapshot().phase).toBe("remote-waiting");
    expect(guestClient.battle.getSnapshot().state?.player.race).toBe("human");
    expect(guestClient.battle.getSnapshot().state?.ai.race).toBe("elf");

    // Host joga uma carta jogável da mão -> publica v2
    const hostHand = hostClient.battle.getSnapshot().state!.player.hand;
    const hostElixir = hostClient.battle.getSnapshot().state!.player.elixir;
    const playableIdx = hostHand.findIndex((c) => c.kind === "minion" && c.cost <= hostElixir);
    if (playableIdx >= 0) {
      expect(hostClient.battle.playHandCard(playableIdx)).toBe(true);
      const afterPlayWire = wireLog[wireLog.length - 1];
      expect(guestClient.battle.adoptRemoteSnapshot(afterPlayWire)).toBe(true);
      expect(guestClient.battle.getSnapshot().state!.ai.board.length).toBeGreaterThanOrEqual(1);
    }

    // Host passa o turno -> publica awaitingStart = "guest"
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
});
