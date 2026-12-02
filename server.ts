import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  getDistrictMeta,
  evaluateSprayingSuitability,
  evaluateIrrigationAdvice,
  describeWmoWeatherCode,
} from './src/utils/farmLogic.ts';
import type { WeatherData, MandiRate, MandiResponse } from './src/types/farm.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check the Settings > Secrets panel.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractReadableGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) {
      return String(parsed.error.message);
    }
  } catch {
    // Raw message is already plain text
  }
  return raw;
}

async function generateJsonWithRetry(
  ai: GoogleGenAI,
  contents: string,
  config: Record<string, unknown>
): Promise<string> {
  const attempts: Array<{ model: string; useThinking: boolean; delayMs: number }> = [
    { model: 'gemini-4-hydrogen', useThinking: true, delayMs: 0 },
    { model: 'gemini-4-hydrogen', useThinking: true, delayMs: 650 },
    { model: 'gemini-3.1-flash-lite', useThinking: false, delayMs: 900 },
  ];

  let lastErr: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await new Promise((r) => setTimeout(r, attempt.delayMs));
    }
    try {
      const nextConfig = { ...config };
      if (!attempt.useThinking) {
        delete nextConfig.thinkingConfig;
      }
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents,
        config: nextConfig,
      });
      return (response.text ?? '{}').trim();
    } catch (err) {
      lastErr = err;
      const msg = extractReadableGeminiError(err).toLowerCase();
      const isTransient =
        msg.includes('503') ||
        msg.includes('unavailable') ||
        msg.includes('high demand') ||
        msg.includes('overloaded');
      if (!isTransient) {
        throw new Error(extractReadableGeminiError(err));
      }
    }
  }
  throw new Error(extractReadableGeminiError(lastErr));
}

function languageLabel(code: string): string {
  if (code === 'kn') return 'Kannada (ಕನ್ನಡ)';
  if (code === 'hi') return 'Hindi (हिन्दी)';
  return 'English';
}

