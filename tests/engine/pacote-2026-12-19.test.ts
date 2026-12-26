import { describe, expect, it } from "vitest";
import { createStartedGame as createGame } from "./opening-helper";
import { readFileSync } from "node:fs";
import { endTurn, playCard, resolveAttackPhase, runAiTurn, startAttackPhase, startTurn } from "@engine/index";
import { CARDS_BY_ID } from "../../src/factions/index";
import { tutorialCoachStep } from "../../src/services/tutorialCoach";

function minion(uid: number, atk: number, hp: number, extra: Record<string, unknown> = {}) {
  return { uid, defId: "e1", name: `Capanga ${uid}`, race: "elf" as const, cost: 1, atk, def: 0, hp, maxHp: hp, baseAtk: atk, baseDef: 0, baseHp: hp, isSoul: false, taunt: false, counter: false, spellImmune: false, shieldNext: false, painMirror: false, generator: false, infiltratorTurns: 0, angelGuard: false, feedsOnDeath: false, deathSummon: null, oracleWatch: false, titanWard: false, structKeeper: false, structRepairEnd: false, tempTurn: null, canAttack: true, playedTurnStamp: 0, deathGain: false, deathWatchTurn: 0, diesAtEndOfTurn: false, isAlpha: false, doubleAttack: false, usedExtraAttack: false, tempDouble: null, lastMidnightDay: 0, moonBuffed: false, tempMoon: null, ...extra };
}

describe("pacote 2026-12-19 (Ricardo)", () => {
  it("Campeão Justiceiro: custo 6, corpo 5/5/7, grito 3 em área (modelo novo 2026-12-19)", () => {
    const c = CARDS_BY_ID.h6;
    expect([c.cost, c.atk, c.def, c.hp]).toEqual([6, 5, 5, 7]);
    expect(c.text).toContain("3 de dano");
    const st = createGame({ playerRace: "human", aiRace: "elf" });
    st.hour = 21; // noite: sem bônus da passiva humana
    st.player.elixir = 99;
    st.player.hand = [{ ...c }];
    st.ai.board.push(minion(901, 1, 20) as never);
    expect(playCard(st, "player", 0)).toBe(true);
    expect(st.ai.board[0].hp).toBe(17);
  });

  it("ataques automáticos sequenciais 4x2: 1º no 1º, 2º no 2º, resto no herói", () => {
    const st = createGame({ playerRace: "elf", aiRace: "human" });
    st.player.board = [minion(1, 5, 20), minion(2, 5, 20), minion(3, 4, 20), minion(4, 4, 20)] as never;
    st.ai.board = [minion(11, 0, 5), minion(12, 0, 5)] as never;
    const hp = st.ai.hp;
    startAttackPhase(st, "player");
    resolveAttackPhase(st, "player");
    expect(st.ai.board).toHaveLength(0);
    expect(st.ai.hp).toBe(hp - 8);
    const attacks = st.events.filter((e) => e.type === "attack" && !e.counter);
    expect(attacks.map((e) => (e as { targetUid: number | null }).targetUid)).toEqual([11, 12, null, null]);
  });

  it("tutorial 2: 3 de elixir → capanga; 2ª rodada → Capitão (grito) (Ricardo, 2026-12-22)", () => {
    const st = createGame({ playerRace: "human", tutorialPhase: 2 });
    const coach = (attackPhase = false) => tutorialCoachStep({ phase: 2, aiThinking: false, attackPhase, boardEmpty: st.player.board.length === 0, hour: st.hour, playerTurns: st.player.turnsTaken, playerBoard: st.player.board.length, enemyBoard: st.ai.board.length, handIds: st.player.hand.map((c) => c.id), playerBoardIds: st.player.board.map((m) => m.defId), elixir: st.player.elixir, heroPowerUsed: st.player.heroPowerUsed });
    const play = (id: string) => { const i = st.player.hand.findIndex((c) => c.id === id); expect(i).toBeGreaterThanOrEqual(0); expect(playCard(st, "player", i)).toBe(true); };
    expect(st.player.hand.map((c) => c.id)).toEqual(["h1", "h2", "h5", "h6", "h1"]);
    expect(st.player.elixir).toBe(3); // começa com 3 (Ricardo, 2026-12-22)
    expect(coach().highlightCardId).toBe("h1");
    expect(coach().message).toContain("3 de elixir");
    play("h1");
    expect(coach().highlightTarget).toBe("endTurn");
    endTurn(st, "player"); startTurn(st, "ai"); runAiTurn(st);
    // 2ª rodada: capanga com grito de guerra, pagável (elixir ajustado p/ 4).
    expect(st.player.turnsTaken).toBe(2);
    expect(st.player.elixir).toBeGreaterThanOrEqual(4);
    expect(coach().highlightCardId).toBe("h5");
    expect(coach().message).toContain("Capitão da Guarda");
    const defBefore = st.player.board.map((m) => m.def);
    play("h5");
    // Grito de dia: +2 base +3 passiva humana = +5 DEF nos outros aliados.
    const others = st.player.board.filter((m) => m.defId !== "h5");
    others.forEach((m, i) => expect(m.def).toBe(defBefore[i] + 5));
    expect(coach().message).toContain("Viu o grito do Capitão");
    expect(coach().followUp?.message).toContain("Fase de ataques");
    expect(coach().followUp?.highlightTarget).toBe("endTurn");
    startAttackPhase(st, "player");
    expect(coach(true).message).not.toContain("Viu o grito");
  });

  it("tutorial 3 começa pelo relógio; cada fase ensina o poder do herói", () => {
    const base = { aiThinking: false, attackPhase: false, boardEmpty: true, hour: 12, playerTurns: 1, playerBoard: 0, enemyBoard: 0, handIds: ["v1"], elixir: 3, heroPowerUsed: false };
    expect(tutorialCoachStep({ ...base, phase: 3 }).message).toContain("relógio");
    expect(tutorialCoachStep({ ...base, phase: 3 }).message).toContain("3 horas");
    expect(tutorialCoachStep({ ...base, phase: 1, playerTurns: 4, boardEmpty: false, playerBoard: 1, handIds: [] }).message).toContain("Visão da Floresta");
    expect(tutorialCoachStep({ ...base, phase: 2, playerTurns: 5, boardEmpty: false, playerBoard: 2, handIds: [] }).message).toContain("Eco de Guerra");
    expect(tutorialCoachStep({ ...base, phase: 3, playerTurns: 3, boardEmpty: false, playerBoard: 2, handIds: [] }).message).toContain("Sacrifício Sanguinário");
    expect(tutorialCoachStep({ ...base, phase: 4, hour: 21, playerTurns: 2, boardEmpty: false, playerBoard: 1, handIds: [], elixir: 2 }).message).toContain("Apressar a Lua");
  });

  it("sem histórico à esquerda na tela de batalha", () => {
    const src = readFileSync("src/screens/BattleScreen.tsx", "utf8");
    expect(src).not.toContain("g5c-history");
    expect(src).not.toContain("Histórico de jogadas");
  });
});
