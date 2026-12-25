import { CARDS_BY_ID } from "@factions/index";
import type { CardDef } from "@factions/types";
import { capitalize, emitLog, foeOf, isDaytime, padHour, raceName, sideName, uiSide } from "./clock";
import type { GameResult, GameState, MinionInstance, PlayerState } from "./types";

export const MAX_BOARD_MINIONS = 4;

export function cloneCard(def: CardDef): CardDef {
  return JSON.parse(JSON.stringify(def)) as CardDef;
}

export function createMinionFromCard(state: GameState, card: CardDef): MinionInstance {
  return {
    uid: state.uidCounter++,
    defId: card.id,
    name: card.name,
    race: card.race,
    cost: card.cost,
    atk: card.atk ?? 0,
    def: card.def ?? 0,
    hp: card.hp ?? 1,
    maxHp: card.hp ?? 1,
    baseAtk: card.atk ?? 0,
    baseDef: card.def ?? 0,
    baseHp: card.hp ?? 1,
    isSoul: false,
    taunt: !!card.taunt,
    counter: !!card.counter,
    spellImmune: !!card.spellImmune,
    shieldNext: !!card.shield,
    painMirror: !!card.painMirror,
    generator: !!card.generator,
    infiltratorTurns: 0,
    angelGuard: !!card.angelGuard,
    feedsOnDeath: !!card.feedsOnDeath,
    deathSummon: typeof card.deathSummon === "string" ? card.deathSummon : null,
    oracleWatch: !!card.oracleWatch,
    titanWard: !!card.titanWard,
    deathBlast: !!card.deathBlast,
    structKeeper: !!card.structKeeper,
    structDefGain: !!card.structDefGain,
    structRepairEnd: !!card.structRepairEnd,
    tempTurn: null,
    canAttack: false,
    playedTurnStamp: state.turnStamp,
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
  };
}

/** Dano que ultrapassa a DEF-escudo consumível e entra na Vida. */
export function effDamage(raw: number, targetDef: number): number {
  return Math.max(0, raw - targetDef);
}

/** DEF-escudo (febf33d6): nenhum ataque ou habilidade ignora DEF. */
export function attackPiercesDef(_attacker?: MinionInstance): boolean {
  return false;
}

export function effectiveAttackDamage(attacker: MinionInstance, defender: MinionInstance): number {
  return effDamage(attacker.atk, defender.def);
}

export function humanBcBonus(hour: number): number {
  return isDaytime(hour) ? 3 : 0; // passiva humana: +3 de dia, sem bônus à noite (2026-12-18)
}

export function bcScale(state: GameState, p: PlayerState, base: number): number {
  let v = base;
  if (p.race === "human") v += humanBcBonus(state.hour);
  return v;
}

export function hasTaunt(p: PlayerState): boolean {
  return p.board.some((m) => m.taunt);
}

export function heroIsDefended(p: PlayerState): boolean {
  return p.board.length > 0;
}

export function defenseTarget(board: MinionInstance[]): MinionInstance | undefined {
  const taunts = board.filter((m) => m.taunt);
  return taunts.length ? taunts[0] : board[0];
}

export function isSpellImmune(owner: PlayerState | null | undefined, m: MinionInstance | null | undefined): boolean {
  if (!m) return false;
  if (m.spellImmune) return true;
  return !!(owner && owner.board.some((x) => x !== m && x.titanWard && x.hp > 0));
}

export function spellAffectable(owner: PlayerState): MinionInstance[] {
  return owner.board.filter((m) => !isSpellImmune(owner, m));
}

export function spellImmuneNames(owner: PlayerState): string {
  return owner.board
    .filter((m) => isSpellImmune(owner, m))
    .map((m) => m.name)
    .join(", ");
}

export function painMirrorCheck(state: GameState, p: PlayerState, amount: number): void {
  if (!amount || amount <= 0 || state._mirroring) return;
  const has = p.board.some((x) => x.painMirror && x.hp > 0);
  if (!has) return;
  const foe = foeOf(state, p.side);
  state._mirroring = true;
  loseHeroLife(state, foe, amount, "Espelho de dor do Senhor do Espelho");
  state._mirroring = false;
}

