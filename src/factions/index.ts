import humansJson from "./humans.json";
import elvesJson from "./elves.json";
import vampiresJson from "./vampires.json";
import werewolvesJson from "./werewolves.json";
import dwarvesJson from "./dwarves.json";
import heroesJson from "./heroes.json";
import keywordsJson from "./keywords.json";
import difficultiesJson from "./difficulties.json";
import artManifestJson from "./art-manifest.json";

import type {
  ArtManifestEntry,
  CardDef,
  DifficultyDef,
  DifficultyId,
  FactionId,
  HeroDef,
  HeroesCatalog,
} from "./types";

export type {
  ArtManifestEntry,
  CardDef,
  CardKind,
  DifficultyDef,
  DifficultyId,
  FactionId,
  HeroDef,
  HeroesCatalog,
} from "./types";

export const FACTION_LABELS: Record<FactionId, string> = {
  human: "Humanos",
  elf: "Elfos",
  vampire: "Vampiros",
  werewolf: "Lobisomens",
  dwarf: "Anões",
};

export const FACTION_IDS: FactionId[] = ["human", "elf", "vampire", "werewolf", "dwarf"];

export const CARDS_BY_FACTION: Record<FactionId, CardDef[]> = {
  human: humansJson as CardDef[],
  elf: elvesJson as CardDef[],
  vampire: vampiresJson as CardDef[],
  werewolf: werewolvesJson as CardDef[],
  dwarf: dwarvesJson as CardDef[],
};

export const ALL_CARDS: CardDef[] = FACTION_IDS.flatMap((id) => CARDS_BY_FACTION[id]);

export const CARDS_BY_ID: Record<string, CardDef> = Object.fromEntries(
  ALL_CARDS.map((card) => [card.id, card])
);

const catalog = heroesJson as HeroesCatalog;

export const HEROES_BY_ID: Record<string, HeroDef> = catalog.heroes;
export const ORIGINAL_HERO_BY_FACTION: Record<FactionId, string> = catalog.originalHero;
export const SECOND_HERO_BY_FACTION: Record<FactionId, string> = catalog.secondHero;
export const HERO_IDS_BY_FACTION: Record<FactionId, string[]> = catalog.raceHeroes;

export const KEYWORDS: Record<string, string> = keywordsJson as Record<string, string>;
export const DIFFICULTIES: Record<DifficultyId, DifficultyDef> = difficultiesJson as Record<
  DifficultyId,
  DifficultyDef
>;
export const ART_MANIFEST: Record<string, ArtManifestEntry> = artManifestJson as Record<
  string,
  ArtManifestEntry
>;
