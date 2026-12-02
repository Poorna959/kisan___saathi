import type {
  LanguageCode,
  FarmPlot,
  FarmAdvisory,
  FarmerProfile,
} from '../types/farm';

export const DEFAULT_FARMER_AVATAR =
  '/src/assets/images/farmer_avatar_basavaraj_1795598209941.jpg';

export const DEFAULT_PROFILE: FarmerProfile = {
  uid: 'demo_farmer',
  displayName: 'Basavaraj Patil',
  email: 'basavaraj.patil@example.com',
  photoUrl: DEFAULT_FARMER_AVATAR,
  district: 'Davangere',
  state: 'Karnataka',
  village: 'Harihar Road, Davangere Taluk',
  language: 'en',
  farmCategory: 'Smallholder',
  pmKisanId: 'KA-DVG-0048291',
  lastSyncedDevice: 'Web Dashboard',
};

export const DEFAULT_PLOTS: FarmPlot[] = [
  {
    id: 'plot_paddy_1',
    ownerId: 'demo_farmer',
    name: 'Plot 1: Paddy',
    crop: 'Paddy',
    variety: 'MTU1010',
    acres: 3.0,
    stage: 'Vegetative stage',
    healthStatus: 'Good Health',
    ndvi: 0.72,
    soilMoisture: 58,
    notes: 'Transplanted 42 days ago; bund channels cleared before expected rain.',
  },
  {
    id: 'plot_ragi_2',
    ownerId: 'demo_farmer',
    name: 'Plot 2: Ragi',
    crop: 'Ragi',
    variety: 'GPU 28',
    acres: 1.5,
    stage: 'Tillering stage',
    healthStatus: 'Good Health',
    ndvi: 0.68,
    soilMoisture: 48,
    notes: 'Rainfed red loam plot; leaf blast watch active during high humidity.',
  },
];

export const DEFAULT_ADVISORIES: FarmAdvisory[] = [
  {
    id: 'adv_spray_paddy',
    ownerId: 'demo_farmer',
    title: 'Postpone pesticide spraying on Paddy due to thunderstorm warning',
    description:
      'Heavy rainfall and gusty winds are expected in your taluk window. Spraying now risks chemical wash-off and costly soil erosion on your MTU1010 plot.',
    category: 'weather',
    priority: 'urgent',
    crop: 'Paddy',
    status: 'active',
    source: 'weather-live',
  },
  {
    id: 'adv_pest_stem_borer',
    ownerId: 'demo_farmer',
    title: 'Stem borer risk elevated in neighboring APMC cluster',
    description:
      'Install 5 pheromone traps per acre along bund edges and inspect leaf sheaths for dead-heart symptoms early tomorrow morning before deciding on neem-based treatment.',
    category: 'pest',
    priority: 'high',
    crop: 'Paddy',
    status: 'active',
    source: 'gemini-ai',
  },
  {
    id: 'adv_ragi_moisture',
    ownerId: 'demo_farmer',
    title: 'Hold supplemental irrigation on Ragi GPU 28 plot',
    description:
      'Soil moisture is currently optimal at 48% and incoming showers will replenish topsoil moisture naturally over the next 48 hours.',
    category: 'irrigation',
    priority: 'normal',
    crop: 'Ragi',
    status: 'active',
    source: 'gemini-ai',
  },
];

export interface UiStrings {
  brand: string;
  navDashboard: string;
  navMandi: string;
  navCropHealth: string;
  navAdvisories: string;
  navKisanKendra: string;
  searchPlaceholder: string;
  topPriorityLabel: string;
  markDone: string;
  markedDone: string;
  undoDone: string;
  viewWeatherRadar: string;
  weatherAlertLabel: string;
  pestWarningLabel: string;
  details: string;
  action: string;
  farmWeatherTitle: string;
  rainChance: string;
  humidity: string;
  wind: string;
  sprayingLabel: string;
  irrigationLabel: string;
  tomorrow: string;
  dayAfter: string;
  apmcRatesTitle: string;
  allMandis: string;
  perQuintal: string;
  viewAllMandisForecast: string;
  aiTitle: string;
  aiSupports: string;
  aiPromptIntro: string;
  aiPlaceholder: string;
  askAi: string;
  popularPrompts: string;
  realtimeSuggestionsTitle: string;
  analyzingInput: string;
  plotsTitle: string;
  totalAcres: string;
  ndviLabel: string;
  soilMoistureLabel: string;
  signInGoogle: string;
  signOut: string;
  syncedCloud: string;
  previewMode: string;
  helpline: string;
  quickPrompts: string[];
}

