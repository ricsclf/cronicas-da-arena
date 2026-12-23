import type { FactionId } from "@factions/types";
import { ETERIANOS_VFX } from "./factions/eterianos";
import { FERROLUME_VFX } from "./factions/ferrolume";
import { ORCS_VFX } from "./factions/orcs";
import { SOLARIA_VFX } from "./factions/solaria";
import { VERDEMORA_VFX } from "./factions/verdemora";
import type { CardVfxSpec } from "./types";

export const CARD_VFX_BY_ID: Readonly<Record<string, CardVfxSpec>> = {
  ...SOLARIA_VFX,
  ...VERDEMORA_VFX,
  ...FERROLUME_VFX,
  ...ETERIANOS_VFX,
  ...ORCS_VFX,
};

const FACTION_FALLBACK_SPEC: Record<FactionId, CardVfxSpec> = {
  human: SOLARIA_VFX.h1,
  elf: VERDEMORA_VFX.e1,
  dwarf: FERROLUME_VFX.d4,
  vampire: ETERIANOS_VFX.v1,
  werewolf: ORCS_VFX.w1,
};

/**
 * Resolve a receita audiovisual de uma carta. Se um ID novo ainda não
 * estiver no manifesto, faz fallback seguro pela facção.
 */
export function getCardVfx(cardId: string | undefined, race: FactionId = "human"): CardVfxSpec {
  if (cardId && CARD_VFX_BY_ID[cardId]) {
    return CARD_VFX_BY_ID[cardId];
  }
  return FACTION_FALLBACK_SPEC[race] ?? SOLARIA_VFX.h1;
}

export * from "./palettes";
export * from "./types";
