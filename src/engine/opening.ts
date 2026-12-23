import type { CardDef, FactionId } from "@factions/types";
import { capitalize, emitLog, isDaytime, playerOf, sideName } from "./clock";
import { vampireSunLoss } from "./damage";
import { drawCard, grantTurnElixir, shuffleInPlace } from "./deck";
import type { GameState, PlayerState, Rng, Side } from "./types";

/**
 * Abertura estilo Hearthstone (Ricardo, 2026-12-23).
 *
 * Decisão de implementação da Moeda: ela é uma carta especial fora do
 * catálogo e do deck, tratada pelo motor como feitiço sem alvo
 * (`kind: "spell"`, `spell: "coin"`). Assim ela aparece na mão, conta na
 * quantidade visível ao oponente, emite `spellCast` para animação e
 * revelação passo a passo no PvP, mas não entra em deck, coleção,
 * mulligan, cartas resgatadas nem fadiga.
 */
export const COIN_CARD_ID = "__coin";

export function isCoinCard(card: CardDef | null | undefined): boolean {
  return Boolean(card && (card.special === "coin" || card.id === COIN_CARD_ID || card.spell === "coin"));
}

export function createCoinCard(race: FactionId): CardDef {
  return {
    id: COIN_CARD_ID,
    race,
    kind: "spell",
    name: "Moeda",
    cost: 0,
    text: "Ganhe +1 de elixir neste turno.",
    detail: "Ganhe +1 de elixir neste turno.",
    spell: "coin",
    special: "coin",
    rarity: "comum",
    artPath: "/assets/ui/ui-elixir-flask.png",
  };
}

export function isOpeningMulligan(state: GameState): boolean {
  return state.openingPhase === "mulligan" && !state.tutorial;
}

/**
 * Heurística determinística simples da IA: procura curva jogável nos
 * primeiros turnos. Mantém cartas baratas, troca custos altos em excesso
 * e, se não houver nada jogável cedo, devolve a carta mais cara para
 * tentar encontrar uma curva melhor.
 */
export function chooseAiMulliganIndices(p: PlayerState): number[] {
  const deckCards = p.hand
    .map((card, index) => ({ card, index }))
    .filter(({ card }) => !isCoinCard(card));
  const replace = new Set<number>();

  const byCostDesc = [...deckCards].sort(
    (a, b) => b.card.cost - a.card.cost || b.index - a.index,
  );

  // Custos 6+ não ajudam a abertura; troca todos.
  for (const item of deckCards) {
    if (item.card.cost >= 6) replace.add(item.index);
  }

  // Mantém no máximo uma carta de custo 5 para o meio da partida.
  const costFive = deckCards.filter(({ card }) => card.cost === 5);
  for (const item of costFive.slice(1)) replace.add(item.index);

  const kept = () => deckCards.filter(({ index }) => !replace.has(index));

  // Sem jogada até o turno 2 (com Moeda, custo 2; sem ela, custo 1/2),
  // devolve a carta mantida mais cara para buscar curva.
  if (!kept().some(({ card }) => card.cost <= 2)) {
    const candidate = byCostDesc.find(({ index }) => !replace.has(index));
    if (candidate) replace.add(candidate.index);
  }

  // Ainda sem nada até custo 3: devolve outra carta cara.
  if (!kept().some(({ card }) => card.cost <= 3)) {
    const candidate = byCostDesc.find(({ index }) => !replace.has(index));
    if (candidate) replace.add(candidate.index);
  }

  // Mão só de feitiços caros também não monta campo cedo.
  if (
    kept().length > 0 &&
    kept().every(({ card }) => card.kind === "spell") &&
    !kept().some(({ card }) => card.cost <= 2)
  ) {
    const candidate = byCostDesc.find(({ index }) => !replace.has(index));
    if (candidate) replace.add(candidate.index);
  }

  return [...replace].sort((a, b) => a - b);
}

