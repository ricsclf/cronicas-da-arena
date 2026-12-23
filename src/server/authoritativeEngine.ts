import { randomInt } from "node:crypto";
import {
  applyHeroChoice,
  applyMulligan,
  canAfford,
  createGame,
  drainEvents,
  endTurn,
  executePendingTarget,
  hasReadyAttacker,
  heroOf,
  lunaAmbushEligible,
  performAttack,
  resolveAttackPhase,
  playCard,
  startAttackPhase,
  startTurn,
  targetActionEligible,
  useHeroPower,
} from "@engine/index";
import type { GameState, Rng } from "@engine/types";
import { HEROES_BY_ID, ORIGINAL_HERO_BY_FACTION, SECOND_HERO_BY_FACTION } from "@factions/index";
import type { FactionId } from "@factions/types";
import type { PvpRole } from "@multiplayer/pvp";
import {
  RACE_ORDER,
  RACE_UNLOCK_PHASE,
  progDefault,
  validateDeckSelection,
} from "@services/progression";
import { defaultDeckIds } from "@engine/deck";
import {
  ServerActionError,
  type AuthoritativePrivateMatch,
  type MatchIntent,
  type ServerEconomyRecord,
} from "./types";

const MATCH_ID_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function cloneMatch<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

export function generateMatchId(): string {
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += MATCH_ID_ALPHABET.charAt(randomInt(0, MATCH_ID_ALPHABET.length));
  }
  return out;
}

export function createDefaultServerEconomy(): ServerEconomyRecord {
  const base = progDefault();
  return {
    v: 1,
    gold: 0,
    owned: { ...base.owned },
    heroes: {},
    tut: {},
    veteran: 0,
    pass: {
      xp: 0,
      pvpWins: 0,
      wins: 0,
    },
    stats: {
      missions: 0,
      pvpMatches: 0,
    },
    processedMatches: {},
  };
}

export function redeemVeteranPackOnEconomy(
  eco: ServerEconomyRecord,
): { next: ServerEconomyRecord; redeemed: boolean } {
  if (eco.veteran) {
    throw new ServerActionError(409, "Pacote veterano já resgatado nesta conta.");
  }
  const next = cloneMatch(eco);
  next.veteran = 1;
  [1, 2, 3, 4].forEach((n) => {
    next.tut[`p${n}`] = 1;
  });
  RACE_ORDER.forEach((race) => {
    defaultDeckIds(race).forEach((id) => {
      next.owned[id] = 1;
    });
  });
  next.gold += 10000;
  return { next, redeemed: true };
}

function isServerRaceUnlocked(race: FactionId, eco: ServerEconomyRecord): boolean {
  const ph = RACE_UNLOCK_PHASE[race];
  return ph === 0 || Boolean(eco.tut[`p${ph}`]);
}

function isServerHeroUnlocked(heroId: string, eco: ServerEconomyRecord): boolean {
  const hero = HEROES_BY_ID[heroId];
  if (!hero) return false;
  if (!isServerRaceUnlocked(hero.race, eco)) return false;
  if (ORIGINAL_HERO_BY_FACTION[hero.race] === heroId) return true;
  if (SECOND_HERO_BY_FACTION[hero.race] === heroId && eco.heroes[heroId]) return true;
  return false;
}

export function validatePlayerLoadout(
  race: FactionId,
  heroId: string,
  deckIds: string[],
  eco: ServerEconomyRecord,
): void {
  const hero = HEROES_BY_ID[heroId];
  if (!hero || hero.race !== race) {
    throw new ServerActionError(400, "Herói inválido para a facção escolhida.");
  }
  if (!isServerRaceUnlocked(race, eco)) {
    throw new ServerActionError(403, `Facção ${race} bloqueada na economia da conta.`);
  }
  if (!isServerHeroUnlocked(heroId, eco)) {
    throw new ServerActionError(403, `Herói ${hero.name} não desbloqueado na conta.`);
  }
  const check = validateDeckSelection(race, deckIds, eco.owned);
  if (!check.valid) {
    throw new ServerActionError(400, check.error || "Deck inválido para a conta.");
  }
}

