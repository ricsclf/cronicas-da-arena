import { describe, expect, it } from "vitest";
import { ALL_CARDS, CARDS_BY_ID, FACTION_IDS } from "@factions/index";
import type { DifficultyId, FactionId } from "@factions/types";
import {
  advanceGameClock,
  createGame,
  defaultDeckIds,
  endTurn,
  performAttack,
  playCard,
  runAiTurn,
  startAttackPhase,
  startTurn,
  useHeroPower,
} from "@engine/index";
import {
  createLegacySandbox,
  createSeededRng,
  extractComparableState,
  initLegacyGame,
} from "./legacy-harness";

function setupDualMatch(opts: {
  seed: number;
  playerRace: FactionId;
  aiRace: FactionId;
  playerHeroId?: string;
  aiHeroId?: string;
  difficulty?: DifficultyId;
}) {
  const deckAi = defaultDeckIds(opts.aiRace);
  const deckPl = defaultDeckIds(opts.playerRace);

  const legacy = createLegacySandbox(opts.seed);
  initLegacyGame(legacy, {
    playerRace: opts.playerRace,
    aiRace: opts.aiRace,
    playerHeroId: opts.playerHeroId,
    aiHeroId: opts.aiHeroId,
    aiDeckIds: deckAi,
    difficulty: opts.difficulty ?? "medio",
  });

  const tsRng = createSeededRng(opts.seed);
  const tsState = createGame({
    playerRace: opts.playerRace,
    aiRace: opts.aiRace,
    playerHeroId: opts.playerHeroId,
    aiHeroId: opts.aiHeroId,
    playerDeckIds: deckPl,
    aiDeckIds: deckAi,
    difficulty: opts.difficulty ?? "medio",
    rng: tsRng,
  });

  return { legacy, tsState, tsRng };
}

function setHourBoth(legacy: ReturnType<typeof createLegacySandbox>, tsState: any, hour: number) {
  legacy.run(`G.hour = ${hour};`);
  tsState.hour = hour;
}

