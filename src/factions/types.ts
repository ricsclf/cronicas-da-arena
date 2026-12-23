export type FactionId = "human" | "elf" | "vampire" | "werewolf" | "dwarf";

export type CardKind = "minion" | "spell";

export type DifficultyId = "facil" | "medio" | "dificil";

export interface CardDef {
  id: string;
  race: FactionId;
  kind: CardKind;
  name: string;
  cost: number;
  atk?: number;
  hp?: number;
  def?: number;
  text: string;
  detail?: string;
  rarity?: string;
  bc?: string;
  spell?: string;
  taunt?: boolean;
  haste?: boolean;
  spellImmune?: boolean;
  /** Carta especial fora do catálogo/deck (Moeda do segundo jogador). */
  special?: "coin";
  pack?: string;
  artPath: string | null;
  [extra: string]: unknown;
}

export interface HeroDef {
  id: string;
  race: FactionId;
  name: string;
  img: string;
  passive: string;
  powerName: string;
  power: string;
  powerCost: number;
  powerText: string;
}

export interface HeroesCatalog {
  heroes: Record<string, HeroDef>;
  originalHero: Record<FactionId, string>;
  secondHero: Record<FactionId, string>;
  raceHeroes: Record<FactionId, string[]>;
}

export interface DifficultyDef {
  id: DifficultyId;
  name: string;
  aiHp: number;
  desc: string;
}

export interface ArtManifestEntry {
  kind: "art" | "hero" | "misc";
  publicPath: string;
  bytes: number;
  ext: string;
  aliasOf?: string;
}
