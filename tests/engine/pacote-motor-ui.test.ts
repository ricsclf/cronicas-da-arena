import { readFileSync } from "node:fs";
import { createStartedGame as createGame, confirmBattleOpening } from "./opening-helper";
import { describe, expect, it, vi } from "vitest";
import { CARDS_BY_ID } from "@factions/index";
import { checkGameOver, createMinionFromCard, drawCard, endTurn, hasReadyAttacker, maybeWarnMidnightApproaching, midnightNextTurnWarning, performAttack, playCard, resolveAttackPhase, runAiTurn, startAttackPhase, startTurn, useHeroPower, type GameState } from "@engine/index";
import { createAudioService, type StorageLike } from "../../src/services/audio";
import { createBattleController } from "../../src/services/battle";
import { createProgressionService } from "../../src/services/progression";
import {
  applyMatchIntent,
  createAuthoritativeMatch,
  createDefaultServerEconomy,
  joinAuthoritativeMatch,
  redeemVeteranPackOnEconomy,
} from "../../src/server/authoritativeEngine";
import { defaultDeckIds } from "../../src/engine/deck";

class MemoryStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function makeBattle() {
  const storage = new MemoryStorage();
  const audio = createAudioService({
    storage,
    createAudioElement: () => null,
    createAudioContext: () => null,
    bindGlobalEvents: false,
  });
  const progression = createProgressionService({ storage });
  return { battle: createBattleController({ audio, progression }), audio };
}

function game(over: Parameters<typeof createGame>[0] = { playerRace: "elf", aiRace: "human" }) {
  return createGame({ difficulty: "medio", rng: () => 0, ...over });
}

function put(
  st: GameState,
  side: "player" | "ai",
  id: string,
  over: Record<string, unknown> = {},
) {
  const m = createMinionFromCard(st, CARDS_BY_ID[id]);
  Object.assign(m, over);
  st[side].board.push(m);
  return m;
}

const src = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");

