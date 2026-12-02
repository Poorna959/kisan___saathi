export type LanguageCode = 'en' | 'kn' | 'hi';

export type NavTab = 'dashboard' | 'mandi' | 'crop-health' | 'advisories' | 'kisan-kendra';

export type FarmCategory = 'Smallholder' | 'Marginal' | 'Medium' | 'Large';

export type PlotHealthStatus = 'Good Health' | 'Watch Closely' | 'Action Needed';

export type AdvisoryCategory = 'weather' | 'pest' | 'market' | 'irrigation' | 'scheme';
export type AdvisoryPriority = 'urgent' | 'high' | 'normal';
export type AdvisoryStatus = 'active' | 'completed' | 'archived';
export type AdvisorySource = 'gemini-ai' | 'weather-live' | 'farmer-note';

export interface FarmerProfile {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  district: string;
  state: string;
  village?: string;
  language: LanguageCode;
  farmCategory: FarmCategory;
  pmKisanId?: string;
  lastSyncedDevice?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FarmPlot {
  id: string;
  ownerId: string;
  name: string;
  crop: string;
  variety: string;
  acres: number;
  stage: string;
  healthStatus: PlotHealthStatus;
  ndvi: number;
  soilMoisture: number;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FarmAdvisory {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  category: AdvisoryCategory;
  priority: AdvisoryPriority;
  crop?: string;
  status: AdvisoryStatus;
  source: AdvisorySource;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AiConversationEntry {
  id: string;
  ownerId: string;
  question: string;
  answerSummary: string;
  actionSteps: string[];
  cautionNote?: string;
  language: LanguageCode;
  district: string;
  createdAt?: unknown;
}

export interface HourlyRadarPoint {
  time: string;
  tempC: number;
  rainProb: number;
  rainMm: number;
  windKmh: number;
}

export interface ForecastDay {
  label: string;
  date: string;
  tempMax: number;
  tempMin: number;
  condition: string;
  rainProb: number;
  rainMm: number;
}

export interface WeatherData {
  district: string;
  state: string;
  lat: number;
  lon: number;
  temperatureC: number;
  condition: string;
  weatherCode: number;
  rainChance: number;
  expectedRainMm: number;
  humidity: number;
  windSpeedKmh: number;
  sprayingSuitability: 'Favorable' | 'Caution' | 'Unfavorable';
  irrigationAdvice: 'Recommended' | 'Hold Off' | 'Monitor';
  weatherAlertHeadline: string;
  weatherAlertDetails: string;
  forecast: ForecastDay[];
  hourlyRadar: HourlyRadarPoint[];
  fetchedAt: string;
  source: 'open-meteo-live';
}

export interface MandiRate {
  id: string;
  commodity: string;
  variety: string;
  market: string;
  district: string;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
  changeDelta: number;
  demandStatus: 'High demand' | 'Stable' | 'Moderate arrival' | 'Rising';
  arrivalTonnes: number;
  history7d: number[];
  updatedLabel: string;
}

export interface MandiResponse {
  district: string;
  primaryMarket: string;
  fetchedAt: string;
  rates: MandiRate[];
}

export interface RealtimeSuggestionResult {
  detectedIntent: string;
  detectedCrop: string;
  instantInsight: string;
  suggestions: string[];
  urgency: 'high' | 'medium' | 'low';
}

export interface AiAskResult {
  answerSummary: string;
  actionSteps: string[];
  cautionNote: string;
  suggestedFollowUps: string[];
  recommendedAdvisory?: {
    title: string;
    description: string;
    category: AdvisoryCategory;
    priority: AdvisoryPriority;
    crop: string;
  };
}

export interface MarketForecastResult {
  recommendation: 'Hold for 5-7 Days' | 'Sell Now' | 'Staggered Selling';
  confidenceSummary: string;
  keyFactors: string[];
  storageTip: string;
}