/** Escudo do herói defende QUALQUER dano ao herói (Ricardo, 2026-12-20),
 * inclusive fadiga e dano do dia. Retorna o dano que passou do escudo. */
export function absorbHeroShield(state: GameState, p: PlayerState, raw: number, sourceLabel: string): number {
  if (raw <= 0 || p.shield <= 0) return Math.max(0, raw);
  const absorbed = Math.min(p.shield, raw);
  p.shield -= absorbed;
  emitLog(
    state,
    `O escudo do herói de ${sideName(state, p)} absorveu ${absorbed} de dano de ${sourceLabel} (escudo restante: ${p.shield}).`
  );
  return raw - absorbed;
}

export function loseHeroLife(state: GameState, p: PlayerState, amount: number, sourceLabel: string): void {
  if (amount <= 0) return; // dano nunca cura (Ricardo, 2026-12-19)
  const remaining = absorbHeroShield(state, p, amount, sourceLabel);
  if (remaining <= 0) return;
  p.hp -= remaining;
  state.events.push({ type: "dmgHero", side: uiSide(p.side), amount: remaining });
  emitLog(
    state,
    `${sourceLabel} faz o herói de ${sideName(state, p)} perder ${remaining} de vida (${Math.max(0, p.hp)} restante).`
  );
  painMirrorCheck(state, p, remaining);
}

export function damageHero(
  state: GameState,
  p: PlayerState,
  raw: number,
  sourceLabel: string,
  kind?: "attack" | "spell" | "power" | "self"
): number {
  raw = Math.max(0, raw); // dano negativo (ATK debuffado) nunca cura o herói
  void kind; // escudo defende qualquer dano ao herói, de qualquer fonte
  raw = absorbHeroShield(state, p, raw, sourceLabel);
  if (raw <= 0) return 0;
  p.hp -= raw;
  state.events.push({ type: "dmgHero", side: uiSide(p.side), amount: raw });
  emitLog(state, `${sourceLabel} causa ${raw} de dano ao herói de ${sideName(state, p)} (${Math.max(0, p.hp)} de vida restante).`);
  painMirrorCheck(state, p, raw);
  return raw;
}

export function vampireSunLoss(state: GameState, p: PlayerState): void {
  // Reflexo do Véu espelha também o dano do dia (Ricardo, 2026-12-20);
  // o escudo absorve antes, como em qualquer dano ao herói.
  const remaining = absorbHeroShield(state, p, 5, "o sol");
  if (remaining <= 0) return;
  p.hp -= remaining;
  state.events.push({ type: "sunHero", side: uiSide(p.side), amount: remaining });
  emitLog(
    state,
    `☀️ O sol das ${padHour(state.hour)} queima o herói eteriano de ${sideName(state, p)}: ele perde ${remaining} de vida (${Math.max(0, p.hp)} restante).`
  );
  painMirrorCheck(state, p, remaining);
}

/** Eterianos à noite: curam 2 por rodada (Ricardo, 2026-12-18). */
export function vampireNightHeal(state: GameState, p: PlayerState): void {
  emitLog(state, `🌙 A noite restaura o herói eteriano de ${sideName(state, p)}: +2 de vida.`);
  healHero(state, p, 2);
}

export function healHero(state: GameState, p: PlayerState, amount: number): void {
  if (amount <= 0) return;
  const real = Math.min(amount, p.maxHp - p.hp);
  p.hp += real;
  if (real > 0) state.events.push({ type: "healHero", side: uiSide(p.side), amount: real });
  emitLog(state, `${capitalize(sideName(state, p))} curou o herói em ${real} (agora ${p.hp} de vida).`);
}

