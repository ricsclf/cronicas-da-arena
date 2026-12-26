import { elfPassiveBonus } from "./clock";
import { CARDS_BY_ID, DIFFICULTIES } from "@factions/index";
import {
  advanceClock,
  applyMidnightBuffToMinion,
  applyMidnightPassive,
  capitalize,
  emitLog,
  emitToast,
  foeOf,
  isDaytime,
  isMoonForceActive,
  maybeWarnMidnightApproaching,
  padHour,
  playerOf,
  raceName,
  revertTempTurnBuffs,
  sideName,
  uiSide,
} from "./clock";
import {
  MAX_BOARD_MINIONS,
  checkGameOver,
  cloneCard,
  createMinionFromCard,
  damageHero,
  damageMinion,
  defenseTarget,
  isSpellImmune,
  killMinion,
  spellImmuneNames,
  sweepDeaths,
  vampireNightHeal,
  vampireSunLoss,
} from "./damage";
import {
  createPlayer,
  drawCard,
  drawOpeningHand,
  grantTurnElixir,
  otherRace,
  randomDeckIds,
} from "./deck";
import { resolveBattlecry, resolveSpell, summonGenerated } from "./abilities";
import { chooseAiHero, isOpeningPhase } from "./opening";
import { activateStructure, restoreStructure } from "./structures";
import type {
  AttackTarget,
  CreateGameOptions,
  EngineOptions,
  GameState,
  PlayerState,
  Side,
} from "./types";

function tutorialPreset(phase: 1 | 2 | 3 | 4 | 5) {
  if (phase === 1) {
    return {
      aiRace: "human" as const,
      aiHp: 10,
      // Roteiro determinístico (Ricardo, 2026-12-19): mão inicial sai do
      // fim do deck — jogador [e1, es1, e4, es3, e2], IA [h4, h1, h1, h1, h2].
      // Modelo novo (2026-12-19): e10 subiu pra custo 5 e não cabe no
      // turno 2; nerf elixir élfico (2026-12-20): es1 custa 1 (líquido 0)
      // e e4 subiu pra 5 — e15 (custo 4 desde 2026-12-23, 8/0/3) mantém a lição.
      pDeck: ["e2", "e2", "e2", "e2", "e2", "e2", "e2", "e2", "es3", "e15", "es1", "e1"],
      aDeck: ["h2", "h2", "h2", "h2", "h2", "h2", "h2", "h2", "h2", "h1", "h1", "h1", "h4"],
      hour: 6,
    };
  }
  if (phase === 2) {
    return {
      aiRace: "elf" as const,
      aiHp: 10,
      pDeck: ["h1", "h1", "h1", "h2", "h2", "h2", "h3", "h3", "h5", "h5", "h6", "h6"],
      aDeck: ["e1", "e1", "e1", "e1", "e1", "e1", "e2", "e2", "e2", "e2", "e2", "e2"],
      hour: 6,
    };
  }
  if (phase === 3) {
    return {
      aiRace: "human" as const,
      aiHp: 10,
      pDeck: ["v1", "v1", "v1", "v2", "v2", "v3", "v3", "v5", "vs1", "vs1", "vs2", "vs2"],
      aDeck: ["h1", "h1", "h1", "h1", "h2", "h2", "h2", "h2", "h1", "h2", "h1", "h2"],
      hour: 12,
    };
  }
  if (phase === 5) {
    return {
      aiRace: "human" as const,
      aiHp: 10,
      pDeck: ["d1", "d4", "d6", "ds1", "d8", "d2", "d3", "d5", "d7", "d1", "d4", "d6"],
      aDeck: ["h1", "h1", "h2", "h2", "h1", "h2", "h1", "h2", "h1", "h2", "h1", "h2"],
      hour: 6,
    };
  }
  return {
    aiRace: "human" as const,
    aiHp: 10,
    // Orcs refeito (Ricardo, 2026-12-22): começa às 18h, joga capanga
    // barato, às 21h usa o poder do herói (+3h) para TRAZER a meia-noite
    // e ataca com o buff — sem feitiço de +6h pulando a janela.
    pDeck: ["w1", "w1", "w1", "w2", "w2", "w3", "w3", "w4", "w6", "w13", "w13", "ws2"],
    aDeck: ["h1", "h1", "h1", "h1", "h2", "h2", "h2", "h2", "h1", "h2", "h1", "h2"],
    hour: 18,
  };
}

