export type PunchType =
  | 'jab'
  | 'cross'
  | 'left_hook'
  | 'uppercut'
  | 'titan_finisher';
export type DodgeDirection = 'dodge_left' | 'dodge_right';
export type CombatInput = PunchType | DodgeDirection | 'guard';

export type BoxerEra = 'classic' | 'modern' | 'custom';
export type FightingStyle =
  | 'outboxer'
  | 'peekaboo'
  | 'swarmer'
  | 'southpaw'
  | 'counter'
  | 'philly_shell'
  | 'tactical';

export type DifficultyLevel = 'contendiente' | 'campeon' | 'titan';

export type TrunkPattern =
  | 'classic_stripe'
  | 'champion_gold'
  | 'tricolor'
  | 'urban_camo';

export type FaceFeatureStyle =
  | 'none'
  | 'tyson_tattoo'
  | 'canelo_freckles'
  | 'chavez_bandana'
  | 'ali_classic';

export interface BoxerAppearance {
  skinHex: number;
  hairHex: number;
  hairStyle: 'fade' | 'shaved' | 'short_crop' | 'parted' | 'bushy_top';
  beardStyle: 'none' | 'goatee' | 'full_short' | 'stubble' | 'mustache';
  trunksPrimary: number;
  trunksAccent: number;
  waistbandHex: number;
  glovePrimary: number;
  gloveAccent: number;
  bootHex: number;
  wrapHex?: number;
  brandName?: string;
  trunkPattern?: TrunkPattern;
  faceFeature?: FaceFeatureStyle;
  bodyTattoo?: 'none' | 'tribal' | 'trident' | 'sleeve';
  bulkScale: number; // 0.92 (welter) -> 1.14 (heavyweight)
  heightScale: number; // 0.95 -> 1.06
  southpawStance: boolean;
}

export interface BoxerStats {
  power: number; // 1 - 100
  speed: number; // 1 - 100
  defense: number; // 1 - 100
  chin: number; // 1 - 100
  stamina: number; // 1 - 100
}

export interface BoxerProfile {
  id: string;
  name: string;
  nickname: string;
  era: BoxerEra;
  eraLabel: string;
  nationality: string;
  countryCode: string;
  division: string;
  record: string;
  style: FightingStyle;
  styleLabel: string;
  signatureMove: string;
  bio: string;
  preFightQuote: string;
  portraitUrl?: string;
  accentColor: string;
  stats: BoxerStats;
  appearance: BoxerAppearance;
  aiProfile: {
    aggression: number; // 0.3 - 0.95
    guardTendency: number; // 0.2 - 0.85
    dodgeTendency: number; // 0.1 - 0.75
    comboLength: number; // 1 - 4
    attackIntervalMin: number;
    attackIntervalMax: number;
  };
}

export interface ComboDefinition {
  id: string;
  name: string;
  sequence: PunchType[];
  damageBonus: number;
  stunBonus: number;
  description: string;
}

export type CutsceneSpeakerId =
  | 'coach'
  | 'promoter'
  | 'narrator'
  | 'player'
  | 'rival'
  | 'announcer';

export type CutsceneSceneSetting =
  | 'gym'
  | 'press'
  | 'locker'
  | 'weigh_in'
  | 'ring_walkout'
  | 'arena_aftermath';

export interface CutsceneLine {
  speaker: CutsceneSpeakerId;
  speakerName: string;
  role: string;
  text: string;
  mood?: 'intense' | 'calm' | 'dramatic' | 'warning' | 'triumph';
}

export interface CutsceneChoice {
  id: string;
  label: string;
  effectLabel: string;
  powerDelta?: number;
  defenseDelta?: number;
  staminaDelta?: number;
  startRage?: number;
  reactionLine: string;
}

export interface StoryMatchBuffs {
  powerBonus: number;
  defenseBonus: number;
  staminaBonus: number;
  startRage: number;
  speedBonus?: number;
  chinBonus?: number;
}

export interface StoryChapter {
  chapter: number;
  act: 1 | 2 | 3 | 4;
  actTitle: string;
  title: string;
  venue: string;
  opponentId: string;
  rounds: number;
  difficulty: DifficultyLevel;
  narrative: string;
  beltName: string;
  setting: CutsceneSceneSetting;
  headline: string;
  preFightLines: CutsceneLine[];
  preFightChoices: CutsceneChoice[];
  victoryLines: CutsceneLine[];
  defeatLines: CutsceneLine[];
  trainingPointsReward: number;
}

export type FightOutcome =
  | 'ongoing'
  | 'player_ko'
  | 'player_decision'
  | 'opponent_ko'
  | 'opponent_decision';

export interface FightResult {
  outcome: Exclude<FightOutcome, 'ongoing'>;
  roundEnded: number;
  timeElapsedSec: number;
  landedPunches: number;
  thrownPunches: number;
  maxCombo: number;
  countersLanded: number;
  knockdownsScored: number;
  playerScore: number;
  opponentScore: number;
}

export interface FightHudState {
  playerHp: number;
  playerMaxHp: number;
  playerStamina: number;
  playerMaxStamina: number;
  playerGuardHp: number;
  titanRage: number; // 0 - 100
  opponentHp: number;
  opponentMaxHp: number;
  opponentGuardHp: number;
  opponentStun: number;
  opponentDazed: boolean;
  round: number;
  totalRounds: number;
  roundTimeRemaining: number;
  phase: 'intro' | 'fighting' | 'round_break' | 'knockdown' | 'finished';
  knockdownTarget: 'player' | 'opponent' | null;
  knockdownCount: number;
  comboCount: number;
  activeComboName: string | null;
  activeChain: PunchType[];
  nextHintPunch: PunchType | null;
  counterWindowActive: boolean;
  eventBanner: {
    text: string;
    tone: 'gold' | 'crimson' | 'cyan' | 'neutral';
    id: number;
  } | null;
  playerHitFlash: number; // timestamp
  opponentTelegraph: 'none' | 'left' | 'right' | 'center';
  isBlocking: boolean;
  outcome: FightResult | null;
}

export interface StoryCampUpgrades {
  powerLevel: number;
  speedLevel: number;
  defenseLevel: number;
  chinLevel: number;
}

export interface CareerSaveData {
  unlockedChapter: number;
  completedChapters: number[];
  belts: string[];
  wins: number;
  losses: number;
  kos: number;
  bestCombo: number;
  fastestKoSec: number | null;
  trainingPoints: number;
  campUpgrades: StoryCampUpgrades;
}

export interface OnlineFighterSnapshot {
  hp: number;
  maxHp: number;
  stamina: number;
  guardHp: number;
  stun: number;
  titanRage: number;
  isBlocking: boolean;
  dazed: boolean;
  score: number;
  knockdowns: number;
}

export interface OnlineMatchEvent {
  type:
    | 'punch_start'
    | 'punch_hit'
    | 'punch_blocked'
    | 'punch_dodged'
    | 'dodge'
    | 'knockdown'
    | 'banner';
  actorSlot: 0 | 1;
  punchType?: PunchType;
  dodgeDir?: DodgeDirection;
  damage?: number;
  isCounter?: boolean;
  comboName?: string | null;
  text?: string;
}