export const TRANSLATIONS: Record<LanguageCode, UiStrings> = {
  en: {
    brand: 'Kisan Saathi',
    navDashboard: 'Dashboard',
    navMandi: 'Mandi Prices',
    navCropHealth: 'Crop Health',
    navAdvisories: 'Advisories',
    navKisanKendra: 'Kisan Kendra',
    searchPlaceholder: 'Speak or ask...',
    topPriorityLabel: 'Top Priority Recommendation',
    markDone: 'Mark Done',
    markedDone: 'Completed',
    undoDone: 'Reopen',
    viewWeatherRadar: 'View Weather Radar',
    weatherAlertLabel: 'Weather Alert:',
    pestWarningLabel: 'Pest Warning:',
    details: 'Details',
    action: 'Action',
    farmWeatherTitle: 'Farm Weather Intelligence',
    rainChance: 'Rain Chance',
    humidity: 'Humidity',
    wind: 'Wind',
    sprayingLabel: 'Spraying',
    irrigationLabel: 'Irrigation',
    tomorrow: 'Tomorrow',
    dayAfter: 'Day After',
    apmcRatesTitle: 'APMC Mandi Rates',
    allMandis: 'All Mandis',
    perQuintal: 'per quintal',
    viewAllMandisForecast: 'View All Mandis & Price Forecast',
    aiTitle: 'AI Krishi Sahayak',
    aiSupports: 'Supports Kannada, Hindi, English',
    aiPromptIntro:
      'Ask Kisan Saathi AI anything about your crops, pest remediation, or market rates:',
    aiPlaceholder: 'Listening... or type your question here',
    askAi: 'Ask AI',
    popularPrompts: 'Popular Prompts:',
    realtimeSuggestionsTitle: 'Live Gemini Suggestions',
    analyzingInput: 'Analyzing your input in real time...',
    plotsTitle: 'My Plots Health Overview',
    totalAcres: 'Total Acres',
    ndviLabel: 'Vegetation Vigour (NDVI)',
    soilMoistureLabel: 'Soil Moisture Level',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign Out',
    syncedCloud: 'Cloud Synced',
    previewMode: 'Preview Mode',
    helpline: 'Toll-free: 1800-180-1551',
    quickPrompts: [
      'Best time to sell paddy?',
      'Treatment for leaf blast in ragi',
      'PM-Kisan 17th installment status',
    ],
  },
  kn: {
    brand: 'ಕಿಸಾನ್ ಸಾಥಿ',
    navDashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    navMandi: 'ಮಂಡಿ ದರಗಳು',
    navCropHealth: 'ಬೆಳೆ ಆರೋಗ್ಯ',
    navAdvisories: 'ಸಲಹೆಗಳು',
    navKisanKendra: 'ಕಿಸಾನ್ ಕೇಂದ್ರ',
    searchPlaceholder: 'ಮಾತನಾಡಿ ಅಥವಾ ಕೇಳಿ...',
    topPriorityLabel: 'ಇಂದಿನ ಪ್ರಮುಖ ಸಲಹೆ',
    markDone: 'ಪೂರ್ಣಗೊಂಡಿದೆ',
    markedDone: 'ಮುಗಿದಿದೆ',
    undoDone: 'ಮತ್ತೆ ತೆರೆಯಿರಿ',
    viewWeatherRadar: 'ಹವಾಮಾನ ರೇಡಾರ್ ನೋಡಿ',
    weatherAlertLabel: 'ಹವಾಮಾನ ಎಚ್ಚರಿಕೆ:',
    pestWarningLabel: 'ಕೀಟ ಎಚ್ಚರಿಕೆ:',
    details: 'ವಿವರಗಳು',
    action: 'ಕ್ರಮ',
    farmWeatherTitle: 'ಕೃಷಿ ಹವಾಮಾನ ಮಾಹಿತಿ',
    rainChance: 'ಮಳೆ ಸಾಧ್ಯತೆ',
    humidity: 'ತೇವಾಂಶ',
    wind: 'ಗಾಳಿ',
    sprayingLabel: 'ಸಿಂಪರಣೆ',
    irrigationLabel: 'ನೀರಾವರಿ',
    tomorrow: 'ನಾಳೆ',
    dayAfter: 'ನಾಡಿದ್ದು',
    apmcRatesTitle: 'APMC ಮಂಡಿ ದರಗಳು',
    allMandis: 'ಎಲ್ಲಾ ಮಂಡಿಗಳು',
    perQuintal: 'ಪ್ರತಿ ಕ್ವಿಂಟಲ್',
    viewAllMandisForecast: 'ಎಲ್ಲಾ ಮಂಡಿ ದರ ಮತ್ತು ಮುನ್ಸೂಚನೆ ನೋಡಿ',
    aiTitle: 'AI ಕೃಷಿ ಸಹಾಯಕ',
    aiSupports: 'ಕನ್ನಡ, ಹಿಂದಿ, ಇಂಗ್ಲಿಷ್ ಬೆಂಬಲ',
    aiPromptIntro:
      'ನಿಮ್ಮ ಬೆಳೆಗಳು, ಕೀಟ ನಿಯಂತ್ರಣ ಅಥವಾ ಮಾರುಕಟ್ಟೆ ದರಗಳ ಬಗ್ಗೆ ಕಿಸಾನ್ ಸಾಥಿ AI ಗೆ ಕೇಳಿ:',
    aiPlaceholder: 'ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮಾತನಾಡಿ',
    askAi: 'AI ಕೇಳಿ',
    popularPrompts: 'ಜನಪ್ರಿಯ ಪ್ರಶ್ನೆಗಳು:',
    realtimeSuggestionsTitle: 'ತತ್‌ಕ್ಷಣದ ಜೆಮಿನಿ ಸಲಹೆಗಳು',
    analyzingInput: 'ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ...',
    plotsTitle: 'ನನ್ನ ಜಮೀನಿನ ಬೆಳೆ ಆರೋಗ್ಯ',
    totalAcres: 'ಒಟ್ಟು ಎಕರೆ',
    ndviLabel: 'ಸಸ್ಯ ಆರೋಗ್ಯ (NDVI)',
    soilMoistureLabel: 'ಮಣ್ಣಿನ ತೇವಾಂಶ',
    signInGoogle: 'Google ಮೂಲಕ ಲಾಗಿನ್',
    signOut: 'ಲಾಗ್ ಔಟ್',
    syncedCloud: 'ಕ್ಲೌಡ್ ಸಿಂಕ್ ಆಗಿದೆ',
    previewMode: 'ಪೂರ್ವವೀಕ್ಷಣೆ',
    helpline: 'ಉಚಿತ ಸಹಾಯವಾಣಿ: 1800-180-1551',
    quickPrompts: [
      'ಭತ್ತ ಮಾರಲು ಉತ್ತಮ ಸಮಯ ಯಾವುದು?',
      'ರಾಗಿ ಬೆಳೆಗೆ ಬೆಂಕಿ ರೋಗದ ಚಿಕಿತ್ಸೆ',
      'PM-Kisan 17ನೇ ಕಂತಿನ ಸ್ಥಿತಿ',
    ],
  },
  hi: {
    brand: 'किसान साथी',
    navDashboard: 'डैशबोर्ड',
    navMandi: 'मंडी भाव',
    navCropHealth: 'फसल स्वास्थ्य',
    navAdvisories: 'सलाह',
    navKisanKendra: 'किसान केंद्र',
    searchPlaceholder: 'बोलें या पूछें...',
    topPriorityLabel: 'आज की प्रमुख सलाह',
    markDone: 'पूर्ण करें',
    markedDone: 'पूर्ण हुआ',
    undoDone: 'फिर खोलें',
    viewWeatherRadar: 'मौसम रडार देखें',
    weatherAlertLabel: 'मौसम चेतावनी:',
    pestWarningLabel: 'कीट चेतावनी:',
    details: 'विवरण',
    action: 'कार्रवाई',
    farmWeatherTitle: 'कृषि मौसम जानकारी',
    rainChance: 'बारिश संभावना',
    humidity: 'नमी',
    wind: 'हवा',
    sprayingLabel: 'छिड़काव',
    irrigationLabel: 'सिंचाई',
    tomorrow: 'कल',
    dayAfter: 'परसों',
    apmcRatesTitle: 'APMC मंडी भाव',
    allMandis: 'सभी मंडियां',
    perQuintal: 'प्रति क्विंटल',
    viewAllMandisForecast: 'सभी मंडियां और मूल्य पूर्वानुमान देखें',
    aiTitle: 'AI कृषि सहायक',
    aiSupports: 'कन्नड़, हिंदी, अंग्रेज़ी समर्थित',
    aiPromptIntro:
      'अपनी फसल, कीट उपचार या मंडी भाव के बारे में किसान साथी AI से कुछ भी पूछें:',
    aiPlaceholder: 'अपना सवाल यहाँ लिखें या बोलें',
    askAi: 'AI से पूछें',
    popularPrompts: 'लोकप्रिय प्रश्न:',
    realtimeSuggestionsTitle: 'लाइव जेमिनी सुझाव',
    analyzingInput: 'आपके इनपुट का रीयल-टाइम विश्लेषण हो रहा है...',
    plotsTitle: 'मेरे खेतों का स्वास्थ्य विवरण',
    totalAcres: 'कुल एकड़',
    ndviLabel: 'फसल स्वास्थ्य (NDVI)',
    soilMoistureLabel: 'मिट्टी की नमी',
    signInGoogle: 'Google से साइन इन',
    signOut: 'साइन आउट',
    syncedCloud: 'क्लाउड सिंक सक्रिय',
    previewMode: 'प्रीव्यू मोड',
    helpline: 'टोल-फ्री: 1800-180-1551',
    quickPrompts: [
      'धान बेचने का सबसे अच्छा समय?',
      'रागी में लीफ ब्लास्ट का उपचार',
      'PM-Kisan 17वीं किस्त की स्थिति',
    ],
  },
};
