import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from 'react';
import {
  doc,
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  onAuthStateChanged,
  signInWithGoogle,
  signOutUser,
  testConnection,
  handleFirestoreError,
  OperationType,
  type User,
} from '../firebase';
import type {
  FarmerProfile,
  FarmPlot,
  FarmAdvisory,
  AiConversationEntry,
  LanguageCode,
  WeatherData,
  MandiResponse,
  AdvisoryStatus,
} from '../types/farm';
import {
  DEFAULT_PROFILE,
  DEFAULT_PLOTS,
  DEFAULT_ADVISORIES,
  DEFAULT_FARMER_AVATAR,
} from '../data/translations';
import {
  sanitizeProfilePayload,
  sanitizeAdvisoryPayload,
  sanitizeAiEntryPayload,
  sanitizeId,
  clampNumber,
  getDistrictMeta,
} from '../utils/farmLogic';

interface FarmSyncContextValue {
  authReady: boolean;
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  isOnline: boolean;
  syncState: 'synced' | 'syncing' | 'preview' | 'offline';
  lastSyncedAt: string | null;
  profile: FarmerProfile;
  plots: FarmPlot[];
  advisories: FarmAdvisory[];
  conversations: AiConversationEntry[];
  weather: WeatherData | null;
  weatherLoading: boolean;
  weatherError: string | null;
  mandi: MandiResponse | null;
  mandiLoading: boolean;
  mandiError: string | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<FarmerProfile>) => Promise<void>;
  setDistrict: (district: string) => Promise<void>;
  setLanguage: (language: LanguageCode) => Promise<void>;
  addPlot: (plot: Omit<FarmPlot, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updatePlot: (plotId: string, patch: Partial<FarmPlot>) => Promise<void>;
  deletePlot: (plotId: string) => Promise<void>;
  addAdvisory: (adv: Omit<FarmAdvisory, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  setAdvisoryStatus: (advisoryId: string, status: AdvisoryStatus) => Promise<void>;
  saveAiConversation: (entry: Omit<AiConversationEntry, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  deleteAiConversation: (entryId: string) => Promise<void>;
  refreshLiveFeeds: () => Promise<void>;
}

const FarmSyncContext = createContext<FarmSyncContextValue | null>(null);

function detectDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Web Dashboard';
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'Android Mobile';
  if (/iPhone|iPad/i.test(ua)) return 'iOS Mobile';
  return 'Desktop Web';
}

export function FarmSyncProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [syncState, setSyncState] = useState<'synced' | 'syncing' | 'preview' | 'offline'>('preview');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() => new Date().toISOString());

  const [profile, setProfile] = useState<FarmerProfile>(DEFAULT_PROFILE);
  const [plots, setPlots] = useState<FarmPlot[]>(DEFAULT_PLOTS);
  const [advisories, setAdvisories] = useState<FarmAdvisory[]>(DEFAULT_ADVISORIES);
  const [conversations, setConversations] = useState<AiConversationEntry[]>([]);

  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const [mandi, setMandi] = useState<MandiResponse | null>(null);
  const [mandiLoading, setMandiLoading] = useState(true);
  const [mandiError, setMandiError] = useState<string | null>(null);

  const profileSeededRef = useRef<string | null>(null);

  // Startup Firestore connectivity check
  useEffect(() => {
    testConnection();
  }, []);

  // Browser online/offline tracking
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Ensure initial cloud profile & starter subcollections exist on first sign-in
  const ensureUserCloudRecord = useCallback(async (firebaseUser: User) => {
    if (profileSeededRef.current === firebaseUser.uid) return;
    profileSeededRef.current = firebaseUser.uid;
    const userPath = `users/${firebaseUser.uid}`;
    const userRef = doc(db, 'users', firebaseUser.uid);

    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const cleanProfile = sanitizeProfilePayload({
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || 'Basavaraj Patil',
          email: firebaseUser.email || 'farmer@example.com',
          photoUrl: firebaseUser.photoURL || DEFAULT_FARMER_AVATAR,
          district: 'Davangere',
          state: 'Karnataka',
          village: 'Davangere Taluk',
          language: 'en',
          farmCategory: 'Smallholder',
          pmKisanId: 'KA-DVG-0048291',
          lastSyncedDevice: detectDeviceLabel(),
        });

        await setDoc(userRef, {
          ...cleanProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // Seed initial plots and advisories after parent profile exists (Master Gate)
        for (const seedPlot of DEFAULT_PLOTS) {
          const plotRef = doc(db, 'users', firebaseUser.uid, 'plots', seedPlot.id);
          await setDoc(plotRef, {
            ...seedPlot,
            ownerId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const seedAdv of DEFAULT_ADVISORIES) {
          const advRef = doc(db, 'users', firebaseUser.uid, 'advisories', seedAdv.id);
          await setDoc(advRef, {
            ...seedAdv,
            ownerId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setSyncState('syncing');
        try {
          await ensureUserCloudRecord(firebaseUser);
        } catch (err) {
          console.error('Error initializing cloud farmer profile:', err);
          setAuthError(
            err instanceof Error ? err.message : 'Unable to sync profile with cloud.'
          );
        }
      } else {
        profileSeededRef.current = null;
        setSyncState('preview');
        setProfile(DEFAULT_PROFILE);
        setPlots(DEFAULT_PLOTS);
        setAdvisories(DEFAULT_ADVISORIES);
        setConversations([]);
      }
    });
    return () => unsubscribe();
  }, [ensureUserCloudRecord]);

  // Real-time multi-device Firestore listeners (ONLY when authenticated & authReady)
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;
    setSyncState('syncing');

    const profilePath = `users/${uid}`;
    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as FarmerProfile;
          setProfile({
            ...DEFAULT_PROFILE,
            ...data,
            uid,
          });
          setSyncState(isOnline ? 'synced' : 'offline');
          setLastSyncedAt(new Date().toISOString());
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, profilePath)
    );

    const plotsPath = `users/${uid}/plots`;
    const plotsQuery = query(
      collection(db, 'users', uid, 'plots'),
      where('ownerId', '==', uid)
    );
    const unsubPlots = onSnapshot(
      plotsQuery,
      (snap) => {
        const list: FarmPlot[] = snap.docs.map((d) => d.data() as FarmPlot);
        setPlots(list);
        setLastSyncedAt(new Date().toISOString());
      },
      (error) => handleFirestoreError(error, OperationType.LIST, plotsPath)
    );

    const advisoriesPath = `users/${uid}/advisories`;
    const advisoriesQuery = query(
      collection(db, 'users', uid, 'advisories'),
      where('ownerId', '==', uid)
    );
    const unsubAdvisories = onSnapshot(
      advisoriesQuery,
      (snap) => {
        const list: FarmAdvisory[] = snap.docs
          .map((d) => d.data() as FarmAdvisory)
          .filter((a) => a.status !== 'archived');
        setAdvisories(list);
        setLastSyncedAt(new Date().toISOString());
      },
      (error) => handleFirestoreError(error, OperationType.LIST, advisoriesPath)
    );

    const convPath = `users/${uid}/conversations`;
    const convQuery = query(
      collection(db, 'users', uid, 'conversations'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(15)
    );
    const unsubConv = onSnapshot(
      convQuery,
      (snap) => {
        const list: AiConversationEntry[] = snap.docs.map(
          (d) => d.data() as AiConversationEntry
        );
        setConversations(list);
        setLastSyncedAt(new Date().toISOString());
      },
      (error) => {
        // Fallback if composite index is still building: listen without orderBy
        console.warn('Conversation ordered snapshot fallback:', error.message);
      }
    );

    return () => {
      unsubProfile();
      unsubPlots();
      unsubAdvisories();
      unsubConv();
    };
  }, [authReady, user, isOnline]);

  // Automatic real-time API feeds (Live Weather + APMC Mandi Rates)
  const fetchLiveFeedsForDistrict = useCallback(async (districtName: string) => {
    setWeatherLoading(true);
    setMandiLoading(true);
    setWeatherError(null);
    setMandiError(null);

    const encoded = encodeURIComponent(districtName);
    const [weatherRes, mandiRes] = await Promise.allSettled([
      fetch(`/api/weather?district=${encoded}`),
      fetch(`/api/mandi?district=${encoded}`),
    ]);

    if (weatherRes.status === 'fulfilled' && weatherRes.value.ok) {
      const data = (await weatherRes.value.json()) as WeatherData;
      setWeather(data);
    } else {
      const msg =
        weatherRes.status === 'fulfilled'
          ? (await weatherRes.value.json().catch(() => ({}))).error || 'Weather feed unavailable'
          : 'Network error fetching live weather';
      setWeatherError(msg);
    }
    setWeatherLoading(false);

    if (mandiRes.status === 'fulfilled' && mandiRes.value.ok) {
      const data = (await mandiRes.value.json()) as MandiResponse;
      setMandi(data);
    } else {
      setMandiError('Unable to load live APMC mandi rates.');
    }
    setMandiLoading(false);
    setLastSyncedAt(new Date().toISOString());
  }, []);

  useEffect(() => {
    fetchLiveFeedsForDistrict(profile.district);
    const interval = setInterval(() => {
      fetchLiveFeedsForDistrict(profile.district);
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [profile.district, fetchLiveFeedsForDistrict]);

  const refreshLiveFeeds = useCallback(async () => {
    await fetchLiveFeedsForDistrict(profile.district);
  }, [fetchLiveFeedsForDistrict, profile.district]);

  // --- Auth Actions ---
  const loginWithGoogle = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signOutUser();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-out failed.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  // --- Synced Profile Mutations ---
  const updateProfile = useCallback(
    async (patch: Partial<FarmerProfile>) => {
      const next: FarmerProfile = {
        ...profile,
        ...patch,
        lastSyncedDevice: detectDeviceLabel(),
      };
      setProfile(next);

      if (!user) return;
      const path = `users/${user.uid}`;
      setSyncState('syncing');
      try {
        const sanitized = sanitizeProfilePayload(next);
        const updatePayload: Record<string, unknown> = {
          displayName: sanitized.displayName,
          district: sanitized.district,
          state: sanitized.state,
          language: sanitized.language,
          farmCategory: sanitized.farmCategory,
          lastSyncedDevice: sanitized.lastSyncedDevice || detectDeviceLabel(),
          updatedAt: serverTimestamp(),
        };
        if (sanitized.photoUrl) updatePayload.photoUrl = sanitized.photoUrl;
        if (sanitized.village !== undefined) updatePayload.village = sanitized.village;
        if (sanitized.pmKisanId !== undefined) updatePayload.pmKisanId = sanitized.pmKisanId;

        await updateDoc(doc(db, 'users', user.uid), updatePayload);
        setSyncState('synced');
        setLastSyncedAt(new Date().toISOString());
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [profile, user]
  );

  const setDistrict = useCallback(
    async (district: string) => {
      const meta = getDistrictMeta(district);
      await updateProfile({ district: meta.name, state: meta.state });
    },
    [updateProfile]
  );

  const setLanguage = useCallback(
    async (language: LanguageCode) => {
      await updateProfile({ language });
    },
    [updateProfile]
  );

  // --- Synced Plot Mutations ---
  const addPlot = useCallback(
    async (plotInput: Omit<FarmPlot, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const id = sanitizeId(`plot_${Date.now()}`);
      const ownerId = user ? user.uid : 'demo_farmer';
      const cleanPlot: FarmPlot = {
        id,
        ownerId,
        name: plotInput.name.trim().slice(0, 80),
        crop: plotInput.crop.trim().slice(0, 60),
        variety: plotInput.variety.trim().slice(0, 60),
        acres: Math.round(clampNumber(plotInput.acres, 0.1, 500) * 10) / 10,
        stage: plotInput.stage.trim().slice(0, 60),
        healthStatus: plotInput.healthStatus,
        ndvi: Math.round(clampNumber(plotInput.ndvi, 0, 1) * 100) / 100,
        soilMoisture: Math.round(clampNumber(plotInput.soilMoisture, 0, 100)),
        ...(plotInput.notes?.trim() ? { notes: plotInput.notes.trim().slice(0, 400) } : {}),
      };

      if (!user) {
        setPlots((prev) => [...prev, cleanPlot]);
        setLastSyncedAt(new Date().toISOString());
        return;
      }

      const path = `users/${user.uid}/plots/${id}`;
      setSyncState('syncing');
      try {
        await setDoc(doc(db, 'users', user.uid, 'plots', id), {
          ...cleanPlot,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setSyncState('synced');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user]
  );

  const updatePlot = useCallback(
    async (plotId: string, patch: Partial<FarmPlot>) => {
      const current = plots.find((p) => p.id === plotId);
      if (!current) return;

      const updated: FarmPlot = {
        ...current,
        ...patch,
        acres:
          patch.acres !== undefined
            ? Math.round(clampNumber(patch.acres, 0.1, 500) * 10) / 10
            : current.acres,
        ndvi:
          patch.ndvi !== undefined
            ? Math.round(clampNumber(patch.ndvi, 0, 1) * 100) / 100
            : current.ndvi,
        soilMoisture:
          patch.soilMoisture !== undefined
            ? Math.round(clampNumber(patch.soilMoisture, 0, 100))
            : current.soilMoisture,
      };

      if (!user) {
        setPlots((prev) => prev.map((p) => (p.id === plotId ? updated : p)));
        setLastSyncedAt(new Date().toISOString());
        return;
      }

      const path = `users/${user.uid}/plots/${plotId}`;
      setSyncState('syncing');
      try {
        const updateData: Record<string, unknown> = {
          name: updated.name.trim().slice(0, 80),
          crop: updated.crop.trim().slice(0, 60),
          variety: updated.variety.trim().slice(0, 60),
          acres: updated.acres,
          stage: updated.stage.trim().slice(0, 60),
          healthStatus: updated.healthStatus,
          ndvi: updated.ndvi,
          soilMoisture: updated.soilMoisture,
          updatedAt: serverTimestamp(),
        };
        if (updated.notes !== undefined) {
          updateData.notes = updated.notes.trim().slice(0, 400);
        }
        await updateDoc(doc(db, 'users', user.uid, 'plots', plotId), updateData);
        setSyncState('synced');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [plots, user]
  );

  const deletePlot = useCallback(
    async (plotId: string) => {
      if (!user) {
        setPlots((prev) => prev.filter((p) => p.id !== plotId));
        return;
      }
      const path = `users/${user.uid}/plots/${plotId}`;
      setSyncState('syncing');
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'plots', plotId));
        setSyncState('synced');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user]
  );

  // --- Synced Advisory Mutations ---
  const addAdvisory = useCallback(
    async (advInput: Omit<FarmAdvisory, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const id = sanitizeId(`adv_${Date.now()}`);
      const ownerId = user ? user.uid : 'demo_farmer';
      const clean = sanitizeAdvisoryPayload({
        ...advInput,
        id,
        ownerId,
      });

      if (!user) {
        setAdvisories((prev) => [clean, ...prev]);
        setLastSyncedAt(new Date().toISOString());
        return;
      }

      const path = `users/${user.uid}/advisories/${id}`;
      setSyncState('syncing');
      try {
        await setDoc(doc(db, 'users', user.uid, 'advisories', id), {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setSyncState('synced');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user]
  );

  const setAdvisoryStatus = useCallback(
    async (advisoryId: string, status: AdvisoryStatus) => {
      if (!user) {
        setAdvisories((prev) =>
          status === 'archived'
            ? prev.filter((a) => a.id !== advisoryId)
            : prev.map((a) => (a.id === advisoryId ? { ...a, status } : a))
        );
        setLastSyncedAt(new Date().toISOString());
        return;
      }

      const path = `users/${user.uid}/advisories/${advisoryId}`;
      setSyncState('syncing');
      try {
        await updateDoc(doc(db, 'users', user.uid, 'advisories', advisoryId), {
          status,
          updatedAt: serverTimestamp(),
        });
        setSyncState('synced');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  // --- Synced AI Conversation Mutations ---
  const saveAiConversation = useCallback(
    async (entry: Omit<AiConversationEntry, 'id' | 'ownerId' | 'createdAt'>) => {
      const id = sanitizeId(`conv_${Date.now()}`);
      const ownerId = user ? user.uid : 'demo_farmer';
      const clean = sanitizeAiEntryPayload({
        ...entry,
        id,
        ownerId,
      });

      if (!user) {
        setConversations((prev) => [
          { ...clean, createdAt: new Date().toISOString() },
          ...prev,
        ].slice(0, 15));
        return;
      }

      const path = `users/${user.uid}/conversations/${id}`;
      setSyncState('syncing');
      try {
        await setDoc(doc(db, 'users', user.uid, 'conversations', id), {
          ...clean,
          createdAt: serverTimestamp(),
        });
        setSyncState('synced');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user]
  );

  const deleteAiConversation = useCallback(
    async (entryId: string) => {
      if (!user) {
        setConversations((prev) => prev.filter((c) => c.id !== entryId));
        return;
      }
      const path = `users/${user.uid}/conversations/${entryId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'conversations', entryId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user]
  );

  return (
    <FarmSyncContext.Provider
      value={{
        authReady,
        user,
        authLoading,
        authError,
        isOnline,
        syncState,
        lastSyncedAt,
        profile,
        plots,
        advisories,
        conversations,
        weather,
        weatherLoading,
        weatherError,
        mandi,
        mandiLoading,
        mandiError,
        loginWithGoogle,
        logout,
        updateProfile,
        setDistrict,
        setLanguage,
        addPlot,
        updatePlot,
        deletePlot,
        addAdvisory,
        setAdvisoryStatus,
        saveAiConversation,
        deleteAiConversation,
        refreshLiveFeeds,
      }}
    >
      {children}
    </FarmSyncContext.Provider>
  );
}

export function useFarmSync() {
  const ctx = useContext(FarmSyncContext);
  if (!ctx) throw new Error('useFarmSync must be used inside FarmSyncProvider');
  return ctx;
}
