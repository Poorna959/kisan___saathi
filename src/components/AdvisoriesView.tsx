import React, { useState } from 'react';
import {
  Check,
  RotateCcw,
  Archive,
  Loader2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { useFarmSync } from '../context/FarmSyncContext';
import type { AdvisoryCategory, AdvisoryPriority } from '../types/farm';

export function AdvisoriesView() {
  const {
    profile,
    plots,
    weather,
    advisories,
    setAdvisoryStatus,
    addAdvisory,
  } = useFarmSync();

  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const visibleAdvisories = advisories.filter((a) => {
    if (filter === 'active') return a.status === 'active';
    if (filter === 'completed') return a.status === 'completed';
    return true;
  });

  const handleGenerateAdvisory = async () => {
    setGenerating(true);
    setGenError(null);
    try {
      const weatherSummary = weather
        ? `${weather.temperatureC}°C, ${weather.condition}, ${weather.rainChance}% rain chance, ${weather.expectedRainMm}mm expected rain, humidity ${weather.humidity}%, wind ${weather.windSpeedKmh} km/h`
        : 'Current regional agricultural conditions';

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
      if (!res.ok) throw new Error(data.error || 'Could not generate AI advisory.');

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
        priority: validPrios.includes(data.priority) ? data.priority : 'high',
        crop: data.crop || plots[0]?.crop || 'General',
        status: 'active',
        source: 'gemini-ai',
      });
    } catch (err) {
      setGenError(
        err instanceof Error ? err.message : 'Unable to generate advisory.'
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="bg-white border border-[#E5E7DF] rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EFF1EA]">
        <div>
          <h1 className="text-xl font-bold text-[#17211B] font-display">
            Personalized Farm Advisories
          </h1>
          <p className="text-sm text-[#5B6B61] mt-0.5">
            Weather-triggered alerts and Gemini crop recommendations synced across all your devices.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateAdvisory}
          disabled={generating}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#114224] disabled:opacity-60 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {generating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          <span>{generating ? 'Generating with Gemini...' : 'Generate Fresh AI Advisory'}</span>
        </button>
      </div>

      {genError && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3.5 text-xs text-[#991B1B] flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{genError}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#F3F5EE] rounded-lg w-fit">
        {(
          [
            { id: 'all', label: `All (${advisories.length})` },
            {
              id: 'active',
              label: `Active (${advisories.filter((a) => a.status === 'active').length})`,
            },
            {
              id: 'completed',
              label: `Completed (${advisories.filter((a) => a.status === 'completed').length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-white text-[#14532D] font-semibold shadow-xs'
                : 'text-[#526057] hover:text-[#17211B]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {visibleAdvisories.length === 0 ? (
        <div className="py-10 text-center bg-[#FAFBF8] border border-[#EAECE4] rounded-xl text-sm text-[#5B6B61]">
          No advisories in this filter. Click &ldquo;Generate Fresh AI Advisory&rdquo; to analyze your current weather and plots.
        </div>
      ) : (
        <div className="space-y-3">
          {visibleAdvisories.map((adv) => {
            const done = adv.status === 'completed';
            return (
              <article
                key={adv.id}
                className={`rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                  done
                    ? 'bg-[#F8FAF8] border-[#DFE7E0]'
                    : adv.priority === 'urgent'
                    ? 'bg-[#FFFBEB] border-[#F6DF9A]'
                    : 'bg-white border-[#E5E7DF]'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-medium text-[#5B6B61] flex flex-wrap items-center gap-1.5">
                    <span
                      className={`font-semibold capitalize ${
                        adv.priority === 'urgent'
                          ? 'text-[#B45309]'
                          : adv.priority === 'high'
                          ? 'text-[#B91C1C]'
                          : 'text-[#15803D]'
                      }`}
                    >
                      {adv.priority} priority
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{adv.category}</span>
                    {adv.crop && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{adv.crop}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{done ? 'Completed' : 'Active'}</span>
                  </div>

                  <h2
                    className={`text-base font-bold font-display ${
                      done ? 'line-through text-[#5B6B61]' : 'text-[#17211B]'
                    }`}
                  >
                    {adv.title}
                  </h2>
                  <p className="text-sm text-[#4A584F] leading-relaxed">
                    {adv.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setAdvisoryStatus(adv.id, done ? 'active' : 'completed')
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-[#F5F7F2] border border-[#DCE0D7] text-xs font-semibold text-[#17211B] cursor-pointer whitespace-nowrap"
                  >
                    {done ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reopen
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#15803D]" />
                        Mark Done
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdvisoryStatus(adv.id, 'archived')}
                    aria-label={`Archive advisory "${adv.title}"`}
                    title="Archive advisory"
                    className="p-2 rounded-lg border border-[#E5E7DF] text-[#6B7A70] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
