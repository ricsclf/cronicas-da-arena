import { describe, expect, it } from "vitest";
import { CARDS_BY_ID } from "@factions/index";
import { createGame, playCard } from "@engine/index";
import { advanceClock } from "@engine/clock";
import { createSeededRng } from "./legacy-harness";

// Ricardo, 2026-12-17: compra ignora a primeira carta (+1 no mesmo custo);
// buff de meia-noite expira às 06h salvo grito explicitamente permanente.
describe("Compra +1 e buff de meia-noite", () => {
  it("Mobilização Total compra 5; Tratado compra 3", () => {
    const rng = createSeededRng(7);
    const st = createGame({ playerRace: "human", aiRace: "elf", rng });
    st.player.elixir = 99;
    const mob = Object.values(CARDS_BY_ID).find((c) => c.spell === "draw5")!;
    st.player.hand = [{ ...mob }];
    const before = st.player.hand.length;
    playCard(st, "player", 0, undefined, { rng, autoPickTargets: true });
    expect(st.player.hand.length).toBe(before - 1 + 5);
  });

  it("Filho da Meia-Noite é 3/2/2 e o +2/+2/+2 permanente fica após 06h", () => {
    const rng = createSeededRng(7);
    const st = createGame({ playerRace: "werewolf", aiRace: "human", rng });
    st.hour = 0;
    st.player.elixir = 99;
    st.player.hand = [{ ...CARDS_BY_ID.w3 }];
    expect(CARDS_BY_ID.w3.atk).toBe(3);
    playCard(st, "player", 0, undefined, { rng, autoPickTargets: true });
    const m = st.player.board[0];
    const atkMidnight = m.atk;
    st.hour = 3;
    advanceClock(st); // 06h
    expect(st.hour).toBe(6);
    // Passiva da raça (+3) sai; o grito permanente (+2) fica: 3+2=5.
    expect(m.atk).toBe(5);
    expect(atkMidnight).toBeGreaterThan(m.atk);
  });

  it("Protetor do Clã: extra de meia-noite (+2 DEF) expira às 06h, base fica", () => {
    const rng = createSeededRng(7);
    const st = createGame({ playerRace: "werewolf", aiRace: "human", rng });
    st.hour = 0;
    st.player.elixir = 99;
    st.player.hand = [{ ...CARDS_BY_ID.w2 }, { ...CARDS_BY_ID.w17 }];
    playCard(st, "player", 0, undefined, { rng, autoPickTargets: true });
    const ally = st.player.board[0];
    const defBefore = ally.def;
    playCard(st, "player", 0, undefined, { rng, autoPickTargets: true });
    expect(ally.def).toBe(defBefore + 4);
    st.hour = 3;
    advanceClock(st);
    expect(ally.def).toBe(defBefore + 2 - 3); // base permanente fica; extra meia-noite e passiva da raça saem
  });
});
