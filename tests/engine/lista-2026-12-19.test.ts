import { describe, expect, it } from "vitest";
import { createStartedGame as createGame } from "./opening-helper";
import { readFileSync } from "node:fs";
import { endTurn, executePendingTarget, playCard, runAiTurn, startAttackPhase, startTurn, useHeroPower } from "@engine/index";
import { CARDS_BY_ID, CARDS_BY_FACTION } from "../../src/factions/index";
import { tutorialCoachStep } from "../../src/services/tutorialCoach";
import { victoryTitle } from "../../src/services/victory";
import { CARD_RARITY } from "../../src/services/progression";

function minion(uid: number, extra: Record<string, unknown> = {}) {
  return { uid, defId: "e10", name: `Capanga ${uid}`, race: "elf" as const, cost: 4, atk: 1, def: 7, hp: 10, maxHp: 10, baseAtk: 1, baseDef: 7, baseHp: 10, isSoul: false, taunt: false, counter: false, spellImmune: false, shieldNext: false, painMirror: false, generator: false, infiltratorTurns: 0, angelGuard: false, feedsOnDeath: false, deathSummon: null, oracleWatch: false, titanWard: false, structKeeper: false, structRepairEnd: false, tempTurn: null, canAttack: true, playedTurnStamp: 0, deathGain: false, deathWatchTurn: 0, diesAtEndOfTurn: false, isAlpha: false, doubleAttack: false, usedExtraAttack: false, tempDouble: null, lastMidnightDay: 0, moonBuffed: false, tempMoon: null, ...extra };
}

