import type { CardDef, FactionId, HeroDef } from "@factions/types";

export type EditorialVersion = "canon-v2" | "legacy-v1";

export type ArtStatus =
  | "Aprovada"
  | "Temporária (teste)"
  | "Revisar original"
  | "Arte emprestada"
  | "Cenário provisório";

export interface EncyclopediaRef {
  canonId: string;
  repoPath: string;
  status: "canonico" | "provisorio";
  people: string;
  affinity: string;
  institution: string | null;
  era: string | null;
}

export interface CardEditorialMeta {
  id: string;
  legacyName: string;
  name: string;
  role: string;
  text: string;
  detail?: string;
  artCode: string;
  artPath: string;
  artStatus: ArtStatus;
  encyclopedia: EncyclopediaRef;
}

export interface HeroEditorialMeta {
  id: string;
  race: FactionId;
  tier: "base" | "heroic";
  legacyName: string;
  name: string;
  org: string;
  passive: string;
  powerName: string;
  powerText: string;
  fullBodySrc: string;
  thumbSrc: string;
  portraitSrc: string;
  artStatus: ArtStatus;
  artNote: string;
  encyclopedia: EncyclopediaRef;
}

export interface FactionEditorialMeta {
  id: FactionId;
  legacyName: string;
  name: string;
  realm: string;
  militaryOrg: string;
  civilOrg: string;
  dissidentOrg: string;
  visualFamily: string;
  conflict: string;
  quote: string;
  accent: string;
  scenarioSrc: string;
  crownArtSrc: string;
  badgeSrc: string;
  passiveTitle: string;
  passiveText: string;
  fragName: string;
  unlockPhase: number;
  artStatus: ArtStatus;
  artNote: string;
  encyclopedia: EncyclopediaRef;
}

export interface EditorialCardDef extends CardDef {
  editorial: CardEditorialMeta;
}

export interface EditorialHeroDef extends HeroDef {
  editorial: HeroEditorialMeta;
}

export interface Migracao54Record {
  id: string;
  old: string;
  name: string;
  people: string;
  lore: string;
  affinity: string;
  institution: string | null;
  era: string | null;
  role: string;
  type: string;
  cost: number;
  stats: string;
  text: string;
  art: string;
  path: string;
  status: ArtStatus;
}

export interface Migracao54File {
  source: string;
  game: string;
  status: string;
  cards: Migracao54Record[];
}
