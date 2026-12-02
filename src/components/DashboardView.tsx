import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  RotateCcw,
  Radar,
  CloudRain,
  Droplets,
  Wind,
  ArrowUpRight,
  ChevronRight,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useFarmSync } from '../context/FarmSyncContext';
import { TRANSLATIONS } from '../data/translations';
import {
  calculateTotalAcres,
  classifyNdviLabel,
  classifyMoistureLabel,
  formatInr,
  getDistrictMeta,
} from '../utils/farmLogic';
import { AiKrishiSahayak } from './AiKrishiSahayak';
import type { NavTab, AdvisoryCategory, AdvisoryPriority } from '../types/farm';

interface DashboardViewProps {
  onNavigate: (tab: NavTab) => void;
  onOpenWeatherRadar: () => void;
  aiExternalPrompt: string;
  aiExternalNonce: number;
  onTriggerAiPrompt: (prompt: string) => void;
  aiInputRef: React.RefObject<HTMLInputElement | null>;
}

export function DashboardView({
  onNavigate,
  onOpenWeatherRadar,
  aiExternalPrompt,
  aiExternalNonce,
  onTriggerAiPrompt,
  aiInputRef,
}: DashboardViewProps) {
  const {
    profile,
    plots,
    advisories,
    weather,
    weatherLoading,
    weatherError,
    mandi,
    mandiLoading,
    setAdvisoryStatus,
    addAdvisory,
  } = useFarmSync();

  const t = TRANSLATIONS[profile.language];
  const districtMeta = getDistrictMeta(profile.district);
  const totalAcres = calculateTotalAcres(plots);

  const [generatingPriority, setGeneratingPriority] = useState(false);
  const [priorityError, setPriorityError] = useState<string | null>(null);

  // Top Priority Recommendation is the first urgent advisory (or first advisory)
  const topAdvisory =
    advisories.find((a) => a.priority === 'urgent') || advisories[0] || null;
  const isTopDone = topAdvisory?.status === 'completed';

  const pestAdvisory = advisories.find((a) => a.category === 'pest');

  const handleToggleTopDone = async () => {
    if (!topAdvisory) return;
    await setAdvisoryStatus(
      topAdvisory.id,
      topAdvisory.status === 'completed' ? 'active' : 'completed'
    );
  };

  const handleGenerateLivePriority = async () => {
    setGeneratingPriority(true);
    setPriorityError(null);
    try {
      const weatherSummary = weather
        ? `${weather.temperatureC}°C, ${weather.condition}, ${weather.rainChance}% rain chance, ${weather.expectedRainMm}mm expected rain, humidity ${weather.humidity}%, wind ${weather.windSpeedKmh} km/h, spraying ${weather.sprayingSuitability}`
        : 'Seasonal agricultural conditions';

      const res = await fetch('/api/ai/advisory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          district: profile.district,
          language: profile.language,
          plots: plots.map((p) => ({
            name: p.name,
            crop: p.crop,
            variety: p.variety,
            stage: p.stage,
            soilMoisture: p.soilMoisture,
          })),
          weatherSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not refresh AI recommendation.');

      const validCats: AdvisoryCategory[] = [
        'weather',
        'pest',
        'market',
        'irrigation',
        'scheme',
      ];
      const validPrios: AdvisoryPriority[] = ['urgent', 'high', 'normal'];

      await addAdvisory({
        title: data.title,
        description: data.description,
        category: validCats.includes(data.category) ? data.category : 'weather',
        priority: validPrios.includes(data.priority) ? data.priority : 'urgent',
        crop: data.crop || plots[0]?.crop || 'Paddy',
        status: 'active',
        source: 'gemini-ai',
      });
    } catch (err) {
      setPriorityError(
        err instanceof Error ? err.message : 'Unable to generate live AI advisory.'
      );
    } finally {
      setGeneratingPriority(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Top Priority Action Recommendation Banner */}
      <section
        aria-labelledby="priority-recommendation-heading"
        className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
          isTopDone
            ? 'bg-[#F0F7F2] border-[#CBE2D2]'
            : 'bg-[#FFFBEB] border-[#F6DF9A]'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 mt-0.5 ${
                isTopDone
                  ? 'bg-[#15803D] text-white'
                  : 'bg-[#D97706] text-white'
              }`}
              aria-hidden="true"
            >
              {isTopDone ? (
                <Check className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <div
                  className={`flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wide ${
                    isTopDone ? 'text-[#15803D]' : 'text-[#92400E]'
                  }`}
                >
                  <span>
                    {isTopDone ? `${t.topPriorityLabel} · ${t.markedDone}` : t.topPriorityLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-normal ${
                      isTopDone ? 'text-[#356347]' : 'text-[#78531E]'
                    }`}
                  >
                    {profile.district}, {profile.state}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateLivePriority}
                  disabled={generatingPriority}
                  aria-label="Generate fresh Gemini priority recommendation"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C4B26] hover:text-[#14532D] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {generatingPriority ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span>Refresh AI</span>
                </button>
              </div>
              <h1
                id="priority-recommendation-heading"
                className="text-lg sm:text-xl font-bold text-[#17211B] font-display leading-snug text-balance"
              >
                {topAdvisory?.title ||
                  'Monitor crop moisture and spraying window in your active plots'}
              </h1>
              <p className="text-sm text-[#4A5348] mt-1.5 leading-relaxed max-w-3xl">
                {topAdvisory?.description ||
                  'Live telemetry and Gemini crop intelligence are active for your plots.'}
              </p>
              {priorityError && (
                <p className="text-xs text-[#B91C1C] mt-2">{priorityError}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleTopDone}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-[#F7F7F2] border border-[#D7D9CE] text-xs sm:text-sm font-semibold text-[#17211B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isTopDone ? (
                <>
                  <RotateCcw className="w-4 h-4 text-[#4A584F]" aria-hidden="true" />
                  <span>{t.undoDone}</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  <span>{t.markDone}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenWeatherRadar}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#114224] text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Radar className="w-4 h-4" aria-hidden="true" />
              <span>{t.viewWeatherRadar}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. High-Contrast Weather & Pest Alerts Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#FFFBEB] border border-[#F5E0A3] rounded-xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#4A3716] leading-snug min-w-0">
            <span className="font-bold text-[#92400E] mr-1.5">
              {t.weatherAlertLabel}
            </span>
            <span>
              {weather
                ? weather.weatherAlertHeadline
                : `Monitoring live weather conditions in ${profile.district} taluk.`}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenWeatherRadar}
            className="text-xs font-bold text-[#92400E] hover:text-[#78350F] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.details}
          </button>
        </div>

        <div className="bg-[#FFF1F2] border border-[#FECDD3] rounded-xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#4C1D24] leading-snug min-w-0">
            <span className="font-bold text-[#BE123C] mr-1.5">
              {t.pestWarningLabel}
            </span>
            <span>
              {pestAdvisory?.title ||
                `Stem borer risk elevated in neighboring fields (${districtMeta.neighborCluster}).`}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              onTriggerAiPrompt(
                `What preventive steps should I take for stem borer risk in ${plots[0]?.crop || 'Paddy'} in ${profile.district}?`
              )
            }
            className="text-xs font-bold text-[#BE123C] hover:text-[#9F1239] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.action}
          </button>
        </div>
      </div>

      {/* 3. Two-Column Main Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7 cols): Weather Intelligence + AI Krishi Sahayak */}
        <div className="lg:col-span-7 space-y-5">
          {/* Farm Weather Intelligence Card */}
          <section
            aria-labelledby="weather-intelligence-heading"
            className="bg-white border border-[#E5E7DF] rounded-2xl p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2
                id="weather-intelligence-heading"
                className="text-base font-bold text-[#17211B] font-display"
              >
                {t.farmWeatherTitle}
              </h2>
              <span className="text-xs text-[#647369] tabular-nums">
                {weather
                  ? `Open-Meteo live · ${weather.district}`
                  : weatherLoading
                  ? 'Fetching live weather...'
                  : 'Weather telemetry'}
              </span>
            </div>

            {weatherError ? (
              <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 text-xs text-[#991B1B]">
                {weatherError}
              </div>
            ) : weatherLoading && !weather ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-pulse">
                <div className="h-20 bg-[#F2F3ED] rounded-xl" />
                <div className="h-20 bg-[#F2F3ED] rounded-xl" />
                <div className="h-20 bg-[#F2F3ED] rounded-xl" />
                <div className="h-20 bg-[#F2F3ED] rounded-xl" />
              </div>
            ) : (
              weather && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-4">
                      <div className="text-4xl font-bold text-[#17211B] font-mono-tabular tracking-tight">
                        {weather.temperatureC}°C
                      </div>
                      <p className="text-xs font-medium text-[#B45309] mt-1">
                        {weather.condition}
                      </p>
                    </div>

                    <div className="sm:col-span-8 grid grid-cols-3 gap-2.5">
                      <div className="bg-[#F8F9F5] border border-[#EAECE4] rounded-xl p-3 text-center">
                        <CloudRain
                          className="w-4 h-4 text-[#15803D] mx-auto mb-1"
                          aria-hidden="true"
                        />
                        <div className="text-[11px] text-[#5B6B61]">
                          {t.rainChance}
                        </div>
                        <div className="text-sm font-bold text-[#17211B] font-mono-tabular mt-0.5">
                          {weather.rainChance}%
                        </div>
                      </div>
                      <div className="bg-[#F8F9F5] border border-[#EAECE4] rounded-xl p-3 text-center">
                        <Droplets
                          className="w-4 h-4 text-[#0369A1] mx-auto mb-1"
                          aria-hidden="true"
                        />
                        <div className="text-[11px] text-[#5B6B61]">
                          {t.humidity}
                        </div>
                        <div className="text-sm font-bold text-[#17211B] font-mono-tabular mt-0.5">
                          {weather.humidity}%
                        </div>
                      </div>
                      <div className="bg-[#F8F9F5] border border-[#EAECE4] rounded-xl p-3 text-center">
                        <Wind
                          className="w-4 h-4 text-[#4A584F] mx-auto mb-1"
                          aria-hidden="true"
                        />
                        <div className="text-[11px] text-[#5B6B61]">
                          {t.wind}
                        </div>
                        <div className="text-sm font-bold text-[#17211B] font-mono-tabular mt-0.5">
                          {weather.windSpeedKmh} km/h
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Spraying / Irrigation + 2-Day Mini Forecast */}
                  <div className="mt-4 pt-4 border-t border-[#EFF1EA] grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-5 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[#5B6B61]">{t.sprayingLabel}:</span>
                        <span
                          className={`font-bold ${
                            weather.sprayingSuitability === 'Unfavorable'
                              ? 'text-[#B91C1C]'
                              : weather.sprayingSuitability === 'Caution'
                              ? 'text-[#B45309]'
                              : 'text-[#15803D]'
                          }`}
                        >
                          {weather.sprayingSuitability}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#5B6B61]">{t.irrigationLabel}:</span>
                        <span
                          className={`font-bold ${
                            weather.irrigationAdvice === 'Hold Off'
                              ? 'text-[#B45309]'
                              : 'text-[#15803D]'
                          }`}
                        >
                          {weather.irrigationAdvice}
                        </span>
                      </div>
                    </div>

                    <div className="sm:col-span-7 grid grid-cols-2 gap-3 sm:border-l sm:border-[#EFF1EA] sm:pl-4">
                      {weather.forecast.map((day, idx) => (
                        <div
                          key={day.label}
                          className="text-xs flex flex-col justify-between"
                        >
                          <span className="text-[#5B6B61] font-medium">
                            {idx === 0 ? t.tomorrow : t.dayAfter}
                          </span>
                          <div className="flex items-baseline gap-1.5 mt-0.5">
                            <span className="text-sm font-bold text-[#17211B] font-mono-tabular">
                              {day.tempMax}°C
                            </span>
                            <span className="text-[11px] text-[#5B6B61] truncate">
                              {day.condition} · {day.rainProb}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )
            )}
          </section>

          {/* AI Krishi Sahayak Assistant Card */}
          <AiKrishiSahayak
            externalPrompt={aiExternalPrompt}
            externalPromptNonce={aiExternalNonce}
            inputRef={aiInputRef}
          />
        </div>

        {/* RIGHT COLUMN (5 cols): APMC Mandi Rates + My Plots Health Overview */}
        <div className="lg:col-span-5 space-y-5">
          {/* APMC Mandi Rates Card */}
          <section
            aria-labelledby="apmc-rates-heading"
            className="bg-white border border-[#E5E7DF] rounded-2xl p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2
                  id="apmc-rates-heading"
                  className="text-base font-bold text-[#17211B] font-display"
                >
                  {t.apmcRatesTitle}
                </h2>
                <p className="text-xs text-[#647369] mt-0.5">
                  {mandi?.primaryMarket || districtMeta.apmcName} · Live feed
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('mandi')}
                className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.allMandis}</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {mandiLoading && !mandi ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-14 bg-[#F2F3ED] rounded-xl" />
                <div className="h-14 bg-[#F2F3ED] rounded-xl" />
                <div className="h-14 bg-[#F2F3ED] rounded-xl" />
              </div>
            ) : (
              <div className="divide-y divide-[#EFF1EA]">
                {(mandi?.rates || []).slice(0, 3).map((rate) => {
                  const positive = rate.changeDelta >= 0;
                  return (
                    <div
                      key={rate.id}
                      className="py-3.5 first:pt-1 last:pb-2 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#17211B] truncate">
                          {rate.commodity}{' '}
                          <span className="font-normal text-[#5B6B61]">
                            ({rate.variety})
                          </span>
                        </div>
                        <div className="text-xs mt-0.5 flex items-center gap-1.5 tabular-nums">
                          <span
                            className={
                              positive
                                ? 'font-semibold text-[#15803D]'
                                : 'font-semibold text-[#B91C1C]'
                            }
                          >
                            {positive ? `+₹${rate.changeDelta}` : `-₹${Math.abs(rate.changeDelta)}`}
                          </span>
                          <span className="text-[#9AA59E]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#5B6B61]">{rate.demandStatus}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-base font-bold text-[#17211B] font-mono-tabular">
                          {formatInr(rate.modalPrice)}
                        </div>
                        <div className="text-[11px] text-[#647369]">
                          {t.perQuintal}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate('mandi')}
              className="mt-4 w-full py-2.5 px-4 rounded-xl bg-[#F6F7F2] hover:bg-[#ECF1EA] border border-[#E2E5DC] text-xs font-semibold text-[#14532D] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>{t.viewAllMandisForecast}</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </section>

          {/* My Plots Health Overview Card */}
          <section
            aria-labelledby="plots-overview-heading"
            className="bg-white border border-[#E5E7DF] rounded-2xl p-5 sm:p-6"
          >
            <div className="flex items-baseline justify-between gap-2 mb-4">
              <h2
                id="plots-overview-heading"
                className="text-base font-bold text-[#17211B] font-display"
              >
                {t.plotsTitle}
              </h2>
              <span className="text-xs font-semibold text-[#4A584F] tabular-nums">
                {totalAcres} {t.totalAcres}
              </span>
            </div>

            {plots.length === 0 ? (
              <div className="text-center py-6 bg-[#FAFBF7] border border-[#EAECE4] rounded-xl">
                <p className="text-sm text-[#5B6B61] mb-3">
                  No farm plots added yet.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('crop-health')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                >
                  Add Your First Plot
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {plots.map((plot, idx) => {
                  const showMoisturePrimary = idx % 2 === 1;
                  const ndviPct = Math.round(plot.ndvi * 100);
                  return (
                    <div
                      key={plot.id}
                      className="p-4 rounded-xl bg-[#FAFBF8] border border-[#E8EAE2] space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#17211B]">
                            {plot.name}{' '}
                            <span className="text-xs font-medium text-[#5B6B61]">
                              · {plot.variety}
                            </span>
                          </div>
                          <div className="text-xs text-[#5B6B61] mt-0.5 tabular-nums">
                            {plot.acres} Acres · {plot.stage}
                          </div>
                        </div>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                            plot.healthStatus === 'Good Health'
                              ? 'text-[#15803D]'
                              : plot.healthStatus === 'Watch Closely'
                              ? 'text-[#B45309]'
                              : 'text-[#B91C1C]'
                          }`}
                        >
                          {showMoisturePrimary
                            ? `Moisture ${plot.soilMoisture}%`
                            : plot.healthStatus}
                        </span>
                      </div>

                      {!showMoisturePrimary ? (
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-[#5B6B61]">{t.ndviLabel}</span>
                            <span className="font-semibold text-[#15803D] font-mono-tabular">
                              {plot.ndvi.toFixed(2)} ({classifyNdviLabel(plot.ndvi)})
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#E5EAE6] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#15803D]"
                              style={{ width: `${Math.min(100, Math.max(8, ndviPct))}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-[#5B6B61]">
                              {t.soilMoistureLabel}
                            </span>
                            <span className="font-semibold text-[#0369A1] font-mono-tabular">
                              {plot.soilMoisture}% (
                              {classifyMoistureLabel(plot.soilMoisture)})
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#E3ECF1] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0284C7]"
                              style={{
                                width: `${Math.min(100, Math.max(8, plot.soilMoisture))}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate('crop-health')}
              className="mt-4 w-full py-2 px-4 rounded-xl border border-[#E2E5DC] hover:bg-[#F6F7F2] text-xs font-semibold text-[#17211B] transition-colors cursor-pointer"
            >
              Manage Plots & Run AI Crop Check
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
