import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AppState, MOTTOS, GAMES, GameId } from '../types';
import { soundService } from '../services/soundService';
import { hapticsService } from '../services/hapticsService';
import { auth, db } from '../lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { App as CapacitorApp } from '@capacitor/app';
import { getLocalDateKey } from '../utils/date';
import { Language, TranslationKey, translate, getGameTitle as resolveGameTitle } from '../i18n/translations';

export type ToastType = 'success' | 'error' | 'info' | 'streak';

export interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

// Stable module-level audio + haptics callbacks (never change identity across renders!)
const playWheelSpin = () => soundService.playWheelSpin();
const stopWheelSpin = () => soundService.stopWheelSpin();
const playBottleSpin = () => soundService.playBottleSpin();
const stopBottleSpin = () => soundService.stopBottleSpin();
const playBottleResult = () => { soundService.playBottleResult(); hapticsService.light(); };
const playCoinFlip = () => { soundService.playCoinFlip(); hapticsService.light(); };
const stopCoinFlip = () => soundService.stopCoinFlip();
const playCookieBreak = () => { soundService.playCookieBreak(); hapticsService.medium(); };
const playClick = () => { soundService.playClick(); hapticsService.light(); };
const playWin = () => { soundService.playWin(); hapticsService.success(); };
const playLose = () => { soundService.playLose(); hapticsService.error(); };
const playJackpot = () => { soundService.playJackpot(); hapticsService.success(); };
const playMusic = () => soundService.playMusic();
const playRpsRound = () => soundService.playRpsRound();
const stopRpsRound = () => soundService.stopRpsRound();
const stopAllGameSounds = () => soundService.stopAllGameSounds();

interface AppContextType extends AppState {
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastType) => void;
  dismissToast: (id: number) => void;
  setCredits: (credits: number) => void;
  useCredit: () => boolean;
  addCredits: (amount: number) => void;
  setSkipMotto: (skip: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setMusicEnabled: (enabled: boolean) => void;
  setSoundVolume: (volume: number) => void;
  setMusicVolume: (volume: number) => void;
  resetMottoPreference: () => void;
  refreshMotto: () => void;
  setLuckyImageIndex: (index: number) => void;
  setUser: (user: { name: string, email: string } | null) => void;
  setAvatarIndex: (index: number) => void;
  recordGameResult: (isWin: boolean, gameId: string) => void;
  incrementGamesPlayed: () => void;
  markFortuneAsSeen: (index: number) => void;
  setSeenFortuneIndices: (indices: number[]) => void;
  addFriend: (friendOrName: string | any) => void;
  removeFriend: (id: string) => void;
  playWheelSpin: () => void;
  stopWheelSpin: () => void;
  playBottleSpin: () => void;
  stopBottleSpin: () => void;
  playBottleResult: () => void;
  playCoinFlip: () => void;
  stopCoinFlip: () => void;
  playCookieBreak: () => void;
  playClick: () => void;
  playWin: () => void;
  playLose: () => void;
  playJackpot: () => void;
  playMusic: () => void;
  playRpsRound: () => void;
  stopRpsRound: () => void;
  stopAllGameSounds: () => void;
  setGameOrder: (order: GameId[]) => void;
  getDailyPlays: (gameId: GameId) => number;
  incrementDailyPlays: (gameId: GameId) => void;
  canClaimDailyReward: boolean;
  nextRewardDay: number;
  nextRewardCredits: number;
  isDailyRewardModalOpen: boolean;
  setDailyRewardModalOpen: (open: boolean) => void;
  claimDailyReward: (multiplier?: 1 | 2) => { streak: number; credits: number } | null;
  isPremiumActive: boolean;
  creditRegenCap: number;
  creditRegenMs: number;
  isPremiumModalOpen: boolean;
  setPremiumModalOpen: (open: boolean) => void;
  activatePremium: (plan: 'monthly' | 'yearly') => void;
  cancelPremium: () => void;
  gems: number;
  addGems: (amount: number) => void;
  convertGemsToCredits: (gemCount: number) => boolean;
  redeemCoupon: (rawCode: string) => Promise<{ ok: boolean; gems?: number; message: string }>;
  destinyWheelUnlocked: boolean;
  destinyWheelTrialUsed: boolean;
  unlockDestinyWheel: () => boolean;
  markDestinyWheelTrialUsed: () => void;
  isShopModalOpen: boolean;
  setShopModalOpen: (open: boolean) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  getGameTitle: (id: GameId) => string;
}

