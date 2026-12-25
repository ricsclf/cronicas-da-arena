import { CARDS_BY_ID } from "@factions/index";
import type { CardDef, DifficultyId } from "@factions/types";
import { hardActions } from "./hardPlanner";
import { cardPrice } from "./combat";
import { emitLog, isDaytime, isMidnightWindow, padHour, raceName } from "./clock";
import { MAX_BOARD_MINIONS, effDamage, effectiveAttackDamage, spellAffectable } from "./damage";
import { turnBaseElixir } from "./deck";
import { isCoinCard } from "./opening";
import {
  boardMinionsWithBC,
  bouncePickAI,
  confessorCandidates,
  heroOf,
  lunaAmbushPick,
  useHeroPower,
  vampireSacrificePick,
} from "./abilities";
import { endTurn, performAttack, playCard, resolveAttackPhase, startAttackPhase, startTurn } from "./combat";
import type { AttackTarget, EngineOptions, GameState, MinionInstance, PlayerState } from "./types";

export interface AiActionRecord {
  kind: "power" | "play" | "startAttacks" | "attack" | "endTurn" | "startPlayerTurn";
  detail: string;
}

export function gameDifficulty(state: GameState): DifficultyId {
  if (state.tutorial) return "medio";
  return state.difficulty || "medio";
}

export function isAreaCard(c: CardDef | null | undefined): boolean {
  if (!c) return false;
  return (
    c.spell === "aoeMinions5" ||
    c.spell === "aoeAll5" ||
    c.spell === "bloodNova" ||
    c.spell === "moonFury" ||
    c.spell === "finalSacrifice" ||
    c.spell === "purgeKeepHighest" ||
    c.spell === "drainNova" ||
    c.spell === "royalDecree" ||
    c.spell === "thornWeb" ||
    c.spell === "rockRain" ||
    c.spell === "earthquake" ||
    c.bc === "aoeMinions" ||
    c.bc === "devastate" ||
    c.bc === "eliminateCheap" ||
    c.bc === "mummify" ||
    c.bc === "greenStorm" ||
    c.bc === "bruteRoar" ||
    c.bc === "warSmith" ||
    c.bc === "chronicleBlast" ||
    c.bc === "demolisher"
  );
}

export function isMidnightThreat(m: MinionInstance | null | undefined): boolean {
  return !!m && (m.defId === "w3" || m.defId === "w5" || m.defId === "w7" || m.defId === "w8");
}

export function midnightApproaching(state: GameState, me: PlayerState): boolean {
  return me.race === "werewolf" && (state.hour === 18 || state.hour === 21 || isMidnightWindow(state));
}

export function aiWantsStructure(ai: PlayerState, me: PlayerState): boolean {
  const st = ai.structure;
  if (st && st.durability >= 2) return false;
  const pow = heroOf(ai).power;
  if (pow === "summonTower") return me.board.length >= 1 || ai.elixir >= 7;
  if (pow === "summonForge") return (ai.shield || 0) < 2 || me.board.length >= 1 || ai.elixir >= 7;
  return false;
}