describe("Pacote motor/UI — itens 1, 3, 4 (fase de ataque e passe automático)", () => {
  it("1. sem capangas disponíveis, passar exige confirmação — estrutura resolve antes", () => {
    const { battle, audio } = makeBattle();
    battle.startMatch(
      { mode: "ai", faction: "dwarf", heroId: "thorgar", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0 },
    );
    confirmBattleOpening(battle);
    const st = battle.getSnapshot().state!;
    st.player.elixir = 10;
    expect(battle.triggerHeroPower()).toBe(true); // Torre Rúnica
    const defender = put(st, "ai", "h1", { atk: 0, def: 0, hp: 20, maxHp: 20 });
    const hour = st.hour;

    // Um clique ativa a estrutura e o segundo passa o turno.
    expect(battle.passTurn()).toBe(true);
    expect(battle.getSnapshot().turnPhase).toBe("attacks");
    expect(battle.passTurn()).toBe(true);
    expect(defender.hp).toBeLessThanOrEqual(18);
    expect(st.player.structure?.durability).toBe(2);
    const snap = battle.getSnapshot();
    expect(snap.phase).toBe("player");
    expect(snap.turnPhase).toBe("main");
    expect(snap.state!.hour).not.toBe(hour);

    battle.resetMatch();
    audio.destroy();
  });

  it("1. com capanga pronto, encerrar abre a fase de ataque e não passa o turno", () => {
    const { battle, audio } = makeBattle();
    battle.startMatch(
      { mode: "ai", faction: "elf", heroId: "sylvaris", difficulty: "facil" },
      { aiDelayMs: 0, rng: () => 0 },
    );
    confirmBattleOpening(battle);
    const st = battle.getSnapshot().state!;
    put(st, "player", "e1", { atk: 0, hp: 10, maxHp: 10, canAttack: true }); // ATK 0 também conta
    expect(hasReadyAttacker(st, "player")).toBe(true);
    expect(battle.passTurn()).toBe(true);
    expect(battle.getSnapshot().turnPhase).toBe("attacks");
    expect(battle.getSnapshot().phase).toBe("player");
    battle.resetMatch();
    audio.destroy();
  });

  it("1. servidor autoritativo: encerrar sem prontos exige confirmar a passagem", () => {
    const eco = redeemVeteranPackOnEconomy(createDefaultServerEconomy()).next;
    let match = createAuthoritativeMatch({
      hostUid: "host-a",
      race: "elf",
      heroId: "sylvaris",
      deckIds: defaultDeckIds("elf"),
      economy: eco,
    });
    match = joinAuthoritativeMatch(match, {
      guestUid: "guest-b",
      race: "human",
      heroId: "aldric",
      deckIds: defaultDeckIds("human"),
      economy: eco,
    });
    // Estrutura do host + defensor do convidado: estrutura resolve antes de passar.
    match.state!.player.structure = {
      kind: "tower", name: "Torre Rúnica", durability: 3, maxDurability: 3,
      bonusDmg: 0, doubleNext: false, freeActivations: 0,
    };
    const defender = put(match.state!, "ai", "h1", { atk: 0, def: 0, hp: 20, maxHp: 20 });
    match = applyMatchIntent(match, "host-a", { type: "chooseHero", heroId: "sylvaris" });
    match = applyMatchIntent(match, "guest-b", { type: "chooseHero", heroId: "aldric" });
    match = applyMatchIntent(match, "host-a", { type: "mulligan", replaceIndices: [] });
    match = applyMatchIntent(match, "guest-b", { type: "mulligan", replaceIndices: [] });

    match = applyMatchIntent(match, "host-a", { type: "startAttackPhase" });
    expect(match.activeRole).toBe("host");
    expect(match.state?.turnPhase).toBe("attacks");
    match = applyMatchIntent(match, "host-a", { type: "passTurn" });
    expect(match.state?.ai.board.find((m) => m.uid === defender.uid)?.hp).toBe(18); // Torre Rúnica resolveu
    expect(match.activeRole).toBe("guest"); // e o turno já passou
    expect(match.state?.turnPhase).toBe("main");
    expect(match.state?.ai.hand).toHaveLength(6); // convidado comprou
  });

  it("3. passar o turno obriga TODOS os prontos a atacar, inclusive ATK 0", () => {
    const st = game();
    const a = put(st, "player", "e1", { atk: 3, def: 0, hp: 10, maxHp: 10, canAttack: true });
    const zero = put(st, "player", "e2", { atk: 0, def: 0, hp: 10, maxHp: 10, canAttack: true });
    const c = put(st, "player", "e1", { atk: 2, def: 0, hp: 10, maxHp: 10, canAttack: true });
    const aiHp = st.ai.hp;
    startAttackPhase(st, "player");
    st.events.length = 0;
    expect(resolveAttackPhase(st, "player", { rng: () => 0 })).toBe(3);
    expect([a.canAttack, zero.canAttack, c.canAttack]).toEqual([false, false, false]);
    expect(st.ai.hp).toBe(aiHp - 5);
    const attacks = st.events.filter((e) => e.type === "attack" && !e.counter);
    expect(attacks).toHaveLength(3);
    expect(attacks.some((e) => e.type === "attack" && e.attackerUid === zero.uid)).toBe(true);
  });

  it("3. pronto sob Escudo do Luar não trava a fila dos demais", () => {
    const st = game();
    const blocked = put(st, "player", "e1", { atk: 5, hp: 10, maxHp: 10, canAttack: true });
    const free = put(st, "player", "e2", { atk: 2, def: 0, hp: 10, maxHp: 10, canAttack: true, spellImmune: true });
    st.player.attackBlockedTurn = st.turnStamp;
    expect(hasReadyAttacker(st, "player")).toBe(true); // imune segue disponível
    startAttackPhase(st, "player");
    expect(resolveAttackPhase(st, "player", { rng: () => 0 })).toBe(1);
    expect(free.canAttack).toBe(false);
    expect(blocked.canAttack).toBe(true); // indisponível, não atacou
  });

  it("3. IA no difícil não segura ataque de capanga pronto", () => {
    const st = game({ playerRace: "human", aiRace: "elf", difficulty: "dificil" });
    const defender = put(st, "player", "h1", { atk: 9, def: 0, hp: 20, maxHp: 20, taunt: true });
    put(st, "ai", "e1", { atk: 1, def: 0, hp: 1, maxHp: 1, canAttack: true });
    st.ai.hand = [];
    st.ai.elixir = 0;
    st.ai.heroPowerUsed = true;
    runAiTurn(st, { rng: () => 0 });
    expect(defender.hp).toBe(19); // atacou mesmo morrendo no revide
  });

  it("4. rótulos: 'fase de ataque' e botão 'Passar turno' na fase", () => {
    const screen = src("src/screens/BattleScreen.tsx");
    expect(screen).toContain('"Passar turno"');
    expect(screen).toContain("Fase de ataque");
    expect(screen).toContain("Atacar e passar");
    expect(screen).not.toContain("Concluir ataques");
    const battle = src("src/services/battle.ts");
    expect(battle).not.toContain("Fase de ataques");
    expect(battle).toContain("Atacar e passar resolve os restantes");
  });
});

