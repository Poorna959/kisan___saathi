import type {
  FarmPlot,
  FarmerProfile,
  FarmAdvisory,
  AiConversationEntry,
  LanguageCode,
} from '../types/farm';

export interface DistrictMeta {
  name: string;
  state: string;
  apmcName: string;
  neighborCluster: string;
  lat: number;
  lon: number;
}

export const KARNATAKA_DISTRICTS: DistrictMeta[] = [
  {
    name: 'Davangere',
    state: 'Karnataka',
    apmcName: 'Davangere Main APMC',
    neighborCluster: 'Harihar APMC cluster',
    lat: 14.4644,
    lon: 75.9218,
  },
  {
    name: 'Mandya',
    state: 'Karnataka',
    apmcName: 'Mandya Krishi Upaj Mandi',
    neighborCluster: 'Maddur canal belt',
    lat: 12.5218,
    lon: 76.8951,
  },
  {
    name: 'Haveri',
    state: 'Karnataka',
    apmcName: 'Byadgi & Haveri APMC',
    neighborCluster: 'Ranebennur cluster',
    lat: 14.7951,
    lon: 75.3991,
  },
  {
    name: 'Shivamogga',
    state: 'Karnataka',
    apmcName: 'Shivamogga APMC Yard',
    neighborCluster: 'Bhadravathi belt',
    lat: 13.9299,
    lon: 75.5681,
  },
  {
    name: 'Belagavi',
    state: 'Karnataka',
    apmcName: 'Belagavi Main APMC',
    neighborCluster: 'Gokak agricultural zone',
    lat: 15.8497,
    lon: 74.4977,
  },
  {
    name: 'Mysuru',
    state: 'Karnataka',
    apmcName: 'Bandipalya APMC Mysuru',
    neighborCluster: 'Nanjangud cluster',
    lat: 12.2958,
    lon: 76.6394,
  },
  {
    name: 'Raichur',
    state: 'Karnataka',
    apmcName: 'Raichur Cotton & Paddy APMC',
    neighborCluster: 'Sindhanur irrigation belt',
    lat: 16.212,
    lon: 77.3439,
  },
];

export function getDistrictMeta(districtName: string): DistrictMeta {
  return (
    KARNATAKA_DISTRICTS.find(
      (d) => d.name.toLowerCase() === districtName.trim().toLowerCase()
    ) || KARNATAKA_DISTRICTS[0]
  );
}

/**
 * Computes agricultural spraying suitability from real-time meteorological readings.
 */
export function evaluateSprayingSuitability(
  rainChance: number,
  windSpeedKmh: number,
  expectedRainMm: number
): 'Favorable' | 'Caution' | 'Unfavorable' {
  if (rainChance >= 60 || expectedRainMm >= 5 || windSpeedKmh >= 16) {
    return 'Unfavorable';
  }
  if (rainChance >= 35 || expectedRainMm >= 1.5 || windSpeedKmh >= 12) {
    return 'Caution';
  }
  return 'Favorable';
}

/**
 * Computes irrigation guidance from precipitation forecast and ambient temperature.
 */
export function evaluateIrrigationAdvice(
  rainChance: number,
  expectedRainMm: number,
  temperatureC: number
): 'Recommended' | 'Hold Off' | 'Monitor' {
  if (rainChance >= 55 || expectedRainMm >= 4) {
    return 'Hold Off';
  }
  if (temperatureC >= 31 && rainChance < 25) {
    return 'Recommended';
  }
  return 'Monitor';
}

/**
 * Maps WMO weather codes from Open-Meteo into human-readable agricultural descriptions.
 */
export function describeWmoWeatherCode(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code === 1 || code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast clouds';
  if (code === 45 || code === 48) return 'Morning mist';
  if (code >= 51 && code <= 57) return 'Light drizzle';
  if (code >= 61 && code <= 65) return 'Light to moderate rain';
  if (code >= 66 && code <= 67) return 'Heavy rain showers';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 95 && code <= 99) return 'Thunderstorm expected';
  return 'Partly cloudy';
}

