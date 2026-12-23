import { CARDS_BY_ID, HEROES_BY_ID } from "@factions/index";
import type { CardDef, HeroDef } from "@factions/types";
import {
  advanceGameClock,
  capitalize,
  emitLog,
  emitToast,
  foeOf,
  isDaytime,
  isMidnightWindow,
  padHour,
  playerOf,
  sideName,
  uiSide,
} from "./clock";
import {
  MAX_BOARD_MINIONS,
  bcScale,
  checkGameOver,
  cloneCard,
  createMinionFromCard,
  damageHero,
  damageMinion,
  healHero,
  isSpellImmune,
  killMinion,
  spellAffectable,
  spellImmuneNames,
  sweepDeaths,
} from "./damage";
import { drawCard } from "./deck";
import { isOpeningMulligan } from "./opening";
import { activateStructure, destroyStructure, restoreStructure, structureMasterpiece, summonStructure } from "./structures";
import type { AbilityTargetRef, EngineOptions, GameEvent, GameState, MinionInstance, PendingTarget, PlayerState, Rng } from "./types";

export function heroOf(p: PlayerState): HeroDef {
  return HEROES_BY_ID[p.heroId] || Object.values(HEROES_BY_ID)[0];
}

export function weakestOtherAlly(p: PlayerState, self: MinionInstance): MinionInstance | null {
  const others = p.board.filter((x) => x !== self && x.hp > 0);
  if (!others.length) return null;
  others.sort((a, b) => a.atk + a.hp + a.def - (b.atk + b.hp + b.def));
  return others[0];
}

export function guardianWolfCandidates(p: PlayerState, self: MinionInstance): MinionInstance[] {
  return p.board.filter((x) => x !== self && x.hp > 0 && x.race === "werewolf");
}

export function weakestWolfAlly(p: PlayerState, self: MinionInstance): MinionInstance | null {
  const wolves = guardianWolfCandidates(p, self);
  if (!wolves.length) return null;
  wolves.sort((a, b) => a.atk + a.hp + a.def - (b.atk + b.hp + b.def));
  return wolves[0];
}

export function confessorCandidates(foe: PlayerState): MinionInstance[] {
  return foe.board.filter((x) => x.hp > 0 && x.cost <= 3);
}

export function confessorPickAI(foe: PlayerState): MinionInstance | null {
  const cands = confessorCandidates(foe);
  if (!cands.length) return null;
  cands.sort((a, b) => b.cost - a.cost || b.atk - a.atk);
  return cands[0];
}

export function snipePickAI(foe: PlayerState): MinionInstance | null {
  const cands = foe.board.filter((x) => x.hp > 0);
  if (!cands.length) return null;
  // PR #13 (14288ef): abate conta se Vida + DEF <= 6 e sem shieldNext
  cands.sort((a, b) => {
    const ka = !a.shieldNext && a.hp + (a.def || 0) <= 6 ? 1 : 0;
    const kb = !b.shieldNext && b.hp + (b.def || 0) <= 6 ? 1 : 0;
    return kb - ka || b.atk - a.atk || b.cost - a.cost;
  });
  return cands[0];
}

export function charmPickAI(foe: PlayerState): MinionInstance | null {
  const cands = foe.board.filter((x) => x.hp > 0);
  if (!cands.length) return null;
  cands.sort((a, b) => b.cost - a.cost || b.atk - a.atk);
  return cands[0];
}

export function aiPickDamageTarget(
  foe: PlayerState,
  dmg: number,
  ignoreDef = false,
  spellTarget = false
): MinionInstance | null {
  const cands = foe.board.filter((x) => x.hp > 0 && !(spellTarget && isSpellImmune(foe, x)));
  if (!cands.length) return null;
  cands.sort((a, b) => {
    const ka = (ignoreDef ? dmg : Math.max(0, dmg - a.def)) >= a.hp ? 1 : 0;
    const kb = (ignoreDef ? dmg : Math.max(0, dmg - b.def)) >= b.hp ? 1 : 0;
    return kb - ka || b.atk - a.atk || b.cost - a.cost;
  });
  return cands[0];
}

export function reaperPickAI(foe: PlayerState): MinionInstance | null {
  const cands = foe.board.filter((x) => x.hp > 0 && x.atk <= 3);
  if (!cands.length) return null;
  cands.sort((a, b) => b.cost - a.cost || b.atk - a.atk);
  return cands[0];
}

export function bouncePickAI(foe: PlayerState, maxCost?: number): MinionInstance | null {
  const cands = foe.board.filter((x) => x.hp > 0 && (maxCost == null || x.cost <= maxCost));
  if (!cands.length) return null;
  cands.sort((a, b) => b.cost - a.cost || b.atk - a.atk);
  return cands[0];
}

export function lunaAmbushEligible(p: PlayerState | null, m: MinionInstance | null): boolean {
  return !!(p && m && m.hp > 0 && p.board.indexOf(m) !== -1);
}

export function lunaAmbushPick(state: GameState, p: PlayerState): MinionInstance | null {
  const inWin = isMidnightWindow(state);
  return (
    p.board
      .filter(
        (m) =>
          lunaAmbushEligible(p, m) &&
          (p.attackBlockedTurn !== state.turnStamp || isSpellImmune(p, m)) &&
          (!m.canAttack || inWin)
      )
      .sort((a, b) => b.atk - a.atk || b.hp - a.hp)[0] || null
  );
}

export function boardMinionsWithBC(p: PlayerState): MinionInstance[] {
  return p.board.filter((m) => {
    if (m.isSoul) return false;
    const def = CARDS_BY_ID[m.defId];
    return !!(def && def.bc);
  });
}

export function vampireSacrificePick(p: PlayerState): MinionInstance | null {
  if (!p.board.length) return null;
  const idle = p.board.filter((x) => !x.canAttack);
  const pool = idle.length ? idle : p.board;
  return pool.slice().sort((a, b) => b.cost - a.cost)[0] ?? null;
}

export function heroPowerPayCost(p: PlayerState, h?: HeroDef): number {
  const hero = h || heroOf(p);
  return hero.power === "elfBlast" ? Math.max(hero.powerCost, p.elixir) : hero.powerCost;
}

export function targetActionEligible(pt: PendingTarget, m: MinionInstance, owner: PlayerState): boolean {
  if (!m || m.hp <= 0) return false;
  if (pt.kind === "spell" && isSpellImmune(owner, m)) return false;
  if (pt.action === "lunaAmbush") return lunaAmbushEligible(owner, m);
  if (pt.action === "leafBounce") return m.cost <= 4;
  if (pt.action === "reaperDestroy") return m.atk <= 3;
  if (pt.action === "confessorExecute") return m.cost <= 3;
  if (pt.action === "guardianAlpha") return m.race === "werewolf" && m.uid !== pt.uid;
  return true;
}

export function executeGuardianAlpha(
  state: GameState,
  p: PlayerState,
  guardian: MinionInstance,
  target: MinionInstance
): boolean {
  if (target === guardian) return false;
  if (p.board.indexOf(guardian) === -1 || p.board.indexOf(target) === -1) return false;
  const mult = isMidnightWindow(state) ? 2 : 1;
  const baseAtk = Math.max(
    0,
    target.atk - (target.tempMoon ? target.tempMoon.atk : 0) - (target.tempDouble ? target.tempDouble.atk : 0)
  );
  const baseDef = Math.max(
    0,
    target.def - (target.tempMoon ? target.tempMoon.def : 0) - (target.tempDouble ? target.tempDouble.def : 0)
  );
  const gAtk = baseAtk * mult;
  const gDef = baseDef * mult;
  const tName = target.name;
  killMinion(state, p, target, "sacrificado para o Guardião do Retorno virar Alfa");
  if (p.board.indexOf(guardian) === -1) return false;
  guardian.atk += gAtk;
  guardian.def += gDef;
  guardian.isAlpha = true;
  state.events.push({ type: "statBuff", uid: guardian.uid, text: `👑 ALFA! +${gAtk} ATK · +${gDef} DEF` });
  emitLog(
    state,
    `Grito de Guerra do Guardião do Retorno: ${tName} foi sacrificado e o Guardião virou um ALFA (+${gAtk} ATK, +${gDef} DEF).`
  );
  if (state.pendingTarget?.uid === guardian.uid) state.pendingTarget = null;
  return true;
}

export function executeConfessor(
  state: GameState,
  p: PlayerState,
  confessor: MinionInstance,
  target: MinionInstance
): boolean {
  const foe = foeOf(state, p.side);
  if (p.board.indexOf(confessor) === -1 || foe.board.indexOf(target) === -1) return false;
  if (target.cost > 3) return false;
  const healAmt = target.cost;
  const tName = target.name;
  killMinion(state, foe, target, "eliminado pelo Confessor Carmesim");
  emitLog(
    state,
    `Grito de Guerra do Confessor Carmesim: ${tName} (custo ${healAmt}) foi eliminado e o herói de ${sideName(state, p)} se cura em ${healAmt}.`
  );
  healHero(state, p, healAmt);
  if (state.pendingTarget?.uid === confessor.uid) state.pendingTarget = null;
  return true;
}

export function executeSnipe(
  state: GameState,
  p: PlayerState,
  m: MinionInstance,
  target: MinionInstance
): boolean {
  state._spellDmg = false;
  const foe = foeOf(state, p.side);
  if (p.board.indexOf(m) === -1 || foe.board.indexOf(target) === -1) return false;
  emitLog(state, `Grito de Guerra da Sentinela do Juízo: ${target.name} sofre 6 de dano.`);
  damageMinion(state, foe, target, 6, "Sentinela do Juízo");
  sweepDeaths(state, foe, "tiro da Sentinela do Juízo");
  if (state.pendingTarget?.uid === m.uid) state.pendingTarget = null;
  return true;
}

export function executeCharm(
  state: GameState,
  p: PlayerState,
  m: MinionInstance,
  target: MinionInstance
): boolean {
  const foe = foeOf(state, p.side);
  if (p.board.indexOf(m) === -1 || foe.board.indexOf(target) === -1) return false;
  const tName = target.name;
  const tCost = target.cost;
  if (p.board.length >= MAX_BOARD_MINIONS) {
    killMinion(state, foe, target, "não coube no campo da Dominadora da Noite");
    emitLog(
      state,
      `Grito de Guerra da Dominadora da Noite: o campo de ${sideName(state, p)} estava cheio — ${tName} morreu e cura ${tCost}.`
    );
    healHero(state, p, tCost);
  } else {
    foe.board.splice(foe.board.indexOf(target), 1);
    target.canAttack = false;
    target.playedTurnStamp = state.turnStamp;
    p.board.push(target);
    emitLog(
      state,
      `Grito de Guerra da Dominadora da Noite: ${tName} foi dominado e agora luta por ${sideName(state, p)}!`
    );
    if (!p.isAI) emitToast(state, `🧛 ${tName} agora é seu aliado!`);
  }
  if (state.pendingTarget?.uid === m.uid) state.pendingTarget = null;
  return true;
}

