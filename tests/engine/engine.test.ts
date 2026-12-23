import fs from "node:fs";
import { createStartedGame as createGame } from "./opening-helper";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ALL_CARDS, CARDS_BY_ID, HEROES_BY_ID } from "@factions/index";
import { advanceClock, advanceGameClock, damageMinion, defaultDeckIds, endTurn, executePendingTarget, performAttack, playCard, runAiTurn, startAttackPhase, startTurn, useHeroPower } from "@engine/index";
import { createSeededRng } from "./legacy-harness";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_DIR = path.resolve(__dirname, "..", "..", "src", "engine");

describe("Motor Puro TS (Regras e Cobertura Estrutural)", () => {
  it("não referencia DOM/window no código-fonte de src/engine/", () => {
    const files = fs.readdirSync(ENGINE_DIR).filter((f) => f.endsWith(".ts"));
    expect(files.length).toBeGreaterThanOrEqual(7);
    for (const f of files) {
      const src = fs.readFileSync(path.join(ENGINE_DIR, f), "utf8");
      expect(src).not.toMatch(/\b(document|window|localStorage|setTimeout|HTMLElement)\b/);
    }
  });

  it("trata 100% dos bc, spell e poderes de herói presentes no catálogo JSON", () => {
    const abilitiesSrc = fs.readFileSync(path.join(ENGINE_DIR, "abilities.ts"), "utf8");
    const distinctBc = new Set(ALL_CARDS.map((c) => c.bc).filter(Boolean) as string[]);
    const distinctSpell = new Set(ALL_CARDS.map((c) => c.spell).filter(Boolean) as string[]);
    const distinctPower = new Set(Object.values(HEROES_BY_ID).map((h) => h.power));

    for (const bc of distinctBc) {
      expect(abilitiesSrc, `bc ausente: ${bc}`).toContain(`case "${bc}"`);
    }
    for (const spell of distinctSpell) {
      expect(abilitiesSrc, `spell ausente: ${spell}`).toContain(`case "${spell}"`);
    }
    for (const power of distinctPower) {
      expect(abilitiesSrc, `power ausente: ${power}`).toMatch(
        new RegExp(`("${power}"|\\bdraw2\\b)`)
      );
    }
  });

  it("é 100% determinístico com a mesma seed", () => {
    const run = (seed: number) => {
      const rng = createSeededRng(seed);
      const st = createGame({
        playerRace: "human",
        aiRace: "werewolf",
        difficulty: "dificil",
        rng,
      });
      st.player.elixir = 9;
      playCard(st, "player", 0, undefined, { rng, autoPickTargets: true });
      startAttackPhase(st, "player", { rng });
      endTurn(st, "player");
      startTurn(st, "ai", { rng });
      runAiTurn(st, { rng });
      return JSON.stringify(st);
    };

    expect(run(42)).toBe(run(42));
    expect(run(42)).not.toBe(run(99));
  });

  it("DEF-escudo absorve dano antes da Vida, é consumível e nunca regenera sozinha", () => {
    const rng = createSeededRng(7);
    const st = createGame({ playerRace: "human", aiRace: "elf", rng });
    st.player.hand = [{ ...CARDS_BY_ID.h4 }]; // 3/3/3 com Provocação
    st.player.elixir = 10;
    playCard(st, "player", 0, undefined, { rng });
    const m = st.player.board[0];
    const startDef = m.def;
    const startHp = m.hp;

    // Golpe menor que DEF: só consome DEF
    damageMinion(st, st.player, m, 2, "Teste");
    expect(m.def).toBe(startDef - 2);
    expect(m.hp).toBe(startHp);

    // Próximo golpe atravessa o restante da DEF e entra na Vida
    const restDef = m.def;
    damageMinion(st, st.player, m, restDef + 2, "Teste 2");
    expect(m.def).toBe(0);
    expect(m.hp).toBe(startHp - 2);

    // Virar o turno NÃO regenera DEF
    endTurn(st, "player");
    startTurn(st, "ai", { rng });
    endTurn(st, "ai");
    startTurn(st, "player", { rng });
    expect(st.player.board[0].def).toBe(0);
  });

  it("suporta fluxo interativo via pendingTarget serializável (ex.: Sentinela do Juízo)", () => {
    const rng = createSeededRng(11);
    const st = createGame({ playerRace: "elf", aiRace: "human", rng });
    // Colocar dois inimigos no campo da IA
    st.ai.hand = [{ ...CARDS_BY_ID.h1 }, { ...CARDS_BY_ID.h2 }];
    st.ai.elixir = 10;
    playCard(st, "ai", 0, undefined, { rng });
    playCard(st, "ai", 0, undefined, { rng });
    const targetUid = st.ai.board[1].uid;
    const initialHp = st.ai.board[1].hp;
    const initialDef = st.ai.board[1].def;

    st.player.hand = [{ ...CARDS_BY_ID.e9 }]; // Sentinela do Juízo (6 dano em alvo)
    st.player.elixir = 10;
    playCard(st, "player", 0, undefined, { rng, autoPickTargets: false });

    expect(st.pendingTarget).not.toBeNull();
    expect(st.pendingTarget?.action).toBe("snipe4");

    const ok = executePendingTarget(st, targetUid, { rng });
    expect(ok).toBe(true);
    expect(st.pendingTarget).toBeNull();
    // 6 de dano consumiu DEF + HP
    const after = st.ai.board.find((m) => m.uid === targetUid);
    if (after) {
      expect(after.hp).toBeLessThan(initialHp);
    } else {
      expect(initialDef + initialHp).toBeLessThanOrEqual(6);
    }
  });

  it("executa fases de ataque e derrota por combate / dano direto", () => {
    const rng = createSeededRng(21);
    const st = createGame({
      playerRace: "human",
      aiRace: "elf",
      playerDeckIds: defaultDeckIds("human"),
      aiDeckIds: defaultDeckIds("elf"),
      rng,
    });
    st.ai.hp = 5;
    st.player.hand = [{ ...CARDS_BY_ID.h1 }, { ...CARDS_BY_ID.h3 }];
    st.player.elixir = 10;
    playCard(st, "player", 0, undefined, { rng });
    playCard(st, "player", 0, undefined, { rng }); // Arauto libera ataque no mesmo turno

    expect(st.player.board[0].canAttack).toBe(true);
    startAttackPhase(st, "player", { rng });
    performAttack(st, "player", st.player.board[0].uid, { type: "hero" });
    expect(st.ai.hp).toBe(5 - (CARDS_BY_ID.h1.atk ?? 0));
  });

  it("relógio 24h ativa e reverte Meia-Noite corretamente", () => {
    const rng = createSeededRng(33);
    const st = createGame({ playerRace: "werewolf", aiRace: "human", startingHour: 21, rng });
    st.player.hand = [{ ...CARDS_BY_ID.w1 }];
    st.player.elixir = 10;
    playCard(st, "player", 0, undefined, { rng });
    const baseAtk = st.player.board[0].atk;

    // Apressar a Lua: 21h -> 00h
    useHeroPower(st, st.player, undefined, { rng });
    expect(st.hour).toBe(0);
    expect(st.day).toBe(2);
    expect(st.player.board[0].atk).toBe(baseAtk + 3);

    // Avança +3h (03h): janela 00h–06h segue aberta (2º turno), bônus fica
    advanceGameClock(st, 3, "Teste");
    expect(st.hour).toBe(3);
    expect(st.player.board[0].atk).toBe(baseAtk + 3);
    // 03h -> 06h: janela fecha, bônus cai
    advanceGameClock(st, 3, "Teste");
    expect(st.hour).toBe(6);
    expect(st.player.board[0].atk).toBe(baseAtk);
  });

  it("Matriarca/Alfa já em campo ativam na janela 00h–06h e expiram ao sair", () => {
    const rng = createSeededRng(44);
    const st = createGame({ playerRace: "werewolf", aiRace: "human", startingHour: 21, rng });
    st.player.hand = [{ ...CARDS_BY_ID.w1 }, { ...CARDS_BY_ID.w7 }, { ...CARDS_BY_ID.w8 }];
    st.player.elixir = 20;
    playCard(st, "player", 0, undefined, { rng });
    playCard(st, "player", 0, undefined, { rng }); // Matriarca às 21h
    playCard(st, "player", 0, undefined, { rng }); // Alfa às 21h
    const bases = st.player.board.map((m) => ({ atk: m.atk, def: m.def, hp: m.hp }));
    expect(st.player.board.every((m) => !m.doubleAttack && !m.tempDouble)).toBe(true);

    // 21h -> 00h: janela abre com Matriarca/Alfa já em campo
    advanceGameClock(st, 3, "Teste");
    expect(st.hour).toBe(0);
    for (const [i, m] of st.player.board.entries()) {
      expect(m.doubleAttack).toBe(true);
      // passiva +3/+3/+3 primeiro, depois o Alfa dobra o total
      expect(m.atk).toBe((bases[i].atk + 3) * 2);
      expect(m.def).toBe((bases[i].def + 3) * 2);
      expect(m.hp).toBe((bases[i].hp + 3) * 2);
    }
    // 00h -> 03h: janela segue aberta (2º turno), sem dobrar de novo
    advanceGameClock(st, 3, "Teste");
    expect(st.hour).toBe(3);
    for (const [i, m] of st.player.board.entries()) {
      expect(m.doubleAttack).toBe(true);
      expect(m.atk).toBe((bases[i].atk + 3) * 2);
    }
    // 03h -> 06h: janela fecha, efeitos expiram por completo
    advanceGameClock(st, 3, "Teste");
    expect(st.hour).toBe(6);
    for (const [i, m] of st.player.board.entries()) {
      expect(m.doubleAttack).toBe(false);
      expect(m.tempDouble).toBeNull();
      expect(m.atk).toBe(bases[i].atk);
      expect(m.def).toBe(bases[i].def);
      expect(m.hp).toBe(bases[i].hp);
    }
  });

  it("fim de rodada (advanceClock) também ativa Matriarca já em campo às 00h", () => {
    const rng = createSeededRng(45);
    const st = createGame({ playerRace: "werewolf", aiRace: "human", startingHour: 21, rng });
    st.player.hand = [{ ...CARDS_BY_ID.w7 }];
    st.player.elixir = 20;
    playCard(st, "player", 0, undefined, { rng });
    expect(st.player.board[0].doubleAttack).toBe(false);
    advanceClock(st);
    expect(st.hour).toBe(0);
    expect(st.player.board[0].doubleAttack).toBe(true);
  });
});
