export type AttackArchetype =
  | "blade-slash"
  | "solar-lance"
  | "shield-bash"
  | "lightning-arc"
  | "arrow-shot"
  | "arrow-volley"
  | "thorn-whip"
  | "elixir-arc"
  | "warhammer-slam"
  | "ballista-bolt"
  | "runic-beam"
  | "veil-rend"
  | "lunar-siphon"
  | "astral-dart"
  | "savage-cleave"
  | "seismic-wave";

export type SpecialVfxFamily =
  | "astrolabe-seal"
  | "solar-pillar"
  | "aegis-dome"
  | "steel-rain"
  | "botanical-bloom"
  | "elixir-vortex"
  | "forge-anvil"
  | "quake-fissure"
  | "veil-eclipse"
  | "soul-siphon"
  | "clock-astrolabe"
  | "war-drums"
  | "banner-rally"
  | "execution-sigil";

export type VfxPaletteId =
  | "solar-gold"
  | "solar-lapis"
  | "solar-ivory"
  | "verde-jade"
  | "verde-sap"
  | "verde-mineral"
  | "ferro-bronze"
  | "ferro-ember"
  | "ferro-stone"
  | "eter-violet"
  | "eter-silver"
  | "eter-obsidian"
  | "orc-ochre"
  | "orc-iron"
  | "orc-moon"
  | "orc-crimson";

export type AttackTrail = "none" | "sparks" | "petals" | "runes" | "ether" | "dust";

export type AttackImpact = "ring" | "cross" | "shatter" | "bloom" | "sigil" | "eclipse";

export type AttackRecoil = "lunge" | "snap" | "heavy" | "cast";

export type AttackSfxId =
  | "blade"
  | "solar-lance"
  | "shield-thud"
  | "lightning"
  | "arrow"
  | "volley"
  | "thorn"
  | "elixir-splash"
  | "hammer"
  | "ballista"
  | "veil-cut"
  | "savage-hit";

export type SpecialSfxId =
  | "astrolabe-chime"
  | "solar-heal"
  | "aegis-lock"
  | "rain-barrage"
  | "botanical-bloom"
  | "forge-clang"
  | "earth-quake"
  | "eclipse-toll"
  | "war-drum"
  | "execution-snap";

export type SpecialTargetMode =
  | "self"
  | "target"
  | "all-enemies"
  | "all-allies"
  | "enemy-hero"
  | "ally-hero"
  | "arena";

export type SpecialSigil = "astrolabe" | "crown" | "leaf" | "rune" | "eclipse" | "drum" | "none";

export interface CardAttackVfxSpec {
  archetype: AttackArchetype;
  palette: VfxPaletteId;
  intensity: 1 | 2 | 3;
  trail: AttackTrail;
  impact: AttackImpact;
  recoil: AttackRecoil;
  sfx: AttackSfxId;
}

export interface CardSpecialVfxSpec {
  family: SpecialVfxFamily;
  targetMode: SpecialTargetMode;
  palette: VfxPaletteId;
  intensity: 1 | 2 | 3;
  sigil?: SpecialSigil;
  midnightBoost?: boolean;
  sfx: SpecialSfxId;
}

export interface CardVfxSpec {
  cardId: string;
  attack: CardAttackVfxSpec;
  special: CardSpecialVfxSpec;
}
