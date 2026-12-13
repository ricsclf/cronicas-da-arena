import {
  canAfford,
  createGame,
  drainEvents,
  endTurn,
  executePendingTarget,
  heroOf,
  lunaAmbushEligible,
  performAttack,
  playCard,
  runAiTurn,
  startAttackPhase,
  targetActionEligible,
  useHeroPower,
  type GameEvent,
  type GameResult,
  type GameState,
  type Rng,
} from "@engine/index";
import type { AmbiencePeriod, AudioService } from "@services/audio";
import { audioService } from "@services/audio";
import type { ActiveMatchInfo } from "@services/navigation";
import { progressionService, type ProgressionService } from "@services/progression";
import { toastService } from "@services/toast";

export type BattlePhase = "idle" | "player" | "ai-thinking" | "over";

export interface FloatingFxItem {
  id: number;
  target: "minion" | "player-hero" | "enemy-hero" | "arena";
  uid?: number;
  text: string;
  tone: "damage" | "heal" | "buff" | "sun" | "info";
}

export interface BattleMatchStats {
  minionsPlayed: number;
  spellsPlayed: number;
  powersUsed: number;
  heroDamageDealt: number;
}

export interface BattleSnapshot {
  revision: number;
  matchInfo: ActiveMatchInfo | null;
  state: GameState | null;
  phase: BattlePhase;
  paused: boolean;
  selectedAttackerUid: number | null;
  heroPowerTargeting: boolean;
  combatLog: string[];
  floatingFx: FloatingFxItem[];
  result: GameResult | null;
  rewardsSummary: string[];
  stats: BattleMatchStats;
}

export function hourToAmbiencePeriod(hour: number): AmbiencePeriod {
  if (hour === 6) return "dawn";
  if (hour === 9 || hour === 12 || hour === 15) return "day";
  if (hour === 18) return "dusk";
  if (hour === 21) return "night";
  return "midnight";
}

export function hourToArenaImage(hour: number): string {
  const padded = String(((hour % 24) + 24) % 24).padStart(2, "0");
  return `/assets/arena/cycle-${padded}h.webp`;
}

export interface BattleControllerDeps {
  audio?: AudioService;
  progression?: ProgressionService;
  toast?: typeof toastService;
}

