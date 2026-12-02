import React, { useState, useRef, useEffect } from 'react';
import {
  MapPin,
  ChevronDown,
  Phone,
  Leaf,
  Mic,
  Search,
  RefreshCw,
  LogIn,
  LogOut,
  CloudCheck,
  User as UserIcon,
  Menu,
  X,
} from 'lucide-react';
import { useFarmSync } from '../context/FarmSyncContext';
import { TRANSLATIONS, DEFAULT_FARMER_AVATAR } from '../data/translations';
import {
  KARNATAKA_DISTRICTS,
  calculateTotalAcres,
  formatRelativeSync,
} from '../utils/farmLogic';
import type { LanguageCode, NavTab } from '../types/farm';

interface HeaderBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onQuickAskFocus: (initialQuery?: string) => void;
}

export function HeaderBar({
  activeTab,
  onSelectTab,
  onQuickAskFocus,
}: HeaderBarProps) {
  const {
    user,
    authLoading,
    profile,
    plots,
    isOnline,
    syncState,
    lastSyncedAt,
    weatherLoading,
    loginWithGoogle,
    logout,
    setDistrict,
    setLanguage,
    refreshLiveFeeds,
  } = useFarmSync();

  const t = TRANSLATIONS[profile.language];
  const totalAcres = calculateTotalAcres(plots);
  const [quickInput, setQuickInput] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems: Array<{ id: NavTab; label: string }> = [
    { id: 'dashboard', label: t.navDashboard },
    { id: 'mandi', label: t.navMandi },
    { id: 'crop-health', label: t.navCropHealth },
    { id: 'advisories', label: t.navAdvisories },
    { id: 'kisan-kendra', label: t.navKisanKendra },
  ];

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSelectTab('dashboard');
    onQuickAskFocus(quickInput.trim());
    setQuickInput('');
  };

  const syncSummary =
    syncState === 'synced'
      ? `Synced ${formatRelativeSync(lastSyncedAt)} · ${isOnline ? 'Online' : 'Offline'}`
      : syncState === 'syncing'
      ? 'Syncing across devices...'
      : `Last updated: ${formatRelativeSync(lastSyncedAt)} · ${isOnline ? 'Online' : 'Offline'}`;

  const avatarSrc = !avatarFailed
    ? profile.photoUrl || user?.photoURL || DEFAULT_FARMER_AVATAR
    : '';

  return (
    <header className="sticky top-0 z-30 shadow-[0_1px_0_rgba(20,83,45,0.08)]">
      {/* Deep Forest Green Utility Strip (matches Stitch Kisan Saathi top utility bar) */}
      <div className="bg-[#14532D] text-[#ECFDF3] text-xs">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 min-h-9 py-1.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5">
          <div className="flex items-center gap-4 min-w-0">
            <label className="inline-flex items-center gap-1.5 font-medium cursor-pointer shrink-0">
              <MapPin className="w-3.5 h-3.5 text-[#86EFAC] shrink-0" aria-hidden="true" />
              <span className="sr-only">Select District</span>
              <select
                aria-label="Select District"
                value={profile.district}
                onChange={(e) => setDistrict(e.target.value)}
                className="bg-transparent text-white font-medium pr-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#86EFAC] rounded cursor-pointer"
              >
                {KARNATAKA_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name} className="text-[#17211B] bg-white">
                    {d.name}, {d.state}
                  </option>
                ))}
              </select>
            </label>

            <span className="hidden sm:inline text-white/30" aria-hidden="true">
              |
            </span>

            <span className="hidden sm:inline-flex items-center gap-1.5 text-[#D1FAE5] tabular-nums truncate">
              <CloudCheck className="w-3.5 h-3.5 text-[#86EFAC] shrink-0" aria-hidden="true" />
              <span>{syncSummary}</span>
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div
              role="group"
              aria-label="Language selection"
              className="inline-flex items-center gap-1 bg-white/10 rounded-md p-0.5"
            >
              {(
                [
                  { code: 'kn', label: 'ಕನ್ನಡ' },
                  { code: 'hi', label: 'हिन्दी' },
                  { code: 'en', label: 'English' },
                ] as Array<{ code: LanguageCode; label: string }>
              ).map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  aria-pressed={profile.language === lang.code}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    profile.language === lang.code
                      ? 'bg-white text-[#14532D]'
                      : 'text-[#DCFCE7] hover:text-white'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <a
              href="tel:18001801551"
              className="hidden md:inline-flex items-center gap-1.5 text-[#DCFCE7] hover:text-white transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <Phone className="w-3 h-3 text-[#86EFAC]" aria-hidden="true" />
              <span>{t.helpline}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main White Navigation Bar */}
      <div className="bg-white border-b border-[#E5E7DF]">
        <div className="max-w-[1280px] mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="inline-flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] rounded-lg cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-[#14532D] text-white inline-flex items-center justify-center shrink-0">
              <Leaf className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="text-[16px] sm:text-[17px] font-bold tracking-tight text-[#14532D] font-display">
              {t.brand}
            </span>
          </button>

          {/* Zone 2: 5 Single-Line Navigation Tabs */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-[#14532D]'
                      : 'text-[#526057] hover:text-[#17211B]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#14532D] rounded-t-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Quick Ask + Live Refresh + Farmer Profile / Google Sign-In */}
          <div className="flex items-center gap-2.5 shrink-0">
            <form
              onSubmit={handleQuickSearchSubmit}
              className="hidden xl:flex items-center bg-[#F6F6F0] border border-[#E2E4DC] focus-within:border-[#14532D] rounded-full pl-3 pr-1.5 py-1 transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-[#66756B] mr-1.5 shrink-0" aria-hidden="true" />
              <input
                type="text"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label="Quick ask Kisan Saathi AI"
                className="bg-transparent text-xs text-[#17211B] placeholder:text-[#6B7A70] w-32 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  onSelectTab('dashboard');
                  onQuickAskFocus('');
                }}
                aria-label="Open voice assistant"
                className="w-7 h-7 rounded-full bg-[#14532D] text-white inline-flex items-center justify-center hover:bg-[#114224] transition-colors cursor-pointer shrink-0"
              >
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </form>

            <button
              type="button"
              onClick={refreshLiveFeeds}
              aria-label="Refresh live weather and mandi data"
              title="Refresh live weather & APMC mandi rates"
              className="w-9 h-9 rounded-lg border border-[#E5E7DF] text-[#4A584F] hover:text-[#14532D] hover:bg-[#F6F6F0] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw
                className={`w-4 h-4 ${weatherLoading ? 'animate-spin text-[#14532D]' : ''}`}
                aria-hidden="true"
              />
            </button>

            {!user ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={loginWithGoogle}
                  disabled={authLoading}
                  aria-label={t.signInGoogle}
                  className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#114224] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {authLoading ? 'Signing in...' : t.signInGoogle}
                  </span>
                  <span className="sm:hidden">
                    {authLoading ? '...' : 'Sign In'}
                  </span>
                </button>
              </div>
            ) : (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  aria-expanded={profileMenuOpen}
                  aria-label="Open farmer profile menu"
                  className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-xl border border-[#E5E7DF] hover:border-[#C7D2C9] bg-white transition-colors cursor-pointer"
                >
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={profile.displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-8 h-8 rounded-full object-cover border border-[#D8E2DA] shrink-0"
                    />
                  ) : (
                    <span className="w-8 h-8 rounded-full bg-[#E8F3EC] text-[#14532D] inline-flex items-center justify-center shrink-0">
                      <UserIcon className="w-4 h-4" />
                    </span>
                  )}
                  <div className="hidden sm:block text-left leading-tight">
                    <div className="text-xs font-semibold text-[#17211B] max-w-[130px] truncate">
                      {profile.displayName}
                    </div>
                    <div className="text-[11px] text-[#5B6B61] tabular-nums whitespace-nowrap">
                      {profile.farmCategory} · {totalAcres} Acres
                    </div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-[#5B6B61] shrink-0" aria-hidden="true" />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-white border border-[#E2E4DC] rounded-xl shadow-lg py-2 z-40">
                    <div className="px-3.5 py-2 border-b border-[#EFEFE9]">
                      <p className="text-xs font-semibold text-[#17211B] truncate">
                        {profile.displayName}
                      </p>
                      <p className="text-[11px] text-[#5B6B61] truncate">{profile.email}</p>
                      <p className="text-[11px] text-[#15803D] font-medium mt-1">
                        {t.syncedCloud} · {profile.district}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onSelectTab('kisan-kendra');
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#17211B] hover:bg-[#F6F6F0] flex items-center gap-2 cursor-pointer"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-[#4A584F]" />
                      Edit Farmer Profile & Sync
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        logout();
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      {t.signOut}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Mobile Nav Drawer Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden w-9 h-9 rounded-lg border border-[#E5E7DF] text-[#17211B] inline-flex items-center justify-center cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="lg:hidden border-t border-[#E5E7DF] bg-white px-4 py-3 flex flex-col gap-1"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[#ECF5EF] text-[#14532D]'
                    : 'text-[#4A584F] hover:bg-[#F6F6F0]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
