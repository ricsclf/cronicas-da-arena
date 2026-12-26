import { expect, it } from "vitest";
import { CARDS_BY_ID as cards } from "@factions/index";
import { cardPrice, playCard, runAiTurn } from "@engine/index";
import { planHardTurn } from "@engine/hardPlanner";
import { createStartedGame } from "./opening-helper";

function match() {
  return createStartedGame({ playerRace: "elf", aiRace: "human", difficulty: "dificil", rng: () => 0 });
}

it("desconta cada carta élfica ao alvorecer sem mexer no valor impresso", () => {
  const s = match();
  const p = s.player;
  p.hand = [cards.e1, cards.e2];
  p.elixir = 1;
  s.hour = 6;
  expect(playCard(s, "player", 0)).toBe(true);
  expect(p.elixir).toBe(1);
  s.hour = 9;
  expect(playCard(s, "player", 0)).toBe(true);
  expect(p.elixir).toBe(0);
  expect(p.board.map(m => m.cost)).toEqual([1, 2]);
  s.hour = 12;
  expect(cardPrice(s, p, cards.e2)).toBe(2);
});

it("Difícil tem a mesma vida, não vê compras ou mão rival e usa a sequência letal", () => {
  const s = match();
  expect([s.player.hp, s.ai.hp]).toEqual([30, 30]);
  s.activeSide = "ai";
  s.player.hp = 15;
  s.ai.elixir = 7;
  s.ai.hand = [cards.hs1, cards.h6];
  s.ai.deck = [cards.h7];
  const other = structuredClone(s);
  other.player.hand.fill(cards.e1);
  other.player.deck = [cards.e2];
  other.ai.deck = [cards.h1];
  expect(planHardTurn(s)).toEqual(planHardTurn(other));
  expect(s.ai.elixir).toBe(7);
  runAiTurn(s, {rng: () => 0});
  expect(s.player.hp).toBeLessThanOrEqual(0);
  expect(s.ai.elixir).toBe(0);
});