function makeSeededRng(priv: AuthoritativePrivateMatch): Rng {
  let state = (priv.seed + priv.rngStep * 0x9e3779b9) >>> 0;
  return () => {
    priv.rngStep += 1;
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function appendDrainLogs(priv: AuthoritativePrivateMatch, state: GameState): void {
  const events = drainEvents(state);
  for (const ev of events) {
    if (ev.type === "log") {
      priv.log = [...priv.log.slice(-59), ev.text];
    }
  }
}

/**
 * Executa uma operação do motor puro com `role` ocupando `state.player` temporariamente.
 * Isso garante compatibilidade com `pendingTarget` interativo (`abilities.ts` L526) sem modificar `src/engine/`.
 */
function withActivePerspective<T>(
  state: GameState,
  role: PvpRole,
  fn: (oriented: GameState) => T,
): T {
  if (role === "host") {
    state.activeSide = "player";
    if (state.pendingTarget) {
      state.pendingTarget.ownerSide = "player";
    }
    return fn(state);
  }

  const hostPlayer = state.player;
  const guestPlayer = state.ai;
  const prevActive = state.activeSide;
  const prevPtOwner = state.pendingTarget?.ownerSide ?? null;

  state.player = guestPlayer;
  state.ai = hostPlayer;
  guestPlayer.side = "player";
  hostPlayer.side = "ai";
  state.activeSide = "player";
  if (state.pendingTarget) {
    state.pendingTarget.ownerSide = "player";
  }

  try {
    return fn(state);
  } finally {
    state.player = hostPlayer;
    state.ai = guestPlayer;
    hostPlayer.side = "player";
    guestPlayer.side = "ai";
    state.activeSide = prevActive;
    if (state.pendingTarget && prevPtOwner) {
      state.pendingTarget.ownerSide = state.pendingTarget.ownerSide === "player" ? "ai" : prevPtOwner;
    }
  }
}

function finalizeMatchOutcome(priv: AuthoritativePrivateMatch): void {
  const st = priv.state;
  if (!st || !st.over) return;
  priv.status = "finished";
  priv.pendingTargetRole = null;
  if (st.player.hp <= 0 && st.ai.hp <= 0) {
    priv.winnerUid = null;
  } else if (st.ai.hp <= 0) {
    priv.winnerUid = priv.hostUid;
  } else if (st.player.hp <= 0) {
    priv.winnerUid = priv.guestUid;
  }
}

export function createAuthoritativeMatch(opts: {
  hostUid: string;
  race: FactionId;
  heroId: string;
  deckIds: string[];
  economy: ServerEconomyRecord;
  matchId?: string;
  createdAt?: number;
}): AuthoritativePrivateMatch {
  validatePlayerLoadout(opts.race, opts.heroId, opts.deckIds, opts.economy);

  return {
    matchId: opts.matchId ?? generateMatchId(),
    matchNumber: 1,
    v: 0,
    status: "waiting",
    createdAt: opts.createdAt ?? Date.now(),
    seed: randomInt(1, 0x7fffffff),
    rngStep: 0,
    hostUid: opts.hostUid,
    guestUid: null,
    hostRace: opts.race,
    guestRace: null,
    hostHeroId: opts.heroId,
    guestHeroId: null,
    hostDeckIds: [...opts.deckIds],
    guestDeckIds: null,
    activeRole: "host",
    winnerUid: null,
    rematch: { host: false, guest: false },
    pendingTargetRole: null,
    log: [],
    lastAction: null,
    state: null,
  };
}

export function joinAuthoritativeMatch(
  rawPriv: AuthoritativePrivateMatch,
  opts: {
    guestUid: string;
    race: FactionId;
    heroId: string;
    deckIds: string[];
    economy: ServerEconomyRecord;
  },
): AuthoritativePrivateMatch {
  if (rawPriv.hostUid === opts.guestUid) {
    throw new ServerActionError(409, "O anfitrião já faz parte desta partida.");
  }
  if (rawPriv.guestUid !== null || rawPriv.status !== "waiting") {
    throw new ServerActionError(409, "A sala já está cheia ou a partida já começou.");
  }

  validatePlayerLoadout(opts.race, opts.heroId, opts.deckIds, opts.economy);

  const priv = cloneMatch(rawPriv);
  priv.guestUid = opts.guestUid;
  priv.guestRace = opts.race;
  priv.guestHeroId = opts.heroId;
  priv.guestDeckIds = [...opts.deckIds];
  priv.seed = randomInt(1, 0x7fffffff);
  priv.rngStep = 0;

  const rng = makeSeededRng(priv);
  const state = createGame({
    playerRace: priv.hostRace,
    playerHeroId: priv.hostHeroId,
    playerDeckIds: priv.hostDeckIds,
    aiRace: priv.guestRace,
    aiHeroId: priv.guestHeroId,
    aiDeckIds: priv.guestDeckIds,
    difficulty: "medio",
    pvp: true,
    rng,
  });

  priv.state = state;
  priv.status = state.over ? "finished" : "playing";
  priv.activeRole = "host";
  priv.v = 1;
  priv.matchNumber = 1;
  priv.winnerUid = null;
  priv.pendingTargetRole = null;
  priv.lastAction = { kind: "start", detail: "match-start", actorRole: "host" };
  appendDrainLogs(priv, state);
  finalizeMatchOutcome(priv);
  return priv;
}

export function applyMatchIntent(
  rawPriv: AuthoritativePrivateMatch,
  callerUid: string,
  intent: MatchIntent,
  callerEconomy?: ServerEconomyRecord,
): AuthoritativePrivateMatch {
  const role: PvpRole | null =
    rawPriv.hostUid === callerUid
      ? "host"
      : rawPriv.guestUid === callerUid
        ? "guest"
        : null;

  if (!role) {
    throw new ServerActionError(403, "Usuário não pertence a esta partida.");
  }

  const priv = cloneMatch(rawPriv);

  if (intent.type === "requestRematch") {
    if (priv.status !== "finished" || !priv.guestUid) {
      throw new ServerActionError(409, "Revanche só pode ser solicitada após o fim da partida.");
    }
    priv.rematch[role] = true;
    priv.v += 1;
    priv.lastAction = { kind: "rematchRequest", detail: role, actorRole: role };

    if (priv.rematch.host && priv.rematch.guest && priv.guestRace && priv.guestHeroId && priv.guestDeckIds) {
      priv.matchNumber += 1;
      priv.seed = randomInt(1, 0x7fffffff);
      priv.rngStep = 0;
      const rng = makeSeededRng(priv);
      const nextState = createGame({
        playerRace: priv.hostRace,
        playerHeroId: priv.hostHeroId,
        playerDeckIds: priv.hostDeckIds,
        aiRace: priv.guestRace,
        aiHeroId: priv.guestHeroId,
        aiDeckIds: priv.guestDeckIds,
        difficulty: "medio",
        pvp: true,
        rng,
      });
      priv.state = nextState;
      priv.status = nextState.over ? "finished" : "playing";
      priv.activeRole = "host";
      priv.winnerUid = null;
      priv.rematch = { host: false, guest: false };
      priv.pendingTargetRole = null;
      priv.log = [];
      priv.lastAction = { kind: "rematch", detail: String(priv.matchNumber), actorRole: "host" };
      appendDrainLogs(priv, nextState);
      finalizeMatchOutcome(priv);
    }
    return priv;
  }

  const state = priv.state;
  if (!state || priv.status !== "playing" || state.over) {
    throw new ServerActionError(409, "A partida não está em andamento.");
  }

  if (intent.type === "abandon") {
    const resigner = role === "host" ? state.player : state.ai;
    resigner.hp = 0;
    state.over = true;
    state.pendingTarget = null;
    priv.log = [...priv.log.slice(-59), `${heroOf(resigner).name} abandonou a arena.`];
    priv.lastAction = { kind: "abandon", detail: role, actorRole: role };
    priv.v += 1;
    finalizeMatchOutcome(priv);
    return priv;
  }

  const rng = makeSeededRng(priv);

  if (intent.type === "chooseHero") {
    if (state.openingPhase !== "heroSelect" || state.tutorial) {
      throw new ServerActionError(409, "A escolha de heróis já terminou.");
    }
    const actor = role === "host" ? state.player : state.ai;
    if (actor.heroChoiceDone) {
      throw new ServerActionError(409, "Este jogador já escolheu o herói.");
    }
    const hero = HEROES_BY_ID[intent.heroId];
    if (!hero || hero.race !== actor.race) {
      throw new ServerActionError(400, "Herói inválido para a facção escolhida.");
    }
    if (callerEconomy && !isServerHeroUnlocked(intent.heroId, callerEconomy)) {
      throw new ServerActionError(403, `Herói ${hero.name} não desbloqueado na conta.`);
    }
    const ok = applyHeroChoice(state, role === "host" ? "player" : "ai", intent.heroId, rng);
    if (!ok) throw new ServerActionError(400, "Escolha de herói inválida.");
    if (role === "host") priv.hostHeroId = intent.heroId;
    else priv.guestHeroId = intent.heroId;
    priv.activeRole = "host";
    state.activeSide = "player";
    priv.lastAction = { kind: "heroSelect", detail: role, actorRole: role };
    priv.v += 1;
    appendDrainLogs(priv, state);
    finalizeMatchOutcome(priv);
    return priv;
  }

  if (intent.type === "mulligan") {
    if (state.openingPhase !== "mulligan" || state.tutorial) {
      throw new ServerActionError(409, "O mulligan inicial já terminou.");
    }
    if (!Array.isArray(intent.replaceIndices)) {
      throw new ServerActionError(400, "Seleção de mulligan inválida.");
    }
    const actor = role === "host" ? state.player : state.ai;
    if (actor.mulliganDone) {
      throw new ServerActionError(409, "Este jogador já confirmou o mulligan.");
    }
    const validIndices = intent.replaceIndices.filter(
      (idx) => Number.isInteger(idx) && idx >= 0 && idx < actor.hand.length,
    );
    const ok = applyMulligan(state, role === "host" ? "player" : "ai", validIndices, rng);
    if (!ok) {
      throw new ServerActionError(400, "Mulligan inválido.");
    }
    priv.activeRole = "host";
    state.activeSide = "player";
    priv.lastAction = { kind: "mulligan", detail: role, actorRole: role };
    priv.v += 1;
    appendDrainLogs(priv, state);
    finalizeMatchOutcome(priv);
    return priv;
  }

  if (state.openingPhase === "heroSelect") {
    throw new ServerActionError(409, "Escolha o herói antes de jogar.");
  }
  if (state.openingPhase === "mulligan") {
    throw new ServerActionError(409, "Confirme o mulligan inicial antes de jogar.");
  }

  if (priv.activeRole !== role) {
    throw new ServerActionError(403, "Não é o turno deste jogador.");
  }


  // Passa o turno: prontos não usados atacam (inclusive ATK 0), fim de
  // turno resolve e o próximo jogador começa. Sem limite de turnos:
  // a partida só acaba quando um herói zera a vida (ou abandono).
  const concludeAndAdvance = () => {
    withActivePerspective(state, role, (oriented) => {
      resolveAttackPhase(oriented, "player", { rng });
      endTurn(oriented, "player");
    });
    if (!state.over) {
      const nextRole: PvpRole = role === "host" ? "guest" : "host";
      priv.activeRole = nextRole;
      withActivePerspective(state, nextRole, (oriented) => {
        startTurn(oriented, "player", { rng, autoPickTargets: false });
      });
      state.activeSide = nextRole === "host" ? "player" : "ai";
      priv.lastAction = { kind: "endTurn", detail: nextRole, actorRole: role };
    } else {
      priv.lastAction = { kind: "endTurn", detail: "over", actorRole: role };
    }
  };

  if (intent.type === "playCard") {
    if (state.turnPhase === "attacks") {
      throw new ServerActionError(409, "Fase de ataque: cartas travadas, escolha os alvos ou passe o turno.");
    }
    if (priv.pendingTargetRole || state.pendingTarget) {
      throw new ServerActionError(409, "Finalize o alvo pendente antes de jogar outra carta.");
    }
    let playedKind = "play";
    const ok = withActivePerspective(state, role, (oriented) => {
      const card = oriented.player.hand[intent.handIndex];
      if (card) playedKind = card.kind === "spell" ? "spell" : card.bc ? "battlecry" : "play";
      if (!card || !canAfford(oriented.player, card)) {
        return false;
      }
      if (card.kind === "minion" && oriented.player.board.length >= 4) {
        return false;
      }
      return playCard(oriented, "player", intent.handIndex, intent.targetUid, {
        rng,
        autoPickTargets: false,
      });
    });

    if (!ok) {
      throw new ServerActionError(400, "Jogada de carta inválida ou elixir insuficiente.");
    }

    const nextPt = state.pendingTarget as GameState["pendingTarget"];
    priv.pendingTargetRole = nextPt ? role : null;
    if (nextPt) {
      nextPt.ownerSide = role === "host" ? "player" : "ai";
    }
    priv.lastAction = { kind: playedKind, detail: String(intent.handIndex), actorRole: role };
    priv.v += 1;
    appendDrainLogs(priv, state);
    finalizeMatchOutcome(priv);
    return priv;
  }

  if (intent.type === "selectTarget") {
    if (!state.pendingTarget || priv.pendingTargetRole !== role) {
      throw new ServerActionError(409, "Não há seleção de alvo pendente para este jogador.");
    }
    const ok = withActivePerspective(state, role, (oriented) => {
      const pt = oriented.pendingTarget;
      if (!pt || pt.side !== intent.side) return false;
      const owner = intent.side === "ally" ? oriented.player : oriented.ai;
      const target = owner.board.find((m) => m.uid === intent.uid);
      if (!target || !targetActionEligible(pt, target, owner)) return false;
      return executePendingTarget(oriented, intent.uid, { rng, autoPickTargets: false });
    });

    if (!ok) {
      throw new ServerActionError(400, "Alvo inválido para o efeito pendente.");
    }

    const nextPt = state.pendingTarget as GameState["pendingTarget"];
    priv.pendingTargetRole = nextPt ? role : null;
    if (nextPt) {
      nextPt.ownerSide = role === "host" ? "player" : "ai";
    }
    priv.lastAction = { kind: "ability", detail: String(intent.uid), actorRole: role };
    priv.v += 1;
    appendDrainLogs(priv, state);
    finalizeMatchOutcome(priv);
    return priv;
  }

  if (intent.type === "attack") {
    if (priv.pendingTargetRole || state.pendingTarget) {
      throw new ServerActionError(409, "Finalize o alvo pendente antes de atacar.");
    }
    if (state.turnPhase !== "attacks") {
      throw new ServerActionError(409, "Ataques só na fase de ataque: encerre o turno primeiro.");
    }
    const ok = withActivePerspective(state, role, (oriented) =>
      performAttack(oriented, "player", intent.attackerUid, intent.target),
    );

    if (!ok) {
      throw new ServerActionError(400, "Ataque inválido.");
    }

    priv.lastAction = {
      kind: "attack",
      detail: intent.target.type === "hero" ? "hero" : `minion:${intent.target.minionUid}`,
      actorRole: role,
    };
    priv.v += 1;
    appendDrainLogs(priv, state);
    finalizeMatchOutcome(priv);
    return priv;
  }

  if (intent.type === "useHeroPower") {
    if (state.turnPhase === "attacks") {
      throw new ServerActionError(409, "Fase de ataque: poder de herói travado.");
    }
    if (priv.pendingTargetRole || state.pendingTarget) {
      throw new ServerActionError(409, "Finalize o alvo pendente antes de usar o poder.");
    }
    const ok = withActivePerspective(state, role, (oriented) => {
      const hero = heroOf(oriented.player);
      if (oriented.player.heroPowerUsed || oriented.player.elixir < hero.powerCost) {
        return false;
      }
      if (hero.power === "lunaAmbush" && intent.targetUid != null) {
        const ally = oriented.player.board.find((m) => m.uid === intent.targetUid) ?? null;
        if (!lunaAmbushEligible(oriented.player, ally)) return false;
      }
      return useHeroPower(oriented, oriented.player, intent.targetUid, {
        rng,
        autoPickTargets: false,
      });
    });

    if (!ok) {
      throw new ServerActionError(400, "Poder de herói indisponível ou alvo inválido.");
    }

    const nextPt = state.pendingTarget as GameState["pendingTarget"];
    priv.pendingTargetRole = nextPt ? role : null;
    if (nextPt) {
      nextPt.ownerSide = role === "host" ? "player" : "ai";
    }
    priv.lastAction = { kind: "power", detail: role, actorRole: role };
    priv.v += 1;
    appendDrainLogs(priv, state);
    finalizeMatchOutcome(priv);
    return priv;
  }

  if (intent.type === "startAttackPhase" || intent.type === "passTurn") {
    if (priv.pendingTargetRole || state.pendingTarget) {
      throw new ServerActionError(409, "Escolha o alvo pendente antes de encerrar o turno.");
    }
    if (state.turnPhase === "attacks") {
      // Botão na fase de ataque = "Passar turno".
      if (intent.type === "startAttackPhase") {
        throw new ServerActionError(409, "A fase de ataque já começou.");
      }
      concludeAndAdvance();
      priv.v += 1;
      appendDrainLogs(priv, state);
      finalizeMatchOutcome(priv);
      return priv;
    }
    // Encerrar: estrutura e efeitos de início da fase de ataque resolvem
    // primeiro; sem capanga disponível para atacar, passa direto.
    const autoPass = withActivePerspective(state, role, (oriented) => {
      startAttackPhase(oriented, "player", { rng });
      return !oriented.over && !hasReadyAttacker(oriented, "player");
    });
    if (autoPass) {
      concludeAndAdvance();
    } else {
      priv.lastAction = { kind: "attackPhase", detail: role, actorRole: role };
    }
    priv.v += 1;
    appendDrainLogs(priv, state);
    finalizeMatchOutcome(priv);
    return priv;
  }

  if (intent.type === "concludeAttacks") {
    if (priv.pendingTargetRole || state.pendingTarget) {
      throw new ServerActionError(409, "Escolha o alvo pendente antes de passar o turno.");
    }
    if (state.turnPhase !== "attacks") {
      throw new ServerActionError(409, "Encerre o turno para entrar na fase de ataque antes de passar o turno.");
    }
    concludeAndAdvance();
    priv.v += 1;
    appendDrainLogs(priv, state);
    finalizeMatchOutcome(priv);
    return priv;
  }

  throw new ServerActionError(400, "Intenção de partida desconhecida.");
}

export function settleMatchEconomy(
  priv: AuthoritativePrivateMatch,
  hostEcoRaw: ServerEconomyRecord,
  guestEcoRaw: ServerEconomyRecord,
): {
  changed: boolean;
  hostEconomy: ServerEconomyRecord;
  guestEconomy: ServerEconomyRecord;
} {
  const hostEco = cloneMatch(hostEcoRaw);
  const guestEco = cloneMatch(guestEcoRaw);
  if (!priv.state?.over || priv.status !== "finished" || !priv.guestUid) {
    return { changed: false, hostEconomy: hostEco, guestEconomy: guestEco };
  }

  const matchKey = `${priv.matchId}:${priv.matchNumber}`;
  let changed = false;

  const applyFor = (uid: string, eco: ServerEconomyRecord) => {
    if (eco.processedMatches[matchKey]) return;
    eco.processedMatches[matchKey] = true;
    eco.stats.pvpMatches += 1;
    const won = priv.winnerUid === uid;
    eco.gold += won ? 50 : 15;
    eco.pass.xp += won ? 100 : 40;
    if (won) {
      eco.pass.wins += 1;
      eco.pass.pvpWins += 1;
    }
    changed = true;
  };

  applyFor(priv.hostUid, hostEco);
  applyFor(priv.guestUid, guestEco);
  return { changed, hostEconomy: hostEco, guestEconomy: guestEco };
}
