import type { FactionId } from "@factions/types";

/** Nome da raça no plural para a tela de vitória (Ricardo, 2026-12-19). */
export const RACE_PLURAL: Record<FactionId, string> = {
  human: "Humanos",
  elf: "Elfos",
  vampire: "Eterianos",
  werewolf: "Orcs",
  dwarf: "Anões",
};

/** "Orcs venceram!", "Elfos venceram!"… — a raça vencedora, seja você ou o adversário. */
export function victoryTitle(result: "win" | "lose" | "draw" | null, playerRace: FactionId, enemyRace: FactionId): string {
  if (result === "draw") return "Empate na Arena";
  const winner = result === "win" ? playerRace : enemyRace;
  return `${RACE_PLURAL[winner]} venceram!`;
}