export const DAILY_REWARD_SCHEDULE = [
  { day: 1, credits: 1 },
  { day: 2, credits: 1 },
  { day: 3, credits: 2 },
  { day: 4, credits: 2 },
  { day: 5, credits: 2 },
  { day: 6, credits: 2 },
  { day: 7, credits: 3 },
];

export const getDailyRewardCredits = (day: number) => (day >= 7 ? 3 : day >= 3 ? 2 : 1);

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEY = 'lucky_or_not_state';
const FREE_REGEN_CAP = 1; // Free users get +1 credit when at 0 (no stacking)
const PREMIUM_REGEN_CAP = 20; // VIP users regenerate up to 20 credits
const FREE_REGEN_TIME = 20 * 60 * 1000; // 20 minutes in ms
const PREMIUM_REGEN_TIME = 5 * 60 * 1000; // 5 minutes in ms
const MONTHLY_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
const YEARLY_DURATION_MS = 365 * 24 * 60 * 60 * 1000;
export const CREDITS_PER_GEM = 20;

const filterRealFriends = (list: any): AppState['friends'] => {
  if (!Array.isArray(list)) return [];
  return list.filter((f: any) => f && !String(f.id || '').startsWith('bot_'));
};

const MOTTO_SKIP_DURATION_MS = 24 * 60 * 60 * 1000;