export function damageMinion(
  state: GameState,
  owner: PlayerState,
  m: MinionInstance,
  raw: number,
  sourceLabel: string,
  opts: { piercing?: boolean } = {}
): number {
  raw = Math.max(0, raw); // dano negativo nunca soma DEF/Vida no alvo
  if (raw > 0 && state._spellDmg && isSpellImmune(owner, m)) {
    state.events.push({ type: "dmgMinion", uid: m.uid, amount: 0, blocked: raw });
    emitLog(state, `${m.name} é imune a feitiços: ${sourceLabel} não afeta ele.`);
    return 0;
  }
  if (raw >= 4 && !m.angelGuard && (!m.shieldNext || opts.piercing)) {
    const guard = owner.board.find(x => x.hp > 0 && x.angelGuard);
    if (guard) {
      const share = Math.floor(raw * 0.3);
      raw -= share;
      damageMinion(state, owner, guard, share, "Anjo da Guarda", opts);
    }
  }
  // Perfurante (Ricardo, 2026-12-19): ignora DEF e escudos, mas NÃO a
  // imunidade a feitiços (Guardião Antimagia continua imune acima).
  if (raw > 0 && opts.piercing) {
    m.hp -= raw;
    state.events.push({ type: "dmgMinion", uid: m.uid, amount: raw, blocked: 0 });
    emitLog(state, `${sourceLabel} causa ${raw} de dano perfurante em ${m.name} direto na Vida, ignorando DEF (${m.def}) e escudos.`);
    return raw;
  }
  if (raw > 0 && m.shieldNext) {
    m.shieldNext = false;
    state.events.push({ type: "dmgMinion", uid: m.uid, amount: 0, blocked: raw });
    emitLog(state, `O escudo de ${m.name} bloqueou o dano de ${sourceLabel} (${raw}) — o escudo se foi.`);
    return 0;
  }

  // DEF-escudo consumível (febf33d6): consome DEF antes da Vida; não regenera sozinha.
  const absorbed = Math.min(m.def, raw);
  m.def -= absorbed;
  const dmg = raw - absorbed;
  m.hp -= dmg;
  state.events.push({ type: "dmgMinion", uid: m.uid, amount: dmg, blocked: absorbed });
  emitLog(
    state,
    absorbed > 0
      ? `${sourceLabel} causa ${raw} de dano em ${m.name} — a DEF-escudo absorve ${absorbed}${dmg > 0 ? ` e ${dmg} entra na Vida` : ", sem tocar na Vida"} (DEF restante ${m.def}).`
      : `${sourceLabel} causa ${raw} de dano em ${m.name} direto na Vida (sem DEF).`
  );
  return dmg;
}