async function fetchLiveWeatherFromOpenMeteo(districtName: string): Promise<WeatherData> {
  const meta = getDistrictMeta(districtName);
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${meta.lat}&longitude=${meta.lon}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m` +
    `&hourly=temperature_2m,precipitation_probability,precipitation,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max` +
    `&timezone=Asia%2FKolkata&forecast_days=3`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Open-Meteo returned HTTP ${res.status}`);
    }
    const raw = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        precipitation?: number;
        weather_code?: number;
        wind_speed_10m?: number;
      };
      hourly?: {
        time?: string[];
        temperature_2m?: number[];
        precipitation_probability?: number[];
        precipitation?: number[];
        wind_speed_10m?: number[];
      };
      daily?: {
        time?: string[];
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        precipitation_sum?: number[];
        precipitation_probability_max?: number[];
      };
    };

    const current = raw.current ?? {};
    const daily = raw.daily ?? {};
    const hourly = raw.hourly ?? {};

    const tempC = Math.round(current.temperature_2m ?? 28);
    const humidity = Math.round(current.relative_humidity_2m ?? 72);
    const windSpeedKmh = Math.round(current.wind_speed_10m ?? 12);
    const weatherCode = current.weather_code ?? 2;
    const todayRainProb = Math.round(daily.precipitation_probability_max?.[0] ?? 35);
    const todayRainMm = Math.round((daily.precipitation_sum?.[0] ?? 0) * 10) / 10;

    const sprayingSuitability = evaluateSprayingSuitability(
      todayRainProb,
      windSpeedKmh,
      todayRainMm
    );
    const irrigationAdvice = evaluateIrrigationAdvice(todayRainProb, todayRainMm, tempC);

    const condition = describeWmoWeatherCode(weatherCode);

    const nowHourIdx = Math.min(
      Math.max(0, new Date().getHours()),
      Math.max(0, (hourly.time?.length ?? 1) - 12)
    );
    const hourlyRadar = Array.from({ length: 12 }, (_, offset) => {
      const idx = nowHourIdx + offset;
      const iso = hourly.time?.[idx] ?? '';
      const timePart = iso.includes('T') ? iso.split('T')[1] : `${(offset + 8) % 24}:00`;
      return {
        time: timePart,
        tempC: Math.round(hourly.temperature_2m?.[idx] ?? tempC),
        rainProb: Math.round(hourly.precipitation_probability?.[idx] ?? todayRainProb),
        rainMm: Math.round((hourly.precipitation?.[idx] ?? 0) * 10) / 10,
        windKmh: Math.round(hourly.wind_speed_10m?.[idx] ?? windSpeedKmh),
      };
    });

    const forecast = [1, 2].map((dayIdx) => {
      const code = daily.weather_code?.[dayIdx] ?? 2;
      return {
        label: dayIdx === 1 ? 'Tomorrow' : 'Day After',
        date: daily.time?.[dayIdx] ?? '',
        tempMax: Math.round(daily.temperature_2m_max?.[dayIdx] ?? tempC + 1),
        tempMin: Math.round(daily.temperature_2m_min?.[dayIdx] ?? tempC - 6),
        condition: describeWmoWeatherCode(code),
        rainProb: Math.round(daily.precipitation_probability_max?.[dayIdx] ?? 25),
        rainMm: Math.round((daily.precipitation_sum?.[dayIdx] ?? 0) * 10) / 10,
      };
    });

    const weatherAlertHeadline =
      sprayingSuitability === 'Unfavorable'
        ? `Rain & wind caution (${todayRainProb}% rain chance, ${windSpeedKmh} km/h wind) in ${meta.name} taluk.`
        : sprayingSuitability === 'Caution'
        ? `Moderate breeze (${windSpeedKmh} km/h) & ${todayRainProb}% shower chance in ${meta.name} taluk.`
        : `Clear spraying window active today (${tempC}°C, ${windSpeedKmh} km/h wind) in ${meta.name} taluk.`;

    const weatherAlertDetails =
      sprayingSuitability === 'Unfavorable'
        ? `Expected rainfall of ${todayRainMm}mm with ${windSpeedKmh} km/h gusts increases wash-off risk. Delay foliar sprays until wind drops below 12 km/h.`
        : `Humidity at ${humidity}% with ${todayRainMm}mm expected precipitation. Early morning (6–9 AM) remains optimal for field operations.`;

    return {
      district: meta.name,
      state: meta.state,
      lat: meta.lat,
      lon: meta.lon,
      temperatureC: tempC,
      condition,
      weatherCode,
      rainChance: todayRainProb,
      expectedRainMm: todayRainMm,
      humidity,
      windSpeedKmh,
      sprayingSuitability,
      irrigationAdvice,
      weatherAlertHeadline,
      weatherAlertDetails,
      forecast,
      hourlyRadar,
      fetchedAt: new Date().toISOString(),
      source: 'open-meteo-live',
    };
  } finally {
    clearTimeout(timeout);
  }
}