export function executeBounce(state: GameState, p: PlayerState, target: MinionInstance): boolean {
  const foe = foeOf(state, p.side);
  const idx = foe.board.indexOf(target);
  if (idx === -1) return false;
  const tName = target.name;
  foe.board.splice(idx, 1);
  const defB = CARDS_BY_ID[target.defId];
  if (defB) {
    foe.hand.push(cloneCard(defB));
    emitLog(
      state,
      `Dançarina das Folhas: ${tName} voltou para a mão de ${sideName(state, foe)} como carta original.`
    );
  } else {
    emitLog(state, `Dançarina das Folhas: ${tName} se desfez.`);
  }
  if (!p.isAI) emitToast(state, `🍃 ${tName} voltou para a mão do oponente!`);
  return true;
}

export function executeDracula(state: GameState, p: PlayerState, target: MinionInstance): boolean {
  if (state.over || p.heroPowerUsed) return false;
  const foe = foeOf(state, p.side);
  if (foe.board.indexOf(target) === -1) return false;
  if (p.elixir < 9) return false;
  p.elixir -= 9;
  p.heroPowerUsed = true;
  if (state.pendingTarget?.action === "draculaDrain") state.pendingTarget = null;
  const tName = target.name;
  const tCost = target.cost;
  emitLog(
    state,
    `${capitalize(sideName(state, p))} ativou Dominação (9 de elixir): Drácula elimina ${tName} e recupera ${tCost} de vida.`
  );
  killMinion(state, foe, target, "eliminado pela Dominação do Drácula");
  healHero(state, p, tCost);
  sweepDeaths(state, state.player);
  sweepDeaths(state, state.ai);
  checkGameOver(state);
  return true;
}

export function executeVampireSacrifice(
  state: GameState,
  p: PlayerState,
  target: MinionInstance
): boolean {
  if (state.over || p.heroPowerUsed || p.board.indexOf(target) === -1) return false;
  const foe = foeOf(state, p.side);
  const dmg = target.cost;
  p.heroPowerUsed = true;
  if (state.pendingTarget?.action === "vampSacrifice") state.pendingTarget = null;
  emitLog(
    state,
    `${capitalize(sideName(state, p))} ativou Sacrifício Sanguinário (0 de elixir): sacrificou ${target.name} (custo ${dmg}).`
  );
  killMinion(state, p, target, "sacrificado pelo Sacrifício Sanguinário");
  damageHero(state, foe, dmg, "Sacrifício Sanguinário", "power");
  sweepDeaths(state, state.player);
  sweepDeaths(state, state.ai);
  checkGameOver(state);
  return true;
}

export function executePendingTarget(
  state: GameState,
  targetUid: number,
  opts: EngineOptions = {}
): boolean {
  const ptBefore = state.pendingTarget;
  const ok = executePendingTargetInternal(state, targetUid, opts);
  if (ok && ptBefore) {
    // Habilidade resolvida: efeito visível na tela, não só o log.
    state.events.push({
      type: "ability",
      side: uiSide(ptBefore.ownerSide),
      uid: ptBefore.uid,
      name: ptBefore.label,
    });
  }
  return ok;
}

function executePendingTargetInternal(
  state: GameState,
  targetUid: number,
  opts: EngineOptions = {}
): boolean {
  const pt = state.pendingTarget;
  if (!pt) return false;
  const p = playerOf(state, pt.ownerSide);
  const foe = foeOf(state, pt.ownerSide);
  const owner = pt.side === "ally" ? p : foe;
  const target = owner.board.find((m) => m.uid === targetUid);
  if (!target || !targetActionEligible(pt, target, owner)) return false;

  const rng = opts.rng ?? Math.random;

  if (pt.action === "guardianAlpha") {
    const guardian = p.board.find((m) => m.uid === pt.uid);
    if (!guardian) return false;
    state.pendingTarget = null;
    const ok = executeGuardianAlpha(state, p, guardian, target);
    sweepDeaths(state, state.player);
    sweepDeaths(state, state.ai);
    checkGameOver(state);
    return ok;
  }
  if (pt.action === "confessorExecute") {
    const confessor = p.board.find((m) => m.uid === pt.uid);
    if (!confessor) return false;
    state.pendingTarget = null;
    const ok = executeConfessor(state, p, confessor, target);
    sweepDeaths(state, state.player);
    sweepDeaths(state, state.ai);
    checkGameOver(state);
    return ok;
  }
  if (pt.action === "snipe4") {
    const sniper = p.board.find((m) => m.uid === pt.uid);
    if (!sniper) return false;
    state.pendingTarget = null;
    const ok = executeSnipe(state, p, sniper, target);
    sweepDeaths(state, state.player);
    sweepDeaths(state, state.ai);
    checkGameOver(state);
    return ok;
  }
  if (pt.action === "charm") {
    const charmer = p.board.find((m) => m.uid === pt.uid);
    if (!charmer) return false;
    state.pendingTarget = null;
    const ok = executeCharm(state, p, charmer, target);
    sweepDeaths(state, state.player);
    sweepDeaths(state, state.ai);
    checkGameOver(state);
    return ok;
  }
  if (pt.action === "draculaDrain") {
    return executeDracula(state, p, target);
  }
  if (pt.action === "vampSacrifice") {
    return executeVampireSacrifice(state, p, target);
  }
  if (pt.action === "lunaAmbush") {
    return useHeroPowerInternal(state, p, target.uid, opts);
  }

  state._spellDmg = false;
  state.pendingTarget = null;

  switch (pt.action) {
    case "archerShot":
      emitLog(state, `Grito de Guerra do Arqueiro de Elite: a flecha acerta ${target.name}.`);
      damageMinion(state, foe, target, bcScale(state, p, 4), "Arqueiro de Elite");
      sweepDeaths(state, foe, "flecha do Arqueiro de Elite");
      break;
    case "smithShot": {
      emitLog(state, `Grito de Guerra do Ferreiro de Guerra: a forja acerta ${target.name}.`);
      damageMinion(state, foe, target, bcScale(state, p, 5), "Ferreiro de Guerra");
      for (const t of foe.board.slice()) {
        if (t !== target) damageMinion(state, foe, t, bcScale(state, p, 2), "Ferreiro de Guerra");
      }
      sweepDeaths(state, foe, "forja do Ferreiro de Guerra");
      break;
    }
    case "leafBounce":
      executeBounce(state, p, target);
      break;
    case "dawnShot":
      emitLog(state, `Grito de Guerra do Caçador do Alvorecer: o disparo acerta ${target.name}.`);
      damageMinion(state, foe, target, 4, "Caçador do Alvorecer");
      sweepDeaths(state, foe, "disparo do Caçador do Alvorecer");
      break;
    case "chronicleBlast": {
      const chName = target.name;
      killMinion(state, foe, target, "apagado da história pelo Cronista da Batalha");
      emitLog(state, `Grito de Guerra do Cronista da Batalha: ${chName} foi eliminado.`);
      for (const t of foe.board.slice()) {
        damageMinion(state, foe, t, bcScale(state, p, 4), "Cronista da Batalha");
      }
      sweepDeaths(state, foe, "crônica do Cronista da Batalha");
      break;
    }
    case "elderEliminate": {
      const elName = target.name;
      killMinion(state, foe, target, "eliminado pela Anciã do Luar");
      emitLog(state, `Grito de Guerra da Anciã do Luar: ${elName} foi eliminado sob a luz da lua.`);
      break;
    }
    case "piercingShot":
      state._spellDmg = true;
      emitLog(state, `${pt.label}: 5 de dano perfurante em ${target.name}, ignorando DEF e escudos.`);
      damageMinion(state, foe, target, 5, pt.label, { piercing: true });
      sweepDeaths(state, foe, pt.label);
      state._spellDmg = false;
      break;
    case "thornWebShot":
      state._spellDmg = true;
      emitLog(state, `Teia de Espinhos: os espinhos rasgam ${target.name} — 4 de dano.`);
      damageMinion(state, foe, target, 4, "Teia de Espinhos");
      sweepDeaths(state, foe, "Teia de Espinhos");
      state._spellDmg = false;
      break;
    case "bloodMoonShot": {
      const bmDmg = isMidnightWindow(state) ? 11 : 8;
      state._spellDmg = true;
      emitLog(state, `Lua de Sangue: fere ${target.name} — ${bmDmg} de dano.`);
      damageMinion(state, foe, target, bmDmg, "Lua de Sangue");
      sweepDeaths(state, foe, "Lua de Sangue");
      state._spellDmg = false;
      break;
    }
    case "reaperDestroy": {
      const rName = target.name;
      killMinion(state, foe, target, "ceifado pelo Ceifador da Noite");
      emitLog(state, `Grito de Guerra do Ceifador da Noite: ${rName} (ATK ${target.atk}) foi ceifado.`);
      break;
    }
    case "artilleryShot": {
      const artDmgT = p.structure ? 9 : 7;
      emitLog(state, `Grito de Guerra do Artilheiro Anão: acerta ${target.name} causando ${artDmgT} de dano.`);
      damageMinion(state, foe, target, artDmgT, "Artilheiro Anão");
      sweepDeaths(state, foe, "disparo do Artilheiro Anão");
      break;
    }
    case "huntressShot": {
      const hDmg = isMidnightWindow(state) ? 8 : 6;
      emitLog(state, `Grito de Guerra da Caçadora da Lua Cheia: acerta ${target.name} causando ${hDmg} de dano.`);
      damageMinion(state, foe, target, hDmg, "Caçadora da Lua Cheia");
      sweepDeaths(state, foe, "tiro da Caçadora da Lua Cheia");
      break;
    }
    case "vampBite":
      state._spellDmg = true;
      emitLog(state, `Mordida Vampírica: acerta ${target.name} — e o herói se cura em 3.`);
      damageMinion(state, foe, target, 1, "Mordida Vampírica");
      sweepDeaths(state, foe, "Mordida Vampírica");
      state._spellDmg = false;
      healHero(state, p, 3);
      break;
    case "bloodPact": {
      const sacName = target.name;
      killMinion(state, p, target, "sacrificado pelo Pacto de Sangue");
      let gotP = 0;
      for (let iP = 0; iP < 2; iP++) {
        if (drawCard(state, p, false, rng)) gotP++;
        if (state.over) break;
      }
      emitLog(state, `Pacto de Sangue: ${sacName} foi sacrificado e ${sideName(state, p)} comprou ${gotP} carta(s).`);
      break;
    }
    case "wildBite": {
      const wDmg = isMidnightWindow(state) ? 5 : 3; // Golpe Brutal (Ricardo, 2026-12-19)
      state._spellDmg = true;
      emitLog(state, `Mordida Selvagem: rasga ${target.name} — ${wDmg} de dano.`);
      damageMinion(state, foe, target, wDmg, "Mordida Selvagem");
      sweepDeaths(state, foe, "Mordida Selvagem");
      state._spellDmg = false;
      break;
    }
  }

  sweepDeaths(state, state.player);
  sweepDeaths(state, state.ai);
  checkGameOver(state);
  return true;
}