export function killMinion(state: GameState, owner: PlayerState, m: MinionInstance, causeLabel?: string): void {
  const idx = owner.board.indexOf(m);
  if (idx === -1) return;
  state.events.push({ type: "death", uid: m.uid, name: m.name });
  owner.board.splice(idx, 1);

  const deadDef = CARDS_BY_ID[m.defId];
  if (deadDef && !m.isSoul) owner.graveyard.push(cloneCard(deadDef));
  if (owner === state.player && state.activeSide === "ai") state.aiTurnLosses.push(m.name);

  emitLog(state, `${m.name} (${raceName(owner.race)}) morreu${causeLabel ? ` — ${causeLabel}` : ""}.`);

  // Nota de fidelidade febf33d6: em killMinion, o Vampiro cura pelo custo quando aliado morre
  // independente de hora (mesmo comportamento exato de index.html L6153).
  if (owner.race === "vampire" && owner.hp > 0 && m.cost > 0) {
    if (owner.hp < owner.maxHp) {
      emitLog(state, `Passiva vampírica: a morte de ${m.name} (custo ${m.cost}) alimenta o herói vampiro.`);
      healHero(state, owner, m.cost);
    } else {
      emitLog(state, `Passiva vampírica: ${m.name} morreu (custo ${m.cost}), mas o herói vampiro já está com a vida cheia.`);
    }
  }

  // PR #13 (14288ef): Mártir Arcano devolve +5 de elixir no próximo turno do dono.
  if (m.deathGain) {
    owner.pendingBonusElixir = (owner.pendingBonusElixir || 0) + 5;
    emitLog(state, `Último suspiro do Mártir Arcano: ${sideName(state, owner)} recuperará 5 de elixir no próximo turno dele.`);
  }


  for (const a of owner.board.slice()) {
    if (a.feedsOnDeath && a.hp > 0) {
      a.atk += 1;
      state.events.push({ type: "statBuff", uid: a.uid, text: "+1 ATK" });
      emitLog(state, `Carniçal Faminto se alimenta da morte de ${m.name}: +1 de ATK (agora ATK ${a.atk}).`);
    }
  }

  if (m.deathSummon) {
    const sumDef = CARDS_BY_ID[m.deathSummon];
    if (sumDef && owner.board.length < MAX_BOARD_MINIONS) {
      const summoned = createMinionFromCard(state, sumDef);
      if (m.defId === "v18") {
        // Servo do Cavaleiro do Caos: 3/1/1 (ATK/DEF/VIDA), como na planilha.
        summoned.atk = 3; summoned.baseAtk = 3;
        summoned.def = 1; summoned.baseDef = 1;
        summoned.hp = 1; summoned.maxHp = 1; summoned.baseHp = 1;
        summoned.name = "Servo do Véu";
      }
      owner.board.push(summoned);
      state.lastSummonedUid = summoned.uid;
      state.events.push({ type: "summon", side: uiSide(owner.side), uid: summoned.uid, name: summoned.name });
      emitLog(
        state,
        `Cavaleiro do Caos: ao cair, ele invoca um ${summoned.name} (ATK ${summoned.atk} · DEF ${summoned.def} · Vida ${summoned.hp}) para ${sideName(state, owner)}.`
      );
    } else if (sumDef) {
      emitLog(state, `Cavaleiro do Caos caiu, mas o campo de ${sideName(state, owner)} está cheio.`);
    }
  }

  // Falso Desertor (Ricardo, 2026-12-20): passiva ao morrer causa 4 de dano
  // a todos os capangas inimigos (DEF-escudo absorve; não é feitiço, então
  // imunidade a feitiços não poupa). Substitui a infiltração antiga.
  if (m.deathBlast) {
    const foe = foeOf(state, owner.side);
    if (foe.board.length) {
      emitLog(state, `Passiva do Falso Desertor: ao morrer, causa 4 de dano a todos os capangas inimigos.`);
      const wasSpellDmg = state._spellDmg;
      state._spellDmg = false;
      for (const t of foe.board.slice()) {
        damageMinion(state, foe, t, 4, "Passiva do Falso Desertor");
      }
      state._spellDmg = wasSpellDmg;
      sweepDeaths(state, foe, "passiva do Falso Desertor");
    }
  }

  const oracles = owner.board.filter((a) => a.oracleWatch && a.hp > 0);
  if (oracles.length) {
    const foe = foeOf(state, owner.side);
    foe.pendingDrain = (foe.pendingDrain || 0) + oracles.length;
    emitLog(
      state,
      `Passiva do Oráculo do Luto: a morte de ${m.name} faz ${sideName(state, foe)} perder ${oracles.length} de elixir no próximo turno dele.`
    );
  }
}

export function sweepDeaths(state: GameState, p: PlayerState, causeLabel?: string): void {
  const dead = p.board.filter((m) => m.hp <= 0);
  for (const m of dead) {
    killMinion(state, p, m, causeLabel);
  }
}

export function checkGameOver(state: GameState): GameResult | null {
  if (state.over) {
    if (state.ai.hp <= 0 && state.player.hp <= 0) return "draw";
    if (state.ai.hp <= 0) return "win";
    if (state.player.hp <= 0) return "lose";
    return null;
  }
  let result: GameResult | null = null;
  if (state.ai.hp <= 0 && state.player.hp <= 0) result = "draw";
  else if (state.ai.hp <= 0) result = "win";
  else if (state.player.hp <= 0) result = "lose";
  if (result) {
    state.over = true;
    state.events.push({ type: "gameOver", result });
    emitLog(state, `Fim de partida: ${result === "win" ? "Vitória!" : result === "lose" ? "Derrota" : "Empate"}.`);
  }
  return result;
}