describe("Pacote motor/UI — itens 2 e 9 (animações e contra-ataque)", () => {
  it("9. capanga morto não contra-ataca; sobrevivente revida", () => {
    const st = game();
    const att = put(st, "player", "e1", { atk: 5, def: 0, hp: 10, maxHp: 10, canAttack: true });
    const dead = put(st, "ai", "h1", { atk: 9, def: 0, hp: 2, maxHp: 2 });
    startAttackPhase(st, "player");
    st.events.length = 0;
    expect(performAttack(st, "player", att.uid, { type: "minion", minionUid: dead.uid })).toBe(true);
    expect(att.hp).toBe(10); // sem revide do morto
    expect(st.events.filter((e) => e.type === "attack")).toHaveLength(1);

    const st2 = game();
    const att2 = put(st2, "player", "e1", { atk: 2, def: 0, hp: 10, maxHp: 10, canAttack: true });
    const alive = put(st2, "ai", "h1", { atk: 3, def: 0, hp: 10, maxHp: 10 });
    startAttackPhase(st2, "player");
    st2.events.length = 0;
    performAttack(st2, "player", att2.uid, { type: "minion", minionUid: alive.uid });
    expect(alive.hp).toBe(8);
    expect(att2.hp).toBe(7); // revide de 3
    const evs = st2.events.filter((e) => e.type === "attack");
    expect(evs.map((e) => (e.type === "attack" ? e.counter : null))).toEqual([false, true]);
  });

  it("2. feitiço, grito de guerra e poder de herói emitem evento visual", () => {
    const st = game();
    st.player.elixir = 10;
    st.player.hand = [CARDS_BY_ID["es1"], CARDS_BY_ID["e3"]]; // feitiço + grito (drain1)
    st.events.length = 0;
    expect(playCard(st, "player", 0, undefined, { rng: () => 0 })).toBe(true);
    expect(st.events.some((e) => e.type === "spellCast")).toBe(true);
    const bcIdx = st.player.hand.findIndex((c) => c.id === "e3");
    expect(playCard(st, "player", bcIdx, undefined, { rng: () => 0 })).toBe(true);
    expect(st.events.some((e) => e.type === "battlecry")).toBe(true);

    const st2 = game({ playerRace: "dwarf", aiRace: "human" });
    st2.player.elixir = 10;
    st2.events.length = 0;
    expect(useHeroPower(st2, st2.player, undefined, { rng: () => 0 })).toBe(true);
    expect(st2.events.some((e) => e.type === "ability")).toBe(true);
  });

  it("2. controlador expõe animação de ataque/contra-ataque e selos visíveis", () => {
    vi.useFakeTimers();
    try {
      const { battle, audio } = makeBattle();
      battle.startMatch(
        { mode: "ai", faction: "elf", heroId: "sylvaris", difficulty: "facil" },
        { aiDelayMs: 0, rng: () => 0 },
      );
      confirmBattleOpening(battle);
      const st = battle.getSnapshot().state!;
      const att = put(st, "player", "e1", { atk: 2, def: 0, hp: 10, maxHp: 10, canAttack: true });
      const def = put(st, "ai", "h1", { atk: 3, def: 0, hp: 10, maxHp: 10 });
      expect(battle.passTurn()).toBe(true); // abre a fase de ataque
      expect(battle.selectTargetMinion("ally", att.uid)).toBe(true);
      expect(battle.selectTargetMinion("enemy", def.uid)).toBe(true);

      // Atacante avança na hora; o revide entra na sequência logo depois.
      expect(battle.getSnapshot().unitAnimations.map((a) => a.kind)).toContain("attack");
      vi.advanceTimersByTime(800);
      let snap = battle.getSnapshot();
      expect(snap.unitAnimations.map((a) => a.kind)).toContain("counter");
      expect(snap.floatingFx.some((f) => f.text.includes("atacou"))).toBe(true);

      vi.advanceTimersByTime(300);
      snap = battle.getSnapshot();
      expect(snap.floatingFx.some((f) => f.text.includes("contra-atacou"))).toBe(true);

      battle.resetMatch();
      audio.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("2/14. CSS de avanço/revide/conjuração e borda chamativa de Provocação existem", () => {
    const battleCss = src("src/styles/battle.css");
    expect(battleCss).toContain("g5c-lunge-ally");
    expect(battleCss).toContain("g5c-lunge-enemy");
    expect(battleCss).toContain("g5c-counter-ally");
    expect(battleCss).toContain("is-casting");
    const imperial = src("src/styles/imperial-arena.css");
    expect(imperial).toContain(".g5c-unit.is-taunt");
    expect(imperial).toContain("g5c-taunt-pulse");
    const screen = src("src/screens/BattleScreen.tsx");
    expect(screen).toContain("🛡 Provocação");
    expect(screen).toContain("data-taunt");
  });
});

describe("Pacote motor/UI — itens 5, 6 e 15", () => {
  it("5. escolher/cancelar ficam acima da carta no modal, fixos ao rolar", () => {
    const modal = src("src/components/CardInspectModal.tsx");
    expect(modal.indexOf('data-testid="inspect-cancel"')).toBeGreaterThan(-1);
    expect(modal.indexOf('data-testid="inspect-cancel"')).toBeLessThan(modal.indexOf("<ArcaneCard"));
    expect(modal.indexOf('data-testid="inspect-confirm-play"')).toBeLessThan(modal.indexOf("<ArcaneCard"));
    const ui = src("src/styles/ui.css");
    expect(ui).toContain(".g5c-inspect-actions");
    expect(ui).toMatch(/\.g5c-inspect-actions\s*\{[^}]*position:\s*sticky/);
  });

  it("6. orc em campo às 21h: meia-noite no próximo turno (aviso persistente + toast)", () => {
    const st = game({ playerRace: "human", aiRace: "elf", startingHour: 21 });
    expect(midnightNextTurnWarning(st)).toBe(false); // sem orc em campo
    put(st, "ai", "w1", { hp: 5, maxHp: 5 }); // orc (werewolf) do adversário
    expect(midnightNextTurnWarning(st)).toBe(true);
    st.hour = 18;
    expect(midnightNextTurnWarning(st)).toBe(false);
    st.hour = 21;

    st.events.length = 0;
    maybeWarnMidnightApproaching(st, "teste");
    expect(st.events.some((e) => e.type === "midnightWarning")).toBe(true);
    expect(st.events.some((e) => e.type === "toast" && e.text.includes("MEIA-NOITE"))).toBe(true);

    const screen = src("src/screens/BattleScreen.tsx");
    expect(screen).toContain("midnight-next-turn-warning");
    expect(screen).toContain("Meia-noite no próximo turno");
  });

  it("15. fadiga exata: 30 cartas para puxar, 31ª toma 1, 32ª toma 2, crescente", () => {
    const st = game();
    const p = st.player;
    expect(p.cardsRescued).toBe(4); // 3 iniciais + compra do 1º turno contam nas 30
    for (let i = 0; i < 26; i++) {
      expect(drawCard(st, p, true, () => 0)).not.toBeNull(); // reembaralha o baralho de 12
    }
    expect(p.cardsRescued).toBe(30);
    expect(p.hp).toBe(30);
    expect(drawCard(st, p, true, () => 0)).toBeNull();
    expect(p.hp).toBe(29); // 31ª compra: 1 de fadiga
    expect(drawCard(st, p, true, () => 0)).toBeNull();
    expect(p.hp).toBe(27); // 32ª: 2
    expect(drawCard(st, p, true, () => 0)).toBeNull();
    expect(p.hp).toBe(24); // 33ª: 3
    expect(p.fatigue).toBe(3);
    expect(st.over).toBe(false);
  });

  it("15. sem limite de turnos/tempo: só acaba quando um herói zera a vida", () => {
    const st = game();
    st.turnCount = 10000;
    for (let i = 0; i < 6; i++) {
      endTurn(st, "player");
      startTurn(st, "ai", { rng: () => 0 });
      endTurn(st, "ai");
      startTurn(st, "player", { rng: () => 0 });
      expect(st.over).toBe(false);
    }
    expect(checkGameOver(st)).toBeNull();
    st.ai.hp = 0;
    expect(checkGameOver(st)).toBe("win");
    expect(st.over).toBe(true);
  });
});
