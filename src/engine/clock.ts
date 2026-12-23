import type { FactionId } from "@factions/types";
import type { GameState, MinionInstance, PlayerState, TimePhase } from "./types";

export const MIDNIGHT_BUFF = 3;

export function uiSide(side: "player" | "ai"): "player" | "enemy" {
  return side === "player" ? "player" : "enemy";
}

export function foeOf(state: GameState, side: "player" | "ai"): PlayerState {
  return side === "player" ? state.ai : state.player;
}

export function playerOf(state: GameState, side: "player" | "ai"): PlayerState {
  return side === "player" ? state.player : state.ai;
}

export function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export function padHour(h: number): string {
  const norm = ((Math.floor(h) % 24) + 24) % 24;
  return String(norm).padStart(2, "0") + ":00";
}

export function raceName(r: FactionId): string {
  if (r === "human") return "Humanos";
  if (r === "vampire") return "Vampiros";
  if (r === "werewolf") return "Lobisomens";
  if (r === "dwarf") return "Anões";
  return "Elfos";
}

export function sideName(state: GameState, p: PlayerState): string {
  if (state.pvp) {
    return (p.pvpRole === "guest" ? "o convidado" : "o anfitrião") + " (" + raceName(p.race) + ")";
  }
  return p.isAI ? "a IA (" + raceName(p.race) + ")" : "você (" + raceName(p.race) + ")";
}

export function emitLog(state: GameState, text: string): void {
  state.events.push({ type: "log", text });
}

export function emitToast(state: GameState, text: string): void {
  state.events.push({ type: "toast", text });
}

export function isDaytime(hour: number): boolean {
  return hour >= 6 && hour < 18;
}

/** Passiva élfica (Ricardo, 2026-12-23): +1 elixir só às 06h e 12h. */
export function elfPassiveBonus(hour: number): number {
  const hh = ((Math.floor(hour) % 24) + 24) % 24;
  return hh === 6 || hh === 12 ? 1 : 0;
}

export function isMidnightHour(hour: number): boolean {
  return hour === 0 || hour === 3; // janela da meia-noite: 00h–06h, dois turnos (Ricardo, 2026-12-19)
}

export function isMidnightWindow(state: GameState): boolean {
  return isMidnightHour(state.hour);
}

export function isMoonForceActive(state: GameState): boolean {
  return isMidnightHour(state.hour);
}

export function timePhaseForHour(h: number): TimePhase {
  const hh = ((h % 24) + 24) % 24;
  if (hh >= 0 && hh < 6) return "midnight";
  if (hh >= 6 && hh < 9) return "dawn";
  if (hh >= 9 && hh < 18) return "day";
  if (hh >= 18 && hh < 21) return "dusk";
  return "twilight";
}

export function phaseName(h: number): string {
  const hh = ((h % 24) + 24) % 24;
  if (hh >= 6 && hh < 9) return "Alvorada";
  if (hh >= 9 && hh < 12) return "Manhã";
  if (hh >= 12 && hh < 15) return "Meio-dia";
  if (hh >= 15 && hh < 18) return "Tarde";
  if (hh >= 18 && hh < 21) return "Crepúsculo";
  if (hh >= 21) return "Noite";
  if (hh === 0) return "Meia-noite";
  return "Madrugada";
}

export function hasWerewolfHero(state: GameState): boolean {
  return state.player.race === "werewolf" || state.ai.race === "werewolf";
}

export function hasVampireHero(state: GameState): boolean {
  return state.player.race === "vampire" || state.ai.race === "vampire";
}

/** Orc (werewolf) em campo lutando em qualquer lado. */
export function hasOrcInField(state: GameState): boolean {
  return [...state.player.board, ...state.ai.board].some((m) => m.race === "werewolf" && m.hp > 0);
}

/**
 * 21h com orc em campo: pelo relógio (+3h no fim da rodada) o próximo
 * turno já é meia-noite (00h). A UI mantém o aviso visível enquanto
 * esta condição valer (não é só o toast passageiro).
 */
export function midnightNextTurnWarning(state: GameState): boolean {
  return state.hour === 21 && hasOrcInField(state);
}