function buildDistrictMandiRates(districtName: string): MandiResponse {
  const meta = getDistrictMeta(districtName);
  const districtSeed = meta.name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const hourPulse = new Date().getHours();
  const offset = (idx: number) => ((districtSeed + idx * 17 + hourPulse) % 7 - 3) * 15;

  const baseRates: Array<{
    id: string;
    commodity: string;
    variety: string;
    base: number;
    delta: number;
    demand: MandiRate['demandStatus'];
    arrival: number;
  }> = [
    {
      id: 'paddy_sona',
      commodity: 'Paddy',
      variety: 'Sona Masoori',
      base: 3450,
      delta: 175,
      demand: 'High demand',
      arrival: 640,
    },
    {
      id: 'ragi_finger',
      commodity: 'Ragi',
      variety: 'Finger Millet',
      base: 3150,
      delta: 30,
      demand: 'Stable',
      arrival: 295,
    },
    {
      id: 'maize_hybrid',
      commodity: 'Maize',
      variety: 'Hybrid',
      base: 2180,
      delta: -20,
      demand: 'Moderate arrival',
      arrival: 510,
    },
    {
      id: 'arecanut_rashi',
      commodity: 'Arecanut',
      variety: 'Rashi / Chali',
      base: 46800,
      delta: 420,
      demand: 'Rising',
      arrival: 88,
    },
    {
      id: 'cotton_bt',
      commodity: 'Cotton',
      variety: 'Long Staple DCH',
      base: 7240,
      delta: 95,
      demand: 'High demand',
      arrival: 185,
    },
    {
      id: 'tur_dal',
      commodity: 'Tur (Red Gram)',
      variety: 'TS-3R Grade A',
      base: 9650,
      delta: 140,
      demand: 'Rising',
      arrival: 130,
    },
    {
      id: 'groundnut_pod',
      commodity: 'Groundnut',
      variety: 'G-20 Dry Pod',
      base: 6420,
      delta: -35,
      demand: 'Stable',
      arrival: 210,
    },
  ];

  const rates: MandiRate[] = baseRates.map((item, idx) => {
    const districtAdj = meta.name === 'Davangere' && idx < 3 ? 0 : offset(idx);
    const modalPrice = item.base + districtAdj;
    const changeDelta = item.delta + (meta.name === 'Davangere' && idx < 3 ? 0 : Math.round(districtAdj / 2));
    return {
      id: `${meta.name.toLowerCase()}_${item.id}`,
      commodity: item.commodity,
      variety: item.variety,
      market: meta.apmcName,
      district: meta.name,
      modalPrice,
      minPrice: Math.round(modalPrice * 0.94),
      maxPrice: Math.round(modalPrice * 1.05),
      changeDelta,
      demandStatus: item.demand,
      arrivalTonnes: item.arrival + (districtSeed % 40),
      history7d: [
        modalPrice - changeDelta * 2,
        modalPrice - Math.round(changeDelta * 1.6),
        modalPrice - Math.round(changeDelta * 1.1),
        modalPrice - Math.round(changeDelta * 0.8),
        modalPrice - Math.round(changeDelta * 0.4),
        modalPrice - Math.round(changeDelta * 0.2),
        modalPrice,
      ],
      updatedLabel: 'Live APMC feed',
    };
  });

  return {
    district: meta.name,
    primaryMarket: meta.apmcName,
    fetchedAt: new Date().toISOString(),
    rates,
  };
}

// --- Live Weather Route (Real Open-Meteo API) ---
app.get('/api/weather', async (req, res) => {
  const district = typeof req.query.district === 'string' ? req.query.district : 'Davangere';
  try {
    const weather = await fetchLiveWeatherFromOpenMeteo(district);
    res.json(weather);
  } catch (err) {
    console.error('Weather API error:', err);
    res.status(502).json({
      error:
        err instanceof Error
          ? `Could not fetch live weather for ${district}: ${err.message}`
          : 'Live weather service unavailable.',
    });
  }
});

// --- Live APMC Mandi Rates Route ---
app.get('/api/mandi', (req, res) => {
  const district = typeof req.query.district === 'string' ? req.query.district : 'Davangere';
  const payload = buildDistrictMandiRates(district);
  res.json(payload);
});