export function aiCardPriority(state: GameState, c: CardDef, ai: PlayerState, me: PlayerState): number {
  if (isCoinCard(c)) return -999;
  let score = c.cost * 2;
  const inWin = isMidnightWindow(state);

  if (c.kind === "spell") {
    const foeHitN = spellAffectable(me).length;
    const allyHitN = spellAffectable(ai).length;
    if (c.spell === "swapGain") score = 100;
    if (c.spell === "quickRepair") score = 100;
    if (c.spell === "piercingSingle")
      score = spellAffectable(me).some((t) => t.hp <= 5) ? 57 : foeHitN ? 34 : 4;
    if (c.spell === "piercingAoe")
      score = foeHitN >= 2 ? 59 : foeHitN === 1 ? 28 : 4;
    if (c.spell === "aoeMinions5") score = foeHitN >= 2 ? 60 : 5;
    if (c.spell === "aoeAll5") score = foeHitN >= 1 ? 55 : 20;
    if (c.spell === "healAllies") {
      const injured = spellAffectable(ai).filter((x) => x.hp < x.maxHp).length;
      score = injured >= 2 ? 54 : injured === 1 ? 30 : 4;
    }
    if (c.spell === "blessingHeal") score = ai.hp <= 14 ? 52 : ai.hp <= 20 ? 34 : 18;
    if (c.spell === "draw5") score = ai.hand.length <= 3 ? 50 : 15;
    if (c.spell === "drainNext2") score = 30;
    if (c.spell === "zeroNext") score = me.elixir >= 5 ? 65 : 25;
    if (c.spell === "bloodNova") score = foeHitN >= 2 || me.hp <= 6 ? 62 : 18;
    if (c.spell === "crimsonWard") score = ai.hp <= 12 ? 52 : ai.hp <= 20 ? 36 : 20;
    if (c.spell === "finalSacrifice") {
      const allySumAI = spellAffectable(ai).reduce((s, x) => s + x.cost, 0);
      score = allySumAI >= 5 && (foeHitN >= 1 || allySumAI >= me.hp) ? 68 : 6;
    }
    if (c.spell === "moonFury") score = foeHitN >= 1 ? 58 : (inWin ? 10 : 7) >= me.hp ? 62 : 22;
    if (c.spell === "huntHowl") score = allyHitN >= 1 && foeHitN >= 1 ? 58 : 10;
    if (c.spell === "warHowl") score = allyHitN >= 2 ? 56 : allyHitN === 1 ? 34 : 4;
    if (c.spell === "advance6") score = (state.hour === 18 || state.hour === 21) && ai.board.length ? 64 : 12;
    if (c.spell === "buffAllAtk1") score = allyHitN >= 2 ? 44 : allyHitN === 1 ? 22 : 4;
    if (c.spell === "purgeKeepHighest") {
      const mySumP = spellAffectable(ai).reduce((s, x) => s + x.cost, 0);
      const foeSumP = spellAffectable(me).reduce((s, x) => s + x.cost, 0);
      score = foeHitN >= 2 && foeSumP > mySumP ? 63 : 8;
    }
    if (c.spell === "elixirNext3") score = 30;
    if (c.spell === "drainNova") score = foeHitN >= 2 || me.hp <= 6 ? 61 : foeHitN === 1 ? 40 : 16;
    if (c.spell === "moonWard") score = foeHitN >= 1 && allyHitN >= 1 ? 48 : 8;
    if (c.spell === "forcedMarch") score = foeHitN >= 2 ? 52 : foeHitN === 1 ? 30 : 4;
    if (c.spell === "peaceTreaty") score = ai.hp <= 12 ? 56 : ai.hp <= 18 ? 26 : 10;
    if (c.spell === "royalDecree") {
      const rdN = spellAffectable(me).filter((t) => t.atk <= 4).length;
      score = rdN >= 2 ? 62 : rdN === 1 ? 32 : 4;
    }
    if (c.spell === "lifeSeed") score = ai.hp <= 10 ? 50 : ai.hand.length <= 3 ? 34 : 16;
    if (c.spell === "thornWeb")
      score = spellAffectable(me).some((t) => Math.max(0, 4 - t.def) >= t.hp) ? 50 : foeHitN ? 30 : 4;
    if (c.spell === "moonBlessing")
      score = allyHitN >= 2 ? (isDaytime(state.hour) ? 56 : 46) : allyHitN === 1 ? 22 : 4;
    if (c.spell === "vampBite") score = foeHitN ? (ai.hp <= 12 ? 50 : 40) : 8;
    if (c.spell === "bloodPact")
      score = allyHitN >= 1 && ai.hand.length <= 3 ? 54 : allyHitN >= 2 ? 30 : 8;
    if (c.spell === "totalEclipse")
      score = ai.race === "vampire" ? (isDaytime(state.hour) ? 48 : 30) : 26;
    if (c.spell === "bloodScent") score = ai.hand.length <= 3 ? 52 : 24;
    if (c.spell === "wildBite") score = foeHitN ? 47 : 6;
    if (c.spell === "bloodMoon") score = foeHitN ? (inWin ? 56 : 46) : 4;

    const aiSt = ai.structure;
    if (c.spell === "blueprintDraw") score = (ai.hand.length <= 3 ? 50 : 34) + (aiSt ? 0 : 6);
    if (c.spell === "structOverload")
      score = !aiSt
        ? 4
        : aiSt.kind === "tower"
          ? foeHitN >= 2
            ? 58
            : 30
          : aiSt.kind === "forge"
            ? ai.hp < ai.maxHp || foeHitN
              ? 46
              : 22
            : foeHitN
              ? 44
              : 18;
    if (c.spell === "rockRain") score = foeHitN >= 2 ? 62 : foeHitN === 1 ? 36 : 4;
    if (c.spell === "stoneWall") score = foeHitN >= 2 ? 50 : foeHitN === 1 ? 30 : 4;
    if (c.spell === "solidFoundation") score = aiSt ? 40 : 5;
    if (c.spell === "controlledDemo")
      score = !aiSt ? 4 : ai.hp <= 14 ? 56 : ai.hp <= 20 && aiSt.durability >= 2 ? 38 : 16;
    if (c.spell === "earthquake")
      score = foeHitN >= 2 && allyHitN <= 1 ? 60 : foeHitN >= 3 ? 64 : foeHitN ? 34 : 6;
    if (c.spell === "masterpiece") score = aiSt ? 58 : 5;
  }

  if (c.bc === "snipe4") {
    score = me.board.some((t) => !t.shieldNext && t.hp + (t.def || 0) <= 6) ? 58 : 30;
  }
  if (c.bc === "charm") score = me.board.some((t) => t.cost >= 4) ? 60 : 26;
  if (c.bc === "devourAllAllies") score = ai.board.length >= 2 ? 46 : 12;
  if (c.bc === "chronicleBlast") score = me.board.length >= 2 ? 68 : me.board.length === 1 ? 52 : 24;
  if (c.deathBlast) score = me.board.length >= 2 ? 52 : me.board.length === 1 ? 40 : 28;
  if (c.bc === "elderEliminate")
    score = me.board.some((t) => t.cost >= 4) ? 64 : me.board.length ? 46 : 22;
  if (c.bc === "bruteRoar")
    score = me.board.length >= 2 ? (inWin ? 66 : 58) : me.board.length === 1 ? 40 : 24;
  if (c.generator) score = 48;
  if (c.oracleWatch) score = 42;
  if (c.bc === "titanBuff") score = ai.board.length >= 1 ? 50 : 36;
  if (c.bc === "advanceClock6") score = (state.hour === 18 || state.hour === 21) && ai.board.length ? 60 : 20;
  if (c.bc === "devastate") score = me.board.length >= 2 && ai.board.length <= 1 ? 70 : me.board.length >= 3 && ai.board.length <= 2 ? 52 : 12; // mata aliados também
  if (c.bc === "eliminateCheap") score = me.board.filter((t) => t.cost <= 4).length >= 2 ? 66 : 20;
  if (c.bc === "mummify") score = ai.board.length >= 2 ? 44 : 8;
  if (c.bc === "confessorExecute") score = confessorCandidates(me).length ? 50 : 16;
  if (c.bc === "inheritSacrifice") score = ai.board.length >= 1 ? 42 : 14;
  if (c.bc === "elixirWeave") score = 52;
  if (c.bc === "guardianAlpha") score = ai.board.length >= 1 ? (inWin ? 64 : 52) : 10;
  if (c.bc === "midnightPlus") score = inWin ? 48 : 26;
  if (c.bc === "midnightHaste") score = inWin ? 50 : 24;
  if (c.bc === "midnightDoubleAttack") score = inWin ? 56 : 16;
  if (c.bc === "midnightDoubleStats") score = inWin ? 62 : 14;
  if (c.bc === "healByElixir") score = ai.hp <= 8 ? 58 : 18;
  if (c.bc === "frontierScout") score = ai.hand.length < me.hand.length ? 40 : 26;
  if (c.bc === "judgmentKnight") score = me.board.length >= 2 ? 50 : 36;
  if (c.bc === "dawnCleric") score = ai.hp <= 12 ? 52 : 26;
  if (c.bc === "eliteArcher") score = me.board.length ? 47 : 27;
  if (c.bc === "warSmith") score = me.board.length >= 2 ? 57 : me.board.length === 1 ? 42 : 20;
  if (c.bc === "thornSprout") score = isDaytime(state.hour) ? 38 : 24;
  if (c.bc === "leafDancer")
    score = me.board.some((t) => t.cost === 4) ? 52 : bouncePickAI(me, 4) ? 38 : 22;
  if (c.bc === "forestSpy") score = ai.board.length >= 2 ? 44 : ai.board.length === 1 ? 34 : 24;
  if (c.bc === "dawnHunter") score = isDaytime(state.hour) && me.board.length ? 54 : 24;
  if (c.bc === "springElder") score = 28 + ai.board.length * 4;
  if (c.bc === "greenStorm") score = me.board.length >= 2 ? 67 : me.board.length === 1 ? 38 : 18;
  if (c.bc === "bloodBat") score = ai.hp <= 10 ? 42 : 34;
  if (c.bc === "nightReaper")
    score = me.board.some((t) => t.atk <= 3) ? 53 : !isDaytime(state.hour) ? 38 : 22;
  if (c.bc === "plagueBaron") score = ai.hand.length <= 3 ? 50 : 34;
  if (c.bc === "elderVampiress") score = ai.hp <= 12 ? 57 : me.hp <= 3 ? 60 : 40;
  if (c.bc === "hungryCub") score = ai.board.length >= 1 ? 36 : 23;
  if (c.bc === "packTracker") score = me.board.length >= 2 ? 42 : me.board.length === 1 ? 30 : 20;
  if (c.bc === "huntHowler") score = ai.board.length >= 2 ? 47 : 25;
  if (c.bc === "fullMoonHuntress") score = me.board.length ? (inWin ? 56 : 48) : 26;
  if (c.bc === "youngAlpha") score = ai.board.length >= 2 ? 45 : 23;
  if (c.bc === "ancestralWolf") score = ai.hand.length <= 3 ? (inWin ? 64 : 56) : 38;

  const aiSt2 = ai.structure;
  if (c.bc === "structRepair1") score = aiSt2 && aiSt2.durability < aiSt2.maxDurability ? 40 : 26;
  if (c.bc === "structDraw") score = aiSt2 ? 42 : 24;
  if (c.bc === "structBonusDmg") score = aiSt2 ? 44 : 24;
  if (c.bc === "artilleryShot") score = me.board.length ? 50 : 26;
  if (c.bc === "demolisher")
    score = aiSt2 && me.board.length ? (aiSt2.durability >= 2 ? 60 : 44) : aiSt2 ? 18 : 22;
  if (c.bc === "structEconomy") score = aiSt2 ? 52 : 24;
  if (c.bc === "structClericHeal") score = aiSt2 ? (ai.hp <= 16 ? 56 : 38) : 26;
  if (c.structKeeper) score = aiSt2 ? 54 : 34;
  if (c.bc === "royalCaptain") score = aiSt2 ? 56 : 40;
  if (c.bc === "ballistaBuilder")
    score = !aiSt2 ? 54 : aiSt2.durability < aiSt2.maxDurability ? 50 : 42;
  if (c.structRepairEnd) score = aiSt2 ? 50 : 38;
  if (c.bc === "elderRunesmith") score = aiSt2 ? 58 : 30;
  if (c.bc === "graniteColossus") score = aiSt2 ? 52 : 40;
  if (c.bc === "mountainKing") score = aiSt2 ? 66 : 44;
  if (c.taunt) score += 6;
  return score;
}