export function maybeWarnMidnightApproaching(state: GameState, origin: string): void {
  if (state.hour !== 21) return;
  if (!hasWerewolfHero(state) && !hasOrcInField(state)) return;
  if (state.midnightWarnedDay === state.day) return;
  state.midnightWarnedDay = state.day;
  emitLog(
    state,
    `⚠🌕 21H — ATENÇÃO! (${origin}) No PRÓXIMO TURNO será MEIA-NOITE (00h): abre a janela da meia-noite (00h–06h) e os bônus dos Lobisomens despertam.`
  );
  state.events.push({ type: "midnightWarning", day: state.day });
  emitToast(state, "⚠ 21h! No próximo turno será MEIA-NOITE (00h) — janela dos Orcs: 00h–06h!");
}

export function applyMidnightBuffToMinion(state: GameState, p: PlayerState, m: MinionInstance): boolean {
  if (p.race !== "werewolf" || m.hp <= 0) return false;
  if (m.tempMoon && m.tempMoon.cycle === state.day) return false;
  if (m.tempMoon) return false;
  m.tempMoon = { atk: MIDNIGHT_BUFF, def: MIDNIGHT_BUFF, hp: MIDNIGHT_BUFF, cycle: state.day };
  m.lastMidnightDay = state.day;
  m.atk += MIDNIGHT_BUFF;
  m.def += MIDNIGHT_BUFF;
  m.hp += MIDNIGHT_BUFF;
  m.maxHp += MIDNIGHT_BUFF;
  m.moonBuffed = true;
  state.events.push({ type: "buffMinion", uid: m.uid, amount: MIDNIGHT_BUFF });
  return true;
}

export function applyMidnightPassive(state: GameState, p: PlayerState, origin: string): void {
  if (p.race !== "werewolf" || !isMoonForceActive(state)) return;
  const buffed: string[] = [];
  for (const m of p.board.slice()) {
    if (applyMidnightBuffToMinion(state, p, m)) buffed.push(m.name);
  }
  if (buffed.length) {
    emitLog(
      state,
      `🌕 FORÇA DA MEIA-NOITE ATIVA (${padHour(state.hour)})! A passiva dos Lobisomens fortalece a alcateia (${origin}): ${buffed.join(", ")} ganha(m) +${MIDNIGHT_BUFF}/+${MIDNIGHT_BUFF}/+${MIDNIGHT_BUFF}.`
    );
    if (!p.isAI) {
      emitToast(
        state,
        `🌕 Força da Meia-Noite (${padHour(state.hour)})! Seus capangas ganharam +${MIDNIGHT_BUFF}/+${MIDNIGHT_BUFF}/+${MIDNIGHT_BUFF} — dura das 00h às 06h.`
      );
    }
  }
}

/**
 * Matriarca (w7) e Alfa/Chefe (w8) já em campo quando a janela da
 * meia-noite abre (00h–06h): o efeito vale durante toda a janela para
 * quem está em campo, não só para quem entra nela. A expiração já é
 * feita por revertMidnightCardTemps ao sair da janela.
 */
export function applyMidnightCardEffects(state: GameState, p: PlayerState, origin: string): void {
  if (!isMidnightWindow(state)) return;
  const matriarca = p.board.find((m) => m.defId === "w7" && m.hp > 0);
  if (matriarca) {
    const affected = p.board.filter((m) => m.hp > 0 && !m.doubleAttack);
    for (const m of affected) m.doubleAttack = true;
    if (affected.length) {
      emitLog(
        state,
        `🌕 ${matriarca.name} já estava em campo quando a meia-noite chegou (${origin}): ATAQUE DUPLO para ${affected.map((m) => m.name).join(", ")} dura das 00h às 06h.`
      );
    }
  }
  const alfa = p.board.find((m) => m.defId === "w8" && m.hp > 0);
  if (alfa) {
    const affected: string[] = [];
    for (const m of p.board) {
      if (m.hp <= 0 || m.tempDouble) continue;
      m.tempDouble = { atk: m.atk, def: m.def, hp: m.hp };
      m.atk += m.tempDouble.atk;
      m.def += m.tempDouble.def;
      m.hp += m.tempDouble.hp;
      m.maxHp += m.tempDouble.hp;
      state.events.push({ type: "statBuff", uid: m.uid, text: "stats ×2" });
      affected.push(m.name);
    }
    if (affected.length) {
      emitLog(
        state,
        `🌕 ${alfa.name} já estava em campo quando a meia-noite chegou (${origin}): stats dobrados de ${affected.join(", ")} dura das 00h às 06h.`
      );
    }
  }
}

