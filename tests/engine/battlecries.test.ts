import { describe, expect, it } from "vitest";
import { createStartedGame as createGame } from "./opening-helper";
import { ALL_CARDS, CARDS_BY_ID } from "@factions/index";
import { drainEvents, playCard } from "@engine/index";
import { createSeededRng } from "./legacy-harness";

// Regressão (Ricardo, 2026-12-15): Bruto do Clã entrou sem disparar o grito;
// "alguns capangas estão sem grito de guerra". Todo capanga com bc precisa
// disparar ao entrar: efeito, alvo pendente ou log explicando o grito.
describe("Gritos de guerra de todos os capangas", () => {
  const minionsWithBc = ALL_CARDS.filter((c) => c.kind === "minion" && c.bc);

  it("catálogo tem capangas com grito nas 5 raças", () => {
    expect(minionsWithBc.length).toBeGreaterThanOrEqual(60);
    for (const race of ["human", "elf", "vampire", "werewolf", "dwarf"]) {
      expect(minionsWithBc.some((c) => c.race === race)).toBe(true);
    }
  });

  for (const card of minionsWithBc) {
    it(`${card.id} ${card.name} (${card.bc}) dispara ao entrar`, () => {
      const rng = createSeededRng(11);
      const st = createGame({ playerRace: card.race, aiRace: "human", rng });
      // Campo povoado dos dois lados para gritos de alvo/área terem efeito.
      st.player.elixir = 99;
      st.player.hand = [{ ...CARDS_BY_ID.h2 }, { ...card }];
      st.ai.hand = [];
      playCard(st, "player", 0, undefined, { rng, autoPickTargets: true });
      st.ai.board.push({
        ...(st.player.board[0] as object),
        uid: 5001,
        name: "Alvo Inimigo",
        hp: 30,
        maxHp: 30,
        atk: 1,
        def: 0,
        taunt: false,
      } as never);
      st.player.elixir = 99;
      const bcBefore = st.player.bcThisTurn;
      const eventsBefore = st.events.length;
      const ok = playCard(st, "player", 0, undefined, { rng, autoPickTargets: true });
      expect(ok).toBe(true);
      const events = drainEvents(st);
      const logs = events.filter((e) => e.type === "log").map((e) => (e as { text: string }).text);
      const fired =
        st.player.bcThisTurn > bcBefore &&
        (logs.length > 0 || st.pendingTarget !== null || events.length > eventsBefore);
      expect(fired, `${card.name}: grito ${card.bc} não disparou (logs: ${logs.join(" | ")})`).toBe(true);
    });
  }

  it("Bruto do Clã (w6) causa 4 de dano em todos os capangas inimigos", () => {
    const rng = createSeededRng(3);
    const st = createGame({ playerRace: "werewolf", aiRace: "human", rng });
    st.player.elixir = 99;
    st.player.hand = [{ ...CARDS_BY_ID.w6 }];
    st.ai.hand = [{ ...CARDS_BY_ID.h2 }];
    st.ai.elixir = 99;
    playCard(st, "ai", 0, undefined, { rng, autoPickTargets: true });
    const enemy = st.ai.board[0];
    enemy.hp = 20;
    enemy.maxHp = 20;
    enemy.def = 0;
    expect(playCard(st, "player", 0, undefined, { rng, autoPickTargets: true })).toBe(true);
    expect(enemy.hp).toBe(16);
  });
});