/**
 * Confirma o mulligan de um lado. As substitutas saem do deck restante
 * ANTES de as devolvidas voltarem e serem embaralhadas, portanto a mesma
 * cópia física não pode ser recomprada imediatamente. Substitutas não
 * aumentam `cardsRescued`: a mão inicial já contou 3/4 cartas.
 */
export function applyMulligan(
  state: GameState,
  side: Side,
  replaceIndices: number[],
  rng: Rng = Math.random,
): boolean {
  if (!isOpeningMulligan(state) || state.over) return false;
  const p = playerOf(state, side);
  if (p.mulliganDone) return false;

  const selected = [...new Set(replaceIndices)]
    .filter((index) => Number.isInteger(index) && index >= 0 && index < p.hand.length)
    .filter((index) => !isCoinCard(p.hand[index]))
    .sort((a, b) => a - b);

  // Deck válido de 12 sempre tem substitutas para 3/4 cartas. O teto
  // aqui só evita travar a abertura em snapshot/deck degenerado.
  const replaceable = selected.slice(0, p.deck.length);

  const selectedSet = new Set(replaceable);
  const returned = replaceable.map((index) => p.hand[index]);
  const keptDeckCards = p.hand.filter(
    (card, index) => !selectedSet.has(index) && !isCoinCard(card),
  );
  const coin = p.hand.find((card) => isCoinCard(card)) ?? null;

  const replacements: CardDef[] = [];
  for (let i = 0; i < replaceable.length; i++) {
    const pickIdx = Math.floor(rng() * p.deck.length);
    const replacement = p.deck.splice(pickIdx, 1)[0];
    if (!replacement) return false;
    replacements.push(replacement);
  }

  p.hand = coin
    ? [...keptDeckCards, ...replacements, coin]
    : [...keptDeckCards, ...replacements];
  p.deck.push(...returned);
  shuffleInPlace(p.deck, rng);
  p.mulliganDone = true;

  emitLog(
    state,
    replaceable.length
      ? `${capitalize(sideName(state, p))} trocou ${replaceable.length} ${replaceable.length === 1 ? "carta" : "cartas"} no mulligan.`
      : `${capitalize(sideName(state, p))} manteve a mão inicial.`,
  );

  finishOpeningIfReady(state, rng);
  return true;
}

/**
 * Quando os dois confirmam, começa o primeiro turno do P1: ele compra 1
 * carta (3 → 4) e recebe o elixir base do turno. O P2 já fica com o
 * elixir base registrado, mas só compra (4 + Moeda → 5 + Moeda) quando o
 * primeiro turno dele começar via `startTurn`.
 */
export function finishOpeningIfReady(state: GameState, rng: Rng = Math.random): boolean {
  if (!isOpeningMulligan(state)) return false;
  if (!state.player.mulliganDone || !state.ai.mulliganDone) return false;

  state.openingPhase = "playing";
  // P1 sempre começa. Na perspectiva local do guest PvP, P1 é `ai`.
  state.activeSide = state.player.isSecond ? "ai" : "player";
  state.turnPhase = "main";

  grantTurnElixir(state, state.player, true);
  grantTurnElixir(state, state.ai, true);

  for (const p of [state.player, state.ai]) {
    if (p.race === "vampire" && isDaytime(state.hour)) vampireSunLoss(state, p);
  }

  const firstPlayer = state.player.isSecond ? state.ai : state.player;
  const secondPlayer = state.player.isSecond ? state.player : state.ai;
  // O elixir/sol de abertura do P2 já foram resolvidos acima; o primeiro
  // startTurn dele só compra a carta, sem conceder elixir de novo. Na
  // perspectiva local do guest, P2 é `player`, não `ai`.
  secondPlayer.skipNextElixirGrant = true;
  secondPlayer.sunPaidOpening = true;
  drawCard(state, firstPlayer, false, rng);
  emitLog(state, "Mulligan concluído. Primeiro turno de quem começou.");
  return true;
}
