import type { CardDef } from "@factions/types";
import { heroOf, useHeroPower } from "./abilities";
import { canAfford, performAttack, playCard, startAttackPhase } from "./combat";
import type { AiActionRecord } from "./ai";
import type { AttackTarget, EngineOptions, GameState, PlayerState } from "./types";

type Move =
  | { kind: "play"; index: number; target?: number }
  | { kind: "power"; target?: number }
  | { kind: "attack"; uid: number; target: AttackTarget };

type Line = { state: GameState; moves: Move[]; score: number };
const hypothetical = { autoPickTargets: true, rng: () => 0.5 };

// Preserve counts, never identities or the real random stream. Unknown draws
// have hand value but cannot be played until the real action reveals them.
function observation(state: GameState): GameState {
  function masked(p: PlayerState) {
    const unknown: CardDef = { id: "?", name: "?", race: p.race, cost: 9999,
      kind: "spell", text: "", artPath: null };
    return { ...p, deckList: [], deck: Array(Math.max(32, p.deck.length)).fill(unknown),
      hand: p === state.ai ? p.hand : Array(p.hand.length).fill(unknown) };
  }
  return structuredClone({ ...state, player: masked(state.player), ai: masked(state.ai), events: [] });
}

// Definitions are immutable during a turn. Copy the zones and mutable board
// state for each branch, without cloning every definition in both decks.
function copyPosition(s: GameState): GameState {
  const player = (p: PlayerState): PlayerState => ({
    ...p, deck: p.deck.slice(), hand: p.hand.slice(), graveyard: p.graveyard.slice(),
    board: structuredClone(p.board), bcEvents: structuredClone(p.bcEvents),
    structure: p.structure && { ...p.structure },
  });
  return { ...s, ai: player(s.ai), player: player(s.player), aiTurnLosses: [], events: [] };
}

function value(p: PlayerState) {
  return p.hp + Math.min(10, p.hp) * 0.25 + p.shield + p.hand.length * 2.4 +
    (p.structure ? 5 : 0) + p.pendingBonusElixir - p.pendingDrain -
    (p.pendingZero ? 9 : p.pendingHalve ? 4 : 0) - (p.bcBlockNext ? 2 : 0) -
    (p.attackBlockNext ? 5 : 0) +
    p.board.reduce((v, m) => v + 2 + 1.55 * m.atk + 0.68 * m.hp + 0.48 * m.def +
      (m.shieldNext ? 4 : 0) + (m.taunt ? 1 : 0) + (m.canAttack ? m.atk * 0.65 : 0), 0);
}

function score(s: GameState) {
  if (s.ai.hp <= 0) return -100000;
  if (s.player.hp <= 0) return 100000;
  const threat = s.player.board.reduce((v, m) => v + m.atk, 0);
  const exposed = !s.ai.board.length && !s.player.attackBlockNext;
  // A fresh draw has option value before choosing which cards to spend on.
  const options = s.ai.hand.filter(c => c.id === "?").length * 0.25;
  return options + value(s.ai) - value(s.player) -
    (exposed && threat >= s.ai.hp + s.ai.shield ? 1000 : 0);
}

const enemy = new Set(["confessorExecute", "chronicleBlast", "snipe4", "charm", "elderEliminate",
  "eliteArcher", "warSmith", "leafDancer", "dawnHunter", "nightReaper", "fullMoonHuntress",
  "artilleryShot", "piercingSingle", "thornWeb", "vampBite", "wildBite", "bloodMoon", "draculaDrain"]);
const ally = new Set(["guardianAlpha", "bloodPact", "sacrifice", "lunaAmbush"]);