describe("lista 2026-12-19 (Ricardo)", () => {
  it("tutorial 1 circula o elixir numa mensagem e depois apaga; eterianos circulam o relógio idem", () => {
    const base = { aiThinking: false, attackPhase: false, boardEmpty: true, hour: 6, playerTurns: 1, playerBoard: 0, enemyBoard: 0, handIds: ["e1"], elixir: 1, heroPowerUsed: false };
    expect(tutorialCoachStep({ ...base, phase: 1 }).highlightTarget).toBe("elixir");
    expect(tutorialCoachStep({ ...base, phase: 1, playerTurns: 1, playerBoard: 1, boardEmpty: false }).highlightTarget).toBe("endTurn"); // 2026-12-22: circula o passar turno
    expect(tutorialCoachStep({ ...base, phase: 3, hour: 12, handIds: ["v1"] }).highlightTarget).toBe("clock");
    expect(tutorialCoachStep({ ...base, phase: 3, hour: 15, playerTurns: 1, playerBoard: 1, boardEmpty: false }).highlightTarget).toBe("clock"); // 2026-12-22: circula o horário ao falar dele
  });

  it("vitória por raça: Orcs venceram etc., inclusive quando o adversário vence", () => {
    expect(victoryTitle("win", "werewolf", "human")).toBe("Orcs venceram!");
    expect(victoryTitle("win", "elf", "human")).toBe("Elfos venceram!");
    expect(victoryTitle("lose", "elf", "dwarf")).toBe("Anões venceram!");
    expect(victoryTitle("lose", "human", "vampire")).toBe("Eterianos venceram!");
    expect(victoryTitle("draw", "human", "elf")).toBe("Empate na Arena");
  });

  it("tutorial anões (fase 5): custo 1 → custo 2 → estrutura pelo poder do herói, cristal gasto ao encerrar", () => {
    const st = createGame({ playerRace: "dwarf", tutorialPhase: 5 });
    const coach = (attackPhase = false) => tutorialCoachStep({ phase: 5, aiThinking: false, attackPhase, boardEmpty: st.player.board.length === 0, hour: st.hour, playerTurns: st.player.turnsTaken, playerBoard: st.player.board.length, enemyBoard: st.ai.board.length, handIds: st.player.hand.map((c) => c.id), elixir: st.player.elixir, heroPowerUsed: st.player.heroPowerUsed, hasStructure: Boolean(st.player.structure), structureName: st.player.structure?.name, structureDurability: st.player.structure?.durability, structureMaxDurability: st.player.structure?.maxDurability });
    const play = (id: string) => { const i = st.player.hand.findIndex((c) => c.id === id); expect(i).toBeGreaterThanOrEqual(0); expect(playCard(st, "player", i)).toBe(true); };
    expect(st.player.hand.map((c) => c.id)).toEqual(["d1", "d4", "ds1", "d6", "d8"]);
    expect(coach().highlightCardId).toBe("d1");
    expect(coach().message).toContain("estrutura");
    play("d1"); endTurn(st, "player"); startTurn(st, "ai"); runAiTurn(st);
    expect(coach().highlightCardId).toBe("d4");
    play("d4"); endTurn(st, "player"); startTurn(st, "ai"); runAiTurn(st);
    expect(st.player.elixir).toBeGreaterThanOrEqual(3);
    expect(coach().message).toContain("Habilidade do herói");
    expect(useHeroPower(st, st.player)).toBe(true);
    expect(st.player.structure).not.toBeNull();
    expect(st.player.structure!.durability).toBe(3);
    expect(coach().message).toContain("cristais");
    startAttackPhase(st, "player");
    expect(st.player.structure!.durability).toBe(2); // ativou e gastou 1 cristal
    expect(coach(true).message).toContain("2/3");
  });

  it("estrutura fica no campo junto dos capangas, com cristais cheios/vazios (tela)", () => {
    const src = readFileSync("src/screens/BattleScreen.tsx", "utf8");
    expect(src).toContain("g5c-structure-crystals");
    expect(src).toContain("is-full");
    expect(src).toContain("is-empty");
    // dentro da raia (g5c-lane), antes dos capangas — não fora do campo
    expect(src.indexOf('className="g5c-lane"')).toBeLessThan(src.indexOf("<StructureCard"));
    const css = readFileSync("src/styles/battle.css", "utf8");
    expect(css).toContain(".g5c-crystal.is-full");
    expect(css).toContain(".g5c-crystal.is-empty");
    expect(css).toContain("is-tutorial-circled");
  });

  it("animação de ataque levemente mais demorada e DEF/Vida caindo visíveis", () => {
    const css = readFileSync("src/styles/battle.css", "utf8");
    expect(css).toContain("animation-duration: 0.95s");
    expect(css).toContain("g5c-stat-drop");
    const battle = readFileSync("src/services/battle.ts", "utf8");
    expect(battle).toContain("DEF −${ev.blocked} · Vida −${ev.amount}");
    expect(battle).toContain("delay + 1350");
  });

  it("Reparo Rápido: +1 elixir e compra só 1 carta", () => {
    const c = CARDS_BY_ID.ds1;
    expect(c.text).toBe("Ganhe +1 de elixir e compre 1 carta.");
    const st = createGame({ playerRace: "dwarf", aiRace: "human" });
    st.player.elixir = 0;
    st.player.hand = [{ ...c }];
    const deckBefore = st.player.deck.length;
    expect(playCard(st, "player", 0)).toBe(true);
    expect(st.player.elixir).toBe(1);
    expect(st.player.hand).toHaveLength(1); // comprou exatamente 1
    expect(st.player.deck.length).toBe(deckBefore - 1);
  });

  it("feitiços perfurantes: nomes, custos por raça, pool/deck/gacha", () => {
    const expected: Record<string, [string, number, string]> = {
      hs11: ["Lança da Coroa", 4, "piercingSingle"], hs12: ["Saraivada da Coroa", 6, "piercingAoe"],
      es11: ["Flecha Perfurante", 5, "piercingSingle"], es12: ["Chuva de Flechas Perfurantes", 5, "piercingAoe"],
      ws11: ["Presa Perfurante", 5, "piercingSingle"], ws12: ["Garras do Clã", 6, "piercingAoe"],
      vs11: ["Lâmina Etérea", 4, "piercingSingle"], vs12: ["Estilhaços Etéreos", 5, "piercingAoe"],
      ds11: ["Projétil Rúnico", 5, "piercingSingle"], ds12: ["Saraivada Rúnica", 7, "piercingAoe"],
    };
    for (const [id, [name, cost, spell]] of Object.entries(expected)) {
      const c = CARDS_BY_ID[id];
      expect(c, id).toBeTruthy();
      expect([c.name, c.cost, c.spell]).toEqual([name, cost, spell]);
      expect(c.text).toContain(spell === "piercingSingle" ? "5 de dano" : "3 de dano");
      expect(c.text).toContain("ignorando DEF e escudos");
      expect(CARD_RARITY[id]).toBe("incomum"); // entra no gacha
    }
    for (const cards of Object.values(CARDS_BY_FACTION)) {
      expect(cards.filter((c) => c.kind === "minion")).toHaveLength(18);
      expect(cards.filter((c) => c.kind === "spell")).toHaveLength(12); // pool do montador
    }
  });

  it("perfurante single: 5 direto na Vida, DEF e escudo intactos; imunidade a feitiços vale", () => {
    const st = createGame({ playerRace: "human", aiRace: "elf" });
    st.player.elixir = 99;
    st.ai.board = [minion(901, { shieldNext: true }), minion(902, { spellImmune: true })] as never;
    st.player.hand = [{ ...CARDS_BY_ID.hs11 }];
    expect(playCard(st, "player", 0)).toBe(true);
    expect(st.pendingTarget?.action).toBe("piercingShot");
    // Guardião imune não é alvo válido do feitiço
    expect(executePendingTarget(st, 902)).toBe(false);
    expect(executePendingTarget(st, 901)).toBe(true);
    const t = st.ai.board.find((m) => m.uid === 901)!;
    expect(t.hp).toBe(5); // 10 - 5 perfurante
    expect(t.def).toBe(7); // DEF ignorada, não consumida
    expect(t.shieldNext).toBe(true); // escudo ignorado, não gasto
  });

  it("perfurante em área: 3 em todos os capangas inimigos ignorando DEF/escudos, imune poupado", () => {
    const st = createGame({ playerRace: "elf", aiRace: "human" });
    st.player.elixir = 99;
    st.ai.board = [minion(911, { shieldNext: true }), minion(912), minion(913, { spellImmune: true })] as never;
    st.player.hand = [{ ...CARDS_BY_ID.es12 }];
    expect(playCard(st, "player", 0)).toBe(true);
    const by = (uid: number) => st.ai.board.find((m) => m.uid === uid)!;
    expect(by(911).hp).toBe(7);
    expect(by(911).def).toBe(7);
    expect(by(911).shieldNext).toBe(true);
    expect(by(912).hp).toBe(7);
    expect(by(913).hp).toBe(10); // imune a feitiços
  });
});