export function createGame(options: CreateGameOptions): GameState {
  // Fase 1 do tutorial é roteirizada: rng fixo = embaralhamento identidade,
  // mão e compras sempre as mesmas, na ordem do preset.
  const rng = options.tutorialPhase ? () => 0.999999 : options.rng ?? Math.random;
  const tutPhase = options.tutorialPhase;
  const preset = tutPhase ? tutorialPreset(tutPhase) : null;
  const aiRace = preset ? preset.aiRace : options.aiRace ?? otherRace(options.playerRace, rng);
  const difficulty = tutPhase ? "medio" : options.difficulty ?? "medio";

  const aiDeck = preset
    ? preset.aDeck
    : options.aiDeckIds ?? (rng() < 0.5 ? undefined : randomDeckIds(aiRace, rng));

  const player = createPlayer(
    "player",
    options.playerRace,
    false,
    tutPhase ? null : options.playerHeroId,
    preset ? preset.pDeck : options.playerDeckIds,
    rng
  );
  const ai = createPlayer(
    "ai",
    aiRace,
    !options.pvp,
    tutPhase ? null : options.aiHeroId,
    aiDeck,
    rng
  );

  if (preset) {
    ai.hp = preset.aiHp;
    ai.maxHp = preset.aiHp;
  } else {
    const diffDef = DIFFICULTIES[difficulty] || DIFFICULTIES.medio;
    ai.hp = diffDef.aiHp;
    ai.maxHp = diffDef.aiHp;
    ai.isSecond = true;
    ai.endsRound = true;
  }

  if (options.pvp) {
    player.pvpRole = "host";
    ai.pvpRole = "guest";
    ai.isAI = false;
  }

  const state: GameState = {
    uidCounter: 1,
    player,
    ai,
    day: 1,
    hour: options.startingHour ?? preset?.hour ?? 6,
    turnCount: 1,
    over: false,
    started: false,
    turnStamp: 1,
    activeSide: "player",
    turnPhase: "main",
    openingPhase: preset ? "playing" : "heroSelect",
    difficulty,
    tutorial: !!tutPhase,
    tutorialPhase: tutPhase,
    pvp: !!options.pvp,
    midnightWarnedDay: -1,
    pendingTarget: null,
    lastSummonedUid: null,
    aiTurnLosses: [],
    events: [],
    _spellDmg: false,
    _mirroring: false,
    _replayingBC: false,
  };

  if (preset) {
    // Tutoriais são roteirizados, com herói fixo e isentos da abertura nova.
    state.player.mulliganDone = true;
    state.ai.mulliganDone = true;
    state.player.heroChoiceDone = true;
    state.ai.heroChoiceDone = true;
    drawOpeningHand(state, state.player, 5, rng);
    drawOpeningHand(state, state.ai, 5, rng);
  } else if (!options.pvp) {
    // Seleção simultânea (Ricardo, 2026-12-23): a IA já escolhe sabendo a
    // raça do jogador, mas a tela só revela quando o jogador confirma.
    // As cartas iniciais só são compradas depois dos dois heróis.
    state.ai.heroId =
      options.aiHeroId ?? chooseAiHero(aiRace, options.playerRace, options.aiHeroOptions);
    state.ai.heroChoiceDone = true;
  }
  if (tutPhase === 1) {
    // Mão roteirizada exata: cada lição com a carta certa na mão.
    const hand = (ids: string[]) => ids.map((id) => cloneCard(CARDS_BY_ID[id]));
    state.player.hand = hand(["e1", "es1", "e15", "es3", "e2"]);
    state.player.deck = hand(["e2", "e2", "e2", "e2", "e2", "e2", "e2"]);
    state.ai.hand = hand(["h5", "h1", "h1", "h1", "h2"]);
    state.ai.deck = hand(["h2", "h2", "h2", "h2", "h2", "h2", "h2"]);
  }
  if (tutPhase && tutPhase > 1) {
    const hand = (ids: string[]) => ids.map((id) => cloneCard(CARDS_BY_ID[id]));
    if (tutPhase === 2) {
      // Sequência do Ricardo (2026-12-19): carta custo 1 → Soldado
      // Veterano → Capitão da Guarda (grito visível, no lugar do Arauto).
      state.player.hand = hand(["h1", "h2", "h5", "h6", "h1"]);
      state.player.deck = hand(["h6", "h1", "h2", "h5", "h3", "h2", "h1"]);
      // IA fraca de propósito: com os custos originais mantidos
      // (Batedor custo 1, Sentinela custo 2), a mão antiga jogava
      // Sentinelas e matava o Recruta antes da lição do Eco de Guerra.
      state.ai.hand = hand(["e1", "e14", "e14", "e14", "e14"]);
      state.ai.deck = hand(["e14", "e14", "e14", "e14", "e14", "e14", "e14"]);
    } else if (tutPhase === 3) {
      state.player.hand = hand(["v1", "v3", "vs2", "v2", "vs1"]);
      state.player.deck = hand(["v1", "v3", "v2", "vs2", "v1", "v3", "v2"]);
      // Recruta voltou a custo 1: com ele a IA jogava no 1º turno e
      // matava o Iniciado antes da lição do sacrifício. Clériga custo 3
      // só entra depois das lições de relógio/cura/sacrifício.
      state.ai.hand = hand(["h15", "h15", "h15", "h15", "h15"]);
      state.ai.deck = hand(["h15", "h15", "h15", "h15", "h15", "h15", "h15"]);
    } else if (tutPhase === 5) {
      // Anões: custo 1 → custo 2 → poder da Brunhilda (Forja Ancestral,
      // estrutura em campo) → Reparo Rápido/Ferreiro de Runas.
      state.player.hand = hand(["d1", "d4", "ds1", "d6", "d8"]);
      state.player.deck = hand(["d2", "d3", "d5", "d7", "d1", "d4", "d6"]);
      state.ai.hand = hand(["h1", "h1", "h2", "h2", "h1"]);
      state.ai.deck = hand(["h2", "h1", "h2", "h1", "h2", "h1", "h2"]);
    } else {
      state.player.hand = hand(["w1", "w2", "w13", "w3", "w6"]);
      // Última carta do deck é a compra do turno 2: outro Jovem custo 1
      // para jogar já à meia-noite com o elixir que sobra do poder.
      state.player.deck = hand(["w2", "w4", "w3", "w6", "w2", "w13", "w1"]);
      // Recruta custo 1 bloquearia o ataque à meia-noite no herói;
      // Clériga custo 3 mantém o campo livre pra lição do buff.
      state.ai.hand = hand(["h15", "h15", "h15", "h15", "h15"]);
      state.ai.deck = hand(["h15", "h15", "h15", "h15", "h15", "h15", "h15"]);
    }
  }
  state.started = true;

  if (preset) {
    grantTurnElixir(state, state.player, true);
    grantTurnElixir(state, state.ai, true);

    for (const p of [state.player, state.ai]) {
      if (p.race === "vampire" && isDaytime(state.hour)) vampireSunLoss(state, p);
    }
    if (tutPhase === 1) state.ai.elixir = 4; // roteiro: IA joga o capanga poderoso (h5, custo 4 no modelo novo) no 1º turno
    // Humanos (Ricardo, 2026-12-22): começa com 3 de elixir para o
    // capanga humano e na 2ª rodada joga o capanga com grito de guerra.
    if (tutPhase === 2) state.player.elixir = 3;
    state.ai.skipNextElixirGrant = true;
    state.ai.sunPaidOpening = true;

    emitLog(
      state,
      `Partida iniciada: ${raceName(options.playerRace)} (você) × ${raceName(aiRace)}. Dia 1, ${padHour(state.hour)}.`
    );
  } else {
    emitLog(
      state,
      `Escolha de heróis: ${raceName(options.playerRace)} × ${raceName(aiRace)} — cada um escolhe sabendo a raça rival, sem ver o herói do outro. Dia 1, ${padHour(state.hour)}.`
    );
  }
  return state;
}