export function revertMoonForce(state: GameState, p: PlayerState, reason: string): void {
  const reverted: string[] = [];
  for (const m of p.board) {
    if (m.tempMoon) {
      m.atk = Math.max(0, m.atk - m.tempMoon.atk);
      m.def = Math.max(0, m.def - m.tempMoon.def);
      m.maxHp = Math.max(1, m.maxHp - m.tempMoon.hp);
      if (m.hp > m.maxHp) m.hp = m.maxHp;
      m.tempMoon = null;
      m.moonBuffed = false;
      reverted.push(m.name);
    }
  }
  if (reverted.length) {
    emitLog(
      state,
      `O relógio chegou às 06h (${reason}): a Força da Meia-Noite (+${MIDNIGHT_BUFF}/+${MIDNIGHT_BUFF}/+${MIDNIGHT_BUFF}) se perde em ${reverted.join(", ")}.`
    );
  }
}

export function revertMidnightCardTemps(state: GameState, p: PlayerState, reason: string): void {
  const reverted: string[] = [];
  for (const m of p.board) {
    let had = false;
    if (m.tempDouble) {
      m.atk = Math.max(0, m.atk - m.tempDouble.atk);
      m.def = Math.max(0, m.def - m.tempDouble.def);
      m.maxHp = Math.max(1, m.maxHp - m.tempDouble.hp);
      if (m.hp > m.maxHp) m.hp = m.maxHp;
      m.tempDouble = null;
      had = true;
    }
    if (m.doubleAttack) {
      m.doubleAttack = false;
      had = true;
    }
    if (m.tempMidnightPlus) {
      m.atk = Math.max(0, m.atk - m.tempMidnightPlus.atk);
      m.def = Math.max(0, m.def - m.tempMidnightPlus.def);
      m.maxHp = Math.max(1, m.maxHp - m.tempMidnightPlus.hp);
      if (m.hp > m.maxHp) m.hp = m.maxHp;
      delete m.tempMidnightPlus;
      had = true;
    }
    if (m.tempMidnightDef) {
      m.def = Math.max(0, m.def - m.tempMidnightDef);
      delete m.tempMidnightDef;
      had = true;
    }
    if (m.lunarAmbushDay != null) {
      if (m.lunarAmbushAtk) {
        m.atk = Math.max(0, m.atk - m.lunarAmbushAtk);
        delete m.lunarAmbushAtk;
      }
      delete m.lunarAmbushDay;
      had = true;
    }
    if (had) reverted.push(m.name);
  }
  if (reverted.length) {
    emitLog(state, `A meia-noite acabou (${reason}): os bônus temporários da meia-noite se perdem em ${reverted.join(", ")}.`);
  }
}

export function revertMidnightTemps(state: GameState, p: PlayerState, reason: string): void {
  revertMoonForce(state, p, reason);
  revertMidnightCardTemps(state, p, reason);
}

export function addTempTurnBuff(
  state: GameState,
  m: MinionInstance,
  atk: number,
  def: number,
  hp: number,
  label?: string
): void {
  if (m.hp <= 0) return;
  if (!m.tempTurn) m.tempTurn = [];
  m.tempTurn.push({ atk, def, hp });
  m.atk += atk;
  m.def += def;
  if (hp) {
    m.hp += hp;
    m.maxHp += hp;
  }
  const parts: string[] = [];
  if (atk) parts.push(`+${atk} ATK`);
  if (def) parts.push(`+${def} DEF`);
  if (hp) parts.push(`+${hp} Vida`);
  if (parts.length) {
    state.events.push({ type: "statBuff", uid: m.uid, text: parts.join(" · ") + " (turno)" });
  }
  if (label) emitLog(state, label);
}