export function aiCardPriorityHard(state: GameState, c: CardDef, ai: PlayerState, me: PlayerState): number {
  let s = aiCardPriority(state, c, ai, me);
  const nearMid = midnightApproaching(state, me);
  const myNextElixir = turnBaseElixir(me, (me.turnsTaken || 0) + 1);

  if (c.kind === "spell") {
    if (c.spell === "aoeMinions5")
      s = me.board.length >= 2 ? (nearMid ? 98 : 78) : me.board.length === 1 ? (nearMid ? 65 : 38) : 2;
    else if (c.spell === "aoeAll5")
      s =
        me.board.length >= 2
          ? nearMid
            ? 99
            : 80
          : me.board.length === 1
            ? nearMid
              ? 70
              : 56
            : me.hp <= 4
              ? 88
              : 28;
    else if (c.spell === "bloodNova")
      s = me.board.length >= 2 || me.hp <= 4 ? (nearMid && me.board.length >= 2 ? 96 : 76) : 14;
    else if (c.spell === "moonFury")
      s =
        me.board.length >= 2
          ? 77
          : me.board.length === 1
            ? 54
            : me.hp <= (isMidnightWindow(state) ? 10 : 7)
              ? 86
              : 20;
    else if (c.spell === "blessingHeal") s = ai.hp <= 12 ? 72 : ai.hp <= 20 ? 48 : 24;
    else if (c.spell === "moonWard") s = me.board.length >= 2 ? 74 : me.board.length === 1 ? 40 : 4;
    else if (c.spell === "draw5") s = ai.hand.length <= 3 ? 70 : ai.hand.length <= 5 ? 32 : 4;
    else if (c.spell === "huntHowl") s = ai.board.length && me.board.length ? 74 : 12;
    else if (c.spell === "warHowl") s = ai.board.length >= 2 ? 72 : ai.board.length === 1 ? 44 : 4;
    else if (c.spell === "drainNext2") {
      s =
        state.hour === 18 && me.race === "werewolf"
          ? 88
          : state.hour === 21 && me.race === "werewolf"
            ? 90
            : state.hour === 21
              ? 84
              : myNextElixir >= 7
                ? 68
                : nearMid
                  ? 62
                  : state.hour === 15 && me.race === "werewolf"
                    ? 60
                    : 30;
    } else if (c.spell === "zeroNext") {
      s =
        state.hour === 18 && me.race === "werewolf"
          ? 95
          : state.hour === 21 && me.race === "werewolf"
            ? 93
            : state.hour === 21
              ? 88
              : myNextElixir >= 8
                ? 74
                : me.elixir >= 5
                  ? 66
                  : 30;
    } else if (c.spell === "finalSacrifice") {
      const sumH = ai.board.reduce((t, x) => t + x.cost, 0);
      s = sumH >= 5 && (me.board.length >= 1 || sumH >= me.hp) ? 82 : 6;
    } else if (c.spell === "advance6")
      s = (state.hour === 18 || state.hour === 21) && ai.board.length ? 68 : 12;
    else if (c.spell === "rockRain")
      s = me.board.length >= 2 ? (nearMid ? 95 : 80) : me.board.length === 1 ? 40 : 2;
    else if (c.spell === "earthquake")
      s = me.board.length >= 2 && ai.board.length <= 1 ? 78 : me.board.length >= 3 ? 82 : me.board.length ? 36 : 4;
    else if (c.spell === "masterpiece") s = ai.structure ? 72 : 4;
    else if (c.spell === "structOverload")
      s = ai.structure && ai.structure.kind === "tower" && me.board.length >= 2 ? 74 : s;
    else if (c.spell === "stoneWall") s = me.board.length >= 2 ? 66 : me.board.length === 1 ? 38 : 4;
  }

  if (c.bc === "demolisher") s = ai.structure && ai.structure.durability >= 2 && me.board.length >= 2 ? 82 : s;
  if (c.bc === "mountainKing") s = ai.structure ? 76 : s;
  if (c.bc === "devastate") s = me.board.length >= 2 && ai.board.length <= 1 ? (nearMid ? 96 : 79) : me.board.length >= 3 && ai.board.length <= 2 ? 58 : 14; // mata aliados também
  if (c.bc === "eliminateCheap") {
    const cheapN = me.board.filter((t) => t.cost <= 4).length;
    const cheapThreat = nearMid && me.board.some((t) => t.cost <= 4 && isMidnightThreat(t));
    s = cheapThreat ? 93 : cheapN >= 2 ? 75 : 22;
  }
  if (c.bc === "healByElixir") s = ai.hp <= 12 ? 86 : 20;
  if (c.bc === "elixirWeave") s = 58;
  if (c.bc === "drain1" && state.hour === 18 && me.race === "werewolf") s = 70;
  if (c.bc === "elixirWeave" && state.hour === 18 && me.race === "werewolf") s = 80;
  if (c.bc === "confessorExecute") {
    const confN = confessorCandidates(me);
    const confThreat = nearMid && confN.some((t) => isMidnightThreat(t));
    s = confThreat ? 92 : confN.length ? (ai.hp <= ai.maxHp - 3 ? 64 : 54) : 18;
  }
  if (c.kind === "minion" && c.taunt && ai.hp <= 10) s += 8;
  if (c.kind === "minion" && ai.board.length === 0 && me.board.length >= 2) s = Math.max(s, 45);
  if (c.kind === "minion" && ai.board.length < me.board.length) s += 20;
  if (c.kind === "minion" && ai.board.length === 0 && me.board.length >= 1) s += 15;
  if ((c.spell === "drainNext2" || c.spell === "zeroNext") && ai.board.length < me.board.length && state.hour !== 21) {
    s = Math.min(s, 35);
  }
  return s;
}