export function drainEvents(state: GameState) {
  const out = state.events.slice();
  state.events.length = 0;
  return out;
}

type PriceCard = { cost: number; race?: string };

export function cardPrice(state: Pick<GameState, "hour">, p: PlayerState, card: PriceCard): number {
  const discount = p.race === "elf" && card.race === "elf" ? elfPassiveBonus(state.hour) : 0;
  return Math.max(0, card.cost - discount);
}

export function canAfford(p: PlayerState, card: PriceCard, state?: Pick<GameState, "hour">): boolean {
  return p.elixir >= (state ? cardPrice(state, p, card) : card.cost);
}

export function playCard(
  state: GameState,
  side: Side,
  handIndex: number,
  explicitTargetUid?: number,
  opts: EngineOptions = {}
): boolean {
  if (state.over || isOpeningPhase(state)) return false;
  // Fase de ataque: cartas travadas (só ataques acontecem).
  if (state.turnPhase === "attacks") return false;
  const p = playerOf(state, side);
  const foe = foeOf(state, side);
  const card = p.hand[handIndex];
  if (!card || !canAfford(p, card, state)) return false;

  if (card.kind === "minion" && p.board.length >= MAX_BOARD_MINIONS) return false;

  p.elixir -= cardPrice(state, p, card);
  p.hand.splice(handIndex, 1);

  if (card.kind === "minion") {
    const m = createMinionFromCard(state, card);
    if (card.id === "h7" || card.id === "v6") m.canAttack = true;
    p.board.push(m);
    state.lastSummonedUid = m.uid;
    state.events.push({ type: "summon", side: uiSide(side), uid: m.uid, name: m.name, cardId: card.id });
    emitLog(
      state,
      `${capitalize(sideName(state, p))} invocou ${m.name} (ATK ${m.atk} · DEF ${m.def} · Vida ${m.hp}).`
    );

    resolveBattlecry(state, p, foe, card, m, explicitTargetUid, opts);

    if (p.hasteAura) {
      for (const x of p.board) {
        if (x.playedTurnStamp === state.turnStamp) {
          x.canAttack = true;
        }
      }
    }
    if (p.race === "werewolf" && isMoonForceActive(state) && p.board.indexOf(m) !== -1) {
      if (applyMidnightBuffToMinion(state, p, m)) {
        emitLog(state, `🌕 ${m.name} entrou com a Força da Meia-Noite ativa (${padHour(state.hour)}).`);
      }
    }
  } else {
    emitLog(state, `${capitalize(sideName(state, p))} lançou o feitiço ${card.name}.`);
    // Efeito visível do feitiço na tela (burst + selo), não só o log.
    state.events.push({ type: "spellCast", side: uiSide(side), name: card.name, cardId: card.id });
    resolveSpell(state, p, foe, card, explicitTargetUid, opts);
  }

  sweepDeaths(state, state.player);
  sweepDeaths(state, state.ai);
  checkGameOver(state);
  // Orc que entra em campo às 21h: avisa já que a meia-noite é no próximo turno.
  maybeWarnMidnightApproaching(state, "orc em campo às 21h");
  return true;
}