export function createBattleController(deps: BattleControllerDeps = {}) {
  const audio = deps.audio ?? audioService;
  const progression = deps.progression ?? progressionService;
  const toast = deps.toast ?? toastService;

  let revision = 0;
  let matchInfo: ActiveMatchInfo | null = null;
  let state: GameState | null = null;
  let phase: BattlePhase = "idle";
  let paused = false;
  let aiPendingWhilePaused = false;
  let aiDelayMs = 520;
  let rng: Rng = Math.random;

  let selectedAttackerUid: number | null = null;
  let heroPowerTargeting = false;
  let combatLog: string[] = [];
  let floatingFx: FloatingFxItem[] = [];
  let result: GameResult | null = null;
  let rewardsSummary: string[] = [];
  let recordedResult = false;
  let fxIdCounter = 1;
  let aiTimer: ReturnType<typeof setTimeout> | null = null;
  const fxTimers = new Set<ReturnType<typeof setTimeout>>();

  let stats: BattleMatchStats = {
    minionsPlayed: 0,
    spellsPlayed: 0,
    powersUsed: 0,
    heroDamageDealt: 0,
  };

  const listeners = new Set<() => void>();

  function buildSnapshot(): BattleSnapshot {
    return {
      revision,
      matchInfo,
      state,
      phase,
      paused,
      selectedAttackerUid,
      heroPowerTargeting,
      combatLog: [...combatLog],
      floatingFx: [...floatingFx],
      result,
      rewardsSummary: [...rewardsSummary],
      stats: { ...stats },
    };
  }

  let cachedSnapshot: BattleSnapshot = buildSnapshot();

  function emit() {
    revision += 1;
    cachedSnapshot = buildSnapshot();
    listeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // isolate subscriber errors
      }
    });
  }

  function clearTimers() {
    if (aiTimer) {
      clearTimeout(aiTimer);
      aiTimer = null;
    }
    fxTimers.forEach((t) => clearTimeout(t));
    fxTimers.clear();
  }

  function pushFx(item: Omit<FloatingFxItem, "id">) {
    const id = fxIdCounter++;
    floatingFx = [...floatingFx.slice(-9), { ...item, id }];
    const handle = setTimeout(() => {
      fxTimers.delete(handle);
      floatingFx = floatingFx.filter((f) => f.id !== id);
      emit();
    }, 1250);
    fxTimers.add(handle);
  }

  function appendLog(text: string) {
    combatLog = [...combatLog.slice(-59), text];
  }

  function finalizeGameOver(res: GameResult) {
    phase = "over";
    result = res;
    selectedAttackerUid = null;
    heroPowerTargeting = false;
    if (!recordedResult && matchInfo) {
      recordedResult = true;
      const rec = progression.recordMatchResult({
        mode: matchInfo.mode,
        race: matchInfo.faction,
        won: res === "win",
        difficulty: matchInfo.difficulty,
        tutorialPhase: matchInfo.tutorialPhase,
        minionsPlayed: stats.minionsPlayed,
        spellsPlayed: stats.spellsPlayed,
        powersUsed: stats.powersUsed,
        heroDamageDealt: stats.heroDamageDealt,
      });
      rewardsSummary = rec.rewardsText;
      if (rec.rewardsText.length) {
        toast.show(rec.rewardsText[0], "success");
      }
    }
    audio.playCue(res === "win" ? "victory" : "defeat");
  }

  function processEvents(events: GameEvent[]) {
    if (!state) return;
    let playedAttackCue = false;
    let playedHealCue = false;

    for (const ev of events) {
      switch (ev.type) {
        case "log":
          appendLog(ev.text);
          break;
        case "toast":
          toast.show(ev.text, "info");
          break;
        case "summon":
          audio.playCue("summon");
          pushFx({ target: "minion", uid: ev.uid, text: "Invocado!", tone: "buff" });
          break;
        case "dmgMinion":
          if (!playedAttackCue) {
            audio.playCue("attack");
            playedAttackCue = true;
          }
          pushFx({
            target: "minion",
            uid: ev.uid,
            text: ev.amount > 0 ? `-${ev.amount}` : `🛡 -${ev.blocked}`,
            tone: "damage",
          });
          break;
        case "dmgHero":
          if (!playedAttackCue) {
            audio.playCue("attack");
            playedAttackCue = true;
          }
          if (ev.side === "enemy" && ev.amount > 0) {
            stats.heroDamageDealt += ev.amount;
          }
          pushFx({
            target: ev.side === "enemy" ? "enemy-hero" : "player-hero",
            text: `-${ev.amount}`,
            tone: "damage",
          });
          break;
        case "sunHero":
          pushFx({
            target: ev.side === "enemy" ? "enemy-hero" : "player-hero",
            text: `☀ -${ev.amount}`,
            tone: "sun",
          });
          break;
        case "healHero":
          if (!playedHealCue) {
            audio.playCue("elixir");
            playedHealCue = true;
          }
          pushFx({
            target: ev.side === "enemy" ? "enemy-hero" : "player-hero",
            text: `+${ev.amount}`,
            tone: "heal",
          });
          break;
        case "buffMinion":
          pushFx({ target: "minion", uid: ev.uid, text: `+${ev.amount}`, tone: "buff" });
          break;
        case "statBuff":
          pushFx({ target: "minion", uid: ev.uid, text: ev.text, tone: "buff" });
          break;
        case "structSummon":
        case "structAct":
          audio.playCue("power");
          pushFx({ target: "arena", text: `${ev.name}: ${ev.text}`, tone: "info" });
          break;
        case "structGone":
          pushFx({ target: "arena", text: `${ev.name}: ${ev.text}`, tone: "damage" });
          break;
        case "clock":
          audio.playCue("timeShift");
          audio.setAmbience(hourToAmbiencePeriod(ev.hour), state.player.race);
          pushFx({
            target: "arena",
            text: `Dia ${ev.day} · ${String(ev.hour).padStart(2, "0")}h (${ev.source})`,
            tone: "info",
          });
          break;
        case "midnightWarning":
          toast.show("A meia-noite se aproxima! Às 00h os lobisomens ficam mais fortes.", "warn");
          break;
        case "gameOver":
          finalizeGameOver(ev.result);
          break;
        case "death":
          break;
      }
    }

    if (state.over && phase !== "over") {
      const fallbackRes: GameResult =
        state.player.hp <= 0 && state.ai.hp <= 0
          ? "draw"
          : state.ai.hp <= 0
            ? "win"
            : "lose";
      finalizeGameOver(fallbackRes);
    }
  }

  function executeAiTurnNow() {
    if (!state || state.over) return;
    if (paused && !state.pvp) {
      aiPendingWhilePaused = true;
      emit();
      return;
    }
    aiPendingWhilePaused = false;
    runAiTurn(state, { rng, autoPickTargets: true });
    const events = drainEvents(state);
    processEvents(events);
    if (!state.over) {
      phase = "player";
    }
    emit();
  }

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    getSnapshot(): BattleSnapshot {
      return cachedSnapshot;
    },

    startMatch(info: ActiveMatchInfo, opts: { rng?: Rng; aiDelayMs?: number } = {}): void {
      clearTimers();
      matchInfo = { ...info };
      rng = opts.rng ?? Math.random;
      aiDelayMs = typeof opts.aiDelayMs === "number" ? opts.aiDelayMs : 520;
      paused = false;
      aiPendingWhilePaused = false;
      selectedAttackerUid = null;
      heroPowerTargeting = false;
      combatLog = [];
      floatingFx = [];
      result = null;
      rewardsSummary = [];
      recordedResult = false;
      stats = { minionsPlayed: 0, spellsPlayed: 0, powersUsed: 0, heroDamageDealt: 0 };

      const deckIds = info.tutorialPhase ? undefined : progression.getDeckIds(info.faction);
      state = createGame({
        playerRace: info.faction,
        playerHeroId: info.heroId,
        playerDeckIds: deckIds,
        difficulty: info.difficulty,
        tutorialPhase: info.tutorialPhase,
        pvp: info.mode === "pvp",
        rng,
      });

      phase = state.over ? "over" : "player";
      audio.setContext("combat");
      audio.setAmbience(hourToAmbiencePeriod(state.hour), state.player.race);
      const initEvents = drainEvents(state);
      processEvents(initEvents);
      emit();
    },

    playHandCard(handIndex: number): boolean {
      if (!state || state.over || phase !== "player") return false;
      if (state.pendingTarget) {
        toast.show(state.pendingTarget.hint || "Escolha primeiro o alvo da habilidade pendente.", "warn");
        return false;
      }

      const card = state.player.hand[handIndex];
      if (!card) return false;
      if (!canAfford(state.player, card)) {
        toast.show(`Elixir insuficiente: ${card.name} custa ${card.cost}.`, "warn");
        return false;
      }
      if (card.bc === "infiltrate" && state.ai.board.length >= 4) {
        toast.show("Campo adversário cheio (máximo 4 capangas).", "warn");
        return false;
      }
      if (card.kind === "minion" && card.bc !== "infiltrate" && state.player.board.length >= 4) {
        toast.show("Seu campo está cheio (máximo 4 capangas).", "warn");
        return false;
      }

      selectedAttackerUid = null;
      heroPowerTargeting = false;

      const ok = playCard(state, "player", handIndex, undefined, { rng, autoPickTargets: false });
      if (!ok) return false;

      if (card.kind === "minion") stats.minionsPlayed += 1;
      else {
        stats.spellsPlayed += 1;
        audio.playCue("spell");
      }

      const events = drainEvents(state);
      processEvents(events);
      emit();
      return true;
    },

    triggerHeroPower(): boolean {
      if (!state || state.over || phase !== "player") return false;
      if (state.pendingTarget) {
        toast.show("Conclua a escolha de alvo atual primeiro.", "warn");
        return false;
      }
      if (state.player.heroPowerUsed) {
        toast.show("Você já usou seu poder de herói neste turno.", "warn");
        return false;
      }

      const hero = heroOf(state.player);
      if (state.player.elixir < hero.powerCost) {
        toast.show(`Elixir insuficiente para ${hero.powerName}.`, "warn");
        return false;
      }

      if (hero.power === "sacrifice") {
        if (!state.player.board.length) {
          toast.show("É preciso ter um aliado em campo para sacrificar.", "warn");
          return false;
        }
        selectedAttackerUid = null;
        heroPowerTargeting = !heroPowerTargeting;
        emit();
        return true;
      }

      if (hero.power === "draculaDrain") {
        if (!state.ai.board.length) {
          toast.show("Não há capangas inimigos em campo.", "warn");
          return false;
        }
        selectedAttackerUid = null;
        heroPowerTargeting = !heroPowerTargeting;
        emit();
        return true;
      }

      if (hero.power === "lunaAmbush") {
        const hasEligible = state.player.board.some((m) => lunaAmbushEligible(state!.player, m));
        if (!hasEligible) {
          toast.show("Nenhum capanga aliado elegível para Emboscada Lunar.", "warn");
          return false;
        }
        selectedAttackerUid = null;
        heroPowerTargeting = !heroPowerTargeting;
        emit();
        return true;
      }

      if (hero.power === "elfBlast" && !state.ai.board.length) {
        toast.show("Não há capangas inimigos para atingir com Rajada da Reserva.", "warn");
        return false;
      }

      const ok = useHeroPower(state, state.player, undefined, { rng, autoPickTargets: false });
      if (!ok) return false;
      stats.powersUsed += 1;
      audio.playCue(hero.power === "advanceMoon" ? "timeShift" : "power");
      const events = drainEvents(state);
      processEvents(events);
      emit();
      return true;
    },

    selectTargetMinion(side: "ally" | "enemy", uid: number): boolean {
      if (!state || state.over || phase !== "player") return false;

      if (state.pendingTarget) {
        const pt = state.pendingTarget;
        if (pt.side !== side) {
          toast.show(`Selecione um capanga ${pt.side === "ally" ? "aliado" : "inimigo"}.`, "warn");
          return false;
        }
        const owner = side === "ally" ? state.player : state.ai;
        const target = owner.board.find((m) => m.uid === uid);
        if (!target || !targetActionEligible(pt, target, owner)) {
          toast.show("Este capanga não é um alvo válido para o efeito.", "warn");
          return false;
        }
        const ok = executePendingTarget(state, uid, { rng, autoPickTargets: false });
        if (ok) {
          const events = drainEvents(state);
          processEvents(events);
          emit();
        }
        return ok;
      }

      if (heroPowerTargeting) {
        const hero = heroOf(state.player);
        const expectedSide = hero.power === "draculaDrain" ? "enemy" : "ally";
        if (side !== expectedSide) {
          toast.show(
            `Escolha um capanga ${expectedSide === "enemy" ? "inimigo" : "aliado"} para ${hero.powerName}.`,
            "warn",
          );
          return false;
        }
        const ok = useHeroPower(state, state.player, uid, { rng, autoPickTargets: false });
        if (!ok) {
          toast.show("Alvo inválido para o poder de herói.", "warn");
          return false;
        }
        heroPowerTargeting = false;
        stats.powersUsed += 1;
        audio.playCue("power");
        const events = drainEvents(state);
        processEvents(events);
        emit();
        return true;
      }

      if (selectedAttackerUid !== null && side === "enemy") {
        if (state.player.attackStartedStamp !== state.turnStamp) {
          startAttackPhase(state, "player", { rng });
        }
        const ok = performAttack(state, "player", selectedAttackerUid, {
          type: "minion",
          minionUid: uid,
        });
        selectedAttackerUid = null;
        if (ok) {
          const events = drainEvents(state);
          processEvents(events);
          emit();
        } else {
          toast.show("Este ataque não pôde ser concluído.", "warn");
          emit();
        }
        return ok;
      }

      if (side === "ally") {
        const unit = state.player.board.find((m) => m.uid === uid);
        if (!unit) return false;
        if (!unit.canAttack) {
          toast.show(`${unit.name} ainda não pode atacar neste turno.`, "info");
          return false;
        }
        selectedAttackerUid = selectedAttackerUid === uid ? null : uid;
        audio.playCue("click");
        emit();
        return true;
      }

      return false;
    },

    attackEnemyHero(): boolean {
      if (!state || state.over || phase !== "player" || selectedAttackerUid === null) return false;
      if (state.pendingTarget || heroPowerTargeting) return false;

      if (state.player.attackStartedStamp !== state.turnStamp) {
        startAttackPhase(state, "player", { rng });
      }
      const ok = performAttack(state, "player", selectedAttackerUid, { type: "hero" });
      selectedAttackerUid = null;
      if (ok) {
        const events = drainEvents(state);
        processEvents(events);
        emit();
      }
      return ok;
    },

    cancelSelection(): void {
      if (selectedAttackerUid === null && !heroPowerTargeting) return;
      selectedAttackerUid = null;
      heroPowerTargeting = false;
      audio.playCue("click");
      emit();
    },

    passTurn(): boolean {
      if (!state || state.over || phase !== "player") return false;
      if (state.pendingTarget) {
        toast.show("Escolha o alvo do efeito antes de passar o turno.", "warn");
        return false;
      }

      selectedAttackerUid = null;
      heroPowerTargeting = false;

      if (state.player.structure && state.player.attackStartedStamp !== state.turnStamp) {
        startAttackPhase(state, "player", { rng });
      }

      endTurn(state, "player");
      audio.playCue("turnPass");
      const events = drainEvents(state);
      processEvents(events);

      if (state.over) {
        emit();
        return true;
      }

      phase = "ai-thinking";
      emit();

      if (aiDelayMs <= 0) {
        executeAiTurnNow();
      } else {
        aiTimer = setTimeout(() => {
          aiTimer = null;
          executeAiTurnNow();
        }, aiDelayMs);
      }
      return true;
    },

    setPaused(nextPaused: boolean): void {
      if (paused === nextPaused) return;
      paused = nextPaused;
      if (!paused && aiPendingWhilePaused && phase === "ai-thinking" && state && !state.over) {
        executeAiTurnNow();
        return;
      }
      emit();
    },

    resetMatch(): void {
      clearTimers();
      matchInfo = null;
      state = null;
      phase = "idle";
      paused = false;
      aiPendingWhilePaused = false;
      selectedAttackerUid = null;
      heroPowerTargeting = false;
      combatLog = [];
      floatingFx = [];
      result = null;
      rewardsSummary = [];
      recordedResult = false;
      emit();
    },
  };
}

export const battleController = createBattleController();
export type BattleController = ReturnType<typeof createBattleController>;
