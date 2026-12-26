import { capitalize, emitLog, emitToast, foeOf, sideName, uiSide } from "./clock";
import { checkGameOver, damageMinion, sweepDeaths } from "./damage";
import type { GameState, PlayerState, Rng, StructureKind } from "./types";

export const STRUCT_DEFS: Record<
  StructureKind,
  { kind: StructureKind; name: string; maxDurability: number; art: string; effect: string }
> = {
  tower: {
    kind: "tower",
    name: "Torre Rúnica",
    maxDurability: 3,
    art: "art-struct-torre",
    effect: "Ao passar para a fase de ataque: 2 de dano a todos os capangas inimigos.",
  },
  forge: {
    kind: "forge",
    name: "Forja Ancestral",
    maxDurability: 3,
    art: "art-struct-forja",
    effect: "Ao passar para a fase de ataque: sua heroína ganha +2 de escudo e os capangas inimigos perdem 1 de DEF permanente.",
  },
  ballista: {
    kind: "ballista",
    name: "Balista",
    maxDurability: 2,
    art: "art-struct-balista",
    effect: "Ao passar para a fase de ataque: 2 de dano a um capanga inimigo aleatório.",
  },
};

export function summonStructure(
  state: GameState,
  p: PlayerState,
  kind: StructureKind,
  _sourceLabel: string
): boolean {
  const def = STRUCT_DEFS[kind];
  if (!def) return false;
  const old = p.structure;
  p.structure = {
    kind,
    name: def.name,
    durability: def.maxDurability,
    maxDurability: def.maxDurability,
    bonusDmg: 0,
    doubleNext: false,
    freeActivations: 0,
  };
  state.events.push({
    type: "structSummon",
    side: uiSide(p.side),
    kind,
    name: def.name,
    text: `🏗 ${def.name} erguida!`,
  });
  emitLog(
    state,
    `🏗 ${capitalize(sideName(state, p))} ergue a ${def.name} no espaço de estrutura (durabilidade ${def.maxDurability})${
      old ? ` — a estrutura anterior (${old.name}) é substituída e sai de campo` : ""
    }.`
  );
  if (!p.isAI && !p.isRemote) {
    emitToast(state, `🏗 ${def.name} em campo (durabilidade ${def.maxDurability}) — ativa ao apertar Passar turno.`);
  }
  return true;
}

export function restoreStructure(
  state: GameState,
  p: PlayerState,
  amount: number,
  sourceLabel: string
): number {
  const st = p.structure;
  if (!st || amount <= 0) return 0;
  const real = Math.min(amount, st.maxDurability - st.durability);
  st.durability += real;
  if (real > 0) {
    state.events.push({
      type: "structAct",
      side: uiSide(p.side),
      kind: st.kind,
      name: st.name,
      text: `🔧 +${real} de durabilidade`,
    });
    emitLog(
      state,
      `${sourceLabel}: a ${st.name} de ${sideName(state, p)} restaura ${real} de durabilidade (agora ${st.durability}/${st.maxDurability}).`
    );
  } else {
    emitLog(
      state,
      `${sourceLabel}: a ${st.name} de ${sideName(state, p)} já está com a durabilidade cheia (${st.durability}/${st.maxDurability}).`
    );
  }
  return real;
}

export function destroyStructure(state: GameState, p: PlayerState, sourceLabel: string) {
  const st = p.structure;
  if (!st) return null;
  p.structure = null;
  state.events.push({
    type: "structGone",
    side: uiSide(p.side),
    kind: st.kind,
    name: st.name,
    text: `💥 ${st.name} caiu`,
  });
  emitLog(state, `${sourceLabel}: a ${st.name} de ${sideName(state, p)} é destruída e sai de campo.`);
  return st;
}

