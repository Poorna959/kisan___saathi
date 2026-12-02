import React, { useState, useRef } from 'react';
import { Leaf } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FarmSyncProvider, useFarmSync } from './context/FarmSyncContext';
import { HeaderBar } from './components/HeaderBar';
import { DashboardView } from './components/DashboardView';
import { MandiPricesView } from './components/MandiPricesView';
import { CropHealthView } from './components/CropHealthView';
import { AdvisoriesView } from './components/AdvisoriesView';
import { KisanKendraView } from './components/KisanKendraView';
import { WeatherRadarModal } from './components/WeatherRadarModal';
import type { NavTab } from './types/farm';

function KisanSaathiShell() {
  const { weather } = useFarmSync();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [radarOpen, setRadarOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiNonce, setAiNonce] = useState(0);
  const aiInputRef = useRef<HTMLInputElement | null>(null);

  const triggerAiPrompt = (promptText?: string) => {
    setActiveTab('dashboard');
    setAiPrompt(promptText ?? '');
    setAiNonce((n) => n + 1);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F0] text-[#17211B]">
      <HeaderBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onQuickAskFocus={triggerAiPrompt}
      />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {activeTab === 'dashboard' && (
          <DashboardView
            onNavigate={setActiveTab}
            onOpenWeatherRadar={() => setRadarOpen(true)}
            aiExternalPrompt={aiPrompt}
            aiExternalNonce={aiNonce}
            onTriggerAiPrompt={triggerAiPrompt}
            aiInputRef={aiInputRef}
          />
        )}
        {activeTab === 'mandi' && <MandiPricesView />}
        {activeTab === 'crop-health' && (
          <CropHealthView onAskAboutPlot={triggerAiPrompt} />
        )}
        {activeTab === 'advisories' && <AdvisoriesView />}
        {activeTab === 'kisan-kendra' && (
          <KisanKendraView onAskSchemeQuestion={triggerAiPrompt} />
        )}
      </main>

      <footer className="bg-white border-t border-[#E5E7DF] mt-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5B6B61]">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#14532D] font-display">
              <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
              Kisan Saathi
            </span>
            <span aria-hidden="true">·</span>
            <span>© 2026 Kisan Saathi Krishi Sahayak. Empowering Indian Farmers.</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <a href="tel:18001801551" className="hover:text-[#14532D] tabular-nums">
              Mandi Helpline: 1800-180-1551
            </a>
            <button
              type="button"
              onClick={() => setActiveTab('advisories')}
              className="hover:text-[#14532D] cursor-pointer"
            >
              Weather Advisories
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('kisan-kendra')}
              className="hover:text-[#14532D] cursor-pointer"
            >
              PM-Kisan & Profile
            </button>
          </div>
        </div>
      </footer>

      <WeatherRadarModal
        open={radarOpen}
        weather={weather}
        onClose={() => setRadarOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FarmSyncProvider>
        <KisanSaathiShell />
      </FarmSyncProvider>
    </ErrorBoundary>
  );
}
