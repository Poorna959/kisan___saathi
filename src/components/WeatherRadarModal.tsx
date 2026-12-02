import React from 'react';
import { X, CloudRain, Wind, Droplets, Thermometer } from 'lucide-react';
import type { WeatherData } from '../types/farm';

interface WeatherRadarModalProps {
  open: boolean;
  weather: WeatherData | null;
  onClose: () => void;
}

export function WeatherRadarModal({
  open,
  weather,
  onClose,
}: WeatherRadarModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="weather-radar-title"
      className="fixed inset-0 z-50 bg-[#0F1B14]/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#DCE0D7] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#ECEEE7] pb-4 mb-5">
          <div>
            <h2
              id="weather-radar-title"
              className="text-lg font-bold text-[#17211B] font-display"
            >
              Hourly Weather & Spraying Radar — {weather?.district || 'Davangere'},{' '}
              {weather?.state || 'Karnataka'}
            </h2>
            <p className="text-xs text-[#5B6B61] mt-1 tabular-nums">
              Live Open-Meteo telemetry · Coordinates {weather?.lat.toFixed(2)}°N,{' '}
              {weather?.lon.toFixed(2)}°E
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close weather radar modal"
            className="w-8 h-8 rounded-lg border border-[#E5E7DF] text-[#4A584F] hover:text-[#17211B] hover:bg-[#F6F6F0] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!weather ? (
          <p className="text-sm text-[#5B6B61] py-8 text-center">
            Loading live hourly radar data...
          </p>
        ) : (
          <div className="space-y-6">
            {/* Key Live Field Decision Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-[#F7F8F4] border border-[#E5E7DF] rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs text-[#5B6B61] mb-1">
                  <Thermometer className="w-3.5 h-3.5 text-[#14532D]" />
                  <span>Current Temp</span>
                </div>
                <div className="text-xl font-bold text-[#17211B] font-mono-tabular">
                  {weather.temperatureC}°C
                </div>
              </div>
              <div className="bg-[#F7F8F4] border border-[#E5E7DF] rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs text-[#5B6B61] mb-1">
                  <CloudRain className="w-3.5 h-3.5 text-[#14532D]" />
                  <span>Expected Rain</span>
                </div>
                <div className="text-xl font-bold text-[#17211B] font-mono-tabular">
                  {weather.expectedRainMm} mm
                </div>
              </div>
              <div className="bg-[#F7F8F4] border border-[#E5E7DF] rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs text-[#5B6B61] mb-1">
                  <Droplets className="w-3.5 h-3.5 text-[#14532D]" />
                  <span>Humidity</span>
                </div>
                <div className="text-xl font-bold text-[#17211B] font-mono-tabular">
                  {weather.humidity}%
                </div>
              </div>
              <div className="bg-[#F7F8F4] border border-[#E5E7DF] rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs text-[#5B6B61] mb-1">
                  <Wind className="w-3.5 h-3.5 text-[#14532D]" />
                  <span>Wind Speed</span>
                </div>
                <div className="text-xl font-bold text-[#17211B] font-mono-tabular">
                  {weather.windSpeedKmh} km/h
                </div>
              </div>
            </div>

            {/* Advisory Callout */}
            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4">
              <p className="text-sm font-semibold text-[#78350F]">
                {weather.weatherAlertHeadline}
              </p>
              <p className="text-xs text-[#854D0E] mt-1 leading-relaxed">
                {weather.weatherAlertDetails}
              </p>
            </div>

            {/* 12-Hour Precipitation & Wind Strip */}
            <div>
              <h3 className="text-sm font-bold text-[#17211B] font-display mb-3">
                Next 12 Hours Rain Probability & Wind
              </h3>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {weather.hourlyRadar.slice(0, 12).map((pt) => (
                  <div
                    key={pt.time}
                    className="bg-[#FAFBF8] border border-[#E6E8E0] rounded-xl p-2.5 text-center"
                  >
                    <div className="text-[11px] font-medium text-[#5B6B61] tabular-nums">
                      {pt.time}
                    </div>
                    <div className="my-2 h-14 flex items-end justify-center">
                      <div
                        className="w-5 rounded-t bg-[#15803D]/80 transition-all"
                        style={{ height: `${Math.max(10, pt.rainProb)}%` }}
                        title={`${pt.rainProb}% rain probability`}
                      />
                    </div>
                    <div className="text-xs font-bold text-[#17211B] tabular-nums">
                      {pt.rainProb}%
                    </div>
                    <div className="text-[11px] text-[#5B6B61] tabular-nums">
                      {pt.tempC}° · {pt.windKmh}km/h
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#ECEEE7]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#114224] rounded-lg transition-colors cursor-pointer"
              >
                Close Radar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