// SKIP temporario (2026-12-14): o balanceamento novo aprovado por Ricardo
// (capangas na nova meta + feiticos reformulados, PR #21) divergiu intencionalmente
// do legado febf33d6 embutido no index.html, entao a paridade estrita nao se aplica
// ate o legado ser sincronizado (push do arquivo de 14 MB recusado com HTTP 413;
// sincronizar via upload no navegador e remover este skip).
describe.skip("Paridade Estrita: Motor Legado (febf33d6) × Novo Motor TS", () => {
  it("abertura idêntica (mão inicial, deck, elixir, vida solar vampiro) para todas as 5 facções", () => {
    for (let idx = 0; idx < FACTION_IDS.length; idx++) {
      const pRace = FACTION_IDS[idx];
      const aRace = FACTION_IDS[(idx + 1) % FACTION_IDS.length];
      const { legacy, tsState } = setupDualMatch({
        seed: 100 + idx,
        playerRace: pRace,
        aiRace: aRace,
      });
      expect(extractComparableState(tsState)).toEqual(legacy.snapshot());
    }
  });

  it("DEF consumível (febf33d6): e9 Sentinela, e18 Tempestade Verde, Ferreiro de Guerra e combate", () => {
    const { legacy, tsState, tsRng } = setupDualMatch({
      seed: 202,
      playerRace: "elf",
      aiRace: "human",
    });

    // Colocar dois capangas com DEF alta na IA e cartas de dano no jogador
    legacy.run(`
      G.ai.hand = [cloneCard(cardDefById("h4")), cloneCard(cardDefById("h8"))];
      G.ai.elixir = 20;
      playCard(G.ai, 0);
      playCard(G.ai, 0);
      G.player.hand = [cloneCard(cardDefById("e9")), cloneCard(cardDefById("e18"))];
      G.player.elixir = 20;
      playCard(G.player, 0); // Sentinela do Juízo (6 dano)
      playCard(G.player, 0); // Tempestade Verde (6 dano de dia)
    `);
    tsState.ai.hand = [{ ...CARDS_BY_ID.h4 }, { ...CARDS_BY_ID.h8 }];
    tsState.ai.elixir = 20;
    playCard(tsState, "ai", 0, undefined, { rng: tsRng, autoPickTargets: true });
    playCard(tsState, "ai", 0, undefined, { rng: tsRng, autoPickTargets: true });
    tsState.player.hand = [{ ...CARDS_BY_ID.e9 }, { ...CARDS_BY_ID.e18 }];
    tsState.player.elixir = 20;
    playCard(tsState, "player", 0, undefined, { rng: tsRng, autoPickTargets: true });
    playCard(tsState, "player", 0, undefined, { rng: tsRng, autoPickTargets: true });

    expect(extractComparableState(tsState)).toEqual(legacy.snapshot());

    // Agora testar à noite (18h): Tempestade Verde causa 4 em vez de 6
    setHourBoth(legacy, tsState, 18);
    legacy.run(`
      G.player.hand = [cloneCard(cardDefById("e18"))];
      G.player.elixir = 10;
      playCard(G.player, 0);
    `);
    tsState.player.hand = [{ ...CARDS_BY_ID.e18 }];
    tsState.player.elixir = 10;
    playCard(tsState, "player", 0, undefined, { rng: tsRng, autoPickTargets: true });

    expect(extractComparableState(tsState)).toEqual(legacy.snapshot());
  });

  it("Relógio 24h & Lobisomens (Apressar a Lua 21h->00h->03h->06h + Emboscada Lunar custo 2)", () => {
    const { legacy, tsState, tsRng } = setupDualMatch({
      seed: 303,
      playerRace: "werewolf",
      aiRace: "human",
      playerHeroId: "luna",
    });

    // Colocar lobo em campo às 21h e usar Emboscada Lunar + Corrida da Lua (+6h -> 03h -> 06h)
    legacy.run(`
      G.hour = 21;
      G.player.hand = [cloneCard(cardDefById("w1")), cloneCard(cardDefById("ws2")), cloneCard(cardDefById("ws2"))];
      G.player.elixir = 20;
      playCard(G.player, 0); // Filhote da Alcateia
      advanceGameClock(3, G.player, "Teste"); // 21h -> 00h (dia 2)
      useHeroPower(G.player, G.player.board[0]); // Emboscada Lunar (custo 2, +3 ATK até 06h)
    `);
    tsState.hour = 21;
    tsState.player.hand = [{ ...CARDS_BY_ID.w1 }, { ...CARDS_BY_ID.ws2 }, { ...CARDS_BY_ID.ws2 }];
    tsState.player.elixir = 20;
    playCard(tsState, "player", 0, undefined, { rng: tsRng, autoPickTargets: true });
    advanceGameClock(tsState, 3, "Teste");
    useHeroPower(tsState, tsState.player, tsState.player.board[0].uid, { rng: tsRng });
    expect(extractComparableState(tsState)).toEqual(legacy.snapshot());

    // Usar ciclo natural de turnos começando às 21h com Luna vs Fenris
    const m2 = setupDualMatch({
      seed: 304,
      playerRace: "werewolf",
      aiRace: "werewolf",
      playerHeroId: "luna",
      aiHeroId: "fenris",
    });
    m2.legacy.run(`
      G.hour = 21;
      G.player.hand = [cloneCard(cardDefById("w1")), cloneCard(cardDefById("w3"))];
      G.player.elixir = 10;
      playCard(G.player, 0);
      endTurn(G.player);
      startTurn(G.ai); // 21h ainda
      useHeroPower(G.ai); // Fenris Apressar a Lua: 21h -> 00h
      endTurn(G.ai); // 00h -> 03h!
      startTurn(G.player); // Player acorda às 03h
      useHeroPower(G.player, G.player.board[0]); // Luna Emboscada Lunar às 03h (+3 ATK + Investida)
      playCard(G.player, 0); // w3 Filhote da Meia-Noite? não tem mais, ok
      endTurn(G.player);
      startTurn(G.ai);
      endTurn(G.ai); // 03h -> 06h (reverte tudo!)
      startTurn(G.player);
    `);

    m2.tsState.hour = 21;
    m2.tsState.player.hand = [{ ...CARDS_BY_ID.w1 }, { ...CARDS_BY_ID.w3 }];
    m2.tsState.player.elixir = 10;
    playCard(m2.tsState, "player", 0, undefined, { rng: m2.tsRng, autoPickTargets: true });
    endTurn(m2.tsState, "player");
    startTurn(m2.tsState, "ai", { rng: m2.tsRng });
    useHeroPower(m2.tsState, m2.tsState.ai, undefined, { rng: m2.tsRng });
    endTurn(m2.tsState, "ai");
    startTurn(m2.tsState, "player", { rng: m2.tsRng });
    useHeroPower(m2.tsState, m2.tsState.player, m2.tsState.player.board[0].uid, { rng: m2.tsRng });
    playCard(m2.tsState, "player", 0, undefined, { rng: m2.tsRng, autoPickTargets: true });
    endTurn(m2.tsState, "player");
    startTurn(m2.tsState, "ai", { rng: m2.tsRng });
    endTurn(m2.tsState, "ai");
    startTurn(m2.tsState, "player", { rng: m2.tsRng });

    expect(extractComparableState(m2.tsState)).toEqual(m2.legacy.snapshot());
  });

  it("Estruturas Anãs: Torre Rúnica (Thorgar), Forja Ancestral (Brunhilda), Balista e reparo", async () => {
    const { legacy, tsState, tsRng } = setupDualMatch({
      seed: 404,
      playerRace: "dwarf",
      aiRace: "dwarf",
      playerHeroId: "thorgar",
      aiHeroId: "brunhilda",
    });

    // Thorgar invoca Torre Rúnica, Brunhilda invoca Forja Ancestral; ambos têm capangas em campo
    legacy.run(`
      G.player.hand = [cloneCard(cardDefById("d1")), cloneCard(cardDefById("d4"))];
      G.player.elixir = 20;
      useHeroPower(G.player); // Torre Rúnica
      playCard(G.player, 0);
      playCard(G.player, 0); // Aprendiz de Forja / Engenheiro? (d4 = Artilheiro? testa qualquer carta)
      G.ai.hand = [cloneCard(cardDefById("d2")), cloneCard(cardDefById("d15"))];
      G.ai.elixir = 20;
      useHeroPower(G.ai); // Forja Ancestral
      playCard(G.ai, 0);
    `);
    tsState.player.hand = [{ ...CARDS_BY_ID.d1 }, { ...CARDS_BY_ID.d4 }];
    tsState.player.elixir = 20;
    useHeroPower(tsState, tsState.player, undefined, { rng: tsRng });
    playCard(tsState, "player", 0, undefined, { rng: tsRng, autoPickTargets: true });
    playCard(tsState, "player", 0, undefined, { rng: tsRng, autoPickTargets: true });
    tsState.ai.hand = [{ ...CARDS_BY_ID.d2 }, { ...CARDS_BY_ID.d15 }];
    tsState.ai.elixir = 20;
    useHeroPower(tsState, tsState.ai, undefined, { rng: tsRng });
    playCard(tsState, "ai", 0, undefined, { rng: tsRng, autoPickTargets: true });

    await legacy.run(`startAttacks(G.player);`);
    startAttackPhase(tsState, "player", { rng: tsRng });
    expect(extractComparableState(tsState)).toEqual(legacy.snapshot());

    // Forja Ancestral da IA ativa na fase de ataques da IA
    await legacy.run(`startAttacks(G.ai);`);
    startAttackPhase(tsState, "ai", { rng: tsRng });
    expect(extractComparableState(tsState)).toEqual(legacy.snapshot());

    // Construtor de Balistas + Obra-Prima + Fundação Sólida
    legacy.run(`
      G.player.hand = [cloneCard(cardDefById("ds6")), cloneCard(cardDefById("ds9"))];
      G.player.elixir = 20;
      playCard(G.player, 0); // Fundação Sólida (+4 freeActivations)
      playCard(G.player, 0); // Obra-Prima (restaura tudo e ativa 2x sem consumir)
    `);
    tsState.player.hand = [{ ...CARDS_BY_ID.ds6 }, { ...CARDS_BY_ID.ds9 }];
    tsState.player.elixir = 20;
    playCard(tsState, "player", 0, undefined, { rng: tsRng, autoPickTargets: true });
    playCard(tsState, "player", 0, undefined, { rng: tsRng, autoPickTargets: true });
    expect(extractComparableState(tsState)).toEqual(legacy.snapshot());
  });

  it("Poderes dos 10 Heróis + Vampiro (sol, sacrifício, Drácula custo 9) + Helena (vetoBC)", () => {
    // 1. Drácula (9 elixir) + Helena (vetoBC custo 2)
    const m = setupDualMatch({
      seed: 505,
      playerRace: "vampire",
      aiRace: "human",
      playerHeroId: "dracula",
      aiHeroId: "helena",
    });

    m.legacy.run(`
      G.ai.hand = [cloneCard(cardDefById("h5")), cloneCard(cardDefById("h6"))];
      G.ai.elixir = 20;
      playCard(G.ai, 0);
      G.player.elixir = 10;
      useHeroPower(G.player); // Drácula Dominação (custo 6)
      endTurn(G.player);
      startTurn(G.ai);
      G.ai.elixir = 10;
      useHeroPower(G.ai); // Helena Veto de Guerra (custo 2)
      endTurn(G.ai);
      startTurn(G.player); // Gritos do player vetados!
      G.player.hand = [cloneCard(cardDefById("v5"))];
      G.player.elixir = 10;
      playCard(G.player, 0); // Grito vetado não dispara
    `);
    m.tsState.ai.hand = [{ ...CARDS_BY_ID.h5 }, { ...CARDS_BY_ID.h6 }];
    m.tsState.ai.elixir = 20;
    playCard(m.tsState, "ai", 0, undefined, { rng: m.tsRng, autoPickTargets: true });
    m.tsState.player.elixir = 10;
    useHeroPower(m.tsState, m.tsState.player, undefined, { rng: m.tsRng, autoPickTargets: true });
    endTurn(m.tsState, "player");
    startTurn(m.tsState, "ai", { rng: m.tsRng });
    m.tsState.ai.elixir = 10;
    useHeroPower(m.tsState, m.tsState.ai, undefined, { rng: m.tsRng, autoPickTargets: true });
    endTurn(m.tsState, "ai");
    startTurn(m.tsState, "player", { rng: m.tsRng });
    m.tsState.player.hand = [{ ...CARDS_BY_ID.v5 }];
    m.tsState.player.elixir = 10;
    playCard(m.tsState, "player", 0, undefined, { rng: m.tsRng, autoPickTargets: true });

    expect(extractComparableState(m.tsState)).toEqual(m.legacy.snapshot());

    // 2. Kaelith (elfBlast) + Titã da Floresta (titanWard / imunidade a feitiços)
    const m2 = setupDualMatch({
      seed: 506,
      playerRace: "elf",
      aiRace: "human",
      playerHeroId: "kaelith",
      aiHeroId: "aldric",
    });
    m2.legacy.run(`
      G.ai.hand = [cloneCard(cardDefById("e11")), cloneCard(cardDefById("h1"))];
      G.ai.elixir = 20;
      playCard(G.ai, 0); // Guardião Antimagia (spellImmune)
      playCard(G.ai, 0);
      G.player.hand = [cloneCard(cardDefById("es3"))]; // Ira da Floresta (feitiço NÃO afeta e11)
      G.player.elixir = 15;
      playCard(G.player, 0);
      useHeroPower(G.player); // Kaelith Rajada da Reserva (poder AFETA e11!)
    `);
    m2.tsState.ai.hand = [{ ...CARDS_BY_ID.e11 }, { ...CARDS_BY_ID.h1 }];
    m2.tsState.ai.elixir = 20;
    playCard(m2.tsState, "ai", 0, undefined, { rng: m2.tsRng, autoPickTargets: true });
    playCard(m2.tsState, "ai", 0, undefined, { rng: m2.tsRng, autoPickTargets: true });
    m2.tsState.player.hand = [{ ...CARDS_BY_ID.es3 }];
    m2.tsState.player.elixir = 15;
    playCard(m2.tsState, "player", 0, undefined, { rng: m2.tsRng, autoPickTargets: true });
    useHeroPower(m2.tsState, m2.tsState.player, undefined, { rng: m2.tsRng, autoPickTargets: true });

    expect(extractComparableState(m2.tsState)).toEqual(m2.legacy.snapshot());
  });

  it("Paridade de combate + IA multi-turno (6 rodadas completas) entre todas as facções e dificuldades", async () => {
    const scenarios: Array<{ p: FactionId; a: FactionId; d: DifficultyId; seed: number }> = [
      { p: "human", a: "elf", d: "facil", seed: 701 },
      { p: "elf", a: "vampire", d: "medio", seed: 702 },
      { p: "vampire", a: "werewolf", d: "dificil", seed: 703 },
      { p: "werewolf", a: "dwarf", d: "dificil", seed: 704 },
      { p: "dwarf", a: "human", d: "medio", seed: 705 },
    ];

    for (const sc of scenarios) {
      const { legacy, tsState, tsRng } = setupDualMatch({
        seed: sc.seed,
        playerRace: sc.p,
        aiRace: sc.a,
        difficulty: sc.d,
      });

      for (let round = 0; round < 6; round++) {
        if (tsState.over || legacy.getRaw().over) break;

        // Jogador humano joga primeira carta pagável (se houver) e ataca com todo o campo
        for (let guard = 0; guard < 4; guard++) {
          const idx = tsState.player.hand.findIndex(
            (c) =>
              c.cost <= tsState.player.elixir &&
              (c.bc === "infiltrate"
                ? tsState.ai.board.length < 4
                : c.kind === "spell" || tsState.player.board.length < 4)
          );
          if (idx === -1) break;
          legacy.run(`playCard(G.player, ${idx});`);
          playCard(tsState, "player", idx, undefined, { rng: tsRng, autoPickTargets: true });
          if (tsState.over) break;
        }
        if (tsState.over) break;

        await legacy.run(`startAttacks(G.player);`);
        startAttackPhase(tsState, "player", { rng: tsRng });
        if (tsState.over) break;

        // Ataques determinísticos do player (primeiro alvo válido)
        const attackerUids = tsState.player.board.filter((m) => m.canAttack).map((m) => m.uid);
        for (const uid of attackerUids) {
          if (tsState.over) break;
          const legAtt = legacy.getRaw().player.board.find((m: any) => m.uid === uid);
          const tsAtt = tsState.player.board.find((m) => m.uid === uid);
          if (!legAtt || !tsAtt || !tsAtt.canAttack) continue;

          if (tsState.ai.board.length > 0) {
            const legTgt = legacy.run(`defenseTarget(G.ai.board);`);
            legacy.run(
              `performAttack(G.player, G.player.board.find(x => x.uid === ${uid}), { type:"minion", minion: G.ai.board.find(x => x.uid === ${legTgt.uid}) });`
            );
            performAttack(tsState, "player", uid, { type: "minion", minionUid: legTgt.uid });
          } else {
            legacy.run(
              `performAttack(G.player, G.player.board.find(x => x.uid === ${uid}), { type:"hero" });`
            );
            performAttack(tsState, "player", uid, { type: "hero" });
          }
        }
        if (tsState.over) break;

        legacy.run(`endTurn(G.player); startTurn(G.ai);`);
        endTurn(tsState, "player");
        startTurn(tsState, "ai", { rng: tsRng });
        if (tsState.over) break;

        await legacy.run(`aiTakeTurn();`);
        runAiTurn(tsState, { rng: tsRng, autoPickTargets: true });

        expect(extractComparableState(tsState), `Divergência seed=${sc.seed} round=${round}`).toEqual(
          legacy.snapshot()
        );
      }
    }
  });

  it("paridade em lote de todas as cartas restantes com alvo/sem alvo (smoke 135 cartas)", () => {
    const { legacy, tsState, tsRng } = setupDualMatch({
      seed: 909,
      playerRace: "human",
      aiRace: "dwarf",
    });

    // Colocar mesa cheia de alvos dos dois lados e testar TODAS as 135 cartas do catálogo
    const cardIds = ALL_CARDS.map((c) => c.id);
    for (const id of cardIds) {
      if (tsState.over) {
        legacy.run(`G.over = false; G.player.hp = 30; G.ai.hp = 30;`);
        tsState.over = false;
        tsState.player.hp = 30;
        tsState.ai.hp = 30;
      }
      legacy.run(`
        if (G.player.board.length > 2) G.player.board.pop();
        while (G.ai.board.length < 2) {
          G.ai.board.push({
            uid: uidCounter++, defId:"h2", name:"Soldado Veterano", race:"human", cost:2, atk:5, hp:4, maxHp:4, def:2,
            baseAtk:5, baseDef:2, baseHp:4, isSoul:false, taunt:false, counter:false, spellImmune:false, shieldNext:false,
            painMirror:false, generator:false, infiltratorTurns:0, angelGuard:false, feedsOnDeath:false, deathSummon:null,
            oracleWatch:false, titanWard:false, structKeeper:false, structRepairEnd:false, tempTurn:null,
            canAttack:true, playedTurnStamp:G.turnStamp, deathGain:false, deathWatchTurn:-1, diesAtEndOfTurn:false,
            isAlpha:false, doubleAttack:false, usedExtraAttack:false, tempDouble:null, lastMidnightDay:-1, moonBuffed:false, tempMoon:null
          });
        }
        G.player.hand = [cloneCard(cardDefById(${JSON.stringify(id)}))];
        G.player.elixir = 20;
        playCard(G.player, 0);
      `);
      if (tsState.player.board.length > 2) tsState.player.board.pop();
      while (tsState.ai.board.length < 2) {
        tsState.ai.board.push({
          uid: tsState.uidCounter++,
          defId: "h2",
          name: "Soldado Veterano",
          race: "human",
          cost: 2,
          atk: 5,
          hp: 4,
          maxHp: 4,
          def: 2,
          baseAtk: 5,
          baseDef: 2,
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
          playedTurnStamp: tsState.turnStamp,
          deathGain: false,
          deathWatchTurn: -1,
          diesAtEndOfTurn: false,
          isAlpha: false,
          doubleAttack: false,
          usedExtraAttack: false,
          tempDouble: null,
          lastMidnightDay: -1,
          moonBuffed: false,
          tempMoon: null,
        });
      }
      tsState.player.hand = [{ ...CARDS_BY_ID[id] }];
      tsState.player.elixir = 20;
      playCard(tsState, "player", 0, undefined, { rng: tsRng, autoPickTargets: true });

      expect(extractComparableState(tsState), `Card ${id}`).toEqual(legacy.snapshot());
    }
  });

  it("Espelho de Dor, Sacrifício Sanguinário, Fadiga, Infiltrado e Balista", async () => {
    const m = setupDualMatch({
      seed: 1101,
      playerRace: "vampire",
      aiRace: "dwarf",
      playerHeroId: "noctis",
      aiHeroId: "thorgar",
    });

    // PainMirror + Sacrifício do Noctis + Fadiga + Balista
    m.legacy.run(`
      G.player.hand = [cloneCard(cardDefById("v12")), cloneCard(cardDefById("v1"))];
      G.player.elixir = 20;
      playCard(G.player, 0); // Senhor do Espelho
      playCard(G.player, 0);
      G.player.cardsRescued = 30;
      drawCard(G.player); // Fadiga 1 -> espelhada no herói inimigo!
      useHeroPower(G.player); // Noctis Sacrifício Sanguinário
      G.ai.hand = [cloneCard(cardDefById("d14"))]; // Construtor de Balistas
      G.ai.elixir = 10;
      playCard(G.ai, 0);
    `);
    m.tsState.player.hand = [{ ...CARDS_BY_ID.v12 }, { ...CARDS_BY_ID.v1 }];
    m.tsState.player.elixir = 20;
    playCard(m.tsState, "player", 0, undefined, { rng: m.tsRng, autoPickTargets: true });
    playCard(m.tsState, "player", 0, undefined, { rng: m.tsRng, autoPickTargets: true });
    m.tsState.player.cardsRescued = 30;
    const { drawCard } = await import("@engine/deck");
    drawCard(m.tsState, m.tsState.player, false, m.tsRng);
    useHeroPower(m.tsState, m.tsState.player, undefined, { rng: m.tsRng, autoPickTargets: true });
    m.tsState.ai.hand = [{ ...CARDS_BY_ID.d14 }];
    m.tsState.ai.elixir = 10;
    playCard(m.tsState, "ai", 0, undefined, { rng: m.tsRng, autoPickTargets: true });

    await m.legacy.run(`startAttacks(G.ai);`);
    startAttackPhase(m.tsState, "ai", { rng: m.tsRng });
    expect(m.tsState.ai.structure?.kind).toBe("ballista");
    expect(extractComparableState(m.tsState)).toEqual(m.legacy.snapshot());

    // Novo match limpo só para testar ordem idêntica de Espelho + Fadiga + Sacrifício + Balista + Infiltrado
    const m2 = setupDualMatch({
      seed: 1102,
      playerRace: "werewolf",
      aiRace: "dwarf",
      playerHeroId: "fenris",
      aiHeroId: "thorgar",
    });
    m2.legacy.run(`
      G.ai.hand = [cloneCard(cardDefById("d1")), cloneCard(cardDefById("d14"))];
      G.ai.elixir = 20;
      playCard(G.ai, 0);
      playCard(G.ai, 0); // Balista na IA
      G.player.hand = [cloneCard(cardDefById("w10"))]; // Lobo em Pele de Cordeiro (infiltra na IA!)
      G.player.elixir = 20;
      playCard(G.player, 0);
      endTurn(G.player);
      startTurn(G.ai);
      endTurn(G.ai); // infiltratorTurns: 2 -> 1
      startTurn(G.player);
      endTurn(G.player);
      startTurn(G.ai);
      endTurn(G.ai); // infiltratorTurns: 1 -> 0 (Traição explode todo o lado da IA!)
    `);
    m2.tsState.ai.hand = [{ ...CARDS_BY_ID.d1 }, { ...CARDS_BY_ID.d14 }];
    m2.tsState.ai.elixir = 20;
    playCard(m2.tsState, "ai", 0, undefined, { rng: m2.tsRng, autoPickTargets: true });
    playCard(m2.tsState, "ai", 0, undefined, { rng: m2.tsRng, autoPickTargets: true });
    m2.tsState.player.hand = [{ ...CARDS_BY_ID.w10 }];
    m2.tsState.player.elixir = 20;
    playCard(m2.tsState, "player", 0, undefined, { rng: m2.tsRng, autoPickTargets: true });
    endTurn(m2.tsState, "player");
    startTurn(m2.tsState, "ai", { rng: m2.tsRng });
    endTurn(m2.tsState, "ai");
    startTurn(m2.tsState, "player", { rng: m2.tsRng });
    endTurn(m2.tsState, "player");
    startTurn(m2.tsState, "ai", { rng: m2.tsRng });
    endTurn(m2.tsState, "ai");

    expect(extractComparableState(m2.tsState)).toEqual(m2.legacy.snapshot());
  });

  it("Paridade das 7 Decisões Oficiais + Escala de Atributos (PR #13 · de1ece0)", async () => {
    const { HEROES_BY_ID } = await import("@factions/index");
    expect(CARDS_BY_ID.h9).toMatchObject({ name: "Cronista da Batalha", cost: 8, atk: 5, hp: 4, def: 0 });
    expect(CARDS_BY_ID.d18).toMatchObject({ name: "Rei da Montanha", cost: 8, atk: 5, hp: 8, def: 8 });
    expect(CARDS_BY_ID.e9).toMatchObject({ name: "Sentinela do Juízo", cost: 6, atk: 10, hp: 4, def: 1 });
    expect(CARDS_BY_ID.e5).toMatchObject({ name: "Mártir Arcano", cost: 5 });
    expect(HEROES_BY_ID.dracula.powerCost).toBe(9);

    // Mártir Arcano (custo 5 -> +3 pendingBonusElixir ao morrer)
    const mMartir = setupDualMatch({ seed: 1301, playerRace: "elf", aiRace: "human" });
    mMartir.legacy.run(`
      G.player.hand = [cloneCard(cardDefById("e5"))];
      G.player.elixir = 4;
      var blockedMartir = playCard(G.player, 0);
      G.player.elixir = 5;
      playCard(G.player, 0);
      killMinion(G.player, G.player.board[0], "teste");
      if (blockedMartir) throw new Error("Martir deveria exigir 5 elixir");
    `);
    mMartir.tsState.player.hand = [{ ...CARDS_BY_ID.e5 }];
    mMartir.tsState.player.elixir = 4;
    expect(playCard(mMartir.tsState, "player", 0, undefined, { rng: mMartir.tsRng })).toBe(false);
    mMartir.tsState.player.elixir = 5;
    expect(playCard(mMartir.tsState, "player", 0, undefined, { rng: mMartir.tsRng })).toBe(true);
    const { killMinion: killTsMinion } = await import("@engine/damage");
    killTsMinion(mMartir.tsState, mMartir.tsState.player, mMartir.tsState.player.board[0], "teste");
    expect(mMartir.tsState.player.pendingBonusElixir).toBe(3);
    expect(extractComparableState(mMartir.tsState)).toEqual(mMartir.legacy.snapshot());

    // Forja Ancestral (+2/-1), Ferreiro (+2) e Fundação Sólida (+2)
    const mDwarf = setupDualMatch({
      seed: 1302,
      playerRace: "dwarf",
      aiRace: "human",
      playerHeroId: "brunhilda",
      aiHeroId: "aldric",
    });
    mDwarf.legacy.run(`
      G.ai.hand = [cloneCard(cardDefById("h4"))];
      G.ai.elixir = 10;
      playCard(G.ai, 0);
      G.player.hand = [cloneCard(cardDefById("d6")), cloneCard(cardDefById("ds6"))];
      G.player.elixir = 20;
      useHeroPower(G.player);
      playCard(G.player, 0);
      playCard(G.player, 0);
    `);
    mDwarf.tsState.ai.hand = [{ ...CARDS_BY_ID.h4 }];
    mDwarf.tsState.ai.elixir = 10;
    playCard(mDwarf.tsState, "ai", 0, undefined, { rng: mDwarf.tsRng });
    mDwarf.tsState.player.hand = [{ ...CARDS_BY_ID.d6 }, { ...CARDS_BY_ID.ds6 }];
    mDwarf.tsState.player.elixir = 20;
    useHeroPower(mDwarf.tsState, mDwarf.tsState.player, undefined, { rng: mDwarf.tsRng });
    playCard(mDwarf.tsState, "player", 0, undefined, { rng: mDwarf.tsRng });
    playCard(mDwarf.tsState, "player", 0, undefined, { rng: mDwarf.tsRng });
    expect(mDwarf.tsState.player.structure?.bonusDmg).toBe(2);
    expect(mDwarf.tsState.player.structure?.freeActivations).toBe(2);
    await mDwarf.legacy.run(`startAttacks(G.player);`);
    startAttackPhase(mDwarf.tsState, "player", { rng: mDwarf.tsRng });
    expect(mDwarf.tsState.player.shield).toBe(2);
    expect(mDwarf.tsState.player.structure?.durability).toBe(3);
    expect(extractComparableState(mDwarf.tsState)).toEqual(mDwarf.legacy.snapshot());

    // Drácula custo 9 (8 falha, 9 executa)
    const mDrac = setupDualMatch({
      seed: 1303,
      playerRace: "vampire",
      aiRace: "human",
      playerHeroId: "dracula",
    });
    mDrac.legacy.run(`
      G.ai.hand = [cloneCard(cardDefById("h4"))];
      G.ai.elixir = 10;
      playCard(G.ai, 0);
      G.player.elixir = 8;
      if (useHeroPower(G.player)) throw new Error("Dracula nao deve ativar com 8");
      G.player.elixir = 9;
      useHeroPower(G.player);
    `);
    mDrac.tsState.ai.hand = [{ ...CARDS_BY_ID.h4 }];
    mDrac.tsState.ai.elixir = 10;
    playCard(mDrac.tsState, "ai", 0, undefined, { rng: mDrac.tsRng });
    mDrac.tsState.player.elixir = 8;
    expect(useHeroPower(mDrac.tsState, mDrac.tsState.player, undefined, { rng: mDrac.tsRng })).toBe(false);
    mDrac.tsState.player.elixir = 9;
    expect(useHeroPower(mDrac.tsState, mDrac.tsState.player, undefined, { rng: mDrac.tsRng })).toBe(true);
    expect(mDrac.tsState.player.elixir).toBe(0);
    expect(extractComparableState(mDrac.tsState)).toEqual(mDrac.legacy.snapshot());

    // Sentinela do Juízo na IA (Vida+DEF <= 6 sem shieldNext)
    const mSnipe = setupDualMatch({ seed: 1304, playerRace: "human", aiRace: "elf" });
    mSnipe.legacy.run(`
      G.player.hand = [cloneCard(cardDefById("h1")), cloneCard(cardDefById("h4"))];
      G.player.elixir = 20;
      playCard(G.player, 0);
      playCard(G.player, 0);
      G.player.board[0].hp = 2; G.player.board[0].def = 0; G.player.board[0].shieldNext = true;
      G.player.board[1].hp = 4; G.player.board[1].def = 2; G.player.board[1].shieldNext = false;
      G.ai.hand = [cloneCard(cardDefById("e9"))];
      G.ai.elixir = 10;
      playCard(G.ai, 0);
    `);
    mSnipe.tsState.player.hand = [{ ...CARDS_BY_ID.h1 }, { ...CARDS_BY_ID.h4 }];
    mSnipe.tsState.player.elixir = 20;
    playCard(mSnipe.tsState, "player", 0, undefined, { rng: mSnipe.tsRng });
    playCard(mSnipe.tsState, "player", 0, undefined, { rng: mSnipe.tsRng });
    mSnipe.tsState.player.board[0].hp = 2;
    mSnipe.tsState.player.board[0].def = 0;
    mSnipe.tsState.player.board[0].shieldNext = true;
    mSnipe.tsState.player.board[1].hp = 4;
    mSnipe.tsState.player.board[1].def = 2;
    mSnipe.tsState.player.board[1].shieldNext = false;
    mSnipe.tsState.ai.hand = [{ ...CARDS_BY_ID.e9 }];
    mSnipe.tsState.ai.elixir = 10;
    playCard(mSnipe.tsState, "ai", 0, undefined, { rng: mSnipe.tsRng, autoPickTargets: true });
    expect(mSnipe.tsState.player.board).toHaveLength(1);
    expect(mSnipe.tsState.player.board[0].shieldNext).toBe(true);
    expect(extractComparableState(mSnipe.tsState)).toEqual(mSnipe.legacy.snapshot());
  });
});