function armOrAutoTarget(
  state: GameState,
  p: PlayerState,
  pt: PendingTarget,
  pickAuto: () => MinionInstance | null,
  explicitTargetUid?: number,
  opts: EngineOptions = {}
): boolean {
  if (explicitTargetUid != null) {
    state.pendingTarget = pt;
    const ok = executePendingTarget(state, explicitTargetUid, opts);
    if (!ok) state.pendingTarget = null;
    return ok;
  }

  if (p === state.player && !opts.autoPickTargets && !state._replayingBC && !state.pendingTarget) {
    state.pendingTarget = pt;
    if (pt.logMsg) emitLog(state, pt.logMsg);
    if (pt.hint) emitToast(state, pt.hint);
    return true;
  }

  const autoTarget = pickAuto();
  if (!autoTarget) return false;
  state.pendingTarget = pt;
  const ok = executePendingTarget(state, autoTarget.uid, opts);
  state.pendingTarget = null;
  return ok;
}

export function summonGenerated(
  state: GameState,
  p: PlayerState,
  gm: MinionInstance,
  opts: EngineOptions = {}
): void {
  const defId = isMidnightWindow(state) ? "w6" : "w2";
  const def = CARDS_BY_ID[defId];
  if (!def || p.board.length >= MAX_BOARD_MINIONS) return;
  const m = createMinionFromCard(state, def);
  p.board.push(m);
  state.lastSummonedUid = m.uid;
  state.events.push({ type: "summon", side: uiSide(p.side), uid: m.uid, name: m.name });
  emitLog(
    state,
    `Convocadora da Alcateia: ${gm.name} invocou um ${def.name} para ${sideName(state, p)}.`
  );
  if (def.bc) {
    const foe = foeOf(state, p.side);
    resolveBattlecry(state, p, foe, def, m, undefined, opts);
    sweepDeaths(state, state.player);
    sweepDeaths(state, state.ai);
  }
}

