import React, { useState } from 'react';
import {
  Search,
  TrendingUp,
  TrendingDown,
  Loader2,
  AlertCircle,
  BarChart3,
} from 'lucide-react';
import { useFarmSync } from '../context/FarmSyncContext';
import { formatInr, KARNATAKA_DISTRICTS } from '../utils/farmLogic';
import type { MandiRate, MarketForecastResult } from '../types/farm';

export function MandiPricesView() {
  const { profile, mandi, mandiLoading, setDistrict } = useFarmSync();
  const [searchTerm, setSearchTerm] = useState('');
  const [demandFilter, setDemandFilter] = useState<string>('all');

  const [selectedRate, setSelectedRate] = useState<MandiRate | null>(null);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [forecastError, setForecastError] = useState<string | null>(null);
  const [forecast, setForecast] = useState<MarketForecastResult | null>(null);

  const filteredRates = (mandi?.rates || []).filter((rate) => {
    const matchesSearch =
      !searchTerm.trim() ||
      `${rate.commodity} ${rate.variety} ${rate.market}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
    const matchesDemand =
      demandFilter === 'all' || rate.demandStatus === demandFilter;
    return matchesSearch && matchesDemand;
  });

  const handleAnalyzeSellWindow = async (rate: MandiRate) => {
    setSelectedRate(rate);
    setForecastLoading(true);
    setForecastError(null);
    setForecast(null);
    try {
      const res = await fetch('/api/ai/market-forecast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commodity: rate.commodity,
          variety: rate.variety,
          district: profile.district,
          modalPrice: rate.modalPrice,
          changeDelta: rate.changeDelta,
          language: profile.language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not analyze market trend.');
      setForecast(data as MarketForecastResult);
    } catch (err) {
      setForecastError(
        err instanceof Error ? err.message : 'Unable to generate market forecast.'
      );
    } finally {
      setForecastLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E5E7DF] rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#EFF1EA]">
          <div>
            <h1 className="text-xl font-bold text-[#17211B] font-display">
              APMC Mandi Rates & Price Intelligence
            </h1>
            <p className="text-sm text-[#5B6B61] mt-0.5">
              Live regional pricing for {mandi?.primaryMarket || profile.district} with Gemini sell-timing analysis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="text-xs font-medium text-[#4A584F] flex items-center gap-2">
              <span>District:</span>
              <select
                value={profile.district}
                onChange={(e) => setDistrict(e.target.value)}
                className="bg-[#F6F7F2] border border-[#DDE0D7] rounded-lg px-3 py-2 text-xs font-semibold text-[#17211B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] cursor-pointer"
              >
                {KARNATAKA_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name} ({d.apmcName})
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative max-w-sm w-full">
            <Search className="w-4 h-4 text-[#647369] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search commodity or variety..."
              aria-label="Search commodities"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F8F9F5] border border-[#E2E5DC] text-sm text-[#17211B] placeholder:text-[#6B7A70] focus:outline-none focus:border-[#14532D]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F5EE] rounded-lg">
            {['all', 'High demand', 'Rising', 'Stable', 'Moderate arrival'].map(
              (status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setDemandFilter(status)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    demandFilter === status
                      ? 'bg-white text-[#14532D] shadow-xs font-semibold'
                      : 'text-[#526057] hover:text-[#17211B]'
                  }`}
                >
                  {status === 'all' ? 'All Commodities' : status}
                </button>
              )
            )}
          </div>
        </div>

        {/* Mandi Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7DF] text-xs font-semibold text-[#5B6B61]">
                <th className="py-3 pr-4">Commodity</th>
                <th className="py-3 px-3 text-right">Min / Max (₹/q)</th>
                <th className="py-3 px-3 text-right">Modal Price</th>
                <th className="py-3 px-3 text-right">24h Change</th>
                <th className="py-3 px-3">7-Day Trend</th>
                <th className="py-3 px-3">Demand · Arrivals</th>
                <th className="py-3 pl-3 text-right">AI Forecast</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF1EA] text-sm">
              {mandiLoading && !mandi ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#5B6B61]">
                    Loading live APMC mandi prices...
                  </td>
                </tr>
              ) : filteredRates.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#5B6B61]">
                    No commodities matched your search filter.
                  </td>
                </tr>
              ) : (
                filteredRates.map((rate) => {
                  const positive = rate.changeDelta >= 0;
                  const minH = Math.min(...rate.history7d);
                  const maxH = Math.max(...rate.history7d);
                  const span = Math.max(1, maxH - minH);

                  return (
                    <tr key={rate.id} className="hover:bg-[#FAFBF8] transition-colors">
                      <td className="py-3.5 pr-4">
                        <div className="font-semibold text-[#17211B]">
                          {rate.commodity}
                        </div>
                        <div className="text-xs text-[#5B6B61]">{rate.variety}</div>
                      </td>
                      <td className="py-3.5 px-3 text-right text-xs text-[#5B6B61] font-mono-tabular whitespace-nowrap">
                        {formatInr(rate.minPrice)} – {formatInr(rate.maxPrice)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-bold text-[#17211B] font-mono-tabular whitespace-nowrap">
                        {formatInr(rate.modalPrice)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-tabular whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            positive ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {positive ? (
                            <TrendingUp className="w-3.5 h-3.5" />
                          ) : (
                            <TrendingDown className="w-3.5 h-3.5" />
                          )}
                          {positive ? `+₹${rate.changeDelta}` : `-₹${Math.abs(rate.changeDelta)}`}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-end gap-1 h-6 w-20" aria-hidden="true">
                          {rate.history7d.map((val, i) => {
                            const h = 25 + Math.round(((val - minH) / span) * 75);
                            return (
                              <span
                                key={i}
                                className={`flex-1 rounded-t ${
                                  i === rate.history7d.length - 1
                                    ? 'bg-[#14532D]'
                                    : 'bg-[#B7D3C0]'
                                }`}
                                style={{ height: `${h}%` }}
                              />
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#4A584F] whitespace-nowrap tabular-nums">
                        {rate.demandStatus} · {rate.arrivalTonnes}t
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleAnalyzeSellWindow(rate)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEF7F1] hover:bg-[#DFEFE5] border border-[#CBE0D2] text-xs font-semibold text-[#14532D] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />
                          Analyze
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Gemini AI Sell-Timing Panel */}
      {selectedRate && (
        <section
          aria-live="polite"
          className="bg-[#EEF7F1] border border-[#CBE0D2] rounded-2xl p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <h2 className="text-base font-bold text-[#14532D] font-display">
              Gemini Sell-Window Analysis: {selectedRate.commodity} ({selectedRate.variety})
            </h2>
            <span className="text-xs font-mono-tabular text-[#355341]">
              Current {formatInr(selectedRate.modalPrice)}/q · {profile.district} APMC
            </span>
          </div>

          {forecastLoading && (
            <div className="flex items-center gap-2 text-sm text-[#355341] py-4">
              <Loader2 className="w-4 h-4 animate-spin text-[#14532D]" />
              <span>Analyzing regional arrivals, moisture grading, and price trend...</span>
            </div>
          )}

          {forecastError && (
            <div className="flex items-start gap-2 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{forecastError}</span>
            </div>
          )}

          {forecast && !forecastLoading && (
            <div className="bg-white border border-[#D4E6DA] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#14532D]">
                  Suggested Strategy: {forecast.recommendation}
                </span>
              </div>
              <p className="text-sm text-[#1E2E24] leading-relaxed">
                {forecast.confidenceSummary}
              </p>
              {forecast.keyFactors?.length > 0 && (
                <ul className="list-disc list-inside text-sm text-[#33443A] space-y-1">
                  {forecast.keyFactors.map((f, idx) => (
                    <li key={idx}>{f}</li>
                  ))}
                </ul>
              )}
              <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3.5 py-2.5 text-xs text-[#854D0E]">
                <span className="font-semibold">Storage & Grading Tip: </span>
                {forecast.storageTip}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
