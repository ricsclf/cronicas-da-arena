import { CARDS_BY_FACTION, CARDS_BY_ID, FACTION_IDS, HEROES_BY_ID, ORIGINAL_HERO_BY_FACTION } from "@factions/index";
import type { CardDef, FactionId } from "@factions/types";
import { capitalize, emitLog, emitToast, isDaytime, sideName, uiSide } from "./clock";
import { checkGameOver, cloneCard, painMirrorCheck } from "./damage";
import type { GameState, PlayerState, Rng, Side } from "./types";

export const MAX_CARDS_RESCUED = 30;

export function shuffleInPlace<T>(a: T[], rng: Rng = Math.random): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

export function deckFor(race: FactionId): CardDef[] {
  return CARDS_BY_FACTION[race] || [];
}

export function defaultDeckIds(race: FactionId): string[] {
  const defs = deckFor(race);
  const mins = defs.filter((c) => c.kind === "minion").slice(0, 8).map((c) => c.id);
  const sps = defs.filter((c) => c.kind === "spell").slice(0, 4).map((c) => c.id);
  return mins.concat(sps);
}

export function randomDeckIds(race: FactionId, rng: Rng = Math.random): string[] {
  const pick = (ids: string[], n: number): string[] => {
    const out: string[] = [];
    const counts: Record<string, number> = {};
    let guard = 0;
    while (out.length < n && guard++ < 800) {
      const id = ids[Math.floor(rng() * ids.length)];
      if ((counts[id] || 0) >= 1) continue;
      counts[id] = (counts[id] || 0) + 1;
      out.push(id);
    }
    return out;
  };
  const defs = deckFor(race);
  return pick(
    defs.filter((c) => c.kind === "minion").map((c) => c.id),
    8
  ).concat(
    pick(
      defs.filter((c) => c.kind === "spell").map((c) => c.id),
      4
    )
  );
}

export function otherRace(r: FactionId, rng: Rng = Math.random): FactionId {
  const pool = FACTION_IDS.filter((x) => x !== r);
  return pool[Math.floor(rng() * pool.length)];
}

export function createPlayer(
  side: Side,
  race: FactionId,
  isAI: boolean,
  heroId?: string | null,
  deckIds?: string[] | null,
  rng: Rng = Math.random
): PlayerState {
  const deckList = deckIds && deckIds.length ? deckIds.slice() : defaultDeckIds(race);
  const resolvedHero = heroId && HEROES_BY_ID[heroId] ? heroId : ORIGINAL_HERO_BY_FACTION[race];
  return {
    side,
    race,
    isAI,
    hp: 30,
    maxHp: 30,
    elixir: 0,
    shield: 0,
    heroId: resolvedHero,
    deckList,
    deck: shuffleInPlace(
      deckList.map((id) => cloneCard(CARDS_BY_ID[id])).filter(Boolean),
      rng
    ),
    hand: [],
    board: [],
    bcThisTurn: 0,
    heroPowerUsed: false,
    bcEvents: [],
    bcBlocked: false,
    attackBlockNext: false,
    attackBlockedTurn: -1,
    bcBlockNext: false,
    hasteAura: false,
    hasteAuraUid: null,
    pendingDrain: 0,
    pendingZero: false,
    pendingHalve: false,
    pendingBonusElixir: 0,
    pendingWeaveCut: 0,
    turnsTaken: 0,
    skipNextElixirGrant: false,
    sunPaidOpening: false,
    eclipseNext: false,
    isSecond: false,
    pvpRole: null,
    endsRound: false,
    isRemote: false,
    cardsRescued: 0,
    fatigue: 0,
    structure: null,
    graveyard: [],
  };
}

export function reshuffleDeck(p: PlayerState, rng: Rng = Math.random): CardDef[] {
  const list = p.deckList && p.deckList.length ? p.deckList : defaultDeckIds(p.race);
  return shuffleInPlace(
    list.map((id) => cloneCard(CARDS_BY_ID[id])).filter(Boolean),
    rng
  );
}

export function applyFatigue(state: GameState, p: PlayerState): null {
  p.fatigue = (p.fatigue || 0) + 1;
  const dmg = p.fatigue;
  p.hp -= dmg;
  state.events.push({ type: "dmgHero", side: uiSide(p.side), amount: dmg });
  emitLog(
    state,
    `Fadiga! ${capitalize(sideName(state, p))} já resgatou ${MAX_CARDS_RESCUED} cartas e não pode comprar mais — toma ${dmg} de dano de fadiga (${Math.max(0, p.hp)} de vida restante).`
  );
  painMirrorCheck(state, p, dmg);
  if (!p.isAI) {
    emitToast(
      state,
      `Fadiga! Você tomou ${dmg} de dano — limite de ${MAX_CARDS_RESCUED} cartas resgatadas atingido.`
    );
  }
  checkGameOver(state);
  return null;
}

export function drawCard(
  state: GameState,
  p: PlayerState,
  silent = false,
  rng: Rng = Math.random
): CardDef | null {
  if ((p.cardsRescued || 0) >= MAX_CARDS_RESCUED) return applyFatigue(state, p);
  if (p.deck.length === 0) {
    p.deck = reshuffleDeck(p, rng);
    if (!silent) {
      emitLog(
        state,
        `O deck de ${sideName(state, p)} acabou e foi reembaralhado — as cartas se repetem até ${MAX_CARDS_RESCUED} resgatadas (${p.cardsRescued || 0}/${MAX_CARDS_RESCUED}).`
      );
    }
  }
  const c = p.deck.pop() ?? null;
  if (!c) return null;
  p.cardsRescued = (p.cardsRescued || 0) + 1;
  p.hand.push(c);
  return c;
}