/**
 * Capangas disponíveis para atacar agora (prontos e vivos, inclusive
 * ATK 0; quem está sob Escudo do Luar não está disponível, salvo imune
 * a feitiços). Sem nenhum, encerrar o turno passa o turno direto.
 */
export function hasReadyAttacker(state: GameState, side: Side): boolean {
  const p = playerOf(state, side);
  return p.board.some(
    (m) =>
      m.canAttack &&
      m.hp > 0 &&
      !(p.attackBlockedTurn === state.turnStamp && !isSpellImmune(p, m)),
  );
}

export function performAttack(
  state: GameState,
  attSide: Side,
  attackerUid: number,
  target: AttackTarget
): boolean {
  const attPlayer = playerOf(state, attSide);
  const defPlayer = foeOf(state, attSide);
  const attacker = attPlayer.board.find((m) => m.uid === attackerUid);
  if (!attacker || state.over) return false;
  // Nenhum ataque na fase principal: atacar só depois de encerrar o turno
  // e entrar na fase de ataque (impede atacar e depois sacrificar).
  if (state.turnPhase !== "attacks") return false;

  state._spellDmg = false;
  if (attPlayer.attackBlockedTurn === state.turnStamp && !isSpellImmune(attPlayer, attacker)) {
    return false;
  }
  if (!attacker.canAttack || attacker.hp <= 0) return false;

  const resolvedTarget = target;
  const bypass = attPlayer.bypassMinionsTurn === state.turnStamp;
  // Defensores protegem o herói: ataque direto só sem defensores ou com bypass.
  if (resolvedTarget.type === "hero" && defPlayer.board.length > 0 && !bypass) {
    const forced = defenseTarget(defPlayer.board)!;
    emitLog(
      state,
      `${attacker.name} não pode bater no herói: ${forced.name} está defendendo.`
    );
    return false;
  }
  // Provocação: com capanga de Provocação em campo, ele é o alvo obrigatório.
  if (resolvedTarget.type === "minion" && !bypass) {
    const taunts = defPlayer.board.filter((t) => t.taunt);
    if (taunts.length && !taunts.some((t) => t.uid === resolvedTarget.minionUid)) {
      emitLog(state, `${attacker.name} precisa atacar ${taunts[0].name} (Provocação) primeiro.`);
      return false;
    }
  }

  if (resolvedTarget.type === "minion") {
    const t = defPlayer.board.find((m) => m.uid === resolvedTarget.minionUid);
    if (!t) return false;
    // Animação: atacante avança sobre o defensor (inclusive com ATK 0).
    state.events.push({
      type: "attack",
      attackerUid: attacker.uid,
      attackerName: attacker.name,
      attackerSide: uiSide(attSide),
      targetUid: t.uid,
      targetName: t.name,
      counter: false,
    });
    damageMinion(state, defPlayer, t, attacker.atk, attacker.name);
    // Capanga morto NÃO contra-ataca: o revide só acontece se ele sobreviver.
    if (t.hp > 0 && !(defPlayer.noCounterTurn === state.turnStamp && !isSpellImmune(defPlayer, t))) {
      state.events.push({
        type: "attack",
        attackerUid: t.uid,
        attackerName: t.name,
        attackerSide: uiSide(defPlayer.side),
        targetUid: attacker.uid,
        targetName: attacker.name,
        counter: true,
      });
      damageMinion(state, attPlayer, attacker, t.atk, `${t.name} (revide do combate)`);
    }
    sweepDeaths(state, defPlayer);
    sweepDeaths(state, attPlayer);
  } else {
    state.events.push({
      type: "attack",
      attackerUid: attacker.uid,
      attackerName: attacker.name,
      attackerSide: uiSide(attSide),
      targetUid: null,
      targetName: "herói",
      counter: false,
    });
    damageHero(state, defPlayer, attacker.atk, attacker.name, "attack");
  }

  if (
    attacker.doubleAttack &&
    !attacker.usedExtraAttack &&
    attacker.hp > 0 &&
    attPlayer.board.indexOf(attacker) !== -1
  ) {
    attacker.usedExtraAttack = true;
    attacker.canAttack = true;
    emitLog(state, `${attacker.name} tem ATAQUE DUPLO da meia-noite: pode atacar mais uma vez!`);
  } else {
    attacker.canAttack = false;
  }

  checkGameOver(state);
  return true;
}