export function resolveBattlecry(
  state: GameState,
  p: PlayerState,
  foe: PlayerState,
  card: CardDef,
  m: MinionInstance,
  explicitTargetUid?: number,
  opts: EngineOptions = {}
): void {
  state._spellDmg = false;
  const rng = opts.rng ?? Math.random;

  if (!card.bc) {
    if (card.taunt) emitLog(state, `${m.name} entra com Provocação.`);
    return;
  }

  if (p.bcBlocked) {
    emitLog(state, `Veto de Guerra: o Grito de Guerra de ${m.name} foi BLOQUEADO.`);
    return;
  }

  // Grito visível na tela (não só no log): selo/animação no capanga + toast.
  state.events.push({ type: "battlecry", uid: m.uid, name: m.name });
  emitToast(state, `📣 Grito de Guerra de ${m.name}${card.text ? `: ${card.text}` : ""}`);
  p.bcThisTurn += 1;
  if (!state._replayingBC) {
    p.bcEvents.push({ defId: card.id, stamp: state.turnStamp });
    if (p.bcEvents.length > 40) p.bcEvents.splice(0, p.bcEvents.length - 40);
  }

  switch (card.bc) {
    case "hasteAllies": {
      p.hasteAura = true;
      p.hasteAuraUid = m.uid;
      for (const x of p.board) {
        if (x !== m && x.playedTurnStamp === state.turnStamp && x.cost <= 3) x.canAttack = true;
      }
      emitLog(state, "Grito de Guerra do Arauto: outros aliados jogados neste turno (custo ≤ 3) podem atacar já.");
      break;
    }
    case "hasteSelf":
      m.canAttack = true;
      emitLog(state, `Grito de Guerra: ${m.name} pode atacar instantaneamente.`);
      break;
    case "buffDef": {
      const amt = bcScale(state, p, 2);
      const others = p.board.filter((x) => x !== m);
      for (const x of others) {
        x.def += amt;
        state.events.push({ type: "statBuff", uid: x.uid, text: `+${amt} DEF` });
      }
      emitLog(
        state,
        others.length
          ? `Grito de Guerra do Capitão: +${amt} DEF aos outros aliados.`
          : "Grito de Guerra do Capitão da Guarda: nenhum outro aliado em campo."
      );
      break;
    }
    case "aoeMinions": {
      const dmg = bcScale(state, p, 3);
      for (const t of foe.board.slice()) {
        damageMinion(state, foe, t, dmg, "Grito de Guerra do Campeão Justiceiro");
      }
      sweepDeaths(state, foe, "explosão do Grito de Guerra");
      break;
    }
    case "drain1":
      foe.pendingDrain += 4;
      emitLog(state, "Grito de Guerra do Ladino: o oponente perderá 4 de elixir no próximo turno dele.");
      break;
    case "deathGain":
      m.deathGain = true;
      emitLog(state, "Grito de Guerra do Mártir Arcano: ao morrer, devolverá 5 de elixir no próximo turno.");
      break;
    case "elixirWeave":
      foe.pendingDrain = (foe.pendingDrain || 0) + 8;
      emitLog(state, "Grito de Guerra do Tecelão de Elixir: o oponente perde 8 de elixir no próximo turno.");
      break;
    case "healByElixir": {
      const heal = 3 * p.elixir;
      emitLog(state, `Grito de Guerra do Druida: cura baseada em 3× o elixir restante (${p.elixir}).`);
      healHero(state, p, heal);
      break;
    }
    case "summonUndead": {
      if (p.board.length >= MAX_BOARD_MINIONS) {
        emitLog(state, "Grito de Guerra do Necromante Menor: campo cheio — Morto-Vivo não coube.");
      } else {
        const undead = createMinionFromCard(state, {
          id: "undead",
          race: "vampire",
          kind: "minion",
          name: "Morto-Vivo",
          cost: 1,
          atk: 3,
          hp: 1,
          def: 1,
          text: "",
          artPath: null,
        });
        p.board.push(undead);
        state.lastSummonedUid = undead.uid;
        state.events.push({ type: "summon", side: uiSide(p.side), uid: undead.uid, name: undead.name });
        emitLog(state, "Grito de Guerra do Necromante Menor: um Morto-Vivo (3/1/1) se levanta.");
      }
      break;
    }
    case "healHero3":
      emitLog(state, `Grito de Guerra do Arauto Carmesim: cura 3 de vida em ${sideName(state, p)}.`);
      healHero(state, p, 3);
      break;
    case "inheritSacrifice": {
      const sacI = weakestOtherAlly(p, m);
      if (!sacI) {
        emitLog(state, "Grito de Guerra do Devorador de Almas: nenhum outro aliado para sacrificar.");
        break;
      }
      const gAtk = sacI.atk;
      const gDef = sacI.def;
      const sacName = sacI.name;
      killMinion(state, p, sacI, "sacrificado pelo Devorador de Almas");
      const receivers = p.board.filter((x) => x.hp > 0);
      if (!receivers.length) {
        emitLog(state, `Devorador de Almas devorou ${sacName}, mas sem recebedores vivos.`);
        break;
      }
      const rAtk = receivers[Math.floor(rng() * receivers.length)];
      rAtk.atk += gAtk;
      state.events.push({ type: "statBuff", uid: rAtk.uid, text: `+${gAtk} ATK` });
      const rDef = receivers[Math.floor(rng() * receivers.length)];
      rDef.def += gDef;
      state.events.push({ type: "statBuff", uid: rDef.uid, text: `+${gDef} DEF` });
      emitLog(state, `Devorador de Almas devorou ${sacName}: +${gAtk} ATK em ${rAtk.name} e +${gDef} DEF em ${rDef.name}.`);
      break;
    }
    case "confessorExecute": {
      const candsC = confessorCandidates(foe);
      if (!candsC.length) {
        emitLog(state, "Grito de Guerra do Confessor Carmesim: nenhum capanga inimigo de custo 3 ou menos.");
        break;
      }
      armOrAutoTarget(
        state,
        p,
        {
          kind: "bc",
          action: "confessorExecute",
          uid: m.uid,
          side: "enemy",
          label: "Confessor Carmesim",
          ownerSide: p.side,
          logMsg: "Grito de Guerra do Confessor Carmesim: escolha um capanga INIMIGO de custo 3 ou menos.",
          hint: "🩸 Confessor Carmesim: clique num capanga INIMIGO de custo 3 ou menos.",
        },
        () => confessorPickAI(foe),
        explicitTargetUid,
        opts
      );
      break;
    }
    case "mummify": {
      const othersM = p.board.filter((x) => x !== m);
      if (!othersM.length) {
        emitLog(state, "Grito de Guerra do Senhor das Múmias: nenhum outro aliado para mumificar.");
        break;
      }
      const souls: MinionInstance[] = [];
      for (const x of othersM.slice()) {
        const soul: MinionInstance = {
          ...createMinionFromCard(state, {
            id: x.defId,
            race: x.race,
            kind: "minion",
            name: x.name + " — Alma",
            cost: x.cost,
            atk: x.atk,
            hp: x.maxHp,
            def: x.def,
            text: "",
            artPath: null,
          }),
          hp: x.hp,
          maxHp: x.maxHp,
          baseAtk: x.atk,
          baseDef: x.def,
          baseHp: x.maxHp,
          isSoul: true,
          taunt: x.taunt,
          counter: x.counter,
          canAttack: x.canAttack,
          playedTurnStamp: x.playedTurnStamp,
        };
        souls.push(soul);
        killMinion(state, p, x, "mumificado pelo Senhor das Múmias");
      }
      for (const s of souls) if (p.board.length < MAX_BOARD_MINIONS) p.board.push(s);
      emitLog(state, `Mumificação: ${souls.map((s) => s.name).join(", ")}.`);
      break;
    }
    case "eliminateCheap": {
      const victimsC = foe.board.filter((t) => t.cost <= 5);
      for (const t of victimsC.slice()) {
        killMinion(state, foe, t, "eliminado pelo Patriarca da Noite");
      }
      emitLog(state, `Patriarca da Noite eliminou ${victimsC.length} capanga(s) inimigo(s) de custo 5 ou menor.`);
      break;
    }
    case "midnightPlus":
      if (isMidnightWindow(state)) {
        m.atk += 2;
        m.def += 2;
        m.hp += 2;
        m.maxHp += 2;
        m.tempMidnightPlus = { atk: 2, def: 2, hp: 2 };
        state.events.push({ type: "statBuff", uid: m.uid, text: "+2/+2/+2" });
        emitLog(state, "Grito de Guerra do Filho da Meia-Noite: +2/+2/+2, dura das 00h às 06h.");
      } else {
        emitLog(state, "Grito de Guerra do Filhote da Meia-Noite: fora da janela da meia-noite.");
      }
      break;
    case "midnightHaste":
      if (isMidnightWindow(state)) {
        m.canAttack = true;
        emitLog(state, "Grito de Guerra do Predador do Luar: pode atacar neste turno.");
      } else {
        emitLog(state, "Grito de Guerra do Predador do Luar: fora da janela da meia-noite.");
      }
      break;
    case "guardianAlpha": {
      const wolvesG = guardianWolfCandidates(p, m);
      if (!wolvesG.length) {
        emitLog(state, "Grito de Guerra do Guardião do Retorno: não há outro lobo aliado em campo.");
        break;
      }
      armOrAutoTarget(
        state,
        p,
        {
          kind: "bc",
          action: "guardianAlpha",
          uid: m.uid,
          side: "ally",
          label: "Guardião do Retorno",
          ownerSide: p.side,
          logMsg: "Grito de Guerra do Guardião do Retorno: escolha um lobo aliado para sacrificar.",
          hint: "🐺 Guardião do Retorno: clique num lobo aliado SEU para sacrificá-lo.",
        },
        () => weakestWolfAlly(p, m),
        explicitTargetUid,
        opts
      );
      break;
    }
    case "midnightDoubleAttack":
      if (isMidnightWindow(state)) {
        for (const x of p.board) x.doubleAttack = true;
        emitLog(state, "Grito de Guerra da Matriarca do Uivo: ATAQUE DUPLO na janela da meia-noite.");
      } else {
        emitLog(state, "Matriarca fora da janela da meia-noite: o ATAQUE DUPLO ativa à meia-noite se ela estiver em campo.");
      }
      break;
    case "midnightDoubleStats":
      if (isMidnightWindow(state)) {
        for (const x of p.board) {
          if (x.tempDouble) continue;
          x.tempDouble = { atk: x.atk, def: x.def, hp: x.hp };
          x.atk += x.tempDouble.atk;
          x.def += x.tempDouble.def;
          x.hp += x.tempDouble.hp;
          x.maxHp += x.tempDouble.hp;
          state.events.push({ type: "statBuff", uid: x.uid, text: "stats ×2" });
        }
        emitLog(state, "Grito de Guerra do Alfa da Meia-Noite: stats dobrados na janela da meia-noite.");
      } else {
        emitLog(state, "Alfa fora da janela da meia-noite: os stats dobrados ativam à meia-noite se ele estiver em campo.");
      }
      break;
    case "devastate":
      // Ricardo, 2026-12-19: mata TODOS os outros capangas, inclusive aliados
      // (o Avatar fica; estruturas não são capangas e permanecem).
      for (const t of foe.board.slice()) {
        killMinion(state, foe, t, "devastação do Avatar");
      }
      for (const t of p.board.slice()) {
        if (t.uid !== m.uid) killMinion(state, p, t, "devastação do Avatar");
      }
      emitLog(state, "Grito de Guerra do Avatar: todos os outros capangas foram destruídos.");
      break;
    case "chronicleBlast":
      if (!foe.board.length) {
        emitLog(state, "Grito de Guerra do Cronista da Batalha: nenhum capanga inimigo em campo.");
        break;
      }
      armOrAutoTarget(
        state,
        p,
        {
          kind: "bc",
          action: "chronicleBlast",
          uid: m.uid,
          side: "enemy",
          label: "Cronista da Batalha",
          ownerSide: p.side,
          logMsg: "Grito de Guerra do Cronista da Batalha: escolha um capanga INIMIGO para eliminar.",
          hint: "📜 Cronista da Batalha: clique num capanga INIMIGO para eliminá-lo.",
        },
        () => bouncePickAI(foe),
        explicitTargetUid,
        opts
      );
      break;
    case "buffAllDef2": {
      const amtD = bcScale(state, p, 4);
      const othersD = p.board.filter((x) => x !== m);
      for (const x of othersD) {
        x.def += amtD;
        state.events.push({ type: "statBuff", uid: x.uid, text: `+${amtD} DEF` });
      }
      emitLog(state, `Grito de Guerra do Guardião da Muralha: +${amtD} DEF em ${othersD.length} aliado(s).`);
      break;
    }
    case "buffAllAtk2": {
      const amtA = bcScale(state, p, 2);
      const othersA = p.board.filter((x) => x !== m);
      for (const x of othersA) {
        x.atk += amtA;
        state.events.push({ type: "statBuff", uid: x.uid, text: `+${amtA} ATK` });
      }
      emitLog(state, `Grito de Guerra do Capitão de Assalto: +${amtA} ATK em ${othersA.length} aliado(s).`);
      break;
    }
    case "shieldAllies": {
      const picks = p.board
        .filter((x) => x !== m && x.hp > 0 && !x.shieldNext)
        .sort((a, b) => b.atk - a.atk || b.hp - a.hp)
        .slice(0, 2);
      for (const x of picks) {
        x.shieldNext = true;
        state.events.push({ type: "statBuff", uid: x.uid, text: "🛡 Escudo" });
      }
      emitLog(state, `Escudeiro Jurado protegeu ${picks.length} aliado(s).`);
      break;
    }
    case "snipe4":
      if (!foe.board.length) {
        emitLog(state, "Grito de Guerra da Sentinela do Juízo: nenhum capanga inimigo em campo.");
        break;
      }
      armOrAutoTarget(
        state,
        p,
        {
          kind: "bc",
          action: "snipe4",
          uid: m.uid,
          side: "enemy",
          label: "Sentinela do Juízo",
          ownerSide: p.side,
          logMsg: "Grito de Guerra da Sentinela do Juízo: escolha um capanga INIMIGO para sofrer 6 de dano.",
          hint: "🌿 Sentinela do Juízo: clique num capanga INIMIGO para ele sofrer 6 de dano.",
        },
        () => snipePickAI(foe),
        explicitTargetUid,
        opts
      );
      break;
    case "charm":
      if (!foe.board.length) {
        emitLog(state, "Grito de Guerra da Dominadora da Noite: nenhum capanga inimigo em campo.");
        break;
      }
      armOrAutoTarget(
        state,
        p,
        {
          kind: "bc",
          action: "charm",
          uid: m.uid,
          side: "enemy",
          label: "Dominadora da Noite",
          ownerSide: p.side,
          logMsg: "Grito de Guerra da Dominadora da Noite: escolha um capanga INIMIGO para virar seu aliado.",
          hint: "🧛 Dominadora da Noite: clique num capanga INIMIGO para ele virar seu aliado.",
        },
        () => charmPickAI(foe),
        explicitTargetUid,
        opts
      );
      break;
    case "devourAllAllies": {
      const othersV = p.board.filter((x) => x !== m);
      if (!othersV.length) {
        emitLog(state, "Grito de Guerra do Glutão da Cripta: nenhum outro aliado para devorar.");
        break;
      }
      let sAtk = 0;
      let sDef = 0;
      let sHp = 0;
      for (const x of othersV.slice()) {
        sAtk += x.atk;
        sDef += x.def;
        sHp += x.hp;
        killMinion(state, p, x, "devorado pelo Glutão da Cripta");
      }
      m.atk += sAtk;
      m.def += sDef;
      m.hp += sHp;
      m.maxHp += sHp;
      state.events.push({ type: "statBuff", uid: m.uid, text: `+${sAtk} ATK · +${sDef} DEF · +${sHp} Vida` });
      emitLog(state, `Glutão da Cripta devorou ${othersV.length} aliado(s): +${sAtk} ATK, +${sDef} DEF, +${sHp} Vida.`);
      break;
    }
    case "titanBuff": {
      // Titã da Floresta (Ricardo, 2026-12-20): grito +3 ATK/+3 DEF nos
      // outros aliados; a imunidade em área antiga saiu.
      const othersTitan = p.board.filter((x) => x !== m && x.hp > 0);
      for (const x of othersTitan) {
        x.atk += 3;
        x.def += 3;
        state.events.push({ type: "statBuff", uid: x.uid, text: "+3 ATK · +3 DEF" });
      }
      emitLog(
        state,
        othersTitan.length
          ? `Grito de Guerra do Titã da Floresta: +3 ATK e +3 DEF em ${othersTitan.length} outro(s) aliado(s).`
          : "Grito de Guerra do Titã da Floresta: nenhum outro aliado em campo."
      );
      break;
    }
    case "elderEliminate":
      if (!foe.board.length) {
        emitLog(state, "Grito de Guerra da Anciã do Luar: nenhum capanga inimigo em campo.");
        break;
      }
      armOrAutoTarget(
        state,
        p,
        {
          kind: "bc",
          action: "elderEliminate",
          uid: m.uid,
          side: "enemy",
          label: "Anciã do Luar",
          ownerSide: p.side,
          logMsg: "Grito de Guerra da Anciã do Luar: escolha um capanga INIMIGO para eliminar.",
          hint: "🌙 Anciã do Luar: clique num capanga INIMIGO para eliminá-lo.",
        },
        () => bouncePickAI(foe),
        explicitTargetUid,
        opts
      );
      break;
    case "advanceClock6":
      emitLog(state, "Grito de Guerra do Arauto do Luar: o relógio corre 6h.");
      advanceGameClock(state, 6, "Arauto do Luar");
      break;
    case "frontierScout":
      if (p.hand.length < foe.hand.length) {
        // Modelo novo (Ricardo, 2026-12-19): capanga compra só 1 carta.
        const cB = drawCard(state, p, false, rng);
        emitLog(state, `Batedor de Fronteira: comprou ${cB ? cB.name : "fadiga"}.`);
      } else {
        emitLog(state, "Batedor de Fronteira: não tem menos cartas que o oponente.");
      }
      break;
    case "judgmentKnight": {
      const nJ = foe.board.length;
      if (nJ > 0) {
        m.def += nJ;
        state.events.push({ type: "statBuff", uid: m.uid, text: `+${nJ} DEF` });
      }
      emitLog(state, `Cavaleiro do Julgamento: +${nJ} DEF.`);
      break;
    }
    case "dawnCleric": {
      const healC = bcScale(state, p, 2 + p.board.length);
      emitLog(state, `Clériga da Aurora: ${healC} de cura.`);
      healHero(state, p, healC);
      break;
    }
    case "eliteArcher":
      if (!foe.board.length) {
        emitLog(state, "Arqueiro de Elite: nenhum capanga inimigo em campo.");
        break;
      }
      armOrAutoTarget(
        state,
        p,
        {
          kind: "bc",
          action: "archerShot",
          uid: m.uid,
          side: "enemy",
          label: "Arqueiro de Elite",
          ownerSide: p.side,
          logMsg: `Arqueiro de Elite: escolha um capanga INIMIGO para sofrer ${bcScale(state, p, 4)} de dano.`,
          hint: `🏹 Arqueiro de Elite: clique num capanga INIMIGO.`,
        },
        () => aiPickDamageTarget(foe, bcScale(state, p, 4), false),
        explicitTargetUid,
        opts
      );
      break;
    case "warSmith": {
      if (!foe.board.length) {
        emitLog(state, "Ferreiro de Guerra: nenhum capanga inimigo em campo.");
        break;
      }
      armOrAutoTarget(
        state,
        p,
        {
          kind: "bc",
          action: "smithShot",
          uid: m.uid,
          side: "enemy",
          label: "Ferreiro de Guerra",
          ownerSide: p.side,
          logMsg: `Ferreiro de Guerra: escolha um capanga INIMIGO para sofrer ${bcScale(state, p, 5)} de dano (os outros sofrem ${bcScale(state, p, 2)}).`,
          hint: `🔨 Ferreiro de Guerra: clique num capanga INIMIGO.`,
        },
        () => aiPickDamageTarget(foe, bcScale(state, p, 5), false),
        explicitTargetUid,
        opts
      );
      break;
    }
    case "thornSprout":
      if (isDaytime(state.hour)) {
        m.atk += 1;
        m.hp += 1;
        m.maxHp += 1;
        state.events.push({ type: "statBuff", uid: m.uid, text: "+1 ATK · +1 Vida" });
        emitLog(state, "Broto Espinhoso: +1 ATK e +1 Vida permanentes.");
      } else {
        emitLog(state, "Broto Espinhoso: é noite — nada acontece.");
      }
      break;
    case "leafDancer":
      if (!bouncePickAI(foe, 4)) {
        emitLog(state, "Dançarina das Folhas: nenhum capanga inimigo de custo 4 ou menos.");
        break;
      }
      armOrAutoTarget(
        state,
        p,
        {
          kind: "bc",
          action: "leafBounce",
          uid: m.uid,
          side: "enemy",
          label: "Dançarina das Folhas",
          ownerSide: p.side,
          logMsg: "Dançarina das Folhas: escolha um inimigo de custo 4 ou menos para devolver.",
          hint: "🍃 Dançarina das Folhas: clique num inimigo de custo 4 ou menos.",
        },
        () => bouncePickAI(foe, 4),
        explicitTargetUid,
        opts
      );
      break;
    case "forestSpy": {
      const othersSpy = p.board.filter((x) => x !== m);
      for (const x of othersSpy) {
        x.atk += 2;
        state.events.push({ type: "statBuff", uid: x.uid, text: "+2 ATK" });
      }
      emitLog(state, `Espião da Floresta: +2 ATK em ${othersSpy.length} aliado(s).`);
      break;
    }
    case "dawnHunter":
      if (!isDaytime(state.hour) || !foe.board.length) {
        emitLog(state, "Caçador do Alvorecer: sem condição de dia ou sem alvo.");
        break;
      }
      armOrAutoTarget(
        state,
        p,
        {
          kind: "bc",
          action: "dawnShot",
          uid: m.uid,
          side: "enemy",
          label: "Caçador do Alvorecer",
          ownerSide: p.side,
          logMsg: "Caçador do Alvorecer: escolha um capanga INIMIGO para sofrer 4 de dano.",
          hint: "🌅 Caçador do Alvorecer: clique num capanga INIMIGO para sofrer 4 de dano.",
        },
        () => aiPickDamageTarget(foe, 4, false),
        explicitTargetUid,
        opts
      );
      break;
    case "springElder": {
      const nE = 2 * p.board.length;
      p.pendingBonusElixir = (p.pendingBonusElixir || 0) + nE;
      emitLog(state, `Ancião da Nascente: +${nE} de elixir no próximo turno.`);
      break;
    }
    case "greenStorm": {
      const stormDmg = isDaytime(state.hour) ? 6 : 4;
      if (!foe.board.length) {
        emitLog(state, "Senhor da Tempestade Verde: nenhum capanga inimigo em campo.");
        break;
      }
      for (const t of foe.board.slice()) {
        damageMinion(state, foe, t, stormDmg, "Senhor da Tempestade Verde");
      }
      sweepDeaths(state, foe, "Tempestade Verde");
      emitLog(state, `Senhor da Tempestade Verde: ${stormDmg} de dano em todos os capangas inimigos.`);
      break;
    }
    case "bloodBat":
      emitLog(state, "Dreno Lunar: 3 de dano no herói inimigo e cura 2.");
      damageHero(state, foe, 3, "Dreno Lunar");
      healHero(state, p, 2);
      break;
    case "nightReaper": {
      if (!isDaytime(state.hour)) {
        // Modelo novo (Ricardo, 2026-12-19): capanga compra só 1 carta.
        drawCard(state, p, false, rng);
        emitLog(state, `Ceifador da Noite (${padHour(state.hour)}): comprou 1 carta.`);
      }
      const eligR = foe.board.filter((x) => x.hp > 0 && x.atk <= 3);
      if (!eligR.length) {
        emitLog(state, "Ceifador da Noite: nenhum capanga inimigo com ATK 3 ou menos.");
        break;
      }
      armOrAutoTarget(
        state,
        p,
        {
          kind: "bc",
          action: "reaperDestroy",
          uid: m.uid,
          side: "enemy",
          label: "Ceifador da Noite",
          ownerSide: p.side,
          logMsg: "Ceifador da Noite: escolha um capanga INIMIGO com ATK 3 ou menos para destruir.",
          hint: "🌙 Ceifador da Noite: clique num capanga INIMIGO com ATK 3 ou menos.",
        },
        () => reaperPickAI(foe),
        explicitTargetUid,
        opts
      );
      break;
    }
    case "plagueBaron": {
      // Modelo novo (Ricardo, 2026-12-19): capanga compra só 1 carta.
      let gotB = 0;
      for (let iB = 0; iB < 1; iB++) {
        if (drawCard(state, p, false, rng)) gotB++;
        if (state.over) break;
      }
      emitLog(state, `Barão da Peste: comprou ${gotB} carta(s).`);
      break;
    }
    case "elderVampiress":
      emitLog(state, "Vampira Anciã: rouba 5 de vida do herói inimigo.");
      damageHero(state, foe, 5, "Vampira Anciã");
      healHero(state, p, 5);
      break;
    case "hungryCub": {
      const otherWolves = p.board.filter((x) => x !== m && x.race === "werewolf");
      if (otherWolves.length) {
        m.atk += 1;
        m.hp += 1;
        m.maxHp += 1;
        state.events.push({ type: "statBuff", uid: m.uid, text: "+1 ATK · +1 Vida" });
        emitLog(state, "Filhote Faminto: +1 ATK e +1 Vida permanentes.");
      } else {
        emitLog(state, "Filhote Faminto: nenhum outro lobo em campo.");
      }
      break;
    }
    case "packTracker": {
      if (!foe.board.length) {
        emitLog(state, "Rastreador da Alcateia: nenhum capanga inimigo em campo.");
        break;
      }
      const trackTgt = foe.board.slice().sort((a, b) => b.def - a.def)[0];
      trackTgt.def = Math.max(0, trackTgt.def - 2);
      state.events.push({ type: "statBuff", uid: trackTgt.uid, text: "−2 DEF" });
      emitLog(state, `Rastreador da Alcateia: ${trackTgt.name} perde 2 de DEF.`);
      break;
    }
    case "huntHowler": {
      const wolvesH = p.board.filter((x) => x.race === "werewolf");
      for (const x of wolvesH) {
        x.atk += 2;
        state.events.push({ type: "statBuff", uid: x.uid, text: "+2 ATK" });
      }
      emitLog(state, `Uivador da Caça: ${wolvesH.length} lobo(s) ganha(m) +2 ATK permanente.`);
      break;
    }
    case "fullMoonHuntress": {
      if (!foe.board.length) {
        emitLog(state, "Caçadora da Lua Cheia: nenhum capanga inimigo em campo.");
        break;
      }
      const hDmg = isMidnightWindow(state) ? 8 : 6;
      armOrAutoTarget(
        state,
        p,
        {
          kind: "bc",
          action: "huntressShot",
          uid: m.uid,
          side: "enemy",
          label: "Caçadora da Lua Cheia",
          ownerSide: p.side,
          logMsg: `Caçadora da Lua Cheia: escolha um capanga INIMIGO para sofrer ${hDmg} de dano.`,
          hint: `🌕 Caçadora da Lua Cheia: clique num capanga INIMIGO para ele sofrer ${hDmg} de dano.`,
        },
        () => aiPickDamageTarget(foe, hDmg, false),
        explicitTargetUid,
        opts
      );
      break;
    }
    case "youngAlpha": {
      const amtY = isMidnightWindow(state) ? 4 : 2;
      const othersY = p.board.filter((x) => x !== m && x.race === "werewolf");
      for (const x of othersY) {
        x.def += amtY;
        // +2 DEF base é permanente; o extra de meia-noite (+2) dura das 00h às 06h.
        if (amtY > 2) x.tempMidnightDef = (x.tempMidnightDef ?? 0) + (amtY - 2);
        state.events.push({ type: "statBuff", uid: x.uid, text: `+${amtY} DEF` });
      }
      emitLog(state, `Lobo Alfa Jovem: +${amtY} DEF em ${othersY.length} outro(s) lobo(s).`);
      break;
    }
    case "ancestralWolf": {
      // Modelo novo (Ricardo, 2026-12-19): capanga compra só 1 carta.
      const wantA = 1;
      let gotA = 0;
      for (let iA = 0; iA < wantA; iA++) {
        if (drawCard(state, p, false, rng)) gotA++;
        if (state.over) break;
      }
      emitLog(state, `Lobo Ancestral: comprou ${gotA} carta(s).`);
      break;
    }
    case "structRepair1":
      if (!p.structure) {
        emitLog(state, "Aprendiz de Forja: nenhuma estrutura em campo.");
        break;
      }
      restoreStructure(state, p, 2, "Grito de Guerra do Aprendiz de Forja");
      break;
    case "structDraw":
      if (!p.structure) {
        emitLog(state, "Mineiro Veterano: nenhuma estrutura em campo.");
        break;
      }
      // Modelo novo (Ricardo, 2026-12-19): capanga compra só 1 carta.
      drawCard(state, p, false, rng);
      break;
    case "structBonusDmg":
      if (!p.structure) {
        emitLog(state, "Ferreiro de Runas: nenhuma estrutura em campo.");
        break;
      }
      // PR #13 (14288ef): bonusDmg += 2
      p.structure.bonusDmg = (p.structure.bonusDmg || 0) + 2;
      emitLog(state, `Ferreiro de Runas: +2 de dano na próxima ativação da ${p.structure.name}.`);
      break;
    case "artilleryShot": {
      if (!foe.board.length) {
        emitLog(state, "Artilheiro Anão: nenhum capanga inimigo em campo.");
        break;
      }
      const artDmg = p.structure ? 9 : 7;
      armOrAutoTarget(
        state,
        p,
        {
          kind: "bc",
          action: "artilleryShot",
          uid: m.uid,
          side: "enemy",
          label: "Artilheiro Anão",
          ownerSide: p.side,
          logMsg: `Artilheiro Anão: escolha um capanga INIMIGO para sofrer ${artDmg} de dano.`,
          hint: `🎯 Artilheiro Anão: clique num capanga INIMIGO.`,
        },
        () => aiPickDamageTarget(foe, artDmg, false),
        explicitTargetUid,
        opts
      );
      break;
    }
    case "demolisher": {
      if (!p.structure) {
        emitLog(state, "Demolidor: nenhuma estrutura em campo.");
        break;
      }
      const demSt = p.structure;
      const demDmg = 3;
      emitLog(state, `Demolidor: detona a ${demSt.name} — ${demDmg} de dano em todos os capangas inimigos.`);
      if (foe.board.length) {
        for (const t of foe.board.slice()) {
          damageMinion(state, foe, t, demDmg, `Demolidor (${demSt.name} detonada)`);
        }
        sweepDeaths(state, foe, "demolição do Demolidor");
      }
      destroyStructure(state, p, "Grito de Guerra do Demolidor");
      break;
    }
    case "structEconomy":
      if (!p.structure) {
        emitLog(state, "Engenheiro de Campo: nenhuma estrutura em campo.");
        break;
      }
      p.pendingBonusElixir = (p.pendingBonusElixir || 0) + 1;
      emitLog(state, `Engenheiro de Campo: +1 elixir no próximo turno.`);
      break;
    case "structClericHeal": {
      if (!p.structure) {
        emitLog(state, "Clérigo da Pedra: nenhuma estrutura em campo.");
        break;
      }
      const clericHeal = 3 * p.structure.durability;
      emitLog(state, `Clérigo da Pedra: ${clericHeal} de cura.`);
      healHero(state, p, clericHeal);
      break;
    }
    case "royalCaptain":
      for (const x of p.board.slice()) {
        x.atk += 1;
        state.events.push({ type: "statBuff", uid: x.uid, text: "+1 ATK" });
      }
      emitLog(state, "Capitão da Guarda Real: aliados ganham +1 ATK.");
      if (p.structure) {
        activateStructure(state, p, "Grito de Guerra do Capitão da Guarda Real", 1, rng);
      }
      break;
    case "ballistaBuilder": {
      // Repara e fortifica (planilha 2026-12-16): restaura 2 de durabilidade
      // da estrutura e os capangas aliados ganham +2 de DEF. Não invoca Balista.
      if (p.structure) restoreStructure(state, p, 2, "Grito de Guerra do Construtor de Balistas");
      for (const x of p.board) {
        x.def += 2;
        state.events.push({ type: "statBuff", uid: x.uid, text: "+2 DEF" });
      }
      emitLog(state, "Construtor de Balistas: repara e fortifica — +2 DEF nos capangas aliados.");
      break;
    }
    case "elderRunesmith":
      if (!p.structure) {
        emitLog(state, "Runeiro Ancião: nenhuma estrutura em campo.");
        break;
      }
      restoreStructure(state, p, p.structure.maxDurability, "Grito de Guerra do Runeiro Ancião");
      if (p.structure) {
        p.structure.doubleNext = true;
        emitLog(state, `Runeiro Ancião: próxima ativação da ${p.structure.name} será DOBRADA.`);
      }
      break;
    case "graniteColossus": {
      if (!p.structure) {
        emitLog(state, "Colosso de Granito: sem estrutura em campo.");
        break;
      }
      const colShield = p.structure.durability * 2;
      p.shield += colShield;
      emitLog(state, `Colosso de Granito: +${colShield} de escudo (total ${p.shield}).`);
      break;
    }
    case "mountainKing":
      structureMasterpiece(state, p, "Grito de Guerra do Rei da Montanha", rng);
      break;
    case "bruteRoar": {
      if (!foe.board.length) {
        emitLog(state, "Bruto da Alcateia: nenhum capanga inimigo em campo.");
        break;
      }
      const bruteDmg = isMidnightWindow(state) ? 6 : 4;
      for (const t of foe.board.slice()) {
        damageMinion(state, foe, t, bruteDmg, "Bruto da Alcateia");
      }
      sweepDeaths(state, foe, "rugido do Bruto da Alcateia");
      emitLog(state, `Bruto da Alcateia: ${bruteDmg} de dano em todos os capangas inimigos.`);
      break;
    }
  }
}