export function activateStructure(
  state: GameState,
  p: PlayerState,
  sourceLabel: string,
  consume = 1,
  rng: Rng = Math.random
): boolean {
  const st = p.structure;
  if (!st || state.over) return false;
  state._spellDmg = false;
  const foe = foeOf(state, p.side);
  const mult = st.doubleNext ? 2 : 1;
  const bonus = st.bonusDmg || 0;
  st.doubleNext = false;
  st.bonusDmg = 0;

  state.events.push({
    type: "structAct",
    side: uiSide(p.side),
    kind: st.kind,
    name: st.name,
    text: `⚙ ${st.name} ativou!`,
    activation: true,
  });
  emitLog(
    state,
    `⚙ A ${st.name} de ${sideName(state, p)} ativa${sourceLabel ? ` (${sourceLabel})` : ""}${
      mult > 1 ? " com o efeito DOBRADO (Runeiro Ancião)" : ""
    }${bonus ? ` com +${bonus} do Ferreiro de Runas` : ""}.`
  );

  // Sentinela da Mina (Ricardo, 2026-12-20): +2 DEF a cada ativação da estrutura aliada.
  for (const m of p.board) {
    if (m.structDefGain && m.hp > 0) {
      m.def += 2;
      state.events.push({ type: "statBuff", uid: m.uid, text: "+2 DEF" });
      emitLog(state, `Sentinela da Mina ganha +2 de DEF (total ${m.def}).`);
    }
  }

  if (st.kind === "tower") {
    const towerDmg = (2 + bonus) * mult;
    if (foe.board.length) {
      for (const t of foe.board.slice()) {
        damageMinion(state, foe, t, towerDmg, "Torre Rúnica");
      }
      sweepDeaths(state, foe, "Torre Rúnica");
    } else {
      emitLog(state, "Torre Rúnica: nenhum capanga inimigo em campo.");
    }
  } else if (st.kind === "forge") {
    const forgeShield = 3 * mult;
    p.shield += forgeShield;
    emitLog(state, `Forja Ancestral: a heroína ganha +${forgeShield} de escudo (total ${p.shield}).`);
    if (p === state.player && !p.isRemote) {
      emitToast(state, `🛡 Forja Ancestral: +${forgeShield} de escudo.`);
    }
    const atkLoss = (1 + bonus) * mult;
    if (foe.board.length) {
      for (const t of foe.board.slice()) {
        t.atk = Math.max(0, t.atk - atkLoss);
        state.events.push({ type: "statBuff", uid: t.uid, text: `−${atkLoss} ATK` });
      }
      emitLog(
        state,
        `Forja Ancestral: ${foe.board.map((t) => t.name).join(", ")} perdem ${atkLoss} de ATK (mínimo 0).`
      );
    }
  } else if (st.kind === "ballista") {
    if (foe.board.length) {
      const balTgt = foe.board[Math.floor(rng() * foe.board.length)];
      const balDmg = (2 + bonus) * mult;
      emitLog(state, `Balista: o virote acerta ${balTgt.name} (alvo aleatório).`);
      damageMinion(state, foe, balTgt, balDmg, "Balista");
      sweepDeaths(state, foe, "Balista");
    } else {
      emitLog(state, "Balista: nenhum capanga inimigo em campo.");
    }
  }

  if (consume > 0 && p.structure === st) {
    const keeper = p.board.some((m) => m.structKeeper && m.hp > 0);
    if (keeper) {
      emitLog(
        state,
        `Mestre de Obras em campo: a ${st.name} não perde durabilidade (${st.durability}/${st.maxDurability}).`
      );
    } else if ((st.freeActivations || 0) > 0) {
      st.freeActivations -= 1;
      emitLog(
        state,
        `Fundação Sólida: a ${st.name} não perde durabilidade nesta ativação (${st.durability}/${st.maxDurability}; restam ${st.freeActivations} proteção(ões)).`
      );
    } else {
      st.durability -= consume;
      emitLog(
        state,
        `A ${st.name} consome ${consume} de durabilidade (restam ${Math.max(0, st.durability)}/${st.maxDurability}).`
      );
      if (st.durability <= 0) destroyStructure(state, p, "Durabilidade zerada");
    }
  }

  checkGameOver(state);
  return true;
}

export function structureMasterpiece(
  state: GameState,
  p: PlayerState,
  sourceLabel: string,
  rng: Rng = Math.random
): boolean {
  const st = p.structure;
  if (!st) {
    emitLog(state, `${sourceLabel}: nenhuma estrutura em campo — nada acontece.`);
    return false;
  }
  st.durability = st.maxDurability;
  state.events.push({
    type: "structAct",
    side: uiSide(p.side),
    kind: st.kind,
    name: st.name,
    text: "🔧 Durabilidade cheia",
  });
  emitLog(
    state,
    `${sourceLabel}: a ${st.name} de ${sideName(state, p)} é restaurada por completo (${st.durability}/${st.maxDurability}) e ativa 2 vezes sem consumir durabilidade.`
  );
  activateStructure(state, p, `${sourceLabel} — 1ª ativação`, 0, rng);
  if (!state.over && p.structure) {
    activateStructure(state, p, `${sourceLabel} — 2ª ativação`, 0, rng);
  }
  return true;
}
