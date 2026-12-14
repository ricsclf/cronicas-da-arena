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
import { activateStructure, destroyStructure, restoreStructure, structureMasterpiece, summonStructure } from "./structures";
import type { EngineOptions, GameState, MinionInstance, PendingTarget, PlayerState, Rng } from "./types";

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
    return useHeroPower(state, p, target.uid, opts);
  }

  state._spellDmg = false;
  state.pendingTarget = null;

  switch (pt.action) {
    case "archerShot":
      emitLog(state, `Grito de Guerra do Arqueiro de Elite: a flecha acerta ${target.name}.`);
      damageMinion(state, foe, target, bcScale(state, p, 2), "Arqueiro de Elite");
      sweepDeaths(state, foe, "flecha do Arqueiro de Elite");
      break;
    case "leafBounce":
      executeBounce(state, p, target);
      break;
    case "dawnShot":
      emitLog(state, `Grito de Guerra do Caçador do Alvorecer: o disparo acerta ${target.name}.`);
      damageMinion(state, foe, target, 6, "Caçador do Alvorecer");
      sweepDeaths(state, foe, "disparo do Caçador do Alvorecer");
      break;
    case "chronicleBlast": {
      const chName = target.name;
      killMinion(state, foe, target, "apagado da história pelo Cronista da Batalha");
      emitLog(state, `Grito de Guerra do Cronista da Batalha: ${chName} foi eliminado.`);
      for (const t of foe.board.slice()) {
        damageMinion(state, foe, t, bcScale(state, p, 5), "Cronista da Batalha");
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
    case "blessingHeal": {
      healHero(state, p, 5);
      drawCard(state, p, false, rng);
      emitLog(state, "Bênção Restauradora: cura 5 no herói e compra 1 carta.");
      break;
    }
    case "aoeMinions5":
      for (const t of foe.board.slice()) damageMinion(state, foe, t, 3, "Chuva de Aço");
      sweepDeaths(state, foe, "Chuva de Aço");
      break;
    case "draw5": {
      let got5 = 0;
      for (let i = 0; i < 4; i++) {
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
      const furyDmg = isMidnightWindow(state) ? 10 : 7;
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
      const buffAmt = card.id === "es6" || card.id === "vs5" ? 3 : 2;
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
      healHero(state, p, totalD);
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
      healHero(state, p, 10);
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
      for (let i = 0; i < 1; i++) {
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
        () => aiPickDamageTarget(foe, 4, false, true),
        explicitTargetUid,
        opts
      );
      break;
    case "moonBlessing": {
      const hit = spellAffectable(p);
      if (!hit.length) break;
      const amtB = isDaytime(state.hour) ? 4 : 3;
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
          logMsg: "Mordida Vampírica: escolha um capanga INIMIGO para sofrer 2 de dano — cura 3.",
          hint: "🦇 Mordida Vampírica: clique num capanga INIMIGO.",
        },
        () => aiPickDamageTarget(foe, 2, false, true),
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
          logMsg: "Pacto de Sangue: escolha um capanga ALIADO seu para sacrificar — compra 3 cartas.",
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
      const wantS = isMidnightWindow(state) ? 3 : 2;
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
      const wDmg = isMidnightWindow(state) ? 5 : 3;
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
      const bpWant = p.structure ? 2 : 3;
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
      for (const t of rainHit.slice()) damageMinion(state, foe, t, 4, "Chuva de Pedras");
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
      emitLog(state, `Demolição Controlada: cura ${demoHeal} no herói e compra 1 carta.`);
      break;
    }
    case "earthquake": {
      const quakeFoe = spellAffectable(foe);
      const quakeAlly = spellAffectable(p);
      emitLog(
        state,
        `Terremoto: 5 de dano em TODOS os capangas${
          spellImmuneNames(foe) || spellImmuneNames(p) ? " (imunes poupados)" : ""
        }.`
      );
      for (const t of quakeFoe.slice()) damageMinion(state, foe, t, 5, "Terremoto");
      for (const t of quakeAlly.slice()) damageMinion(state, p, t, 5, "Terremoto");
      sweepDeaths(state, foe, "Terremoto");
      sweepDeaths(state, p, "Terremoto");
      if (p.structure) {
        p.structure.durability -= 1;
        state.events.push({
          type: "structAct",
          side: uiSide(p.side),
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

export function useHeroPower(
  state: GameState,
  p: PlayerState,
  powerTargetUid?: number,
  opts: EngineOptions = {}
): boolean {
  if (state.over || p.heroPowerUsed) return false;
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
    p.elixir = 0;
    p.heroPowerUsed = true;
    emitLog(state, `${capitalize(sideName(state, p))} ativou Rajada da Reserva (${spent} de dano).`);
    for (const t of foe.board.slice()) damageMinion(state, foe, t, spent, "Rajada da Reserva");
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
      `${capitalize(sideName(state, p))} ativou Emboscada Lunar em ${ally!.name}${midnightBonus ? " (+3 ATK até às 06h)" : ""}.`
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