export function startTurn(state: GameState, side: Side, opts: EngineOptions = {}): void {
  if (isOpeningPhase(state)) return;
  const p = playerOf(state, side);
  const rng = opts.rng ?? Math.random;
  state.turnStamp += 1;
  state.activeSide = side;
  state.turnPhase = "main";

  const sunPaidOpening = !!p.sunPaidOpening;
  p.sunPaidOpening = false;
  p.bcThisTurn = 0;
  p.heroPowerUsed = false;
  p.hasteAura = false;
  p.hasteAuraUid = null;
  state.pendingTarget = null;

  p.bcBlocked = !!p.bcBlockNext;
  p.bcBlockNext = false;
  if (p.bcBlocked) {
    emitLog(state, `Veto de Guerra: os Gritos de Guerra de ${sideName(state, p)} estão BLOQUEADOS neste turno.`);
  }

  for (const m of p.board) {
    m.canAttack = true;
    m.usedExtraAttack = false;
  }

  // Geradora invoca DEPOIS do reset: o invocado não tem Investida.
  for (const gm of p.board.slice()) {
    if (gm.generator && p.board.length < MAX_BOARD_MINIONS) {
      const before = new Set(p.board.map((x) => x.uid));
      summonGenerated(state, p, gm, opts);
      for (const x of p.board) if (!before.has(x.uid)) x.canAttack = false;
    }
  }

  if (p.attackBlockNext) {
    p.attackBlockNext = false;
    p.attackBlockedTurn = state.turnStamp;
    for (const m of p.board) {
      if (!isSpellImmune(p, m)) m.canAttack = false;
    }
    emitLog(
      state,
      `🌙 Escudo do Luar: os capangas de ${sideName(state, p)} não podem atacar neste turno${
        spellImmuneNames(p) ? ` — exceto ${spellImmuneNames(p)}` : ""
      }.`
    );
  }

  if (p.race === "werewolf" && isMoonForceActive(state)) {
    applyMidnightPassive(state, p, `o turno começou com a Força da Meia-Noite ativa (${padHour(state.hour)})`);
    if (checkGameOver(state)) return;
  }

  maybeWarnMidnightApproaching(state, "o turno começou às 21h");

  if (p.race === "vampire" && !sunPaidOpening) {
    if (isDaytime(state.hour)) {
      vampireSunLoss(state, p);
      if (!p.isAI) emitToast(state, `☀️ Dia (${padHour(state.hour)}): seu herói eteriano perdeu 5 de vida para o sol.`);
    } else {
      vampireNightHeal(state, p);
      if (!p.isAI) emitToast(state, `🌙 Noite (${padHour(state.hour)}): seu herói eteriano recuperou 2 de vida.`);
    }
    if (checkGameOver(state)) return;
  }

  drawCard(state, p, false, rng);
  if (state.over) return;
  grantTurnElixir(state, p, false);
  // O Espião recebe o desconto de alvorecer às 09h.
  if (state.tutorialPhase === 1 && side === "player" && p.turnsTaken === 2 && p.elixir < 4) {
    p.elixir = 4;
    emitLog(state, "Tutorial: seu elixir foi ajustado para 4 para a lição do capanga mais forte.");
  }
  // Roteiro fase 1: no 3º turno o jogador paga a Ira da Floresta
  // (custo 6) e ainda sobram 3 para a lição da habilidade da heroína.
  if (state.tutorialPhase === 1 && side === "player" && p.turnsTaken === 3 && p.elixir < 9) {
    p.elixir = 9;
    emitLog(state, "Tutorial: seu elixir foi ajustado para 9 para as lições do feitiço em área e da habilidade da heroína.");
  }
  // Roteiro fase 2 (Ricardo, 2026-12-22): na 2ª rodada o Capitão da
  // Guarda (custo 4, grito de guerra) precisa caber no elixir.
  if (state.tutorialPhase === 2 && side === "player" && p.turnsTaken === 2 && p.elixir < 4) {
    p.elixir = 4;
    emitLog(state, "Tutorial: seu elixir foi ajustado para 4 para a lição do grito de guerra.");
  }
}

