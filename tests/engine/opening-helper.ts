import { applyHeroChoice, applyMulligan, createGame } from "@engine/index";
import type { CreateGameOptions, GameState } from "@engine/types";

/**
 * Testes antigos de combate pressupõem partida já jogável. Este helper
 * atravessa a abertura real (heróis → mulligan sem trocas), sem esconder
 * a regra: os testes da abertura usam `createGame` diretamente.
 */
export function createStartedGame(options: CreateGameOptions): GameState {
  const state = createGame(options);
  if (state.openingPhase === "heroSelect" && !state.tutorial) {
    if (!state.ai.heroChoiceDone) {
      applyHeroChoice(state, "ai", options.aiHeroId ?? state.ai.heroId, options.rng);
    }
    if (!state.player.heroChoiceDone) {
      applyHeroChoice(state, "player", options.playerHeroId ?? state.player.heroId, options.rng);
    }
  }
  if (state.openingPhase === "mulligan" && !state.tutorial) {
    if (!state.ai.mulliganDone) applyMulligan(state, "ai", [], options.rng);
    if (!state.player.mulliganDone) applyMulligan(state, "player", [], options.rng);
  }
  return state;
}

interface BattleOpeningController {
  getSnapshot(): { phase: string; defaultHeroId?: string | null };
  confirmHeroChoice(heroId: string): boolean;
  confirmMulligan(replaceIndices: number[]): boolean;
}

/** Confirma herói padrão + manter a mão em testes que não tratam da abertura. */
export function confirmBattleOpening(battle: BattleOpeningController): void {
  if (battle.getSnapshot().phase === "heroSelect") {
    const heroId = battle.getSnapshot().defaultHeroId;
    if (!heroId || !battle.confirmHeroChoice(heroId)) {
      throw new Error("Não foi possível confirmar o herói inicial do teste.");
    }
  }
  if (battle.getSnapshot().phase === "mulligan") {
    if (!battle.confirmMulligan([])) {
      throw new Error("Não foi possível confirmar o mulligan inicial do teste.");
    }
  }
}