export function aiEchoHasValue(state: GameState, ai: PlayerState, me: PlayerState): boolean {
  return ai.board.some((m) => {
    const def = CARDS_BY_ID[m.defId];
    if (!def || !def.bc) return false;
    if (def.bc === "aoeMinions") return me.board.length >= 1;
    if (def.bc === "buffDef") return ai.board.length >= 2;
    if (def.bc === "hasteAllies")
      return ai.board.some(
        (x) => x !== m && x.playedTurnStamp === state.turnStamp && x.cost <= 3 && !x.canAttack
      );
    if (def.bc === "hasteSelf") return !m.canAttack;
    return ai.board.length >= 2;
  });
}

export function aiCardHasNoValue(state: GameState, c: CardDef | null | undefined, ai: PlayerState, me: PlayerState): boolean {
  if (!c || isCoinCard(c)) return true;
  if ((c.spell === "aoeAll5" || c.spell === "aoeMinions5") && isMidnightWindow(state) && me.race === "werewolf") {
    const dmg = c.spell === "aoeAll5" ? 5 : 3;
    const killsW = me.board.filter((t) => Math.max(0, dmg - t.def) >= t.hp).length;
    const heroLethalW = c.spell === "aoeAll5" && me.hp <= 5;
    if (killsW < 2 && !heroLethalW) return true;
  }
  if (c.spell === "draw5") return ai.hand.length > 6;
  if (c.spell === "huntHowl" || c.spell === "warHowl") return ai.board.length === 0;
  if (c.spell === "forcedMarch") return me.board.length === 0;
  if (c.spell === "moonWard") return me.board.length === 0 || ai.board.length === 0;
  if (c.spell === "buffAllAtk1") return ai.board.length === 0;
  if (c.spell === "moonBlessing") return ai.board.length === 0;
  if (c.spell === "bloodMoon") return me.board.length === 0;
  if (c.spell === "royalDecree") return !me.board.some((t) => t.atk <= 4);
  if (c.spell === "thornWeb" || c.spell === "vampBite" || c.spell === "wildBite") return me.board.length === 0;
  if (c.spell === "bloodPact") return ai.board.length === 0 || ai.hand.length >= 7;
  if (c.spell === "peaceTreaty") return ai.hp >= ai.maxHp && ai.hand.length > 5;
  if (c.spell === "lifeSeed") return ai.hp >= ai.maxHp && ai.hand.length > 5;
  if (c.spell === "purgeKeepHighest") {
    return (
      me.board.length === 0 ||
      ai.board.reduce((s, x) => s + x.cost, 0) > me.board.reduce((s, x) => s + x.cost, 0) + 3
    );
  }
  if (c.spell === "drainNova") return me.board.length === 0 && me.hp > 9;
  if (c.spell === "aoeMinions5") {
    if (me.board.length === 0) return true;
    if (me.board.length === 1) {
      const onlyT = me.board[0];
      const onlyValuable = onlyT.cost >= 4 || onlyT.atk >= 5 || midnightApproaching(state, me);
      return !onlyValuable;
    }
    return false;
  }
  if (c.spell === "aoeAll5") {
    if (me.board.length === 0) return me.hp > 4;
    if (me.board.length === 1 && me.hp > 4) {
      const onlyA = me.board[0];
      return !(onlyA.cost >= 4 || onlyA.atk >= 5 || midnightApproaching(state, me));
    }
    return false;
  }
  if (c.spell === "bloodNova") return me.board.length === 0 && me.hp > 10 && ai.hp <= 6;
  if (c.spell === "drainNext2" || c.spell === "zeroNext") {
    const myNextElixirV = turnBaseElixir(me, (me.turnsTaken || 0) + 1);
    const drainTiming = state.hour === 21 || myNextElixirV >= 7 || midnightApproaching(state, me);
    if (drainTiming) return false;
    return c.spell === "zeroNext" ? true : myNextElixirV < 5;
  }
  if (c.spell === "finalSacrifice") return ai.board.length === 0;
  if (c.spell === "moonFury") return me.board.length === 0 && me.hp > (isMidnightWindow(state) ? 10 : 7);

  if (
    (c.spell === "structOverload" ||
      c.spell === "solidFoundation" ||
      c.spell === "controlledDemo" ||
      c.spell === "masterpiece") &&
    !ai.structure
  ) {
    return true;
  }
  if ((c.spell === "rockRain" || c.spell === "stoneWall" || c.spell === "earthquake") && me.board.length === 0) {
    return true;
  }
  if (c.spell === "blueprintDraw") return ai.hand.length >= 8;
  if (c.bc === "demolisher" && (!ai.structure || me.board.length === 0)) return true;
  if (c.bc === "devastate") return me.board.length === 0 || ai.board.length > me.board.length;
  if (
    (c.spell === "drainNext2" || c.spell === "zeroNext") &&
    ai.board.length < me.board.length &&
    state.hour !== 21 &&
    !(state.hour === 18 && me.race === "werewolf")
  ) {
    return true;
  }
  return false;
}