export function resolveSpell(
  state: GameState,
  p: PlayerState,
  foe: PlayerState,
  card: CardDef,
  explicitTargetUid?: number,
  opts: EngineOptions = {}
): void {
  state._spellDmg = true;
  const rng = opts.rng ?? Math.random;
  switch (card.spell) {
    case "coin": {
      // Moeda: feitiço especial sem alvo. Só +1 de elixir neste turno;
      // o elixir base do próximo turno volta à curva normal.
      p.elixir += 1;
      emitLog(state, `${capitalize(sideName(state, p))} jogou a Moeda: +1 de elixir neste turno.`);
      break;
    }
    case "swapGain": {
      // Modelo novo (Ricardo, 2026-12-19): cantrip custo 0 compra só 1 carta.
      p.elixir += 1;
      const c = drawCard(state, p, false, rng);
      emitLog(state, `+1 elixir e compra: ${c ? c.name : "fadiga"}.`);
      break;
    }
    case "quickRepair": {
      // Reparo Rápido (Ricardo, 2026-12-19): +1 elixir e compra só 1 carta
      // (exceção à regra de compra +1 dos cantrips custo 0).
      p.elixir += 1;
      const c = drawCard(state, p, false, rng);
      emitLog(state, `Reparo Rápido: +1 elixir e compra 1 carta${c ? ` (${c.name})` : " (fadiga)"}.`);
      break;
    }
    case "piercingSingle":
      // Perfurante single (Ricardo, 2026-12-19): 5 de dano ignorando DEF/escudos,
      // custo com +1 pelo perfurar — H4 E5 O5 Et4 A5. Imunidade a feitiços vale.
      if (!spellAffectable(foe).length) break;
      armOrAutoTarget(
        state,
        p,
        {
          kind: "spell",
          action: "piercingShot",
          uid: null,
          side: "enemy",
          label: card.name,
          ownerSide: p.side,
          logMsg: `${card.name}: escolha um capanga INIMIGO para sofrer 5 de dano perfurante, ignorando DEF e escudos.`,
          hint: `${card.name}: clique num capanga INIMIGO.`,
        },
        () => aiPickDamageTarget(foe, 5, false, true),
        explicitTargetUid,
        opts
      );
      break;
    case "piercingAoe": {
      // Perfurante em área: 3 de dano em todos os capangas inimigos,
      // ignorando DEF/escudos — H5 E4 O5 Et4 A6. Imunes a feitiços poupados.
      const hit = spellAffectable(foe);
      for (const t of hit.slice()) damageMinion(state, foe, t, 3, card.name, { piercing: true });
      sweepDeaths(state, foe, card.name);
      emitLog(state, `${card.name}: 3 de dano perfurante em todos os capangas inimigos, ignorando DEF e escudos.`);
      break;
    }
    case "healAllies": {
      // Cura em área custo 2 (Ricardo, 2026-12-19): +Vida em área 0,35/ponto
      // × 4 ÷ mult. suporte da raça → Humanos 7, Elfos/Orcs/Anões 8, Eterianos 5.
      const healAmt = ({ hs10: 7, es10: 8, ws10: 8, vs10: 5, ds10: 8 } as Record<string, number>)[card.id] ?? 0;
      for (const x of spellAffectable(p)) {
        const healed = Math.min(healAmt, x.maxHp - x.hp);
        if (healed > 0) {
          x.hp += healed;
          state.events.push({ type: "statBuff", uid: x.uid, text: `+${healed} Vida` });
        }
      }
      emitLog(state, `${card.name}: cura ${healAmt} de Vida de todos os capangas aliados.`);
      break;
    }
    case "blessingHeal": {
      healHero(state, p, 5);
      drawCard(state, p, false, rng);
      drawCard(state, p, false, rng);
      emitLog(state, "Bênção Restauradora: cura 5 no herói e compra 2 cartas.");
      break;
    }
    case "aoeMinions5":
      for (const t of foe.board.slice()) damageMinion(state, foe, t, 2, "Chuva de Aço");
      sweepDeaths(state, foe, "Chuva de Aço");
      break;
    case "draw5": {
      let got5 = 0;
      for (let i = 0; i < 5; i++) {
        if (drawCard(state, p, false, rng)) got5++;
        if (state.over) break;
      }
      emitLog(state, `${capitalize(sideName(state, p))} comprou ${got5} carta(s) (Mobilização Total).`);
      break;
    }
    case "drainNext2":
      foe.pendingDrain += 5;
      emitLog(state, `Dreno Futuro: ${sideName(state, foe)} perderá 5 de elixir no próximo turno.`);
      break;
    case "aoeAll5":
      for (const t of foe.board.slice()) damageMinion(state, foe, t, 5, "Ira da Floresta");
      sweepDeaths(state, foe, "Ira da Floresta");
      damageHero(state, foe, 5, "Ira da Floresta", "spell");
      break;
    case "zeroNext":
      foe.pendingZero = true;
      emitLog(state, `Silêncio Arcano: o elixir de ${sideName(state, foe)} será zerado no próximo turno.`);
      break;
    case "bloodNova":
      damageHero(state, p, 3, "Nova de Sangue (dano auto-infligido)", "spell");
      if (checkGameOver(state)) break;
      for (const t of foe.board.slice()) damageMinion(state, foe, t, 3, "Nova de Sangue");
      sweepDeaths(state, foe, "Nova de Sangue");
      damageHero(state, foe, 3, "Nova de Sangue", "spell");
      break;
    case "crimsonWard":
      p.shield += 6;
      emitLog(state, `Escudo Carmesim: +6 de escudo no herói (total ${p.shield}).`);
      break;
    case "moonFury": {
      const furyDmg = isMidnightWindow(state) ? 9 : 6;
      for (const t of foe.board.slice()) damageMinion(state, foe, t, furyDmg, "Fúria do Luar");
      sweepDeaths(state, foe, "Fúria do Luar");
      break;
    }
    case "huntHowl":
      p.bypassMinionsTurn = state.turnStamp;
      emitLog(state, "Uivo de Caçada: nesta rodada os capangas aliados ignoram os capangas inimigos e atacam o herói inimigo diretamente.");
      break;
    case "warHowl": {
      const hit = spellAffectable(p);
      for (const x of hit) {
        x.atk += 6;
        x.tempTurn = [...(x.tempTurn || []), { atk: 6, def: 0, hp: 0 }];
        state.events.push({ type: "statBuff", uid: x.uid, text: "+6 ATK (este turno)" });
      }
      emitLog(state, "Uivo de Guerra: capangas aliados ganham +6 ATK neste turno.");
      break;
    }
    case "advance6":
      advanceGameClock(state, 6, "Corrida da Lua");
      break;
    case "finalSacrifice": {
      const allAllied = spellAffectable(p);
      const allFoe = spellAffectable(foe);
      const alliedSum = allAllied.reduce((s, x) => s + x.cost, 0);
      for (const x of allAllied) killMinion(state, p, x, "Sacrifício Final");
      for (const x of allFoe) killMinion(state, foe, x, "Sacrifício Final");
      emitLog(state, `Sacrifício Final: ${alliedSum} de dano ao herói inimigo.`);
      if (alliedSum > 0) damageHero(state, foe, alliedSum, "Sacrifício Final", "spell");
      break;
    }
    case "buffAllAtk1": {
      const hit = spellAffectable(p);
      if (!hit.length) break;
      const buffAmt = 3; // Cântico de Guerra +3 (Ricardo, 2026-12-20)
      for (const x of hit) {
        x.atk += buffAmt;
        state.events.push({ type: "statBuff", uid: x.uid, text: `+${buffAmt} ATK` });
      }
      emitLog(state, `${card.name}: aliados ganham +${buffAmt} ATK.`);
      break;
    }
    case "purgeKeepHighest": {
      const judged = spellAffectable(foe);
      if (!judged.length) break;
      let maxC = -1;
      let keep: MinionInstance | null = null;
      for (const x of judged) {
        if (x.cost > maxC) {
          maxC = x.cost;
          keep = x;
        }
      }
      for (const x of judged.slice()) {
        if (x !== keep) killMinion(state, foe, x, "eliminado pelo Julgamento da Arena");
      }
      emitLog(state, `Julgamento da Arena: sobrevive ${keep?.name ?? "nenhum"}.`);
      break;
    }
    case "elixirNext3":
      p.pendingBonusElixir = (p.pendingBonusElixir || 0) + 3;
      emitLog(state, "Dádiva da Nascente: +3 de elixir no próximo turno.");
      break;
    case "drainNova": {
      let totalD = 0;
      for (const t of foe.board.slice()) totalD += damageMinion(state, foe, t, 4, "Colheita de Sangue");
      sweepDeaths(state, foe, "Colheita de Sangue");
      totalD += damageHero(state, foe, 4, "Colheita de Sangue", "spell");
      healHero(state, p, Math.min(totalD, 5));
      break;
    }
    case "moonWard":
      foe.noCounterTurn = state.turnStamp;
      emitLog(state, "Escudo do Luar: capangas inimigos não contra-atacam nesta rodada (exceto imunes a feitiços).");
      break;
    case "forcedMarch": {
      const hit = spellAffectable(foe);
      for (const t of hit) {
        t.atk = Math.max(0, t.atk - 2);
        state.events.push({ type: "statBuff", uid: t.uid, text: "−2 ATK" });
      }
      emitLog(state, "Marcha Forçada: capangas inimigos perdem 2 de ATK.");
      break;
    }
    case "peaceTreaty":
      healHero(state, p, 9);
      for (let i = 0; i < 3; i++) {
        drawCard(state, p, false, rng);
        if (state.over) break;
      }
      break;
    case "royalDecree": {
      const victimsD = spellAffectable(foe).filter((t) => t.atk <= 4);
      for (const t of victimsD.slice()) killMinion(state, foe, t, "condenado pelo Decreto Real");
      emitLog(state, `Decreto Real: ${victimsD.length} capanga(s) condenado(s).`);
      break;
    }
    case "lifeSeed":
      healHero(state, p, 3);
      for (let i = 0; i < 2; i++) {
        drawCard(state, p, false, rng);
        if (state.over) break;
      }
      break;
    case "thornWeb":
      if (!spellAffectable(foe).length) break;
      armOrAutoTarget(
        state,
        p,
        {
          kind: "spell",
          action: "thornWebShot",
          uid: null,
          side: "enemy",
          label: "Teia de Espinhos",
          ownerSide: p.side,
          logMsg: "Teia de Espinhos: escolha um capanga INIMIGO para sofrer 4 de dano.",
          hint: "🕸️ Teia de Espinhos: clique num capanga INIMIGO.",
        },
        () => aiPickDamageTarget(foe, 3, false, true),
        explicitTargetUid,
        opts
      );
      break;
    case "moonBlessing": {
      const hit = spellAffectable(p);
      if (!hit.length) break;
      const amtB = isDaytime(state.hour) ? 3 : 2; // Bênção da Lua (Ricardo, 2026-12-20)
      for (const x of hit) {
        x.atk += amtB;
        x.hp += amtB;
        x.maxHp += amtB;
        state.events.push({ type: "statBuff", uid: x.uid, text: `+${amtB} ATK · +${amtB} Vida` });
      }
      emitLog(state, `Bênção da Lua: +${amtB} ATK e +${amtB} Vida nos aliados.`);
      break;
    }
    case "vampBite":
      if (!spellAffectable(foe).length) {
        healHero(state, p, 3);
        break;
      }
      armOrAutoTarget(
        state,
        p,
        {
          kind: "spell",
          action: "vampBite",
          uid: null,
          side: "enemy",
          label: "Mordida Vampírica",
          ownerSide: p.side,
          logMsg: "Mordida Vampírica: escolha um capanga INIMIGO para sofrer 1 de dano — cura 3.",
          hint: "🦇 Mordida Vampírica: clique num capanga INIMIGO.",
        },
        () => aiPickDamageTarget(foe, 1, false, true),
        explicitTargetUid,
        opts
      );
      break;
    case "bloodPact":
      if (!spellAffectable(p).length) break;
      armOrAutoTarget(
        state,
        p,
        {
          kind: "spell",
          action: "bloodPact",
          uid: null,
          side: "ally",
          label: "Pacto de Sangue",
          ownerSide: p.side,
          logMsg: "Pacto de Sangue: escolha um capanga ALIADO seu para sacrificar — compra 1 carta.",
          hint: "🩸 Pacto de Sangue: clique num capanga SEU.",
        },
        () => {
          const pool = spellAffectable(p).filter((x) => x.hp > 0);
          pool.sort((a, b) => a.atk + a.hp + a.def - (b.atk + b.hp + b.def));
          return pool[0] || null;
        },
        explicitTargetUid,
        opts
      );
      break;
    case "totalEclipse":
      p.eclipseNext = true;
      emitLog(state, "Eclipse Total: ao fechar a rodada o relógio pula para 18:00.");
      break;
    case "bloodScent": {
      const wantS = isMidnightWindow(state) ? 4 : 3;
      let gotS = 0;
      for (let i = 0; i < wantS; i++) {
        if (drawCard(state, p, false, rng)) gotS++;
        if (state.over) break;
      }
      emitLog(state, `Faro de Sangue: comprou ${gotS} carta(s).`);
      break;
    }
    case "wildBite": {
      if (!spellAffectable(foe).length) break;
      const wDmg = isMidnightWindow(state) ? 5 : 3; // Golpe Brutal (Ricardo, 2026-12-19)
      armOrAutoTarget(
        state,
        p,
        {
          kind: "spell",
          action: "wildBite",
          uid: null,
          side: "enemy",
          label: "Mordida Selvagem",
          ownerSide: p.side,
          logMsg: `Mordida Selvagem: escolha um capanga INIMIGO para sofrer ${wDmg} de dano.`,
          hint: "🐺 Mordida Selvagem: clique num capanga INIMIGO.",
        },
        () => aiPickDamageTarget(foe, wDmg, false, true),
        explicitTargetUid,
        opts
      );
      break;
    }
    case "blueprintDraw": {
      const bpWant = p.structure ? 3 : 4;
      let bpGot = 0;
      for (let i = 0; i < bpWant; i++) {
        if (drawCard(state, p, false, rng)) bpGot++;
        if (state.over) break;
      }
      emitLog(state, `Planta da Fortaleza: comprou ${bpGot} carta(s).`);
      break;
    }
    case "structOverload":
      if (!p.structure) break;
      restoreStructure(state, p, 2, "Sobrecarga Rúnica");
      activateStructure(state, p, "Sobrecarga Rúnica — 1ª ativação", 1, rng);
      if (!state.over && p.structure) {
        activateStructure(state, p, "Sobrecarga Rúnica — 2ª ativação", 1, rng);
      }
      break;
    case "rockRain": {
      const rainHit = spellAffectable(foe);
      if (!rainHit.length) break;
      for (const t of rainHit.slice()) damageMinion(state, foe, t, 2, "Chuva de Pedras");
      sweepDeaths(state, foe, "Chuva de Pedras");
      break;
    }
    case "stoneWall": {
      const wallHit = spellAffectable(foe);
      if (!wallHit.length) break;
      for (const t of wallHit) {
        t.atk = Math.max(0, t.atk - 3);
        state.events.push({ type: "statBuff", uid: t.uid, text: "−3 ATK" });
      }
      emitLog(state, "Muralha de Pedra: capangas inimigos perdem 3 de ATK.");
      break;
    }
    case "solidFoundation":
      if (!p.structure) break;
      // PR #13 (14288ef): freeActivations += 2
      p.structure.freeActivations = (p.structure.freeActivations || 0) + 2;
      state.events.push({
        type: "structAct",
        side: uiSide(p.side),
        kind: p.structure.kind,
        name: p.structure.name,
        text: "🧱 Fundação Sólida",
      });
      emitLog(state, `Fundação Sólida: proteções acumuladas (${p.structure.freeActivations}).`);
      break;
    case "controlledDemo": {
      if (!p.structure) break;
      const demoHeal = 2 * p.structure.durability;
      destroyStructure(state, p, "Demolição Controlada");
      healHero(state, p, demoHeal);
      drawCard(state, p, false, rng);
      drawCard(state, p, false, rng);
      emitLog(state, `Demolição Controlada: cura ${demoHeal} no herói e compra 2 cartas.`);
      break;
    }
    case "earthquake": {
      const quakeFoe = spellAffectable(foe);
      const quakeAlly = spellAffectable(p);
      emitLog(
        state,
        `Terremoto: 2 de dano em TODOS os capangas${
          spellImmuneNames(foe) || spellImmuneNames(p) ? " (imunes poupados)" : ""
        }.`
      );
      for (const t of quakeFoe.slice()) damageMinion(state, foe, t, 2, "Terremoto");
      for (const t of quakeAlly.slice()) damageMinion(state, p, t, 2, "Terremoto");
      sweepDeaths(state, foe, "Terremoto");
      sweepDeaths(state, p, "Terremoto");
      if (p.structure) {
        p.structure.durability -= 1;
        state.events.push({
          type: "structAct",
          side: uiSide(p.side),
          kind: p.structure.kind,
          name: p.structure.name,
          text: "🌋 −1 de durabilidade",
        });
        if (p.structure.durability <= 0) destroyStructure(state, p, "Terremoto");
      }
      break;
    }
    case "masterpiece":
      structureMasterpiece(state, p, "Obra-Prima", rng);
      break;
    case "bloodMoon": {
      if (!spellAffectable(foe).length) break;
      const bmDmg = isMidnightWindow(state) ? 11 : 8;
      armOrAutoTarget(
        state,
        p,
        {
          kind: "spell",
          action: "bloodMoonShot",
          uid: null,
          side: "enemy",
          label: "Lua de Sangue",
          ownerSide: p.side,
          logMsg: `Lua de Sangue: escolha um capanga INIMIGO para sofrer ${bmDmg} de dano.`,
          hint: "🌕 Lua de Sangue: clique num capanga INIMIGO.",
        },
        () => aiPickDamageTarget(foe, bmDmg, false, true),
        explicitTargetUid,
        opts
      );
      break;
    }
  }

  state._spellDmg = false;
}