/**
 * Entra na fase de ataque do turno ativo: cartas e poder travam e a
 * estrutura anã resolve uma vez, antes de qualquer ataque. Retorna se a
 * estrutura ativou. Idempotente dentro do mesmo turno.
 */
export function startAttackPhase(state: GameState, side: Side, opts: EngineOptions = {}): boolean {
  const p = playerOf(state, side);
  if (state.over || isOpeningPhase(state)) return false;
  state.turnPhase = "attacks";
  if (p.attackStartedStamp === state.turnStamp) return false;
  p.attackStartedStamp = state.turnStamp;
  emitLog(state, `⚔️ Fase de ataque de ${sideName(state, p)}: escolha os alvos dos capangas prontos.`);
  if (!p.structure) return false;
  return activateStructure(state, p, "início da fase de ataque", 1, opts.rng ?? Math.random);
}

/**
 * Conclui a fase de ataque: TODOS os capangas prontos que o jogador não
 * usou manualmente atacam um alvo válido aleatório — inclusive ATK 0 —
 * Provocação primeiro, defensores protegem o herói, ataque direto ao
 * herói só sem defensores (ou com bypass ativo). Retorna quantos
 * ataques automáticos aconteceram.
 */
export function resolveAttackPhase(state: GameState, side: Side, opts: EngineOptions = {}): number {
  const p = playerOf(state, side);
  const foe = foeOf(state, side);
  const rng = opts.rng ?? Math.random;
  if (state.over) return 0;
  if (p.attackStartedStamp !== state.turnStamp) {
    startAttackPhase(state, side, opts);
    if (state.over) return 0;
  }
  let attacks = 0;
  const queue = p.board.slice();
  for (let i = 0; i < queue.length; i++) {
    if (state.over) break;
    const m = queue[i];
    if (!m.canAttack || m.hp <= 0 || !p.board.includes(m)) continue;
    // Sob Escudo do Luar não está disponível (salvo imune): não tenta
    // atacar — tentar falharia sem consumir o ataque e travaria a fila.
    if (p.attackBlockedTurn === state.turnStamp && !isSpellImmune(p, m)) continue;
    let target: AttackTarget;
    const bypass = p.bypassMinionsTurn === state.turnStamp;
    if (foe.board.length === 0 || bypass) {
      target = { type: "hero" };
    } else {
      const taunts = foe.board.filter((t) => t.taunt);
      const pool = taunts.length ? taunts : foe.board;
      // Automático sequencial (Ricardo, 2026-12-19): um por um, sempre o
      // primeiro inimigo válido (Provocação primeiro); morto o primeiro,
      // o próximo atacante vai no seguinte; sem inimigos, herói.
      target = { type: "minion", minionUid: pool[0].uid };
    }
    const attacked = performAttack(state, side, m.uid, target);
    if (attacked) {
      attacks += 1;
      emitLog(state, `⚔️ Fase de ataque: ${m.name} atacou.`);
    }
    // Ataque duplo da meia-noite: só volta à fila quem atacou e segue
    // pronto (um ataque que falhou não pode reentrar e travar a fila).
    if (attacked && m.canAttack && m.hp > 0 && p.board.includes(m)) queue.push(m);
  }
  return attacks;
}

export function endTurn(state: GameState, side: Side): void {
  if (isOpeningPhase(state)) return;
  const p = playerOf(state, side);
  state.turnPhase = "main";
  if (p.structure && p.board.some((m) => m.structRepairEnd && m.hp > 0)) {
    restoreStructure(state, p, 1, "Guardião do Cofre (fim do turno)");
  }
  revertTempTurnBuffs(state, p);

  if (checkGameOver(state)) return;

  const dying = p.board.filter((m) => m.diesAtEndOfTurn);
  for (const m of dying) killMinion(state, p, m, "se desfaz no fim do turno");
  if (checkGameOver(state)) return;

  if (p.isAI || p.endsRound) advanceClock(state);
  state.turnCount += 1;
}