/**
 * A IA só gasta a Moeda quando ela destrava uma jogada relevante ou uma
 * curva de duas cartas. Sem isso, guarda para um turno melhor.
 */
export function aiShouldUseCoin(state: GameState): boolean {
  const ai = state.ai;
  const me = state.player;
  if (state.tutorial || !ai.hand.some((c) => isCoinCard(c))) return false;

  const relevant = (c: CardDef): boolean => {
    if (isCoinCard(c)) return false;
    if (c.kind === "minion") return ai.board.length < MAX_BOARD_MINIONS;
    return aiCardPriority(state, c, ai, me) >= 40 && !aiCardHasNoValue(state, c, ai, me);
  };

  const cards = ai.hand.filter((c) => !isCoinCard(c)).map(c => ({ ...c, cost: cardPrice(state, ai, c) }));
  const affordableRelevant = cards.filter((c) => relevant(c) && c.cost <= ai.elixir);
  const unlocked = cards.filter((c) => relevant(c) && c.cost === ai.elixir + 1);

  // Curva de duas cartas: cada uma cabe sozinha, as duas só com a Moeda.
  const affordableMinions = cards
    .filter((c) => c.kind === "minion" && c.cost <= ai.elixir && ai.board.length < MAX_BOARD_MINIONS - 1)
    .sort((a, b) => a.cost - b.cost);
  if (
    affordableMinions.length >= 2 &&
    affordableMinions[0].cost + affordableMinions[1].cost === ai.elixir + 1
  ) {
    return true;
  }

  if (unlocked.length) {
    const bestUnlocked = Math.max(...unlocked.map((c) => aiCardPriority(state, c, ai, me)));
    const hasAffordableMinion = affordableRelevant.some((c) => c.kind === "minion");
    if (!affordableRelevant.length) return true;
    if (ai.board.length === 0 && !hasAffordableMinion) return true;
    if (ai.turnsTaken <= 4 && !hasAffordableMinion && unlocked.some((c) => c.kind === "minion")) {
      return true;
    }
    if (bestUnlocked >= 58) return true;
  }

  // Poder de herói relevante destravado pela Moeda, sem carta melhor.
  const hero = heroOf(ai);
  if (
    !ai.heroPowerUsed &&
    hero.powerCost === ai.elixir + 1 &&
    !affordableRelevant.length &&
    (hero.power === "summonTower" || hero.power === "summonForge" || hero.power === "draw2")
  ) {
    return true;
  }

  return false;
}

