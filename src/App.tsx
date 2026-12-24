/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AppProvider, useAppContext } from './context/AppContext';
import { SocketProvider } from './context/SocketContext';
import DevSplashPage from './pages/DevSplashPage';
import SplashPage from './pages/SplashPage';
import RegistrationPage from './pages/RegistrationPage';
import MottoPage from './pages/MottoPage';
import GamesPage from './pages/GamesPage';
import GameDetailPage from './pages/GameDetailPage';
import SettingsPage from './pages/SettingsPage';
import UserPage from './pages/UserPage';
import NumberGeneratorPage from './pages/NumberGeneratorPage';
import AdModal from './components/AdModal';
import { GameId } from './types';
import GlobalInvitations from './components/GlobalInvitations';
import ChallengeModal from './components/ChallengeModal';
import DailyLoginRewardModal from './components/DailyLoginRewardModal';
import AppUpdateModal from './components/AppUpdateModal';
import PremiumModal from './components/PremiumModal';
import ShopModal from './components/ShopModal';
import ToastContainer from './components/ToastContainer';
import { adService } from './services/adService';
import { billingService } from './services/billingService';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { AppUpdate } from '@capawesome/capacitor-app-update';

type Page = 'dev-splash' | 'splash' | 'register' | 'motto' | 'games' | 'game-detail' | 'settings' | 'profile' | 'number-generator';

const LAST_AD_CREDITS_KEY = 'lucky_or_not_last_ad_credits';

