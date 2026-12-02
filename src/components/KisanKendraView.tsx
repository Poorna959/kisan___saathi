import React, { useState, useEffect } from 'react';
import {
  LogIn,
  LogOut,
  CloudCheck,
  Smartphone,
  Check,
  Phone,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';
import { useFarmSync } from '../context/FarmSyncContext';
import { DEFAULT_FARMER_AVATAR } from '../data/translations';
import {
  KARNATAKA_DISTRICTS,
  formatRelativeSync,
  calculateTotalAcres,
} from '../utils/farmLogic';
import type { FarmCategory, LanguageCode } from '../types/farm';

interface KisanKendraViewProps {
  onAskSchemeQuestion: (question: string) => void;
}

export function KisanKendraView({ onAskSchemeQuestion }: KisanKendraViewProps) {
  const {
    user,
    authLoading,
    authError,
    profile,
    plots,
    syncState,
    lastSyncedAt,
    loginWithGoogle,
    logout,
    updateProfile,
  } = useFarmSync();

  const totalAcres = calculateTotalAcres(plots);

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [district, setDistrict] = useState(profile.district);
  const [village, setVillage] = useState(profile.village || '');
  const [farmCategory, setFarmCategory] = useState<FarmCategory>(profile.farmCategory);
  const [language, setLanguage] = useState<LanguageCode>(profile.language);
  const [pmKisanId, setPmKisanId] = useState(profile.pmKisanId || '');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setDistrict(profile.district);
    setVillage(profile.village || '');
    setFarmCategory(profile.farmCategory);
    setLanguage(profile.language);
    setPmKisanId(profile.pmKisanId || '');
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    setSavedNotice(null);
    try {
      await updateProfile({
        displayName: displayName.trim(),
        district,
        state: 'Karnataka',
        village: village.trim(),
        farmCategory,
        language,
        pmKisanId: pmKisanId.trim(),
      });
      setSavedNotice(
        user
          ? 'Profile saved to Firebase Firestore and synced across your devices.'
          : 'Profile updated for this session. Sign in with Google to sync permanently in the cloud.'
      );
    } finally {
      setSaving(false);
    }
  };

  const avatarSrc = !avatarFailed
    ? profile.photoUrl || user?.photoURL || DEFAULT_FARMER_AVATAR
    : '';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Farmer Profile & Cloud Sync Form */}
      <div className="lg:col-span-7 space-y-5">
        <section className="bg-white border border-[#E5E7DF] rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#EFF1EA] mb-5">
            <div className="flex items-start gap-3.5">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-14 h-14 rounded-2xl object-cover border border-[#D4DFD6] shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-[#E8F3EC] text-[#14532D] font-bold text-lg font-display flex items-center justify-center shrink-0">
                  {profile.displayName.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <h1 className="text-xl font-bold text-[#17211B] font-display">
                  Kisan Kendra — Farmer Profile & Cloud Sync
                </h1>
                <p className="text-sm text-[#5B6B61] mt-0.5">
                  Sign in securely with Google to store your profile, plots, advisories, and AI consultations across mobile and desktop devices.
                </p>
              </div>
            </div>

            {!user ? (
              <button
                type="button"
                onClick={loginWithGoogle}
                disabled={authLoading}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#114224] text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{authLoading ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={logout}
                disabled={authLoading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-semibold text-[#B91C1C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            )}
          </div>

          {authError && (
            <div
              role="alert"
              className="mb-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3 text-xs text-[#991B1B]"
            >
              {authError}
            </div>
          )}

          {/* Sync Status Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
            <div className="bg-[#F6F9F6] border border-[#DCE8DF] rounded-xl p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-[#4A6354] mb-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#14532D]" />
                <span>Authentication</span>
              </div>
              <div className="text-sm font-bold text-[#17211B]">
                {user ? 'Google Verified' : 'Guest Preview'}
              </div>
            </div>
            <div className="bg-[#F6F9F6] border border-[#DCE8DF] rounded-xl p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-[#4A6354] mb-1">
                <CloudCheck className="w-3.5 h-3.5 text-[#14532D]" />
                <span>Cloud Sync</span>
              </div>
              <div className="text-sm font-bold text-[#17211B] capitalize">
                {syncState === 'synced'
                  ? `Active · ${formatRelativeSync(lastSyncedAt)}`
                  : syncState === 'syncing'
                  ? 'Syncing...'
                  : 'Local session'}
              </div>
            </div>
            <div className="bg-[#F6F9F6] border border-[#DCE8DF] rounded-xl p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-[#4A6354] mb-1">
                <Smartphone className="w-3.5 h-3.5 text-[#14532D]" />
                <span>Total Landholding</span>
              </div>
              <div className="text-sm font-bold text-[#17211B] font-mono-tabular">
                {totalAcres} Acres · {plots.length} Plots
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="farmer-name"
                  className="block text-xs font-semibold text-[#334239] mb-1"
                >
                  Farmer Name
                </label>
                <input
                  id="farmer-name"
                  type="text"
                  required
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-sm text-[#17211B] focus:outline-none focus:border-[#14532D]"
                />
              </div>

              <div>
                <label
                  htmlFor="farmer-district"
                  className="block text-xs font-semibold text-[#334239] mb-1"
                >
                  Primary District (Karnataka)
                </label>
                <select
                  id="farmer-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-sm text-[#17211B] focus:outline-none focus:border-[#14532D]"
                >
                  {KARNATAKA_DISTRICTS.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}, {d.state}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="farmer-village"
                  className="block text-xs font-semibold text-[#334239] mb-1"
                >
                  Village / Taluk
                </label>
                <input
                  id="farmer-village"
                  type="text"
                  maxLength={80}
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="e.g., Harihar Taluk"
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-sm text-[#17211B] focus:outline-none focus:border-[#14532D]"
                />
              </div>

              <div>
                <label
                  htmlFor="farmer-pmkisan"
                  className="block text-xs font-semibold text-[#334239] mb-1"
                >
                  PM-Kisan Registration ID (Optional)
                </label>
                <input
                  id="farmer-pmkisan"
                  type="text"
                  maxLength={40}
                  value={pmKisanId}
                  onChange={(e) => setPmKisanId(e.target.value)}
                  placeholder="KA-DVG-0048291"
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-sm font-mono-tabular text-[#17211B] focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="farmer-category"
                  className="block text-xs font-semibold text-[#334239] mb-1"
                >
                  Landholding Category
                </label>
                <select
                  id="farmer-category"
                  value={farmCategory}
                  onChange={(e) => setFarmCategory(e.target.value as FarmCategory)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-sm text-[#17211B]"
                >
                  <option value="Smallholder">Smallholder</option>
                  <option value="Marginal">Marginal</option>
                  <option value="Medium">Medium</option>
                  <option value="Large">Large</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="farmer-lang"
                  className="block text-xs font-semibold text-[#334239] mb-1"
                >
                  Preferred Advisory Language
                </label>
                <select
                  id="farmer-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9F5] border border-[#DCE0D7] text-sm text-[#17211B]"
                >
                  <option value="en">English</option>
                  <option value="kn">ಕನ್ನಡ (Kannada)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>
            </div>

            {savedNotice && (
              <p className="text-xs font-medium text-[#15803D] flex items-center gap-1.5">
                <Check className="w-4 h-4 shrink-0" />
                <span>{savedNotice}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#114224] disabled:opacity-60 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {saving ? 'Saving Profile...' : 'Save & Sync Profile'}
            </button>
          </form>
        </section>
      </div>

      {/* Right: PM-Kisan & Farmer Support Schemes */}
      <div className="lg:col-span-5 space-y-5">
        <section className="bg-white border border-[#E5E7DF] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-[#17211B] font-display">
            Government Schemes & Helplines
          </h2>

          <div className="divide-y divide-[#EFF1EA]">
            {[
              {
                title: 'PM-Kisan Samman Nidhi',
                detail: '₹6,000 annual direct benefit transfer in 3 installments. Ensure eKYC and land seeding are active.',
                query: 'How do I verify my PM-Kisan 17th installment eKYC and land seeding status in Karnataka?',
              },
              {
                title: 'PMFBY Crop Insurance (Karnataka)',
                detail: 'Covers localized hailstorm, thunderstorm wash-off, and pest losses for notified crops including Paddy and Ragi.',
                query: 'How can a smallholder farmer in Karnataka claim PMFBY insurance after heavy rain damage on Paddy?',
              },
              {
                title: 'Kisan Call Centre (KCC)',
                detail: '24×7 toll-free agronomic support in Kannada, Hindi, and English at 1800-180-1551.',
                query: 'What soil health card subsidies are available for Davangere farmers?',
              },
            ].map((scheme) => (
              <div key={scheme.title} className="py-3.5 first:pt-0 last:pb-0">
                <h3 className="text-sm font-bold text-[#17211B]">{scheme.title}</h3>
                <p className="text-xs text-[#526057] mt-1 leading-relaxed">
                  {scheme.detail}
                </p>
                <button
                  type="button"
                  onClick={() => onAskSchemeQuestion(scheme.query)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Ask Kisan Saathi AI about this scheme
                </button>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[#EFF1EA] flex items-center justify-between text-xs text-[#4A584F]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#14532D]">
              <Phone className="w-3.5 h-3.5" />
              Mandi & Kisan Helpline
            </span>
            <a
              href="tel:18001801551"
              className="font-mono-tabular font-bold text-[#17211B] hover:underline"
            >
              1800-180-1551
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