/**
 * Alvos efetivos de um poder de herói: o alvo escolhido + capangas/heróis que
 * receberam dano, buff ou morreram durante a execução. Serve ao VFX do
 * poder (origem = avatar do herói), sem alterar nenhuma regra.
 */
function collectHeroPowerTargets(
  events: GameEvent[],
  ownerUiSide: "player" | "enemy",
  explicitUid?: number
): AbilityTargetRef[] {
  const seen = new Set<string>();
  const targets: AbilityTargetRef[] = [];
  const add = (ref: AbilityTargetRef) => {
    const key = ref.kind === "minion" ? `m:${ref.uid}` : `h:${ref.side}`;
    if (seen.has(key)) return;
    seen.add(key);
    targets.push(ref);
  };
  if (explicitUid !== undefined) add({ kind: "minion", uid: explicitUid });
  for (const ev of events) {
    switch (ev.type) {
      case "dmgMinion":
      case "buffMinion":
      case "statBuff":
      case "death":
        add({ kind: "minion", uid: ev.uid });
        break;
      // Dano ao próprio herói (custo de poder) não é alvo; só o herói adversário.
      case "dmgHero":
        if (ev.side !== ownerUiSide) add({ kind: "hero", side: ev.side });
        break;
      default:
        break;
    }
  }
  return targets;
}