function* options(s: GameState): Generator<Move> {
  const a = s.ai;
  if (s.turnPhase === "attacks") {
    for (const m of a.board) if (m.canAttack) {
      if (!s.player.board.length || a.bypassMinionsTurn === s.turnStamp)
        yield { kind: "attack", uid: m.uid, target: { type: "hero" } };
      for (const t of s.player.board)
        yield { kind: "attack", uid: m.uid, target: { type: "minion", minionUid: t.uid } };
    }
    return;
  }
  const targets = (effect: string) => {
    const board = enemy.has(effect) ? s.player.board : ally.has(effect) ? a.board : [];
    return [undefined, ...board.map(m => m.uid)];
  };
  const seen = new Set<string>();
  const hand = [...a.hand.entries()].sort(([,x], [,y]) => Number(y.spell === "swapGain") - Number(x.spell === "swapGain"));
  for (const [index, c] of hand) {
    if (seen.has(c.id) || !canAfford(a, c, s) || c.id === "?") continue;
    seen.add(c.id);
    for (const target of targets(c.bc || c.spell || "")) yield { kind: "play", index, target };
  }
  if (!a.heroPowerUsed && a.elixir >= heroOf(a).powerCost)
    for (const target of targets(heroOf(a).power)) yield { kind: "power", target };
}

function apply(s: GameState, move: Move, opts: EngineOptions) {
  if (move.kind === "play") return playCard(s, "ai", move.index, move.target, opts);
  if (move.kind === "power") return useHeroPower(s, s.ai, move.target, opts);
  return performAttack(s, "ai", move.uid, move.target);
}

// Beam search keeps alternatives at each depth so a setup move can pay off
// later. Attacks are compulsory, so only completed attack lines compete.
function search(beam: Line[], attacks: boolean): Line[] {
  const finished: Line[] = [];
  for (let depth = 0; depth <= 8 && beam.length; depth++) {
    const next: Line[] = [];
    const seen = new Set<string>();
    for (const line of beam) {
      let legal = false;
      if (!line.state.over && depth < 8) for (const move of options(line.state)) {
        const s = copyPosition(line.state);
        if (!apply(s, move, hypothetical)) continue;
        legal = true;
        s.events = [];
        const key = JSON.stringify([s.ai.board, s.player.board, s.ai.hand.map(c => c.id), s.ai.elixir, s.ai.heroPowerUsed, s.hour, score(s), s.ai.structure]);
        if (seen.has(key)) continue;
        seen.add(key);
        const child = { state: s, moves: [...line.moves, move], score: score(s) };
        if (child.score === 100000) return [child];
        next.push(child);
      }
      if (!attacks || !legal) finished.push(line);
    }
    beam = next.sort((a,b) => b.score - a.score).slice(0, 10);
  }
  return finished.sort((a,b) => b.score - a.score).slice(0, 12);
}

export function planHardTurn(state: GameState): Move[] {
  const s = observation(state);
  const root = [{ state: s, moves: [], score: score(s) }];
  // Free resource draws are safe before committing elixir. Replan after
  // the real draw. Never force this on fatigue or in the attack phase.
  if (s.turnPhase === "main" && s.ai.cardsRescued < 30) {
    const index = s.ai.hand.findIndex(c => c.cost === 0 &&
      (c.spell === "swapGain" || c.spell === "quickRepair"));
    if (index >= 0) return [{ kind: "play", index }];
  }
  const candidates = s.turnPhase === "attacks" ? root : search(root, false);
  for (const line of candidates) {
    if (line.state.turnPhase !== "attacks") startAttackPhase(line.state, "ai", hypothetical);
    line.score = score(line.state);
  }
  return search(candidates, true)[0]?.moves ?? [];
}

export function hardActions(s: GameState, opts: EngineOptions, actions: AiActionRecord[]) {
  let plan = planHardTurn(s);
  for (let step = 0; !s.over && step < 48; step++) {
    const move = plan.shift();
    if (!move || move.kind === "attack") {
      if (s.turnPhase !== "attacks") {
        startAttackPhase(s, "ai", opts);
        actions.push({ kind: "startAttacks", detail: "ai" });
        plan = planHardTurn(s);
        continue;
      }
      if (!move) break;
    }
    const detail = move.kind === "play" ? s.ai.hand[move.index].id :
      move.kind === "power" ? heroOf(s.ai).power : String(move.uid);
    const drawn = s.ai.cardsRescued;
    if (!apply(s, move, opts)) break;
    actions.push({ kind: move.kind, detail });
    if (!s.over && (drawn !== s.ai.cardsRescued || move.kind === "power" || detail === "vs11"))
      plan = planHardTurn(s);
  }
}