export function drawOpeningCard(state: GameState, p: PlayerState, rng: Rng = Math.random): CardDef | null {
  if ((p.cardsRescued || 0) >= MAX_CARDS_RESCUED) return applyFatigue(state, p);
  if (p.deck.length === 0) p.deck = reshuffleDeck(p, rng);
  const cheapIdx: number[] = [];
  for (let i = 0; i < p.deck.length; i++) {
    if (p.deck[i].cost <= 3) cheapIdx.push(i);
  }
  const pickIdx =
    cheapIdx.length > 0
      ? cheapIdx[Math.floor(rng() * cheapIdx.length)]
      : Math.floor(rng() * p.deck.length);
  const c = p.deck.splice(pickIdx, 1)[0] ?? null;
  if (!c) return null;
  p.cardsRescued = (p.cardsRescued || 0) + 1;
  p.hand.push(c);
  return c;
}

export function drawOpeningHand(
  state: GameState,
  p: PlayerState,
  count: number,
  rng: Rng = Math.random
): void {
  for (let n = 0; n < count; n++) {
    drawOpeningCard(state, p, rng);
  }
  shuffleInPlace(p.deck, rng);
}

export function elixirGainForTurn(turnIndex: number): number {
  return Math.min(Math.max(turnIndex, 1), 9);
}

export function turnBaseElixir(p: PlayerState | null | undefined, turnIndex: number): number {
  let base = elixirGainForTurn(turnIndex);
  if (p && p.isSecond && turnIndex <= 1) base += 1;
  return base;
}

export function grantTurnElixir(state: GameState, p: PlayerState, opening: boolean): void {
  if (!opening && p.skipNextElixirGrant) {
    p.skipNextElixirGrant = false;
    if (p.pendingZero) {
      p.elixir = 0;
      p.pendingZero = false;
      p.pendingDrain = 0;
      p.pendingHalve = false;
      p.pendingBonusElixir = 0;
      p.pendingWeaveCut = 0;
      emitLog(state, `Um Silêncio Arcano zerou o elixir de ${sideName(state, p)}!`);
    } else {
      if (p.pendingBonusElixir > 0) {
        const bonusSkip = p.pendingBonusElixir;
        p.pendingBonusElixir = 0;
        p.elixir += bonusSkip;
        emitLog(
          state,
          `Último suspiro do Mártir Arcano: ${sideName(state, p)} recupera +${bonusSkip} de elixir neste turno.`
        );
      }
      if (p.pendingDrain > 0) {
        const lostSkip = Math.min(p.pendingDrain, p.elixir);
        p.elixir -= lostSkip;
        p.pendingDrain = 0;
        if (lostSkip > 0) {
          emitLog(state, `Dreno do turno anterior tirou ${lostSkip} de elixir de ${sideName(state, p)}.`);
        }
      }
      if (p.pendingHalve) {
        p.pendingHalve = false;
        const keepSkip = Math.floor(p.elixir / 2);
        const halveSkip = p.elixir - keepSkip;
        p.elixir = keepSkip;
        if (halveSkip > 0) {
          emitLog(
            state,
            `O Tecelão de Elixir fez ${sideName(state, p)} ficar com apenas metade do elixir dele: −${halveSkip} (ficou com ${p.elixir}).`
          );
        }
      }
    }
    return;
  }

  p.turnsTaken += 1;
  const gain = turnBaseElixir(p, p.turnsTaken);
  const elfBonus = p.race === "elf" && isDaytime(state.hour) ? 1 : 0;
  const martyrBonus = opening ? 0 : p.pendingBonusElixir || 0;
  if (!opening) p.pendingBonusElixir = 0;
  const leftoverLost = opening ? 0 : p.elixir;
  p.elixir = gain + elfBonus + martyrBonus;

  let note = "";
  if (martyrBonus > 0) {
    note += ` — incluindo +${martyrBonus} de elixir recuperado`;
  }
  if (p.pendingZero) {
    p.elixir = 0;
    p.pendingZero = false;
    p.pendingDrain = 0;
    p.pendingHalve = false;
    p.pendingWeaveCut = 0;
    note = ` — mas um Silêncio Arcano zerou o elixir de ${sideName(state, p)}!`;
  } else {
    if (p.pendingDrain > 0) {
      const lost = Math.min(p.pendingDrain, p.elixir);
      p.elixir -= lost;
      p.pendingDrain = 0;
      if (lost > 0) note += ` — dreno do turno anterior tirou ${lost} de elixir de ${sideName(state, p)}.`;
    }
    if (p.pendingHalve) {
      p.pendingHalve = false;
      const keepH = Math.floor(p.elixir / 2);
      const halveLost = p.elixir - keepH;
      p.elixir = keepH;
      if (halveLost > 0) {
        note += ` — o Tecelão de Elixir reduziu o elixir em −${halveLost} (ficou com ${p.elixir}).`;
      }
    }
  }

  if (opening) {
    emitLog(state, `${capitalize(sideName(state, p))} começa com ${p.elixir} de elixir.${note}`);
  } else {
    emitLog(
      state,
      `${capitalize(sideName(state, p))} recebeu ${gain + elfBonus + martyrBonus} de elixir (turno ${p.turnsTaken}${
        leftoverLost > 0 ? ` — ${leftoverLost} não gasto perdido` : ""
      }).${note}`
    );
  }
}
