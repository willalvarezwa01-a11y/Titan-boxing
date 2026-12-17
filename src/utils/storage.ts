import { BoxerProfile, CareerSaveData } from '../types/boxing';

const STORAGE_KEY = 'clash_of_titans_boxing_save_v1';
const CUSTOM_BOXER_KEY = 'clash_of_titans_custom_boxer_v1';

export const DEFAULT_CAREER_SAVE: CareerSaveData = {
  unlockedChapter: 1,
  completedChapters: [],
  belts: [],
  wins: 0,
  losses: 0,
  kos: 0,
  bestCombo: 0,
  fastestKoSec: null,
  trainingPoints: 2,
  campUpgrades: {
    powerLevel: 0,
    speedLevel: 0,
    defenseLevel: 0,
    chinLevel: 0,
  },
};

export const DEFAULT_CUSTOM_BOXER: BoxerProfile = {
  id: 'player-custom-titan',
  name: 'Titán Guerrero',
  nickname: 'El Retador',
  era: 'custom',
  eraLabel: 'Boxeador Personalizado',
  nationality: 'México',
  countryCode: 'MEX',
  division: 'Peso Supermediano',
  record: '0-0 (0 KO)',
  style: 'counter',
  styleLabel: 'Estilo Híbrido Titán',
  signatureMove: 'Golpe Titán Supremo',
  bio: 'Tu campeón personalizado creado en el Estudio de Boxeo.',
  preFightQuote: 'Esta noche escribo mi propia leyenda sobre la lona.',
  accentColor: '#F59E0B',
  stats: {
    power: 86,
    speed: 86,
    defense: 84,
    chin: 86,
    stamina: 88,
  },
  appearance: {
    skinHex: 0xb57b56,
    hairHex: 0x161414,
    hairStyle: 'fade',
    beardStyle: 'stubble',
    trunksPrimary: 0x111827,
    trunksAccent: 0xf59e0b,
    waistbandHex: 0xf59e0b,
    glovePrimary: 0xb91c1c,
    gloveAccent: 0xf59e0b,
    bootHex: 0x111827,
    wrapHex: 0xf1f5f9,
    brandName: 'TITAN PRO',
    trunkPattern: 'champion_gold',
    faceFeature: 'none',
    bodyTattoo: 'none',
    bulkScale: 1.0,
    heightScale: 1.0,
    southpawStance: false,
  },
  aiProfile: {
    aggression: 0.72,
    guardTendency: 0.55,
    dodgeTendency: 0.52,
    comboLength: 3,
    attackIntervalMin: 0.9,
    attackIntervalMax: 1.6,
  },
};

export function loadCareerSave(): CareerSaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CAREER_SAVE, campUpgrades: { ...DEFAULT_CAREER_SAVE.campUpgrades } };
    const parsed = JSON.parse(raw) as Partial<CareerSaveData>;
    return {
      unlockedChapter: Math.max(1, Number(parsed.unlockedChapter ?? 1)),
      completedChapters: Array.isArray(parsed.completedChapters)
        ? parsed.completedChapters
        : [],
      belts: Array.isArray(parsed.belts) ? parsed.belts : [],
      wins: Number(parsed.wins ?? 0),
      losses: Number(parsed.losses ?? 0),
      kos: Number(parsed.kos ?? 0),
      bestCombo: Number(parsed.bestCombo ?? 0),
      fastestKoSec:
        typeof parsed.fastestKoSec === 'number' ? parsed.fastestKoSec : null,
      trainingPoints: Number(parsed.trainingPoints ?? 2),
      campUpgrades: {
        powerLevel: Number(parsed.campUpgrades?.powerLevel ?? 0),
        speedLevel: Number(parsed.campUpgrades?.speedLevel ?? 0),
        defenseLevel: Number(parsed.campUpgrades?.defenseLevel ?? 0),
        chinLevel: Number(parsed.campUpgrades?.chinLevel ?? 0),
      },
    };
  } catch {
    return { ...DEFAULT_CAREER_SAVE, campUpgrades: { ...DEFAULT_CAREER_SAVE.campUpgrades } };
  }
}

export function saveCareerProgress(data: CareerSaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota or storage restriction errors
  }
}

export function resetCareerProgress(): CareerSaveData {
  const fresh = { ...DEFAULT_CAREER_SAVE };
  saveCareerProgress(fresh);
  return fresh;
}

function cloneBoxerProfile(profile: BoxerProfile): BoxerProfile {
  return {
    ...profile,
    stats: { ...profile.stats },
    appearance: { ...profile.appearance },
    aiProfile: { ...profile.aiProfile },
  };
}

export function loadCustomBoxer(): BoxerProfile {
  try {
    const raw = window.localStorage.getItem(CUSTOM_BOXER_KEY);
    if (!raw) return cloneBoxerProfile(DEFAULT_CUSTOM_BOXER);
    const parsed = JSON.parse(raw) as Partial<BoxerProfile>;
    return {
      ...cloneBoxerProfile(DEFAULT_CUSTOM_BOXER),
      ...parsed,
      stats: {
        ...DEFAULT_CUSTOM_BOXER.stats,
        ...(parsed.stats ?? {}),
      },
      appearance: {
        ...DEFAULT_CUSTOM_BOXER.appearance,
        ...(parsed.appearance ?? {}),
      },
      aiProfile: {
        ...DEFAULT_CUSTOM_BOXER.aiProfile,
        ...(parsed.aiProfile ?? {}),
      },
    };
  } catch {
    return cloneBoxerProfile(DEFAULT_CUSTOM_BOXER);
  }
}

export function saveCustomBoxer(profile: BoxerProfile): void {
  try {
    window.localStorage.setItem(CUSTOM_BOXER_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}