/**
 * Sums total farm acreage cleanly rounded to 1 decimal place.
 */
export function calculateTotalAcres(plots: Pick<FarmPlot, 'acres'>[]): number {
  const sum = plots.reduce((acc, p) => acc + (Number.isFinite(p.acres) ? p.acres : 0), 0);
  return Math.round(sum * 10) / 10;
}

/**
 * Classifies NDVI vigor value into an agricultural health label.
 */
export function classifyNdviLabel(ndvi: number): string {
  if (ndvi >= 0.65) return 'Healthy';
  if (ndvi >= 0.45) return 'Moderate';
  return 'Stressed';
}

/**
 * Classifies soil moisture percentage into a clear field label.
 */
export function classifyMoistureLabel(moisture: number): string {
  if (moisture >= 68) return 'Saturated';
  if (moisture >= 38) return 'Optimal';
  return 'Dry';
}

/**
 * Formats Indian Rupee currency with comma grouping (e.g., ₹3,450).
 */
export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

/**
 * Formats relative sync time cleanly for the utility bar.
 */
export function formatRelativeSync(isoOrDate: string | Date | null, nowMs = Date.now()): string {
  if (!isoOrDate) return 'Just now';
  const ts = typeof isoOrDate === 'string' ? Date.parse(isoOrDate) : isoOrDate.getTime();
  if (Number.isNaN(ts)) return 'Just now';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min${diffMin === 1 ? '' : 's'} ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr} hr${diffHr === 1 ? '' : 's'} ago`;
}

/**
 * Blueprint-synchronized payload sanitization & bounds validation (mirrors firebase-blueprint.json verbatim).
 */
export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]{1,128}$/,
  displayNameMax: 80,
  emailMax: 160,
  photoUrlMax: 500,
  districtMax: 64,
  stateMax: 64,
  villageMax: 80,
  pmKisanIdMax: 40,
  deviceMax: 120,
  plotNameMax: 80,
  cropMax: 60,
  varietyMax: 60,
  stageMax: 60,
  notesMax: 400,
  advisoryTitleMax: 160,
  advisoryDescMax: 800,
  questionMax: 500,
  answerSummaryMax: 1500,
  cautionMax: 400,
  maxActionSteps: 8,
  actionStepMax: 300,
} as const;

export function sanitizeId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}_${Date.now()}`;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function validatePlotInput(input: {
  name: string;
  crop: string;
  variety: string;
  acres: number;
  stage: string;
  ndvi: number;
  soilMoisture: number;
}): { valid: boolean; error?: string } {
  if (!input.name.trim() || input.name.trim().length > BLUEPRINT_LIMITS.plotNameMax) {
    return { valid: false, error: 'Plot name is required (1–80 characters).' };
  }
  if (!input.crop.trim() || input.crop.trim().length > BLUEPRINT_LIMITS.cropMax) {
    return { valid: false, error: 'Crop name is required (1–60 characters).' };
  }
  if (!input.variety.trim() || input.variety.trim().length > BLUEPRINT_LIMITS.varietyMax) {
    return { valid: false, error: 'Variety name is required (1–60 characters).' };
  }
  if (!Number.isFinite(input.acres) || input.acres < 0.1 || input.acres > 500) {
    return { valid: false, error: 'Acreage must be between 0.1 and 500 acres.' };
  }
  if (!input.stage.trim() || input.stage.trim().length < 2 || input.stage.trim().length > BLUEPRINT_LIMITS.stageMax) {
    return { valid: false, error: 'Crop growth stage is required (2–60 characters).' };
  }
  if (!Number.isFinite(input.ndvi) || input.ndvi < 0 || input.ndvi > 1) {
    return { valid: false, error: 'NDVI vigor must be between 0.00 and 1.00.' };
  }
  if (!Number.isFinite(input.soilMoisture) || input.soilMoisture < 0 || input.soilMoisture > 100) {
    return { valid: false, error: 'Soil moisture must be between 0% and 100%.' };
  }
  return { valid: true };
}

