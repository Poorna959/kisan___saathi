import React, { useState } from 'react';
import { Plus, Trash2, Sprout, Check } from 'lucide-react';
import { useFarmSync } from '../context/FarmSyncContext';
import {
  calculateTotalAcres,
  classifyNdviLabel,
  classifyMoistureLabel,
  validatePlotInput,
} from '../utils/farmLogic';
import type { PlotHealthStatus } from '../types/farm';

interface CropHealthViewProps {
  onAskAboutPlot: (question: string) => void;
}

export function CropHealthView({ onAskAboutPlot }: CropHealthViewProps) {
  const { plots, addPlot, updatePlot, deletePlot, user } = useFarmSync();
  const totalAcres = calculateTotalAcres(plots);

  const [name, setName] = useState('');
  const [crop, setCrop] = useState('');
  const [variety, setVariety] = useState('');
  const [acres, setAcres] = useState('2.0');
  const [stage, setStage] = useState('Vegetative stage');
  const [healthStatus, setHealthStatus] = useState<PlotHealthStatus>('Good Health');
  const [ndvi, setNdvi] = useState('0.70');
  const [soilMoisture, setSoilMoisture] = useState('50');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleCreatePlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const parsedAcres = Number(acres);
    const parsedNdvi = Number(ndvi);
    const parsedMoisture = Number(soilMoisture);

    const check = validatePlotInput({
      name,
      crop,
      variety,
      acres: parsedAcres,
      stage,
      ndvi: parsedNdvi,
      soilMoisture: parsedMoisture,
    });

    if (!check.valid) {
      setFormError(check.error || 'Please check plot inputs.');
      return;
    }

    setSaving(true);
    try {
      await addPlot({
        name: name.trim(),
        crop: crop.trim(),
        variety: variety.trim(),
        acres: parsedAcres,
        stage: stage.trim(),
        healthStatus,
        ndvi: parsedNdvi,
        soilMoisture: parsedMoisture,
        notes: notes.trim(),
      });
      setName('');
      setCrop('');
      setVariety('');
      setAcres('2.0');
      setNotes('');
      setFormSuccess(
        user
          ? 'Plot added and synced to your Firebase cloud profile.'
          : 'Plot added to your dashboard. Sign in with Google to sync across devices.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Active Plots & Live Metrics Editor */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-white border border-[#E5E7DF] rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#EFF1EA] mb-4">
            <div>
              <h1 className="text-xl font-bold text-[#17211B] font-display">
                My Farm Plots & Crop Health
              </h1>
              <p className="text-sm text-[#5B6B61] mt-0.5">
                Adjust NDVI vigor or soil moisture readings — changes sync across devices automatically.
              </p>
            </div>
            <span className="text-sm font-bold text-[#14532D] font-mono-tabular">
              {totalAcres} Total Acres ({plots.length} Plots)
            </span>
          </div>

          {plots.length === 0 ? (
            <p className="text-sm text-[#5B6B61] py-8 text-center">
              No plots tracked yet. Add a crop plot using the form on the right.
            </p>
          ) : (
            <div className="space-y-4">
              {plots.map((plot) => (
                <div
                  key={plot.id}
                  className="bg-[#FAFBF8] border border-[#E5E7DF] rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-[#17211B] font-display">
                        {plot.name}{' '}
                        <span className="text-xs font-medium text-[#5B6B61]">
                          ({plot.crop} · {plot.variety})
                        </span>
                      </h2>
                      <p className="text-xs text-[#5B6B61] mt-0.5 tabular-nums">
                        {plot.acres} Acres · {plot.stage} · {plot.healthStatus}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deletePlot(plot.id)}
                      aria-label={`Delete ${plot.name}`}
                      className="p-1.5 rounded-lg text-[#6B7A70] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Interactive NDVI and Soil Moisture Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <label
                          htmlFor={`ndvi-${plot.id}`}
                          className="text-[#4A584F] font-medium"
                        >
                          NDVI Vigor
                        </label>
                        <span className="font-mono-tabular font-semibold text-[#15803D]">
                          {plot.ndvi.toFixed(2)} ({classifyNdviLabel(plot.ndvi)})
                        </span>
                      </div>
                      <input
                        id={`ndvi-${plot.id}`}
                        type="range"
                        min="0.1"
                        max="0.95"
                        step="0.01"
                        value={plot.ndvi}
                        onChange={(e) =>
                          updatePlot(plot.id, { ndvi: Number(e.target.value) })
                        }
                        className="w-full accent-[#15803D] cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <label
                          htmlFor={`moisture-${plot.id}`}
                          className="text-[#4A584F] font-medium"
                        >
                          Soil Moisture
                        </label>
                        <span className="font-mono-tabular font-semibold text-[#0369A1]">
                          {plot.soilMoisture}% ({classifyMoistureLabel(plot.soilMoisture)})
                        </span>
                      </div>
                      <input
                        id={`moisture-${plot.id}`}
                        type="range"
                        min="5"
                        max="95"
                        step="1"
                        value={plot.soilMoisture}
                        onChange={(e) =>
                          updatePlot(plot.id, {
                            soilMoisture: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#0284C7] cursor-pointer"
                      />
                    </div>
                  </div>

                  {plot.notes && (
                    <p className="text-xs text-[#526057] leading-relaxed">
                      {plot.notes}
                    </p>
                  )}

                  <div className="pt-2 border-t border-[#ECEEE7] flex flex-wrap items-center justify-between gap-2">
                    <select
                      aria-label={`Health status for ${plot.name}`}
                      value={plot.healthStatus}
                      onChange={(e) =>
                        updatePlot(plot.id, {
                          healthStatus: e.target.value as PlotHealthStatus,
                        })
                      }
                      className="text-xs font-semibold bg-white border border-[#DCE0D7] rounded-lg px-2.5 py-1.5 text-[#17211B] cursor-pointer"
                    >
                      <option value="Good Health">Good Health</option>
                      <option value="Watch Closely">Watch Closely</option>
                      <option value="Action Needed">Action Needed</option>
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        onAskAboutPlot(
                          `Inspect ${plot.crop} (${plot.variety}) at ${plot.stage} with NDVI ${plot.ndvi.toFixed(2)} and soil moisture ${plot.soilMoisture}%. What should I do this week?`
                        )
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                    >
                      <Sprout className="w-3.5 h-3.5" />
                      Ask Gemini AI about this plot
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Add New Plot Form */}
      <div className="lg:col-span-5">
        <section
          aria-labelledby="add-plot-heading"
          className="bg-white border border-[#E5E7DF] rounded-2xl p-5 sm:p-6"
        >
          <h2
            id="add-plot-heading"
            className="text-base font-bold text-[#17211B] font-display mb-1"
          >
            Add Crop Plot
          </h2>
          <p className="text-xs text-[#5B6B61] mb-4">
            Track another field parcel to get tailored Gemini advisories and total acreage metrics.
          </p>

          <form onSubmit={handleCreatePlot} className="space-y-3.5">
            <div>
              <label
                htmlFor="plot-name"
                className="block text-xs font-semibold text-[#334239] mb-1"
              >
                Plot Name
              </label>
              <input
                id="plot-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Plot 3: Maize North"
                maxLength={80}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-sm text-[#17211B] focus:outline-none focus:border-[#14532D]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="plot-crop"
                  className="block text-xs font-semibold text-[#334239] mb-1"
                >
                  Crop
                </label>
                <input
                  id="plot-crop"
                  type="text"
                  value={crop}
                  onChange={(e) => setCrop(e.target.value)}
                  placeholder="e.g., Sugarcane"
                  maxLength={60}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-sm text-[#17211B] focus:outline-none focus:border-[#14532D]"
                />
              </div>
              <div>
                <label
                  htmlFor="plot-variety"
                  className="block text-xs font-semibold text-[#334239] mb-1"
                >
                  Variety
                </label>
                <input
                  id="plot-variety"
                  type="text"
                  value={variety}
                  onChange={(e) => setVariety(e.target.value)}
                  placeholder="e.g., Co 86032"
                  maxLength={60}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-sm text-[#17211B] focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="plot-acres"
                  className="block text-xs font-semibold text-[#334239] mb-1"
                >
                  Acreage
                </label>
                <input
                  id="plot-acres"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="500"
                  value={acres}
                  onChange={(e) => setAcres(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-sm text-[#17211B] font-mono-tabular focus:outline-none focus:border-[#14532D]"
                />
              </div>
              <div>
                <label
                  htmlFor="plot-stage"
                  className="block text-xs font-semibold text-[#334239] mb-1"
                >
                  Growth Stage
                </label>
                <input
                  id="plot-stage"
                  type="text"
                  value={stage}
                  onChange={(e) => setStage(e.target.value)}
                  maxLength={60}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-sm text-[#17211B] focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="plot-ndvi"
                  className="block text-xs font-semibold text-[#334239] mb-1"
                >
                  NDVI (0–1)
                </label>
                <input
                  id="plot-ndvi"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={ndvi}
                  onChange={(e) => setNdvi(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label
                  htmlFor="plot-moisture"
                  className="block text-xs font-semibold text-[#334239] mb-1"
                >
                  Moisture (%)
                </label>
                <input
                  id="plot-moisture"
                  type="number"
                  min="0"
                  max="100"
                  value={soilMoisture}
                  onChange={(e) => setSoilMoisture(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label
                  htmlFor="plot-status"
                  className="block text-xs font-semibold text-[#334239] mb-1"
                >
                  Status
                </label>
                <select
                  id="plot-status"
                  value={healthStatus}
                  onChange={(e) =>
                    setHealthStatus(e.target.value as PlotHealthStatus)
                  }
                  className="w-full px-2 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-xs font-semibold"
                >
                  <option value="Good Health">Good Health</option>
                  <option value="Watch Closely">Watch Closely</option>
                  <option value="Action Needed">Action Needed</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="plot-notes"
                className="block text-xs font-semibold text-[#334239] mb-1"
              >
                Field Notes (Optional)
              </label>
              <textarea
                id="plot-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={400}
                placeholder="Sowing date, irrigation method, or pest observations..."
                className="w-full px-3 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-sm text-[#17211B] focus:outline-none focus:border-[#14532D]"
              />
            </div>

            {formError && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                {formError}
              </p>
            )}
            {formSuccess && (
              <p className="text-xs font-medium text-[#15803D] flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                {formSuccess}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#14532D] hover:bg-[#114224] disabled:opacity-60 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? 'Saving Plot...' : 'Add Plot to Farm'}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