export function runAiTurn(state: GameState, opts: EngineOptions = {}): AiActionRecord[] {
  const actions: AiActionRecord[] = [];
  if (state.over) return actions;

  const rng = opts.rng ?? Math.random;
  const execOpts: EngineOptions = { rng, autoPickTargets: true };
  state.aiTurnLosses = [];

  const ai = state.ai;
  const me = state.player;
  const diff = gameDifficulty(state);
  emitLog(state, `— Turno da IA (${raceName(ai.race)}) · Dia ${state.day}, ${padHour(state.hour)} —`);

  // Tutorial fase 1 roteirizado (Ricardo, 2026-12-19): 1º turno o capanga
  // poderoso (h4); depois do contra-ataque, vários capangas fracos (h1×3)
  // para a lição do feitiço em área. Sem ataques da IA nesses dois turnos.
  if (state.tutorialPhase === 1 && ai.turnsTaken <= 2) {
    const play = (id: string) => {
      const i = ai.hand.findIndex((c) => c.id === id);
      if (i >= 0 && playCard(state, "ai", i, undefined, execOpts)) actions.push({ kind: "play", detail: id });
    };
    if (ai.board.length === 0) {
      play("h5");
    } else if (ai.hand.some((c) => c.id === "h1")) {
      ai.elixir = Math.max(ai.elixir, 6); // 3× Recruta custo 2 (2026-12-22)
      play("h1"); play("h1"); play("h1");
      for (const m of ai.board) m.canAttack = false; // segura o ataque: cena da lição
    }
    if (state.over) return actions;
    startAttackPhase(state, "ai", execOpts);
    resolveAttackPhase(state, "ai", execOpts);
    if (state.over) return actions;
    endTurn(state, "ai");
    actions.push({ kind: "endTurn", detail: "ai" });
    if (state.over) return actions;
    startTurn(state, "player", execOpts);
    actions.push({ kind: "startPlayerTurn", detail: `${state.day}:${padHour(state.hour)}` });
    emitLog(state, `— Seu turno · Dia ${state.day}, ${padHour(state.hour)} —`);
    return actions;
  }

  if (diff === "dificil" && !state.pvp) {
    hardActions(state, execOpts, actions);
    return finishAiTurn(state, execOpts, actions);
  }

  const tryPower = (label: string) => {
    try {
      if (useHeroPower(state, ai, undefined, execOpts)) {
        actions.push({ kind: "power", detail: label });
      }
    } catch {
      // Poder que falhar não pode abortar o turno inteiro da IA.
    }
  };

  // 1b) Elf AI draw power early
  const hardDig =
    diff === "dificil" &&
    ai.race === "elf" &&
    !ai.hand.some((c) => c.spell === "aoeAll5" || c.bc === "devastate") &&
    ((me.race === "werewolf" && (state.hour === 12 || state.hour === 15 || state.hour === 18 || state.hour === 21)) ||
      me.board.length >= 3);
  if (diff !== "facil" && !state.tutorial && heroOf(ai).power === "draw2" && !ai.heroPowerUsed && ai.elixir >= 3 && (ai.hand.length <= 4 || hardDig)) {
    tryPower("draw2-early");
    if (state.over) return actions;
  }

  // 1c) Dwarf structure early
  if (
    diff !== "facil" &&
    !state.tutorial &&
    (heroOf(ai).power === "summonTower" || heroOf(ai).power === "summonForge") &&
    !ai.heroPowerUsed &&
    ai.elixir >= heroOf(ai).powerCost &&
    aiWantsStructure(ai, me)
  ) {
    tryPower(heroOf(ai).power);
    if (state.over) return actions;
  }

  // 2) Play cards
  let guard = 0;
  let tutPlays = 0;
  let diffPlays = 0;
  const skipped: CardDef[] = [];

  while (guard++ < 30) {
    if (state.over) break;
    if (state.tutorial && tutPlays >= 1) break;
    if (diff === "facil" && diffPlays >= 1) break;

    if (aiShouldUseCoin(state)) {
      const coinIndex = ai.hand.findIndex((c) => isCoinCard(c));
      if (coinIndex >= 0 && playCard(state, "ai", coinIndex, undefined, execOpts)) {
        actions.push({ kind: "play", detail: "__coin" });
        continue;
      }
    }

    const playable = ai.hand
      .map((c, i) => ({ c, i }))
      .filter(
        (x) =>
          !isCoinCard(x.c) &&
          cardPrice(state, ai, x.c) <= ai.elixir &&
          !(x.c.kind === "minion" && ai.board.length >= MAX_BOARD_MINIONS) &&
          !skipped.includes(x.c)
      )
      .sort(
        diff === "dificil"
          ? (a, b) => aiCardPriorityHard(state, b.c, ai, me) - aiCardPriorityHard(state, a.c, ai, me)
          : (a, b) => aiCardPriority(state, b.c, ai, me) - aiCardPriority(state, a.c, ai, me)
      );

    if (!playable.length) break;

    let pick: { c: CardDef; i: number };
    if (diff === "facil") {
      const nonArea = playable.filter((x) => !isAreaCard(x.c));
      const areaMinions = playable.filter((x) => x.c.kind === "minion");
      if (!nonArea.length && !areaMinions.length && rng() >= 0.15) break;
      // Campo vazio: a única carta do fácil vai pra um capanga, não feitiço.
      const poolF =
        ai.board.length === 0 && areaMinions.length
          ? areaMinions
          : nonArea.length
            ? nonArea
            : areaMinions.length
              ? areaMinions
              : playable;
      pick = poolF[Math.floor(rng() * poolF.length)];
    } else {
      pick = playable[0];
    }

    if (diff === "dificil" && aiCardHasNoValue(state, pick.c, ai, me)) {
      skipped.push(pick.c);
      continue;
    }
    if (pick.c.spell === "draw5" && ai.hand.length > 6) {
      skipped.push(pick.c);
      continue;
    }

    let played = false;
    try {
      played = playCard(state, "ai", pick.i, undefined, execOpts);
    } catch {
      played = false;
    }
    if (played) {
      actions.push({ kind: "play", detail: pick.c.id });
      tutPlays++;
      diffPlays++;
    } else {
      // Carta que não entrou é pulada e a IA tenta a próxima — nunca
      // abandona o turno inteiro por causa de uma carta (era assim que
      // ela ficava só apanhando sem jogar capanga nenhum).
      skipped.push(pick.c);
      continue;
    }
    if (state.over) return actions;
  }

  // 2a) Garantia: campo vazio + capanga pagável na mão = joga o capanga,
  // em qualquer modo (respeitando o limite de 1 carta do fácil/tutorial).
  if (
    !state.over &&
    ai.board.length === 0 &&
    !(state.tutorial && tutPlays >= 1) &&
    !(diff === "facil" && diffPlays >= 1)
  ) {
    const minionIdx = ai.hand.findIndex(
      (c) => c.kind === "minion" && cardPrice(state, ai, c) <= ai.elixir
    );
    if (minionIdx >= 0) {
      try {
        if (playCard(state, "ai", minionIdx, undefined, execOpts)) {
          actions.push({ kind: "play", detail: ai.board[ai.board.length - 1]?.defId ?? "minion" });
          tutPlays++;
          diffPlays++;
        }
      } catch {
        // sem travar o turno
      }
    }
  }

  // 2b) Human AI echo
  if (
    diff !== "facil" &&
    heroOf(ai).power === "echo" &&
    !ai.heroPowerUsed &&
    ai.elixir >= 3 &&
    boardMinionsWithBC(ai).length &&
    (diff !== "dificil" || aiEchoHasValue(state, ai, me))
  ) {
    tryPower("echo");
    if (state.over) return actions;
  }

  // 3) Elf AI draw fallback
  if (diff !== "facil" && !state.tutorial && heroOf(ai).power === "draw2" && !ai.heroPowerUsed && ai.elixir >= 3) {
    const worthDraw = diff === "dificil" ? true : ai.hand.length <= 3 || ai.elixir >= 6;
    if (worthDraw) {
      tryPower("draw2-late");
      if (state.over) return actions;
    }
  }

  // 3c) Vampire AI sacrifice
  if (diff !== "facil" && heroOf(ai).power === "sacrifice" && !ai.heroPowerUsed && ai.board.length) {
    const topCostV = ai.board.slice().sort((a, b) => b.cost - a.cost)[0];
    const hasIdleV = ai.board.some((x) => !x.canAttack);
    let hardSacV = false;
    if (diff === "dificil") {
      const pickV = vampireSacrificePick(ai);
      hardSacV =
        !!pickV &&
        (pickV.cost >= me.hp || (!pickV.canAttack && pickV.cost >= 2) || (pickV.cost >= 4 && ai.board.length >= 3));
    }
    if ((topCostV && topCostV.cost >= me.hp) || hasIdleV || hardSacV) {
      tryPower("sacrifice");
      if (state.over) return actions;
    }
  }

  // 3d) Werewolf advanceMoon at 21h
  if (diff !== "facil" && heroOf(ai).power === "advanceMoon" && !ai.heroPowerUsed && ai.elixir >= 1 && state.hour === 21 && ai.board.length) {
    tryPower("advanceMoon");
    if (state.over) return actions;
  }

  // 3e) Kaelith elfBlast
  if (
    diff !== "facil" &&
    heroOf(ai).power === "elfBlast" &&
    !ai.heroPowerUsed &&
    ai.elixir >= heroOf(ai).powerCost &&
    me.board.filter((m) => m.shieldNext || ai.elixir - 2 > m.def).length >= 2
  ) {
    tryPower("elfBlast");
    if (state.over) return actions;
  }

  // 3f) Dracula drain (mantém fidelidade L8494: ai.elixir >= 9 no código da IA)
  if (diff !== "facil" && heroOf(ai).power === "draculaDrain" && !ai.heroPowerUsed && ai.elixir >= 9 && me.board.length) {
    const topD = me.board.slice().sort((a, b) => b.cost - a.cost)[0];
    if (topD && topD.cost >= 3) {
      tryPower("draculaDrain");
      if (state.over) return actions;
    }
  }

  // 3g) Helena vetoBC
  if (
    diff !== "facil" &&
    heroOf(ai).power === "vetoBC" &&
    !ai.heroPowerUsed &&
    ai.elixir >= heroOf(ai).powerCost &&
    (boardMinionsWithBC(me).length || ai.elixir >= 6)
  ) {
    tryPower("vetoBC");
    if (state.over) return actions;
  }

  // 3h) Luna ambush
  if (diff !== "facil" && heroOf(ai).power === "lunaAmbush" && !ai.heroPowerUsed && ai.elixir >= heroOf(ai).powerCost && lunaAmbushPick(state, ai)) {
    tryPower("lunaAmbush");
    if (state.over) return actions;
  }

  // 3i) Dwarf reserve structure
  if (
    diff !== "facil" &&
    !state.tutorial &&
    (heroOf(ai).power === "summonTower" || heroOf(ai).power === "summonForge") &&
    !ai.heroPowerUsed &&
    ai.elixir >= heroOf(ai).powerCost &&
    aiWantsStructure(ai, me)
  ) {
    tryPower(`${heroOf(ai).power}-late`);
    if (state.over) return actions;
  }

  // 4) Start attack phase (fires dwarf structures)
  if (startAttackPhase(state, "ai", execOpts)) {
    actions.push({ kind: "startAttacks", detail: ai.structure?.kind || "structure" });
  }
  if (state.over) return actions;

  const attackers = ai.board.slice();
  if (diff === "dificil") {
    attackers.sort((a, b) => {
      const favA = me.board.some((t) => effectiveAttackDamage(a, t) >= t.hp && effDamage(t.atk, a.def) < a.hp)
        ? 1
        : 0;
      const favB = me.board.some((t) => effectiveAttackDamage(b, t) >= t.hp && effDamage(t.atk, b.def) < b.hp)
        ? 1
        : 0;
      return favB - favA || a.atk - b.atk;
    });
  }

  for (let i = 0; i < attackers.length; i++) {
    if (state.over) break;
    const m = attackers[i];
    if (!m.canAttack || !ai.board.includes(m)) continue;

    const taunts = me.board.filter((t) => t.taunt);
    let target: AttackTarget;

    if (me.board.length === 0) {
      target = { type: "hero" };
    } else if (taunts.length) {
      if (diff === "facil") {
        target = { type: "minion", minionUid: taunts[Math.floor(rng() * taunts.length)].uid };
      } else if (diff === "dificil") {
        const nearMidTau = midnightApproaching(state, me);
        const picked = taunts
          .slice()
          .sort((a, b) => {
            const thA = nearMidTau && isMidnightThreat(a) ? 1 : 0;
            const thB = nearMidTau && isMidnightThreat(b) ? 1 : 0;
            const fvA = effectiveAttackDamage(m, a) >= a.hp && effDamage(a.atk, m.def) < m.hp ? 1 : 0;
            const fvB = effectiveAttackDamage(m, b) >= b.hp && effDamage(b.atk, m.def) < m.hp ? 1 : 0;
            return thB - thA || fvB - fvA || b.atk - a.atk || b.cost - a.cost;
          })[0];
        target = { type: "minion", minionUid: picked.uid };
      } else {
        target = { type: "minion", minionUid: taunts[0].uid };
      }
    } else if (diff === "facil") {
      target = { type: "minion", minionUid: me.board[Math.floor(rng() * me.board.length)].uid };
    } else if (diff === "dificil") {
      const nearMidT = midnightApproaching(state, me);
      const hardTarget = me.board
        .slice()
        .sort((a, b) => {
          const threatA = nearMidT && isMidnightThreat(a) ? 1 : 0;
          const threatB = nearMidT && isMidnightThreat(b) ? 1 : 0;
          const favA = effectiveAttackDamage(m, a) >= a.hp && effDamage(a.atk, m.def) < m.hp ? 1 : 0;
          const favB = effectiveAttackDamage(m, b) >= b.hp && effDamage(b.atk, m.def) < m.hp ? 1 : 0;
          const killA = effectiveAttackDamage(m, a) >= a.hp ? 1 : 0;
          const killB = effectiveAttackDamage(m, b) >= b.hp ? 1 : 0;
          return threatB - threatA || favB - favA || killB - killA || b.atk - a.atk || b.cost - a.cost;
        })[0];
      target = { type: "minion", minionUid: hardTarget.uid };
    } else {
      const killable = me.board
        .filter((t) => effectiveAttackDamage(m, t) >= t.hp && effDamage(t.atk, m.def) < m.hp)
        .sort((a, b) => b.cost - a.cost)[0];
      if (killable) {
        target = { type: "minion", minionUid: killable.uid };
      } else {
        const biggest = me.board.slice().sort((a, b) => b.cost - a.cost || b.atk - a.atk)[0];
        target = { type: "minion", minionUid: biggest.uid };
      }
    }

    // Todas as cartas prontas são obrigadas a atacar ao passar o turno
    // (inclusive no difícil e com ATK 0): ninguém segura o ataque.

    const attacked = performAttack(state, "ai", m.uid, target);
    if (attacked) {
      actions.push({
        kind: "attack",
        detail: `${m.name}->${target.type === "hero" ? "hero" : target.minionUid}`,
      });
    }
    // Ataque duplo: só volta à fila quem atacou e segue pronto.
    if (attacked && m.canAttack && ai.board.includes(m)) attackers.push(m);
  }

  if (state.over) return actions;
  return finishAiTurn(state, execOpts, actions);
}

function finishAiTurn(state: GameState, execOpts: EngineOptions, actions: AiActionRecord[]) {
  if (state.over) return actions;
  // Garantia final: qualquer pronto que tenha sobrado (ex.: ataque que
  // falhou na escolha da IA) ataca um alvo válido antes de passar.
  resolveAttackPhase(state, "ai", execOpts);
  if (state.over) return actions;
  endTurn(state, "ai");
  actions.push({ kind: "endTurn", detail: "ai" });
  if (state.over) return actions;

  startTurn(state, "player", execOpts);
  actions.push({ kind: "startPlayerTurn", detail: `${state.day}:${padHour(state.hour)}` });
  emitLog(state, `— Seu turno · Dia ${state.day}, ${padHour(state.hour)} —`);
  return actions;
}
