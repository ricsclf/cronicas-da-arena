import { applyMulligan, createGame } from "@engine/index";
import type { CreateGameOptions, GameState } from "@engine/types";

/**
 * Testes antigos de combate pressupõem partida já jogável. Este helper
 * atravessa a abertura real mantendo as mãos (mulligan sem trocas), sem
 * esconder a regra: os testes da abertura usam `createGame` diretamente.
 */
export function createStartedGame(options: CreateGameOptions): GameState {
  const state = createGame(options);
  if (state.openingPhase === "mulligan" && !state.tutorial) {
    if (!state.ai.mulliganDone) applyMulligan(state, "ai", [], options.rng);
    if (!state.player.mulliganDone) applyMulligan(state, "player", [], options.rng);
  }
  return state;
}

interface BattleOpeningController {
  getSnapshot(): { phase: string };
  confirmMulligan(replaceIndices: number[]): boolean;
}

/** Confirma manter a mão em testes de controlador que não tratam da abertura. */
export function confirmBattleOpening(battle: BattleOpeningController): void {
  if (battle.getSnapshot().phase === "mulligan") {
    if (!battle.confirmMulligan([])) {
      throw new Error("Não foi possível confirmar o mulligan inicial do teste.");
    }
  }
}