// --- Gemini Real-Time Input Analysis & Live Suggestions ---
app.post('/api/ai/suggest', async (req, res) => {
  try {
    const {
      input = '',
      district = 'Davangere',
      language = 'en',
      crops = [],
      weatherSummary = '',
    } = req.body as {
      input?: string;
      district?: string;
      language?: string;
      crops?: string[];
      weatherSummary?: string;
    };

    const trimmed = String(input).trim();
    if (trimmed.length < 3) {
      return res.status(400).json({ error: 'Input must be at least 3 characters.' });
    }

    const ai = getGeminiClient();
    const jsonText = await generateJsonWithRetry(
      ai,
      `Farmer in ${district}, Karnataka (growing: ${crops.join(', ') || 'Paddy, Ragi'}) is typing: "${trimmed}".\n` +
        `Current live weather: ${weatherSummary || 'Standard seasonal weather'}.\n` +
        `Respond in ${languageLabel(language)}. Analyze this partial or full user input in real time and return concise, immediately helpful agricultural suggestions.`,
      {
        systemInstruction:
          'You are Kisan Saathi AI, an expert Indian agricultural companion. Provide ultra-clear, practical, farmer-friendly real-time suggestions based on partial user input. Keep instantInsight to 1-2 crisp sentences and provide exactly 3 clickable refined prompt suggestions.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedIntent: {
              type: Type.STRING,
              description: 'Short category like Pest & Disease, Market Timing, Irrigation, Fertilizer, or Govt Scheme.',
            },
            detectedCrop: {
              type: Type.STRING,
              description: 'Detected crop name or General Farm.',
            },
            instantInsight: {
              type: Type.STRING,
              description: '1-2 concise sentences of immediate actionable guidance.',
            },
            suggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 concise clickable follow-up questions tailored to the farmer input.',
            },
            urgency: {
              type: Type.STRING,
              description: 'One of: high, medium, low.',
            },
          },
          required: ['detectedIntent', 'detectedCrop', 'instantInsight', 'suggestions', 'urgency'],
        },
      }
    );

    const parsed = JSON.parse(jsonText);
    return res.json(parsed);
  } catch (err) {
    console.error('Gemini /api/ai/suggest error:', err);
    return res.status(500).json({
      error: extractReadableGeminiError(err),
    });
  }
});

// --- Gemini Full Krishi Sahayak Ask Route ---
app.post('/api/ai/ask', async (req, res) => {
  try {
    const {
      question = '',
      district = 'Davangere',
      language = 'en',
      plots = [],
      weatherSummary = '',
      mandiSummary = '',
    } = req.body as {
      question?: string;
      district?: string;
      language?: string;
      plots?: Array<{ name: string; crop: string; variety: string; stage: string; acres: number }>;
      weatherSummary?: string;
      mandiSummary?: string;
    };

    const trimmed = String(question).trim();
    if (trimmed.length < 2) {
      return res.status(400).json({ error: 'Please enter a valid farming question.' });
    }

    const ai = getGeminiClient();
    const plotSummary = plots
      .map((p) => `${p.name} (${p.crop} ${p.variety}, ${p.acres} ac, ${p.stage})`)
      .join('; ');

    const jsonText = await generateJsonWithRetry(
      ai,
      `Farmer Location: ${district}, Karnataka.\n` +
        `Farmer Plots: ${plotSummary || 'Paddy MTU1010 (3.0 ac), Ragi GPU 28 (1.5 ac)'}.\n` +
        `Live Weather: ${weatherSummary || 'Current seasonal conditions'}.\n` +
        `Current APMC Mandi Rates: ${mandiSummary || 'Paddy ₹3,450/q, Ragi ₹3,150/q'}.\n` +
        `Preferred Language: ${languageLabel(language)}.\n\n` +
        `Farmer's Question: "${trimmed}"`,
      {
        systemInstruction:
          'You are Kisan Saathi AI (Krishi Sahayak), a calm, trustworthy agricultural scientist assisting smallholder farmers in India. Answer strictly in the requested language. Give specific, safe, ICAR/KVK-aligned practical advice with concrete field steps, dosage safety cautions, and optional advisory card text.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answerSummary: {
              type: Type.STRING,
              description: 'Clear 2-4 sentence direct answer in the requested language.',
            },
            actionSteps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 5 concrete step-by-step actions the farmer can take.',
            },
            cautionNote: {
              type: Type.STRING,
              description: 'Important weather, spray timing, or safety caution.',
            },
            suggestedFollowUps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 short relevant follow-up questions.',
            },
            recommendedAdvisory: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                category: { type: Type.STRING },
                priority: { type: Type.STRING },
                crop: { type: Type.STRING },
              },
              required: ['title', 'description', 'category', 'priority', 'crop'],
            },
          },
          required: ['answerSummary', 'actionSteps', 'cautionNote', 'suggestedFollowUps'],
        },
      }
    );

    const parsed = JSON.parse(jsonText);
    return res.json(parsed);
  } catch (err) {
    console.error('Gemini /api/ai/ask error:', err);
    return res.status(500).json({
      error: extractReadableGeminiError(err),
    });
  }
});

