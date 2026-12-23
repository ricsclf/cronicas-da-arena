import type { FactionId } from "@factions/types";
import { FACTION_CREST_SRC } from "@services/profile";

export interface FactionCrestProps {
  faction: FactionId;
  size?: number;
  className?: string;
}

export function FactionCrest({ faction, size = 38, className = "" }: FactionCrestProps) {
  return (
    <span
      className={`ast-crest ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <img src={FACTION_CREST_SRC[faction]} alt="" />
    </span>
  );
}