export function revertTempTurnBuffs(state: GameState, p: PlayerState): void {
  const reverted: string[] = [];
  for (const m of p.board) {
    if (!m.tempTurn || !m.tempTurn.length) continue;
    for (const b of m.tempTurn) {
      m.atk = Math.max(0, m.atk - (b.atk || 0));
      m.def = Math.max(0, m.def - (b.def || 0));
      if (b.hp) {
        m.maxHp = Math.max(1, m.maxHp - b.hp);
        if (m.hp > m.maxHp) m.hp = m.maxHp;
      }
    }
    m.tempTurn = [];
    reverted.push(m.name);
  }
  if (reverted.length) {
    emitLog(state, `Fim do turno: os bônus temporários de ${reverted.join(", ")} se desfazem.`);
  }
}

export function advanceGameClock(state: GameState, hours: number, sourceLabel: string): void {
  const before = state.hour;
  const wasWindow = isMidnightHour(before);
  const wasBuff = isMidnightHour(before);
  const total = before + hours;
  const crossedMidnight = total >= 24;
  state.hour = total % 24;
  if (crossedMidnight) state.day += Math.floor(total / 24);

  emitLog(
    state,
    `🕛 ${sourceLabel}: o relógio avançou ${hours}h — de ${padHour(before)} para Dia ${state.day}, ${padHour(state.hour)}.`
  );

  if (wasWindow && !isMidnightWindow(state)) {
    revertMidnightCardTemps(state, state.player, "o relógio saiu da janela da meia-noite (00h–06h)");
    revertMidnightCardTemps(state, state.ai, "o relógio saiu da janela da meia-noite (00h–06h)");
  }
  if (wasBuff && !isMoonForceActive(state)) {
    revertMoonForce(state, state.player, "o relógio avançou no meio do turno");
    revertMoonForce(state, state.ai, "o relógio avançou no meio do turno");
  }
  if (isMoonForceActive(state)) {
    if (state.player.race === "werewolf") applyMidnightPassive(state, state.player, sourceLabel);
    if (state.ai.race === "werewolf") applyMidnightPassive(state, state.ai, sourceLabel);
  }
  if (!wasWindow && isMidnightWindow(state)) {
    applyMidnightCardEffects(state, state.player, sourceLabel);
    applyMidnightCardEffects(state, state.ai, sourceLabel);
  }

  maybeWarnMidnightApproaching(state, sourceLabel);
  state.events.push({
    type: "clock",
    day: state.day,
    hour: state.hour,
    phase: timePhaseForHour(state.hour),
    source: sourceLabel,
  });
}

export function advanceClock(state: GameState): void {
  const wasWindow = isMidnightWindow(state);
  const wasBuff = isMoonForceActive(state);

  if (state.player.eclipseNext || state.ai.eclipseNext) {
    state.player.eclipseNext = false;
    state.ai.eclipseNext = false;
    if (state.hour >= 18) state.day += 1;
    state.hour = 18;
    emitLog(state, "🌑 Eclipse Total: o eclipse cobre o céu e a rodada seguinte cai direto às 18:00 — é noite.");
  } else {
    state.hour += 3;
    if (state.hour >= 24) {
      state.hour -= 24;
      state.day += 1;
    }
  }

  if (wasWindow && !isMidnightWindow(state)) {
    revertMidnightCardTemps(state, state.player, "o relógio saiu da janela da meia-noite (00h–06h)");
    revertMidnightCardTemps(state, state.ai, "o relógio saiu da janela da meia-noite (00h–06h)");
  }
  if (wasBuff && !isMoonForceActive(state)) {
    revertMoonForce(state, state.player, "o relógio marcou 06h no fim da rodada");
    revertMoonForce(state, state.ai, "o relógio marcou 06h no fim da rodada");
  }
  if (isMoonForceActive(state)) {
    const label = "o relógio marcou 00h — a meia-noite chegou (dura das 00h às 06h)";
    if (state.player.race === "werewolf") applyMidnightPassive(state, state.player, label);
    if (state.ai.race === "werewolf") applyMidnightPassive(state, state.ai, label);
  }
  if (!wasWindow && isMidnightWindow(state)) {
    applyMidnightCardEffects(state, state.player, "o relógio marcou 00h — a meia-noite chegou");
    applyMidnightCardEffects(state, state.ai, "o relógio marcou 00h — a meia-noite chegou");
  }

  maybeWarnMidnightApproaching(state, "o relógio marcou 21h no fim da rodada");
  state.events.push({
    type: "clock",
    day: state.day,
    hour: state.hour,
    phase: timePhaseForHour(state.hour),
    source: "fim da rodada",
  });
}