const isSkipMottoActive = (skipMotto?: boolean, skipMottoUntil?: number, lastMottoUpdate?: number) => {
  if (!skipMotto) return false;
  if (skipMottoUntil && skipMottoUntil > 0) {
    return Date.now() < skipMottoUntil;
  }
  // Legacy preference saved without a timestamp expires once the day changes
  if (lastMottoUpdate && lastMottoUpdate > 0) {
    return new Date().toDateString() === new Date(lastMottoUpdate).toDateString();
  }
  return false;
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const defaults: AppState = {
      credits: 15,
      lastCreditUpdate: 0,
      creditRegenActive: false,
      lastMottoUpdate: 0,
      selectedMottoIndex: 0,
      skipMotto: false,
      skipMottoUntil: 0,
      soundEnabled: true,
      musicEnabled: true,
      soundVolume: 0.33,
      musicVolume: 0.33,
      lastLuckyImageUpdate: 0,
      selectedLuckyImageIndex: null,
      luckyImageHistory: [],
      luckyImageHistoryDates: [],
      user: null,
      selectedAvatarIndex: 0,
      luckHistory: {},
      gameStats: {},
      loginStreak: 0,
      lastStreakDate: '',
      seenFortuneIndices: [],
      gamesPlayed: 0,
      creditsSpent: 0,
      friends: [],
      gameOrder: GAMES.map(g => g.id),
      dailyPlays: {},
      isPremium: false,
      premiumPlan: null,
      premiumExpiresAt: 0,
      gems: 0,
      redeemedCoupons: [],
      language: 'en',
      destinyWheelUnlocked: false,
      destinyWheelTrialUsed: false,
    };

    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const mergedFriends = filterRealFriends(parsed.friends);
        const activeSkipMotto = isSkipMottoActive(parsed.skipMotto, parsed.skipMottoUntil, parsed.lastMottoUpdate);
        return {
          ...defaults,
          ...parsed,
          friends: mergedFriends,
          skipMotto: activeSkipMotto,
          skipMottoUntil: activeSkipMotto ? (parsed.skipMottoUntil || 0) : 0,
        };
      } catch (e) {
        return defaults;
      }
    }
    return defaults;
  });

  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [isDailyRewardModalOpen, setDailyRewardModalOpen] = useState(false);
  const [isPremiumModalOpen, setPremiumModalOpen] = useState(false);
  const [isShopModalOpen, setShopModalOpen] = useState(false);

  const isPremiumActive = Boolean(
    state.isPremium && (!state.premiumExpiresAt || state.premiumExpiresAt > Date.now())
  );
  const creditRegenCap = isPremiumActive ? PREMIUM_REGEN_CAP : FREE_REGEN_CAP;
  const creditRegenMs = isPremiumActive ? PREMIUM_REGEN_TIME : FREE_REGEN_TIME;
  const language: Language =
    state.language === 'tr' || state.language === 'de' || state.language === 'fr' || state.language === 'es'
      ? state.language
      : 'en';
  const setLanguage = useCallback((lang: Language) => {
    setState(prev => ({ ...prev, language: lang }));
  }, []);
  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => translate(language, key, vars),
    [language]
  );
  const getGameTitle = useCallback(
    (id: GameId) => resolveGameTitle(language, id),
    [language]
  );

  const dismissToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts(prev => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3400);
  }, []);

  // Auth & Firestore Sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser && firebaseUser.displayName) {
        // User logged in with completed registration
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);

          const userData = {
            name: firebaseUser.displayName,
            email: firebaseUser.email || ''
          };

          let resolvedAvatarIndex = 0;

          if (userDoc.exists()) {
            // Sync from cloud to local
            const cloudData = userDoc.data();
            const mergedFriends = filterRealFriends(cloudData.friends);
            resolvedAvatarIndex = cloudData.selectedAvatarIndex || 0;

            setState(prev => {
              const activeSkipMotto = isSkipMottoActive(
                cloudData.skipMotto ?? prev.skipMotto,
                cloudData.skipMottoUntil ?? prev.skipMottoUntil,
                cloudData.lastMottoUpdate ?? prev.lastMottoUpdate
              );
              return {
                ...prev,
                ...cloudData,
                skipMotto: activeSkipMotto,
                skipMottoUntil: activeSkipMotto ? (cloudData.skipMottoUntil ?? prev.skipMottoUntil ?? 0) : 0,
                friends: mergedFriends,
                user: userData // Always use latest auth info
              };
            });
          } else {
            // First time login - START FRESH
            const freshData = {
              name: userData.name,
              credits: 15,
              lastCreditUpdate: 0,
              creditRegenActive: false,
              lastLuckyImageUpdate: 0,
              selectedLuckyImageIndex: null,
              luckyImageHistory: [],
              luckyImageHistoryDates: [],
              luckHistory: {},
              seenFortuneIndices: [],
              gamesPlayed: 0,
              creditsSpent: 0,
              friends: [],
              selectedAvatarIndex: 0
            };

            await setDoc(userDocRef, freshData, { merge: true });
            setState(prev => ({ ...prev, ...freshData, user: userData }));
          }

          // Keep minimal public profile in sync for challenges & username checks
          setDoc(
            doc(db, 'public_profiles', firebaseUser.uid),
            { name: userData.name, nameLower: userData.name.trim().toLowerCase(), avatarIndex: resolvedAvatarIndex, updatedAt: Date.now() },
            { merge: true }
          ).catch(err => console.error("Public profile sync error:", err));
        } catch (error) {
          console.error("Firestore sync error on login:", error);
          // Still set user so they can play even if Firestore fails
          setState(prev => ({
            ...prev,
            user: {
              name: firebaseUser.displayName || 'Lucky Player',
              email: firebaseUser.email || ''
            }
          }));
        }
      } else if (!firebaseUser) {
        // User logged out
        setState(prev => ({ ...prev, user: null }));
      }
      setIsInitialLoad(false);
    });

    return () => unsubscribe();
  }, []);

  // Sync to Firestore on change (Debounced)
  useEffect(() => {
    const timer = setTimeout(async () => {
      const firebaseUser = auth.currentUser;
      if (firebaseUser && !isInitialLoad && state.user) {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        await setDoc(userDocRef, {
          name: state.user.name,
          credits: state.credits,
          lastCreditUpdate: state.lastCreditUpdate,
          creditRegenActive: !!state.creditRegenActive,
          lastLuckyImageUpdate: state.lastLuckyImageUpdate,
          selectedLuckyImageIndex: state.selectedLuckyImageIndex,
          luckyImageHistory: state.luckyImageHistory || [],
          luckyImageHistoryDates: state.luckyImageHistoryDates || [],
          gamesPlayed: state.gamesPlayed,
          creditsSpent: state.creditsSpent || 0,
          friends: state.friends || [],
          selectedAvatarIndex: state.selectedAvatarIndex || 0,
          luckHistory: state.luckHistory || {},
          gameStats: state.gameStats || {},
          loginStreak: state.loginStreak || 0,
          lastStreakDate: state.lastStreakDate || '',
          isPremium: !!state.isPremium,
          premiumPlan: state.premiumPlan || null,
          premiumExpiresAt: state.premiumExpiresAt || 0,
          gems: state.gems || 0,
          redeemedCoupons: state.redeemedCoupons || [],
          seenFortuneIndices: state.seenFortuneIndices || []
        }, { merge: true }).catch(err => console.error("Firestore sync error:", err));

        await setDoc(doc(db, 'public_profiles', firebaseUser.uid), {
          name: state.user.name,
          nameLower: state.user.name.trim().toLowerCase(),
          avatarIndex: state.selectedAvatarIndex || 0,
          updatedAt: Date.now(),
        }, { merge: true }).catch(err => console.error("Public profile sync error:", err));
      }
    }, 2000); // 2 seconds debounce

    return () => clearTimeout(timer);
  }, [
    state.user, state.credits, state.lastCreditUpdate, state.creditRegenActive,
    state.gamesPlayed, state.creditsSpent, state.selectedAvatarIndex, state.luckHistory,
    state.gameStats, state.loginStreak, state.lastStreakDate,
    state.isPremium, state.premiumPlan, state.premiumExpiresAt, state.gems, state.redeemedCoupons,
    state.selectedLuckyImageIndex, state.lastLuckyImageUpdate, state.luckyImageHistory,
    state.luckyImageHistoryDates, state.seenFortuneIndices, state.friends
  ]);

  // Persist state
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    soundService.setPreferences(state.soundEnabled, state.musicEnabled, state.soundVolume, state.musicVolume);
    hapticsService.setEnabled(state.soundEnabled);
  }, [state]);

  // Daily Login Streak & Claimable Bonus Credits
  const nowForStreak = new Date();
  const todayStreakKey = getLocalDateKey(nowForStreak);
  const yesterdayForStreak = new Date(nowForStreak);
  yesterdayForStreak.setDate(nowForStreak.getDate() - 1);
  const yesterdayStreakKey = getLocalDateKey(yesterdayForStreak);

  const canClaimDailyReward = !isInitialLoad && !!state.user && state.lastStreakDate !== todayStreakKey;
  const isConsecutiveStreak = state.lastStreakDate === yesterdayStreakKey;
  const nextRewardDay = canClaimDailyReward
    ? (isConsecutiveStreak ? (state.loginStreak || 0) + 1 : 1)
    : (state.loginStreak || 1);
  const nextRewardCredits = getDailyRewardCredits(nextRewardDay);

  const claimDailyReward = useCallback((multiplier: 1 | 2 = 1) => {
    const now = new Date();
    const todayStr = getLocalDateKey(now);
    if (!state.user || state.lastStreakDate === todayStr) return null;

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const yesterdayStr = getLocalDateKey(yesterday);

    const isConsecutive = state.lastStreakDate === yesterdayStr;
    const nextStreak = isConsecutive ? (state.loginStreak || 0) + 1 : 1;
    const bonusCredits = getDailyRewardCredits(nextStreak) * multiplier;

    setState(prev => {
      const nextCredits = prev.credits + bonusCredits;
      const reachedMax = nextCredits >= creditRegenCap;
      return {
        ...prev,
        loginStreak: nextStreak,
        lastStreakDate: todayStr,
        credits: nextCredits,
        creditRegenActive: reachedMax ? false : !!prev.creditRegenActive,
        lastCreditUpdate: reachedMax ? 0 : prev.lastCreditUpdate,
      };
    });

    if (nextStreak >= 7) {
      playJackpot();
    } else {
      playWin();
    }

    return { streak: nextStreak, credits: bonusCredits };
  }, [state.user, state.lastStreakDate, state.loginStreak]);

  // Handle App Background/Foreground state
  useEffect(() => {
    const listener = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        soundService.pauseMusic();
        soundService.stopAllGameSounds();
      } else {
        if (state.musicEnabled) {
          soundService.playMusic();
        }
      }
    });

    return () => {
      listener.then(l => l.remove());
    };
  }, [state.musicEnabled]);

  // Credit regeneration:
  // - Free: only when credits reach 0 -> +1 credit after 20 minutes (does not stack past 1)
  // - VIP Premium: whenever credits < 20 -> +1 credit every 5 minutes up to 20 credits
  useEffect(() => {
    const shouldRegen = isPremiumActive
      ? state.credits < PREMIUM_REGEN_CAP
      : state.credits <= 0;

    if (!shouldRegen) {
      if (state.creditRegenActive || state.lastCreditUpdate) {
        setState(prev => ({
          ...prev,
          creditRegenActive: false,
          lastCreditUpdate: 0,
        }));
      }
      return;
    }

    // Ensure timestamp is initialized
    if (!state.lastCreditUpdate || !state.creditRegenActive) {
      setState(prev => ({
        ...prev,
        creditRegenActive: true,
        lastCreditUpdate: prev.lastCreditUpdate || Date.now(),
      }));
      return;
    }

    const checkRegen = () => {
      const now = Date.now();
      const timePassed = now - state.lastCreditUpdate;

      if (timePassed >= creditRegenMs && state.credits < creditRegenCap) {
        const creditsToAdd = Math.floor(timePassed / creditRegenMs);
        const newCredits = Math.min(creditRegenCap, state.credits + creditsToAdd);
        const reachedCap = newCredits >= creditRegenCap;
        const newLastUpdate = reachedCap ? 0 : state.lastCreditUpdate + creditsToAdd * creditRegenMs;

        setState(prev => ({
          ...prev,
          credits: newCredits,
          lastCreditUpdate: newLastUpdate,
          creditRegenActive: !reachedCap,
        }));
      }
    };

    checkRegen();
    const interval = setInterval(checkRegen, 5000);
    return () => clearInterval(interval);
  }, [state.credits, state.lastCreditUpdate, state.creditRegenActive, isPremiumActive, creditRegenCap, creditRegenMs]);

  const refreshMotto = () => {
    const now = Date.now();
    setState(prev => {
      const isSameDay = prev.lastMottoUpdate > 0 && new Date(now).toDateString() === new Date(prev.lastMottoUpdate).toDateString();
      const activeSkip = isSkipMottoActive(prev.skipMotto, prev.skipMottoUntil, prev.lastMottoUpdate);

      if (isSameDay && activeSkip === prev.skipMotto) {
        return prev;
      }

      return {
        ...prev,
        selectedMottoIndex: isSameDay ? prev.selectedMottoIndex : Math.floor(Math.random() * MOTTOS.length),
        lastMottoUpdate: isSameDay ? prev.lastMottoUpdate : now,
        skipMotto: activeSkip,
        skipMottoUntil: activeSkip ? (prev.skipMottoUntil || 0) : 0,
      };
    });
  };

  const setCredits = (credits: number) =>
    setState(prev => {
      const needsRegen = isPremiumActive ? credits < PREMIUM_REGEN_CAP : credits <= 0;
      return {
        ...prev,
        credits,
        creditRegenActive: needsRegen,
        lastCreditUpdate: needsRegen
          ? (prev.creditRegenActive && prev.lastCreditUpdate ? prev.lastCreditUpdate : Date.now())
          : 0,
      };
    });
  
  const useCredit = () => {
    if (state.credits > 0) {
      setState(prev => {
        const nextCredits = prev.credits - 1;
        const shouldStartRegen = isPremiumActive ? nextCredits < PREMIUM_REGEN_CAP : nextCredits === 0;
        return { 
          ...prev, 
          credits: nextCredits,
          creditsSpent: (prev.creditsSpent || 0) + 1,
          creditRegenActive: shouldStartRegen ? true : !!prev.creditRegenActive,
          lastCreditUpdate: shouldStartRegen && !prev.creditRegenActive ? Date.now() : prev.lastCreditUpdate
        };
      });
      return true;
    }
    return false;
  };

  const addCredits = (amount: number) => {
    setState(prev => {
      const nextCredits = prev.credits + amount;
      const reachedCap = nextCredits >= creditRegenCap;
      return {
        ...prev,
        credits: nextCredits,
        creditRegenActive: reachedCap ? false : !!prev.creditRegenActive,
        lastCreditUpdate: reachedCap ? 0 : prev.lastCreditUpdate,
      };
    });
  };

  const activatePremium = (plan: 'monthly' | 'yearly') => {
    const duration = plan === 'yearly' ? YEARLY_DURATION_MS : MONTHLY_DURATION_MS;
    const expiresAt = Date.now() + duration;
    setState(prev => {
      const nextCredits = Math.max(prev.credits, PREMIUM_REGEN_CAP);
      return {
        ...prev,
        isPremium: true,
        premiumPlan: plan,
        premiumExpiresAt: expiresAt,
        credits: nextCredits,
        creditRegenActive: false,
        lastCreditUpdate: 0,
      };
    });
    playJackpot();
    showToast(
      plan === 'yearly'
        ? 'Welcome to Lucky VIP (Yearly)! 20 Credits & Ad-Free unlocked!'
        : 'Welcome to Lucky VIP (Monthly)! 20 Credits & Ad-Free unlocked!',
      'success'
    );
  };

  const cancelPremium = () => {
    setState(prev => ({
      ...prev,
      isPremium: false,
      premiumPlan: null,
      premiumExpiresAt: 0,
    }));
    showToast('VIP membership deactivated.', 'info');
  };

  const addGems = (amount: number) => {
    if (amount <= 0) return;
    setState(prev => ({
      ...prev,
      gems: (prev.gems || 0) + amount,
    }));
    playWin();
    showToast(`+${amount} Gems added to your balance!`, 'success');
  };

  const convertGemsToCredits = (gemCount: number) => {
    const currentGems = state.gems || 0;
    if (gemCount <= 0 || currentGems < gemCount) {
      showToast('Not enough Gems!', 'error');
      return false;
    }
    const gainedCredits = gemCount * CREDITS_PER_GEM;
    setState(prev => {
      const nextCredits = prev.credits + gainedCredits;
      const reachedCap = nextCredits >= creditRegenCap;
      return {
        ...prev,
        gems: (prev.gems || 0) - gemCount,
        credits: nextCredits,
        creditRegenActive: reachedCap ? false : !!prev.creditRegenActive,
        lastCreditUpdate: reachedCap ? 0 : prev.lastCreditUpdate,
      };
    });
    playWin();
    showToast(`Converted ${gemCount} Gem${gemCount > 1 ? 's' : ''} → +${gainedCredits} Credits!`, 'success');
    return true;
  };

  const DESTINY_WHEEL_COST_GEMS = 25;

  const unlockDestinyWheel = (): boolean => {
    if (state.destinyWheelUnlocked) return true;
    const currentGems = state.gems || 0;
    if (currentGems < DESTINY_WHEEL_COST_GEMS) {
      return false;
    }
    setState(prev => ({
      ...prev,
      gems: (prev.gems || 0) - DESTINY_WHEEL_COST_GEMS,
      destinyWheelUnlocked: true,
    }));
    playJackpot();
    return true;
  };

  const markDestinyWheelTrialUsed = () => {
    setState(prev => (prev.destinyWheelTrialUsed ? prev : { ...prev, destinyWheelTrialUsed: true }));
  };

  const redeemCoupon = async (rawCode: string): Promise<{ ok: boolean; gems?: number; message: string }> => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      return { ok: false, message: 'Please enter a coupon code.' };
    }

    // Built-in unlimited-use coupon
    if (code === 'MATALAY06') {
      const rewardGems = 100;
      setState(prev => ({
        ...prev,
        gems: (prev.gems || 0) + rewardGems,
      }));
      playJackpot();
      showToast(`Coupon redeemed! +${rewardGems} Gems added!`, 'success');
      return { ok: true, gems: rewardGems, message: `+${rewardGems} Gems added to your balance!` };
    }

    const used = state.redeemedCoupons || [];
    if (used.includes(code)) {
      return { ok: false, message: 'You have already redeemed this coupon.' };
    }

    try {
      const couponSnap = await getDoc(doc(db, 'coupons', code));
      if (!couponSnap.exists()) {
        return { ok: false, message: 'Invalid coupon code.' };
      }

      const data = couponSnap.data();
      if (data.active === false) {
        return { ok: false, message: 'This coupon is no longer active.' };
      }
      if (data.expiresAt && Number(data.expiresAt) < Date.now()) {
        return { ok: false, message: 'This coupon has expired.' };
      }

      const rewardGems = Number(data.gems) || 0;
      if (rewardGems <= 0) {
        return { ok: false, message: 'Invalid coupon reward.' };
      }

      setState(prev => ({
        ...prev,
        gems: (prev.gems || 0) + rewardGems,
        redeemedCoupons: [...(prev.redeemedCoupons || []), code],
      }));
      playJackpot();
      showToast(`Coupon redeemed! +${rewardGems} Gems added!`, 'success');
      return { ok: true, gems: rewardGems, message: `+${rewardGems} Gems added to your balance!` };
    } catch (err) {
      console.error('Coupon redeem error:', err);
      return { ok: false, message: 'Could not verify coupon. Please try again.' };
    }
  };

  const setSkipMotto = (skip: boolean) => setState(prev => ({
    ...prev,
    skipMotto: skip,
    skipMottoUntil: skip ? Date.now() + MOTTO_SKIP_DURATION_MS : 0,
  }));
  const setSoundEnabled = (enabled: boolean) => setState(prev => ({ ...prev, soundEnabled: enabled }));
  const setMusicEnabled = (enabled: boolean) => setState(prev => ({ ...prev, musicEnabled: enabled }));
  const setSoundVolume = (volume: number) => setState(prev => ({ ...prev, soundVolume: volume }));
  const setMusicVolume = (volume: number) => setState(prev => ({ ...prev, musicVolume: volume }));
  const resetMottoPreference = () => setState(prev => ({ ...prev, skipMotto: false, skipMottoUntil: 0, lastMottoUpdate: 0 }));

  const setLuckyImageIndex = (index: number) => {
    const today = getLocalDateKey();
    setState(prev => {
      const newHistory = [index, ...(prev.luckyImageHistory || [])].slice(0, 5);
      const newHistoryDates = [today, ...(prev.luckyImageHistoryDates || [])].slice(0, 5);
      return {
        ...prev,
        selectedLuckyImageIndex: index,
        lastLuckyImageUpdate: Date.now(),
        luckyImageHistory: newHistory,
        luckyImageHistoryDates: newHistoryDates,
      };
    });
  };

  const setUser = (user: { name: string, email: string } | null) => {
    if (user === null) {
      signOut(auth).catch(err => console.error("Sign out error:", err));
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('remembered_email');
      setState(prev => ({ ...prev, user: null }));
      return;
    }
    setState(prev => ({ ...prev, user }));
  };

  const setAvatarIndex = (index: number) => setState(prev => ({ ...prev, selectedAvatarIndex: index }));

  const recordGameResult = (isWin: boolean, gameId: string) => {
    if (gameId === 'cookies') return;
    const today = getLocalDateKey();
    setState(prev => {
      const history = { ...prev.luckHistory };
      const todayStats = history[today] || { wins: 0, total: 0 };
      history[today] = {
        wins: todayStats.wins + (isWin ? 1 : 0),
        total: todayStats.total + 1,
      };
      const nextGameStats = { ...(prev.gameStats || {}) };
      const prevGame = nextGameStats[gameId] || { wins: 0, total: 0 };
      nextGameStats[gameId] = {
        wins: prevGame.wins + (isWin ? 1 : 0),
        total: prevGame.total + 1,
      };
      return { ...prev, luckHistory: history, gameStats: nextGameStats };
    });
  };

  const incrementGamesPlayed = () => setState(prev => ({ ...prev, gamesPlayed: prev.gamesPlayed + 1 }));

  const markFortuneAsSeen = (index: number) => {
    setState(prev => ({
      ...prev,
      seenFortuneIndices: [...new Set([...(prev.seenFortuneIndices || []), index])]
    }));
  };

  const setSeenFortuneIndices = (indices: number[]) => setState(prev => ({ ...prev, seenFortuneIndices: indices }));

  const addFriend = (friendOrName: string | any) => {
    let newFriend;
    if (typeof friendOrName === 'string') {
      const avatarColors = ['bg-blue-500', 'bg-pink-500', 'bg-purple-500', 'bg-green-500', 'bg-amber-500', 'bg-rose-500', 'bg-cyan-500', 'bg-indigo-500', 'bg-teal-500', 'bg-fuchsia-500'];
      newFriend = {
        id: `friend_${Date.now()}`,
        name: friendOrName,
        isOnline: Math.random() > 0.5,
        avatarColor: avatarColors[Math.floor(Math.random() * avatarColors.length)]
      };
    } else {
      newFriend = friendOrName;
    }

    setState(prev => ({
      ...prev,
      friends: [...(prev.friends || []), newFriend]
    }));
  };

  const removeFriend = (id: string) => {
    setState(prev => ({
      ...prev,
      friends: (prev.friends || []).filter(f => f.id !== id)
    }));
  };

  const setGameOrder = (order: GameId[]) => {
    setState(prev => ({ ...prev, gameOrder: order }));
  };

  const getDailyPlays = (gameId: GameId): number => {
    const today = getLocalDateKey();
    const record = state.dailyPlays[gameId];
    if (record && record.date === today) {
      return record.count;
    }
    return 0;
  };

  const incrementDailyPlays = (gameId: GameId) => {
    const today = getLocalDateKey();
    setState(prev => {
      const record = prev.dailyPlays[gameId];
      const newCount = (record && record.date === today) ? record.count + 1 : 1;
      return {
        ...prev,
        dailyPlays: {
          ...prev.dailyPlays,
          [gameId]: { date: today, count: newCount }
        }
      };
    });
  };

  return (
    <AppContext.Provider value={{
      ...state,
      toasts,
      showToast,
      dismissToast,
      setCredits,
      useCredit,
      addCredits,
      setSkipMotto,
      setSoundEnabled,
      setMusicEnabled,
      setSoundVolume,
      setMusicVolume,
      resetMottoPreference,
      refreshMotto,
      setLuckyImageIndex,
      setUser,
      setAvatarIndex,
      recordGameResult,
      incrementGamesPlayed,
      markFortuneAsSeen,
      setSeenFortuneIndices,
      addFriend,
      removeFriend,
      playWheelSpin,
      stopWheelSpin,
      playBottleSpin,
      stopBottleSpin,
      playBottleResult,
      playCoinFlip,
      stopCoinFlip,
      playCookieBreak,
      playClick,
      playWin,
      playLose,
      playJackpot,
      playMusic,
      playRpsRound,
      stopRpsRound,
      stopAllGameSounds,
      setGameOrder,
      getDailyPlays,
      incrementDailyPlays,
      canClaimDailyReward,
      nextRewardDay,
      nextRewardCredits,
      isDailyRewardModalOpen,
      setDailyRewardModalOpen,
      claimDailyReward,
      isPremiumActive,
      creditRegenCap,
      creditRegenMs,
      isPremiumModalOpen,
      setPremiumModalOpen,
      activatePremium,
      cancelPremium,
      gems: state.gems || 0,
      addGems,
      convertGemsToCredits,
      redeemCoupon,
      destinyWheelUnlocked: Boolean(state.destinyWheelUnlocked),
      destinyWheelTrialUsed: Boolean(state.destinyWheelTrialUsed),
      unlockDestinyWheel,
      markDestinyWheelTrialUsed,
      isShopModalOpen,
      setShopModalOpen,
      language,
      setLanguage,
      t,
      getGameTitle,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within AppProvider');
  return context;
};