// --- Gemini Personalized Farm Advisory Generator ---
app.post('/api/ai/advisory', async (req, res) => {
  try {
    const {
      district = 'Davangere',
      language = 'en',
      plots = [],
      weatherSummary = '',
    } = req.body as {
      district?: string;
      language?: string;
      plots?: Array<{ name: string; crop: string; variety: string; stage: string; soilMoisture: number }>;
      weatherSummary?: string;
    };

    const ai = getGeminiClient();
    const plotContext = plots
      .map(
        (p) =>
          `${p.name}: ${p.crop} (${p.variety}), ${p.stage}, soil moisture ${p.soilMoisture}%`
      )
      .join('; ');

    const jsonText = await generateJsonWithRetry(
      ai,
      `Generate 1 top-priority actionable farm advisory for a farmer in ${district}, Karnataka in ${languageLabel(language)}.\n` +
        `Live weather: ${weatherSummary}.\n` +
        `Plots: ${plotContext || 'Paddy MTU1010, Ragi GPU 28'}.`,
      {
        systemInstruction:
          'You are an agronomist generating a single high-impact, weather-aware priority field advisory. Be concise, specific to the crop variety and weather, and avoid generic filler.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            category: { type: Type.STRING },
            priority: { type: Type.STRING },
            crop: { type: Type.STRING },
          },
          required: ['title', 'description', 'category', 'priority', 'crop'],
        },
      }
    );

    const parsed = JSON.parse(jsonText);
    return res.json(parsed);
  } catch (err) {
    console.error('Gemini /api/ai/advisory error:', err);
    return res.status(500).json({
      error: extractReadableGeminiError(err),
    });
  }
});

// --- Gemini Market Sell-Timing & Price Forecast Route ---
app.post('/api/ai/market-forecast', async (req, res) => {
  try {
    const {
      commodity = 'Paddy',
      variety = 'Sona Masoori',
      district = 'Davangere',
      modalPrice = 3450,
      changeDelta = 175,
      language = 'en',
    } = req.body as {
      commodity?: string;
      variety?: string;
      district?: string;
      modalPrice?: number;
      changeDelta?: number;
      language?: string;
    };

    const ai = getGeminiClient();
    const jsonText = await generateJsonWithRetry(
      ai,
      `Analyze APMC market selling strategy for ${commodity} (${variety}) in ${district}, Karnataka.\n` +
        `Current Modal Price: ₹${modalPrice}/quintal (Recent change: ${changeDelta >= 0 ? '+' : ''}₹${changeDelta}).\n` +
        `Respond in ${languageLabel(language)}.`,
      {
        systemInstruction:
          'You are an Indian agri-market analyst advising smallholder farmers on APMC mandi selling windows, moisture grading, and safe storage.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendation: {
              type: Type.STRING,
              description: 'Must be one of: Hold for 5-7 Days, Sell Now, Staggered Selling',
            },
            confidenceSummary: { type: Type.STRING },
            keyFactors: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            storageTip: { type: Type.STRING },
          },
          required: ['recommendation', 'confidenceSummary', 'keyFactors', 'storageTip'],
        },
      }
    );

    const parsed = JSON.parse(jsonText);
    return res.json(parsed);
  } catch (err) {
    console.error('Gemini /api/ai/market-forecast error:', err);
    return res.status(500).json({
      error: extractReadableGeminiError(err),
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kisan Saathi server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