const AppContent: React.FC = () => {
  const { skipMotto, refreshMotto, playClick, playMusic, user, creditsSpent, incrementGamesPlayed, addCredits, canClaimDailyReward, isDailyRewardModalOpen, setDailyRewardModalOpen, isPremiumActive, activatePremium, isPremiumModalOpen, setPremiumModalOpen, isShopModalOpen, setShopModalOpen, showToast } = useAppContext();
  const hasAutoPromptedDailyRewardRef = useRef(false);
  const [updatePrompt, setUpdatePrompt] = useState<{
    isOpen: boolean;
    immediateAllowed: boolean;
    flexibleAllowed: boolean;
    isUpdating: boolean;
  }>({
    isOpen: false,
    immediateAllowed: false,
    flexibleAllowed: false,
    isUpdating: false,
  });
  const [currentPage, setCurrentPage] = useState<Page>('dev-splash');
  const [selectedGameId, setSelectedGameId] = useState<GameId | null>(null);
  const [lastAdCredits, setLastAdCredits] = useState<number>(() => {
    const saved = localStorage.getItem(LAST_AD_CREDITS_KEY);
    const parsed = saved ? Number(saved) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  });

  // Ad & modal state
  const [isAdOpen, setIsAdOpen] = useState(false);
  const [isChallengeOpen, setIsChallengeOpen] = useState(false);
  const [adRewardType, setAdRewardType] = useState<'credits' | 'game_entry'>('credits');

  useEffect(() => {
    refreshMotto();
    if (Capacitor.isNativePlatform()) {
      // Delay native SDK init slightly so the first UI frame renders immediately without blocking startup
      const timer = setTimeout(async () => {
        try {
          await adService.initialize();
        } catch {}
        try {
          await billingService.loadProducts();
          const vip = await billingService.checkActiveVip();
          if (vip.active && vip.plan && !isPremiumActive) {
            activatePremium(vip.plan);
          }
        } catch {}
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  // Open Daily Login Reward modal right after Motto (when entering Games) on first login of the day
  useEffect(() => {
    if (currentPage === 'games' && canClaimDailyReward && !hasAutoPromptedDailyRewardRef.current) {
      hasAutoPromptedDailyRewardRef.current = true;
      const timer = setTimeout(() => {
        setDailyRewardModalOpen(true);
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [currentPage, canClaimDailyReward, setDailyRewardModalOpen]);

  // Back Button Support via Hash Routing
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      
      if (hash === 'ad-modal') {
        setIsAdOpen(true);
        return;
      } else if (hash === 'challenge-modal') {
        setIsChallengeOpen(true);
        return;
      }
      
      // Not a modal hash, so ensure modals are closed
      setIsAdOpen(false);
      setIsChallengeOpen(false);

      if (['dev-splash', 'splash', 'register', 'motto', 'games', 'game-detail', 'settings', 'profile', 'number-generator'].includes(hash)) {
        setCurrentPage(hash as Page);
      } else if (!hash) {
        if (!user) setCurrentPage('dev-splash');
        else setCurrentPage(skipMotto ? 'games' : 'motto');
      }
    };

    // Initial sync
    handleHashChange();

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []); // Only bind once on mount


  // Push to history whenever we navigate forward or open a modal
  useEffect(() => {
    const currentHash = window.location.hash.replace('#', '');
    if (isAdOpen) {
      if (currentHash !== 'ad-modal') window.location.hash = 'ad-modal';
    } else if (isChallengeOpen) {
      if (currentHash !== 'challenge-modal') window.location.hash = 'challenge-modal';
    } else {
      if (currentHash === 'ad-modal' || currentHash === 'challenge-modal') {
        window.location.replace(`#${currentPage}`);
      } else if (currentHash !== currentPage) {
        window.location.hash = currentPage;
      }
    }
  }, [isChallengeOpen, isAdOpen, currentPage]);

  // Ensure music starts on the first user interaction globally
  useEffect(() => {
    const handleFirstInteraction = () => {
      playMusic();
      document.removeEventListener('click', handleFirstInteraction);
      document.removeEventListener('touchstart', handleFirstInteraction);
    };

    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('button')) {
        playClick();
      }
    };

    document.addEventListener('click', handleFirstInteraction);
    document.addEventListener('touchstart', handleFirstInteraction);
    document.addEventListener('click', handleGlobalClick);

    return () => {
      document.removeEventListener('click', handleFirstInteraction);
      document.removeEventListener('touchstart', handleFirstInteraction);
      document.removeEventListener('click', handleGlobalClick);
    };
  }, [playMusic, playClick]);

  // Handle global redirects for auth state & guard empty game-detail
  useEffect(() => {
    if (!user && currentPage !== 'dev-splash' && currentPage !== 'splash' && currentPage !== 'register') {
      setCurrentPage('splash');
    } else if (user && (currentPage === 'dev-splash' || currentPage === 'splash' || currentPage === 'register')) {
      setCurrentPage(skipMotto ? 'games' : 'motto');
    } else if (currentPage === 'game-detail' && !selectedGameId) {
      setCurrentPage('games');
    }
  }, [user, currentPage, selectedGameId, skipMotto]);

  const navigateBack = (forceChallenge?: any) => {
    playClick();
    
    // Check if we were in a challenge flow explicitly
    const wasChallenge = forceChallenge === true;
    
    if (window.history.length > 1 && window.location.hash && window.location.hash !== '#games') {
      window.history.back();
    } else {
      window.location.hash = 'games';
    }

    // After navigation (or if already there), if it was a challenge, reopen the modal
    if (wasChallenge) {
      setTimeout(() => {
        setIsChallengeOpen(true);
      }, 100);
    }
  };

  // Check for App Updates from Google Play and ask the user before updating
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const initUpdate = async () => {
      try {
        const result = await AppUpdate.getAppUpdateInfo();
        // 2 means UPDATE_AVAILABLE
        if (result.updateAvailability === 2) {
          setUpdatePrompt({
            isOpen: true,
            immediateAllowed: !!result.immediateUpdateAllowed,
            flexibleAllowed: !!result.flexibleUpdateAllowed,
            isUpdating: false,
          });
        }
      } catch (err) {
        console.error('App Update check failed', err);
      }
    };

    const listener = AppUpdate.addListener('onFlexibleUpdateStateChange', async (state) => {
      // 11 means DOWNLOADED in Play Core
      if (state.installStatus === 11) {
        try {
          await AppUpdate.completeFlexibleUpdate();
        } catch (err) {
          console.error('Complete flexible update failed', err);
        }
      }
    });

    initUpdate();

    return () => {
      listener.then(l => l.remove());
    };
  }, []);

  const handleConfirmUpdate = async () => {
    playClick();
    setUpdatePrompt(prev => ({ ...prev, isUpdating: true }));
    try {
      if (updatePrompt.immediateAllowed) {
        await AppUpdate.performImmediateUpdate();
        setUpdatePrompt(prev => ({ ...prev, isOpen: false, isUpdating: false }));
      } else if (updatePrompt.flexibleAllowed) {
        await AppUpdate.startFlexibleUpdate();
        setUpdatePrompt(prev => ({ ...prev, isOpen: false, isUpdating: false }));
        showToast('Downloading update in the background...', 'info');
      } else {
        await AppUpdate.openAppStore();
        setUpdatePrompt(prev => ({ ...prev, isOpen: false, isUpdating: false }));
      }
    } catch (err) {
      console.error('In-app update failed, opening Play Store', err);
      try {
        await AppUpdate.openAppStore();
      } catch {
        // ignore
      }
      setUpdatePrompt(prev => ({ ...prev, isOpen: false, isUpdating: false }));
    }
  };

  // Listen for hardware back button
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const backListener = CapApp.addListener('backButton', () => {
      // 1. If a modal is open, close it
      if (isShopModalOpen) {
        setShopModalOpen(false);
        return;
      }
      if (isPremiumModalOpen) {
        setPremiumModalOpen(false);
        return;
      }
      if (isDailyRewardModalOpen) {
        setDailyRewardModalOpen(false);
        return;
      }
      if (isAdOpen) {
        setIsAdOpen(false);
        window.history.back();
        return;
      }
      if (isChallengeOpen) {
        setIsChallengeOpen(false);
        window.history.back();
        return;
      }

      // 2. If we are not on the main page, go back
      if (currentPage !== 'games' && currentPage !== 'splash') {
        navigateBack();
      } else {
        // 3. If on main page, let the app exit
        CapApp.exitApp();
      }
    });

    return () => {
      backListener.then(l => l.remove());
    };
  }, [currentPage, isAdOpen, isChallengeOpen, isDailyRewardModalOpen, setDailyRewardModalOpen, isPremiumModalOpen, setPremiumModalOpen, isShopModalOpen, setShopModalOpen]);

  const navigateToMotto = () => {
    playClick();
    if (!user) {
      setCurrentPage('register');
      return;
    }
    setCurrentPage(skipMotto ? 'games' : 'motto');
  };

  const handleRegistrationComplete = () => {
    setCurrentPage(skipMotto ? 'games' : 'motto');
  };

  const openGame = async (id: GameId) => {
    playClick();
    
    // Logic: Show interstitial every 10 credits spent (skipped for VIP)
    const creditsSinceAd = (creditsSpent || 0) - lastAdCredits;
    const needsAd = !isPremiumActive && creditsSinceAd >= 10;
    
    if (needsAd) {
      const nextCreditsMark = creditsSpent || 0;
      setLastAdCredits(nextCreditsMark);
      localStorage.setItem(LAST_AD_CREDITS_KEY, String(nextCreditsMark));
      try {
        await adService.showInterstitial();
      } catch {
        // Never block opening a game if ad fails
      }
    }

    setSelectedGameId(id);
    setCurrentPage('game-detail');
    incrementGamesPlayed();
  };

  const handleAdComplete = () => {
    if (adRewardType === 'credits') {
      addCredits(3);
    }
  };

  const showCreditAd = () => {
    setAdRewardType('credits');
    setIsAdOpen(true);
  };

  const openShop = () => {
    playClick();
    setShopModalOpen(true);
  };

  const closeAdModal = () => {
    if (window.location.hash === '#ad-modal') {
      if (window.history.length > 1) window.history.back();
      else window.location.replace(`#${currentPage}`);
    } else {
      setIsAdOpen(false);
    }
  };

  const closeChallengeModal = () => {
    if (window.location.hash === '#challenge-modal') {
      if (window.history.length > 1) window.history.back();
      else window.location.replace(`#${currentPage}`);
    } else {
      setIsChallengeOpen(false);
    }
  };

  const handleGlobalAccept = (gameId: GameId) => {
    setIsChallengeOpen(false);
    setSelectedGameId(gameId);
    setCurrentPage('game-detail');
    incrementGamesPlayed();
  };

  const handleSendChallenge = (gameId: GameId) => {
    setIsChallengeOpen(false);
    setSelectedGameId(gameId);
    setCurrentPage('game-detail');
    incrementGamesPlayed();
  };

  return (
    <div id="app-root" className="h-full sm:h-[100dvh] w-full max-w-md mx-auto bg-slate-50 overflow-hidden relative shadow-2xl font-sans text-slate-900 gpu-accelerated">
      <AnimatePresence mode="popLayout" initial={false}>
        {currentPage === 'dev-splash' && (
          <motion.div
            key="dev-splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full w-full"
          >
            <DevSplashPage onComplete={() => setCurrentPage('splash')} />
          </motion.div>
        )}

        {currentPage === 'splash' && (
          <motion.div
            key="splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full w-full"
          >
            <SplashPage onStart={navigateToMotto} />
          </motion.div>
        )}

        {currentPage === 'register' && (
          <motion.div
            key="register"
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="h-full w-full"
          >
            <RegistrationPage onComplete={handleRegistrationComplete} />
          </motion.div>
        )}

        {currentPage === 'motto' && (
          <motion.div
            key="motto"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="h-full w-full"
          >
            <MottoPage onContinue={() => setCurrentPage('games')} />
          </motion.div>
        )}

        {currentPage === 'games' && (
          <motion.div
            key="games"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="h-full w-full"
          >
            <GamesPage 
              onOpenGame={openGame} 
              onOpenSettings={() => { window.location.hash = 'settings'; }} 
              onOpenShop={openShop}
              onOpenChallenge={() => { playClick(); setIsChallengeOpen(true); }}
              onOpenProfile={() => { window.location.hash = 'profile'; }}
              onOpenNumberGenerator={() => { playClick(); window.location.hash = 'number-generator'; }}
            />
          </motion.div>
        )}

        {currentPage === 'game-detail' && selectedGameId && (
          <motion.div
            key={`game-${selectedGameId}`}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="h-full w-full"
          >
            <GameDetailPage 
              gameId={selectedGameId} 
              onBack={navigateBack} 
              onShowAd={showCreditAd}
              onOpenShop={openShop}
              onOpenProfile={() => { window.location.hash = 'profile'; }}
            />
          </motion.div>
        )}

        {currentPage === 'settings' && (
          <motion.div
            key="settings"
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            className="h-full w-full"
          >
            <SettingsPage 
              onBack={navigateBack} 
              onOpenProfile={() => { window.location.hash = 'profile'; }}
            />
          </motion.div>
        )}

        {currentPage === 'profile' && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="h-full w-full"
          >
            <UserPage onBack={navigateBack} />
          </motion.div>
        )}

        {currentPage === 'number-generator' && (
          <motion.div
            key="number-generator"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="h-full w-full"
          >
            <NumberGeneratorPage 
              onBack={navigateBack} 
              onOpenProfile={() => { window.location.hash = 'profile'; }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AdModal 
        isOpen={isAdOpen} 
        onClose={closeAdModal} 
        onComplete={handleAdComplete}
        rewardType={adRewardType}
      />

      <ChallengeModal
        isOpen={isChallengeOpen}
        onClose={closeChallengeModal}
        onChallenge={handleSendChallenge}
      />

      <GlobalInvitations onAccept={handleGlobalAccept} />
      <DailyLoginRewardModal />
      <PremiumModal />
      <ShopModal onWatchAdForCredits={showCreditAd} />
      <AppUpdateModal
        isOpen={updatePrompt.isOpen}
        isUpdating={updatePrompt.isUpdating}
        onUpdate={handleConfirmUpdate}
        onLater={() => {
          playClick();
          setUpdatePrompt(prev => ({ ...prev, isOpen: false }));
        }}
      />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <SocketProvider>
        <div className="min-h-screen bg-slate-200 flex items-center justify-center p-0 sm:p-4">
          <AppContent />
        </div>
      </SocketProvider>
    </AppProvider>
  );
}

