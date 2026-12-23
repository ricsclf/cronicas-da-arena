import { describe, expect, it } from "vitest";
import { createStartedGame as createGame } from "./opening-helper";
import { CARDS_BY_ID } from "@factions/index";
import { createMinionFromCard, killMinion, performAttack, playCard, startAttackPhase, startTurn } from "@engine/index";
import { createProgressionService } from "../../src/services/progression";

function game() {
  return createGame({ playerRace: "human", aiRace: "elf", difficulty: "medio", rng: () => 0 });
}
function put(st: ReturnType<typeof game>, side: "player" | "ai", id: string, over: Record<string, unknown> = {}) {
  const m = createMinionFromCard(st, CARDS_BY_ID[id]);
  Object.assign(m, over);
  st[side].board.push(m);
  return m;
}

describe("Auditoria geral 2026-12-16 — regressões", () => {
  it("combate 5 de vida × 2 de vida: defensor que sobrevive pela DEF revida com o ATK dele", () => {
    const st = game();
    const att = put(st, "player", "h1", { atk: 2, def: 3, hp: 5, maxHp: 5, canAttack: true });
    const def = put(st, "ai", "e1", { atk: 9, def: 2, hp: 2, maxHp: 2 });
    startAttackPhase(st, "player");
    expect(performAttack(st, "player", att.uid, { type: "minion", minionUid: def.uid })).toBe(true);
    expect(def.hp).toBe(2); // DEF absorveu os 2
    expect(st.player.board.find((m) => m.uid === att.uid)).toBeUndefined(); // revide 9-3=6 > 5
  });

  it("defensor que morre não revida", () => {
    const st = game();
    const att = put(st, "player", "h1", { atk: 5, def: 0, hp: 5, maxHp: 5, canAttack: true });
    const def = put(st, "ai", "e1", { atk: 9, def: 0, hp: 2, maxHp: 2 });
    startAttackPhase(st, "player");
    performAttack(st, "player", att.uid, { type: "minion", minionUid: def.uid });
    expect(st.ai.board).toHaveLength(0);
    expect(att.hp).toBe(5);
  });

  it("Convocadora: invocado no início do turno não ataca no mesmo turno", () => {
    const st = game();
    put(st, "player", "w11");
    startTurn(st, "player", { rng: () => 0 });
    const summoned = st.player.board.find((m) => m.defId !== "w11");
    expect(summoned).toBeTruthy();
    expect(summoned!.canAttack).toBe(false);
  });

  it("Glutão herda ATK, DEF e Vida; Cavaleiro invoca Servo 3/1/1", () => {
    const st = game();
    st.player.elixir = 10;
    put(st, "player", "v1", { atk: 2, def: 1, hp: 3, maxHp: 3 });
    st.player.hand = [CARDS_BY_ID["v11"]];
    const before = { ...CARDS_BY_ID["v11"] };
    expect(playCard(st, "player", 0)).toBe(true);
    const glutao = st.player.board.find((m) => m.defId === "v11")!;
    expect(glutao.atk).toBe((before.atk ?? 0) + 2);
    expect(glutao.def).toBe((before.def ?? 0) + 1);
    expect(glutao.hp).toBe((before.hp ?? 0) + 3);

    const cav = put(st, "player", "v18");
    killMinion(st, st.player, cav);
    const servo = st.player.board.find((m) => m.name === "Servo do Véu")!;
    expect([servo.atk, servo.def, servo.hp]).toEqual([3, 1, 1]);
  });

  it("gacha: giros grátis parciais abatem o pacote de 10", () => {
    const map = new Map<string, string>();
    const storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); } };
    const svc = createProgressionService({ storage, rng: () => 0 } as never);
    const prog = svc.getSnapshot().prog as unknown as Record<string, unknown>;
    // estado inicial: elfos desbloqueados; injeta ouro e 5 giros grátis via snapshot mutável
    (prog as { gold: number }).gold = 100;
    (prog as { freePulls: Record<string, number> }).freePulls.elf = 5;
    const res = svc.pullGacha("elf", 10);
    expect(res.ok).toBe(true);
    expect(svc.getSnapshot().prog.gold).toBe(50);
    expect(svc.getSnapshot().prog.freePulls.elf).toBe(0);
  });
});