export function sanitizeProfilePayload(profile: FarmerProfile): Omit<FarmerProfile, 'createdAt' | 'updatedAt'> {
  const payload: Omit<FarmerProfile, 'createdAt' | 'updatedAt'> = {
    uid: sanitizeId(profile.uid, 'user'),
    displayName: profile.displayName.trim().slice(0, BLUEPRINT_LIMITS.displayNameMax) || 'Farmer',
    email: profile.email.trim().slice(0, BLUEPRINT_LIMITS.emailMax),
    district: profile.district.trim().slice(0, BLUEPRINT_LIMITS.districtMax) || 'Davangere',
    state: profile.state.trim().slice(0, BLUEPRINT_LIMITS.stateMax) || 'Karnataka',
    language: (['en', 'kn', 'hi'].includes(profile.language) ? profile.language : 'en') as LanguageCode,
    farmCategory: (['Smallholder', 'Marginal', 'Medium', 'Large'].includes(profile.farmCategory)
      ? profile.farmCategory
      : 'Smallholder'),
  };
  if (profile.photoUrl && profile.photoUrl.trim()) {
    payload.photoUrl = profile.photoUrl.trim().slice(0, BLUEPRINT_LIMITS.photoUrlMax);
  }
  if (profile.village && profile.village.trim()) {
    payload.village = profile.village.trim().slice(0, BLUEPRINT_LIMITS.villageMax);
  }
  if (profile.pmKisanId && profile.pmKisanId.trim()) {
    payload.pmKisanId = profile.pmKisanId.trim().slice(0, BLUEPRINT_LIMITS.pmKisanIdMax);
  }
  if (profile.lastSyncedDevice && profile.lastSyncedDevice.trim()) {
    payload.lastSyncedDevice = profile.lastSyncedDevice.trim().slice(0, BLUEPRINT_LIMITS.deviceMax);
  }
  return payload;
}

export function sanitizeAiEntryPayload(
  entry: Omit<AiConversationEntry, 'createdAt'>
): Omit<AiConversationEntry, 'createdAt'> {
  const cleanSteps = entry.actionSteps
    .map((s) => s.trim().slice(0, BLUEPRINT_LIMITS.actionStepMax))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.maxActionSteps);

  const result: Omit<AiConversationEntry, 'createdAt'> = {
    id: sanitizeId(entry.id, 'ai'),
    ownerId: sanitizeId(entry.ownerId, 'user'),
    question: entry.question.trim().slice(0, BLUEPRINT_LIMITS.questionMax),
    answerSummary: entry.answerSummary.trim().slice(0, BLUEPRINT_LIMITS.answerSummaryMax),
    actionSteps: cleanSteps,
    language: (['en', 'kn', 'hi'].includes(entry.language) ? entry.language : 'en') as LanguageCode,
    district: entry.district.trim().slice(0, BLUEPRINT_LIMITS.districtMax) || 'Davangere',
  };
  if (entry.cautionNote && entry.cautionNote.trim()) {
    result.cautionNote = entry.cautionNote.trim().slice(0, BLUEPRINT_LIMITS.cautionMax);
  }
  return result;
}

export function sanitizeAdvisoryPayload(
  adv: Omit<FarmAdvisory, 'createdAt' | 'updatedAt'>
): Omit<FarmAdvisory, 'createdAt' | 'updatedAt'> {
  const result: Omit<FarmAdvisory, 'createdAt' | 'updatedAt'> = {
    id: sanitizeId(adv.id, 'adv'),
    ownerId: sanitizeId(adv.ownerId, 'user'),
    title: adv.title.trim().slice(0, BLUEPRINT_LIMITS.advisoryTitleMax),
    description: adv.description.trim().slice(0, BLUEPRINT_LIMITS.advisoryDescMax),
    category: adv.category,
    priority: adv.priority,
    status: adv.status,
    source: adv.source,
  };
  if (adv.crop && adv.crop.trim()) {
    result.crop = adv.crop.trim().slice(0, BLUEPRINT_LIMITS.cropMax);
  }
  return result;
}