export function useHeroPower(
  state: GameState,
  p: PlayerState,
  powerTargetUid?: number,
  opts: EngineOptions = {}
): boolean {
  const eventStart = state.events.length;
  const side = uiSide(p.side);
  // O evento entra ANTES dos eventos do efeito: assim o VFX mostra o alvo
  // ainda em campo (ex.: Dominação elimina um capanga; o raio precisa sair do
  // herói antes de a carta sair do tabuleiro). Se o poder falhar, ele é
  // removido de novo — o recordSteps do controlador descarta o passo órfão.
  const abilityEvent: Extract<GameEvent, { type: "ability" }> = {
    type: "ability",
    side,
    uid: powerTargetUid ?? null,
    name: heroOf(p).powerName.split(" — ")[0].trim(),
    targets: [],
  };
  state.events.push(abilityEvent);
  const ok = useHeroPowerInternal(state, p, powerTargetUid, opts);
  if (!ok) {
    const idx = state.events.lastIndexOf(abilityEvent);
    if (idx >= 0) state.events.splice(idx, 1);
    return false;
  }
  abilityEvent.targets = collectHeroPowerTargets(state.events.slice(eventStart), side, powerTargetUid);
  return true;
}

function useHeroPowerInternal(
  state: GameState,
  p: PlayerState,
  powerTargetUid?: number,
  opts: EngineOptions = {}
): boolean {
  if (state.over || p.heroPowerUsed || isOpeningMulligan(state)) return false;
  // Fase de ataque: poder de herói travado (só ataques acontecem).
  if (state.turnPhase === "attacks") return false;
  state._spellDmg = false;
  const foe = foeOf(state, p.side);
  const hero = heroOf(p);
  const HPW = hero.power;
  const rng = opts.rng ?? Math.random;

  if (HPW === "advanceMoon") {
    if (p.elixir < 1) return false;
    p.elixir -= 1;
    p.heroPowerUsed = true;
    emitLog(state, `${capitalize(sideName(state, p))} ativou Apressar a Lua (1 de elixir).`);
    advanceGameClock(state, 3, "Apressar a Lua");
    sweepDeaths(state, state.player);
    sweepDeaths(state, state.ai);
    checkGameOver(state);
    return true;
  }

  if (HPW === "sacrifice") {
    if (!p.board.length) return false;
    const explicit = powerTargetUid != null ? p.board.find((m) => m.uid === powerTargetUid) : null;
    if (powerTargetUid != null && !explicit) return false;
    const tgt = explicit || vampireSacrificePick(p);
    if (!tgt) return false;
    return executeVampireSacrifice(state, p, tgt);
  }

  if (HPW === "vetoBC") {
    if (p.elixir < hero.powerCost) return false;
    p.elixir -= hero.powerCost;
    p.heroPowerUsed = true;
    foe.bcBlockNext = true;
    emitLog(state, `${capitalize(sideName(state, p))} ativou Veto de Guerra (${hero.powerCost} de elixir).`);
    checkGameOver(state);
    return true;
  }

  if (HPW === "elfBlast") {
    if (p.elixir < hero.powerCost || !foe.board.length) return false;
    const spent = p.elixir;
    const blastDmg = Math.max(0, spent - 2); // Kaelith: dano = elixir gasto - 2 (Ricardo, 2026-12-20)
    p.elixir = 0;
    p.heroPowerUsed = true;
    emitLog(state, `${capitalize(sideName(state, p))} ativou Rajada da Reserva (${blastDmg} de dano).`);
    for (const t of foe.board.slice()) damageMinion(state, foe, t, blastDmg, "Rajada da Reserva");
    sweepDeaths(state, foe, "Rajada da Reserva");
    checkGameOver(state);
    return true;
  }

  if (HPW === "draculaDrain") {
    if (p.elixir < 9 || !foe.board.length) return false;
    const explicit = powerTargetUid != null ? foe.board.find((m) => m.uid === powerTargetUid) : null;
    if (powerTargetUid != null && !explicit) return false;
    const tgtD = explicit || foe.board.slice().sort((a, b) => b.cost - a.cost || b.atk - a.atk)[0];
    if (!tgtD) return false;
    return executeDracula(state, p, tgtD);
  }

  if (HPW === "lunaAmbush") {
    const explicit = powerTargetUid != null ? p.board.find((m) => m.uid === powerTargetUid) : null;
    if (powerTargetUid != null && !explicit) return false;
    const ally =
      explicit ||
      (p.isAI || opts.autoPickTargets
        ? lunaAmbushPick(state, p)
        : null);
    if (p.elixir < hero.powerCost || !lunaAmbushEligible(p, ally)) return false;
    p.elixir -= hero.powerCost;
    p.heroPowerUsed = true;
    if (state.pendingTarget?.action === "lunaAmbush") state.pendingTarget = null;
    if (p.attackBlockedTurn !== state.turnStamp || isSpellImmune(p, ally!)) ally!.canAttack = true;
    const midnightBonus = isMidnightWindow(state);
    if (midnightBonus && ally!.lunarAmbushDay !== state.day) {
      ally!.lunarAmbushDay = state.day;
      ally!.atk += 3;
      ally!.lunarAmbushAtk = 3;
    }
    state.events.push({
      type: "statBuff",
      uid: ally!.uid,
      text: midnightBonus ? "Investida · +3 ATK" : "Investida",
    });
    emitLog(
      state,
      `${capitalize(sideName(state, p))} ativou Emboscada Lunar em ${ally!.name}${midnightBonus ? " (+3 ATK, dura das 00h às 06h)" : ""}.`
    );
    return true;
  }

  if (HPW === "summonTower" || HPW === "summonForge") {
    if (p.elixir < hero.powerCost) return false;
    p.elixir -= hero.powerCost;
    p.heroPowerUsed = true;
    const title = hero.powerName.split(" — ")[0];
    emitLog(state, `${capitalize(sideName(state, p))} ativou ${title} (${hero.powerCost} de elixir).`);
    summonStructure(state, p, HPW === "summonTower" ? "tower" : "forge", title);
    checkGameOver(state);
    return true;
  }

  if (HPW === "echo") {
    if (p.elixir < 3) return false;
    const withBC = boardMinionsWithBC(p);
    if (!withBC.length) return false;
    p.elixir -= 3;
    p.heroPowerUsed = true;
    emitLog(
      state,
      `${capitalize(sideName(state, p))} ativou Eco de Guerra (3 de elixir): ${withBC.map((m) => m.name).join(", ")}.`
    );
    for (const m of withBC.slice()) {
      if (state.over) break;
      if (p.board.indexOf(m) === -1) continue;
      resolveBattlecry(state, p, foe, CARDS_BY_ID[m.defId], m, undefined, { ...opts, autoPickTargets: true });
    }
    sweepDeaths(state, state.player);
    sweepDeaths(state, state.ai);
    checkGameOver(state);
    return true;
  }

  // draw2 (Regente Sylvaris)
  if (p.elixir < 3) return false;
  p.elixir -= 3;
  p.heroPowerUsed = true;
  const drawn: string[] = [];
  for (let i = 0; i < 2; i++) {
    const dc = drawCard(state, p, true, rng);
    if (dc) drawn.push(dc.name);
    if (state.over) break;
  }
  emitLog(state, `${capitalize(sideName(state, p))} ativou Visão da Floresta: puxou ${drawn.length} carta(s).`);
  checkGameOver(state);
  return true;
}
