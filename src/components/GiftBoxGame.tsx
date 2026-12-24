import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Sparkles, X, Trophy, Crown } from 'lucide-react';
import { triggerConfetti } from '../utils/confetti';
import { GIFT_ITEMS, GiftItem } from '../types';
import { useAppContext } from '../context/AppContext';
import { adService } from '../services/adService';

import ShareResult from './ShareResult';

interface GiftBoxGameProps {
  onUseCredit: () => boolean;
  onShowAd: () => void;
}

type GameState = 'idle' | 'opening' | 'revealed';

const COLLECTION_KEY = 'lucky_or_not_gift_collection';

const BOX_VARIANTS = [
  { id: 'blue', src: '/images/gift_box_blue.webp', glow: 'rgba(59,130,246,0.35)', delay: 0 },
  { id: 'pink', src: '/images/gift_box_pink.webp', glow: 'rgba(244,63,94,0.35)', delay: 0.25 },
  { id: 'emerald', src: '/images/gift_box_emerald.webp', glow: 'rgba(16,185,129,0.35)', delay: 0.5 },
];

const RARITY_STYLES: Record<GiftItem['rarity'], { badge: string; bg: string; glow: string }> = {
  legendary: {
    badge: 'bg-amber-100 text-amber-600 border-amber-300',
    bg: 'from-amber-50 via-yellow-50 to-amber-100/70',
    glow: 'radial-gradient(circle, rgba(251,191,36,0.45) 0%, rgba(251,191,36,0) 70%)',
  },
  epic: {
    badge: 'bg-purple-100 text-purple-600 border-purple-300',
    bg: 'from-purple-50 via-fuchsia-50 to-purple-100/70',
    glow: 'radial-gradient(circle, rgba(168,85,247,0.42) 0%, rgba(168,85,247,0) 70%)',
  },
  rare: {
    badge: 'bg-blue-100 text-blue-600 border-blue-300',
    bg: 'from-sky-50 via-blue-50 to-indigo-100/60',
    glow: 'radial-gradient(circle, rgba(59,130,246,0.38) 0%, rgba(59,130,246,0) 70%)',
  },
  common: {
    badge: 'bg-slate-100 text-slate-500 border-slate-200',
    bg: 'from-slate-50 via-white to-slate-100/70',
    glow: 'radial-gradient(circle, rgba(148,163,184,0.28) 0%, rgba(148,163,184,0) 70%)',
  },
};

const GIFT_TR_LABELS: Record<string, string> = {
  Diamond: 'Elmas',
  'Money Bag': 'Para Çuvalı',
  'Sports Car': 'Spor Araba',
  Mansion: 'Malikane',
  'Luxury Watch': 'Lüks Saat',
  'Latest Phone': 'Son Model Telefon',
  'Pizza Party': 'Pizza Partisi',
  'Teddy Bear': 'Oyuncak Ayı',
  'Chocolate Box': 'Çikolata Kutusu',
  'Plane Ticket': 'Uçak Bileti',
  'Game Console': 'Oyun Konsolu',
  Bicycle: 'Bisiklet',
  Sneakers: 'Spor Ayakkabı',
  Guitar: 'Gitar',
  'Diamond Ring': 'Elmas Yüzük',
  'Ice Cream': 'Dondurma',
};

const GIFT_DE_LABELS: Record<string, string> = {
  Diamond: 'Diamant',
  'Money Bag': 'Geldsack',
  'Sports Car': 'Sportwagen',
  Mansion: 'Villa',
  'Luxury Watch': 'Luxusuhr',
  'Latest Phone': 'Neuestes Smartphone',
  'Pizza Party': 'Pizza-Party',
  'Teddy Bear': 'Teddybär',
  'Chocolate Box': 'Pralinenschachtel',
  'Plane Ticket': 'Flugticket',
  'Game Console': 'Spielkonsole',
  Bicycle: 'Fahrrad',
  Sneakers: 'Sneaker',
  Guitar: 'Gitarre',
  'Diamond Ring': 'Diamantring',
  'Ice Cream': 'Eiscreme',
};

const GIFT_FR_LABELS: Record<string, string> = {
  Diamond: 'Diamant',
  'Money Bag': "Sac d'argent",
  'Sports Car': 'Voiture de sport',
  Mansion: 'Manoir',
  'Luxury Watch': 'Montre de luxe',
  'Latest Phone': 'Dernier smartphone',
  'Pizza Party': 'Soirée pizza',
  'Teddy Bear': 'Ours en peluche',
  'Chocolate Box': 'Boîte de chocolats',
  'Plane Ticket': "Billet d'avion",
  'Game Console': 'Console de jeu',
  Bicycle: 'Vélo',
  Sneakers: 'Baskets',
  Guitar: 'Guitare',
  'Diamond Ring': 'Bague en diamant',
  'Ice Cream': 'Glace',
};

const GIFT_ES_LABELS: Record<string, string> = {
  Diamond: 'Diamante',
  'Money Bag': 'Bolsa de Dinero',
  'Sports Car': 'Auto Deportivo',
  Mansion: 'Mansión',
  'Luxury Watch': 'Reloj de Lujo',
  'Latest Phone': 'Teléfono Nuevo',
  'Pizza Party': 'Fiesta de Pizza',
  'Teddy Bear': 'Oso de Peluche',
  'Chocolate Box': 'Caja de Chocolates',
  'Plane Ticket': 'Boleto de Avión',
  'Game Console': 'Consola de Juegos',
  Bicycle: 'Bicicleta',
  Sneakers: 'Zapatillas',
  Guitar: 'Guitarra',
  'Diamond Ring': 'Anillo de Diamante',
  'Ice Cream': 'Helado',
};

const RARITY_LABELS: Record<'en' | 'tr' | 'de' | 'fr' | 'es', Record<GiftItem['rarity'], string>> = {
  en: {
    legendary: 'legendary Reward',
    epic: 'epic Reward',
    rare: 'rare Reward',
    common: 'common Reward',
  },
  tr: {
    legendary: 'Efsanevi Ödül',
    epic: 'Epik Ödül',
    rare: 'Nadir Ödül',
    common: 'Sıradan Ödül',
  },
  de: {
    legendary: 'Legendärer Preis',
    epic: 'Epischer Preis',
    rare: 'Seltener Preis',
    common: 'Gewöhnlicher Preis',
  },
  fr: {
    legendary: 'Prix Légendaire',
    epic: 'Prix Épique',
    rare: 'Prix Rare',
    common: 'Prix Commun',
  },
  es: {
    legendary: 'Premio Legendario',
    epic: 'Premio Épico',
    rare: 'Premio Raro',
    common: 'Premio Común',
  },
};

const GiftBoxGame: React.FC<GiftBoxGameProps> = ({ onUseCredit, onShowAd }) => {
  const { playClick, playWin, playJackpot, stopAllGameSounds, getDailyPlays, incrementDailyPlays, isPremiumActive, setPremiumModalOpen, t, language } = useAppContext();
  const getGiftLabel = (label: string) =>
    language === 'tr'
      ? (GIFT_TR_LABELS[label] || label)
      : language === 'de'
      ? (GIFT_DE_LABELS[label] || label)
      : language === 'fr'
      ? (GIFT_FR_LABELS[label] || label)
      : language === 'es'
      ? (GIFT_ES_LABELS[label] || label)
      : label;
  const [gameState, setGameState] = useState<GameState>('idle');
  const [revealedGift, setRevealedGift] = useState<GiftItem | null>(null);
  const [isNewDiscovery, setIsNewDiscovery] = useState(false);
  const [hasAdEntry, setHasAdEntry] = useState(false);

  const [showAdPrompt, setShowAdPrompt] = useState(false);
  const [showCollection, setShowCollection] = useState(false);
  const [fullscreenGift, setFullscreenGift] = useState<GiftItem | null>(null);
  const [isAdLoading, setIsAdLoading] = useState(false);
  const [playCount, setPlayCount] = useState(0);

  const [collected, setCollected] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(COLLECTION_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const fallbackTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hasRevealedRef = useRef(false);
  const lastGiftLabelRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (fallbackTimeoutRef.current) clearTimeout(fallbackTimeoutRef.current);
    };
  }, []);

  const handleBoxClick = () => {
    if (gameState !== 'idle') return;

    if (hasAdEntry) {
      setHasAdEntry(false);
    } else if (!onUseCredit()) {
      onShowAd();
      return;
    }

    playClick();
    hasRevealedRef.current = false;
    setGameState('opening');
    setPlayCount(prev => prev + 1);

    const giftPool = GIFT_ITEMS.length > 1
      ? GIFT_ITEMS.filter(g => g.label !== lastGiftLabelRef.current)
      : GIFT_ITEMS;
    const randomGift = giftPool[Math.floor(Math.random() * giftPool.length)];
    lastGiftLabelRef.current = randomGift.label;
    setRevealedGift(randomGift);
    incrementDailyPlays('gift-box');
  };

  const triggerReveal = (gift: GiftItem) => {
    if (hasRevealedRef.current) return;
    hasRevealedRef.current = true;
    if (fallbackTimeoutRef.current) clearTimeout(fallbackTimeoutRef.current);

    const alreadyHas = collected.includes(gift.label);
    setIsNewDiscovery(!alreadyHas);
    if (!alreadyHas) {
      const next = [...collected, gift.label];
      setCollected(next);
      try {
        localStorage.setItem(COLLECTION_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
    }

    setGameState('revealed');
    if (gift.rarity === 'legendary') {
      playJackpot();
    } else {
      playWin();
    }

    const particleCount =
      gift.rarity === 'legendary' ? 200 :
      gift.rarity === 'epic' ? 110 :
      gift.rarity === 'rare' ? 60 : 35;

    triggerConfetti({
      particleCount,
      spread: 75,
      origin: { y: 0.55 },
      colors:
        gift.rarity === 'legendary'
          ? ['#fbbf24', '#fde047', '#f59e0b', '#ffffff']
          : ['#f472b6', '#60a5fa', '#a78bfa', '#fbbf24'],
    });
  };

  // Safety fallback in case video fails to fire onEnded
  useEffect(() => {
    if (gameState === 'opening' && revealedGift) {
      if (fallbackTimeoutRef.current) clearTimeout(fallbackTimeoutRef.current);
      fallbackTimeoutRef.current = setTimeout(() => triggerReveal(revealedGift), 5600);
    }
  }, [gameState, revealedGift]);

  const resetGame = () => {
    const plays = getDailyPlays('gift-box');
    if (!isPremiumActive && plays >= 1) {
      setShowAdPrompt(true);
    } else {
      stopAllGameSounds();
      setGameState('idle');
      setRevealedGift(null);
    }
  };

  const handleWatchAd = async () => {
    setIsAdLoading(true);
    const reward = await adService.showRewardedAd();
    setIsAdLoading(false);
    if (reward) {
      setShowAdPrompt(false);
      stopAllGameSounds();
      setHasAdEntry(true);
      setGameState('idle');
      setRevealedGift(null);
    }
  };

  const rarityStyle = revealedGift ? RARITY_STYLES[revealedGift.rarity] : RARITY_STYLES.common;

  return (
    <div id="game-container" className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden px-4">
      <AnimatePresence mode="wait">
        {/* IDLE STATE: 3 Lightweight Animated 3D Luxury Gift Boxes */}
        {gameState === 'idle' && (
          <motion.div
            key="idle-state"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="w-full flex flex-col items-center"
          >
            <h2 className="text-2xl font-black text-slate-800 mb-2 uppercase tracking-widest text-center">
              {t('giftBox.pickBox')}
            </h2>

            <button
              onClick={() => {
                playClick();
                setShowCollection(true);
              }}
              className="mb-6 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-black text-xs uppercase tracking-wider hover:bg-amber-100 active:scale-95 transition-all"
            >
              <Trophy size={13} />
              {t('luckyImage.collection', { count: collected.length, total: GIFT_ITEMS.length })}
            </button>

            <div className="flex flex-col items-center gap-5 w-full max-w-md">
              {/* Top Center Box */}
              <motion.button
                animate={{ y: [0, -8, 0], rotate: [-1.5, 1.5, -1.5] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                whileHover={{ scale: 1.1, rotate: [0, -5, 5, 0] }}
                whileTap={{ scale: 0.9 }}
                onClick={handleBoxClick}
                className="relative w-36 h-36 flex items-center justify-center cursor-pointer"
              >
                <div
                  className="absolute inset-2 rounded-full blur-2xl pointer-events-none"
                  style={{ background: BOX_VARIANTS[0].glow }}
                />
                <img
                  src={BOX_VARIANTS[0].src}
                  alt="Mystery Box 1"
                  draggable={false}
                  className="relative w-full h-full object-contain drop-shadow-[0_14px_18px_rgba(37,99,235,0.28)]"
                />
              </motion.button>

              {/* Bottom Two Boxes */}
              <div className="flex justify-center gap-6 w-full">
                {BOX_VARIANTS.slice(1).map((box, idx) => (
                  <motion.button
                    key={box.id}
                    animate={{ y: [0, -8, 0], rotate: [1.5, -1.5, 1.5] }}
                    transition={{ duration: 2.6, delay: box.delay, repeat: Infinity, ease: 'easeInOut' }}
                    whileHover={{ scale: 1.1, rotate: [0, -5, 5, 0] }}
                    whileTap={{ scale: 0.9 }}
                    onClick={handleBoxClick}
                    className="relative w-36 h-36 flex items-center justify-center cursor-pointer"
                  >
                    <div
                      className="absolute inset-2 rounded-full blur-2xl pointer-events-none"
                      style={{ background: box.glow }}
                    />
                    <img
                      src={box.src}
                      alt={`Mystery Box ${idx + 2}`}
                      draggable={false}
                      className="relative w-full h-full object-contain drop-shadow-[0_14px_18px_rgba(15,23,42,0.2)]"
                    />
                  </motion.button>
                ))}
              </div>
            </div>

            <p className="mt-6 text-slate-400 font-bold text-xs uppercase tracking-widest">{t('common.costs1Credit')}</p>
          </motion.div>
        )}

        {/* OPENING STATE */}
        {gameState === 'opening' && (
          <motion.div
            key="opening-state"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full flex justify-center items-center"
          >
            <div className="relative overflow-hidden shadow-2xl rounded-3xl border-4 border-slate-50 w-full max-w-sm aspect-square bg-slate-900 flex items-center justify-center">
              <video
                key={`open-${playCount}`}
                autoPlay
                playsInline
                onEnded={() => revealedGift && triggerReveal(revealedGift)}
                className="w-full h-full object-cover"
              >
                <source src="/videos/box_opening.mp4" type="video/mp4" />
              </video>
            </div>
          </motion.div>
        )}

        {/* REVEALED STATE with Rarity Light Rays & Discovery Badge */}
        {gameState === 'revealed' && revealedGift && (
          <motion.div
            key="revealed-state"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full flex flex-col justify-center items-center"
          >
            <div
              className={`relative w-64 h-64 rounded-[2.5rem] bg-gradient-to-br ${rarityStyle.bg} shadow-2xl border-4 border-white flex items-center justify-center overflow-hidden p-6`}
            >
              {/* Spinning Rarity Light Rays */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 pointer-events-none"
                style={{ background: rarityStyle.glow }}
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 opacity-20 pointer-events-none flex items-center justify-center"
              >
                <Sparkles size={180} className="text-amber-400" />
              </motion.div>

              {isNewDiscovery && (
                <motion.div
                  initial={{ scale: 0, rotate: -12 }}
                  animate={{ scale: 1, rotate: -8 }}
                  className="absolute top-4 right-4 z-20 px-3 py-1 rounded-full bg-amber-400 text-amber-950 font-black text-[10px] uppercase tracking-widest shadow-md"
                >
                  {t('common.new')}
                </motion.div>
              )}

              <motion.div
                initial={{ scale: 0.3, rotate: -15 }}
                animate={{ scale: [0.3, 1.15, 1], rotate: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="w-40 h-40 sm:w-44 sm:h-44 flex items-center justify-center relative z-10 select-none"
              >
                <img
                  src={revealedGift.image}
                  alt={revealedGift.label}
                  className="w-full h-full object-contain drop-shadow-[0_14px_20px_rgba(15,23,42,0.28)]"
                />
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="mt-6 text-center"
            >
              <span
                className={`inline-block px-4 py-1 rounded-full border text-[11px] font-black uppercase tracking-[0.22em] mb-2 ${rarityStyle.badge}`}
              >
                {RARITY_LABELS[language][revealedGift.rarity]}
              </span>
              <h3 className="text-3xl font-black text-slate-800 uppercase tracking-tight">
                {getGiftLabel(revealedGift.label)}
              </h3>
            </motion.div>

            <div className="flex flex-col items-center gap-3 mt-6 w-full max-w-xs">
              <button
                onClick={resetGame}
                className="flex items-center justify-center gap-2 bg-slate-100 text-slate-600 px-8 py-3 rounded-full font-bold hover:bg-slate-200 transition-colors w-full"
              >
                <RotateCcw size={18} />
                {t('giftBox.tryAnother')}
              </button>
              <div className="w-full">
                <ShareResult gameName="Gift Box" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Gift Collection Modal */}
      <AnimatePresence>
        {showCollection && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setShowCollection(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-[2.2rem] p-6 w-full max-w-sm max-h-[80vh] flex flex-col shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Trophy size={18} className="text-amber-500" />
                  <h3 className="font-black text-slate-800 uppercase tracking-wider text-sm">
                    {t('giftBox.collectionTitle', { count: collected.length, total: GIFT_ITEMS.length })}
                  </h3>
                </div>
                <button
                  onClick={() => setShowCollection(false)}
                  className="p-1.5 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2.5 overflow-y-auto pr-1">
                {GIFT_ITEMS.map(item => {
                  const unlocked = collected.includes(item.label);
                  return (
                    <button
                      key={item.label}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        if (unlocked) {
                          playClick();
                          setFullscreenGift(item);
                        }
                      }}
                      className={`p-2 rounded-2xl border flex flex-col items-center justify-center text-center gap-1 transition-transform ${
                        unlocked
                          ? 'bg-amber-50/60 border-amber-200 cursor-zoom-in hover:scale-105 active:scale-95'
                          : 'bg-slate-50 border-slate-100 opacity-45 grayscale cursor-default'
                      }`}
                    >
                      <div className="w-10 h-10 flex items-center justify-center">
                        {unlocked ? (
                          <img
                            src={item.image}
                            alt={item.label}
                            className="w-full h-full object-contain drop-shadow-sm"
                          />
                        ) : (
                          <span className="text-2xl">❓</span>
                        )}
                      </div>
                      <span className="text-[9px] font-bold text-slate-600 leading-tight truncate w-full">
                        {unlocked ? getGiftLabel(item.label) : t('common.locked')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tap-to-Fullscreen Gift Lightbox (Phone-screen frame, tap anywhere to return) */}
      <AnimatePresence>
        {fullscreenGift && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              playClick();
              setFullscreenGift(null);
            }}
            className="fixed inset-0 z-[260] bg-black/75 backdrop-blur-sm flex items-center justify-center sm:p-4 cursor-zoom-out"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              className="relative w-full max-w-md h-full sm:h-[94vh] sm:rounded-[2.4rem] overflow-hidden bg-slate-950/95 shadow-2xl sm:border sm:border-white/15 flex flex-col items-center justify-center p-6 text-center"
            >
              <div className="w-72 h-72 rounded-[2.2rem] bg-white/10 border-4 border-amber-300/70 p-6 flex items-center justify-center shadow-2xl mb-5">
                <img
                  src={fullscreenGift.image}
                  alt={getGiftLabel(fullscreenGift.label)}
                  className="w-full h-full object-contain drop-shadow-2xl"
                />
              </div>
              <span
                className={`inline-block px-3.5 py-1 rounded-full border text-[11px] font-black uppercase tracking-widest mb-2 ${RARITY_STYLES[fullscreenGift.rarity].badge}`}
              >
                {RARITY_LABELS[language][fullscreenGift.rarity]}
              </span>
              <h3 className="text-2xl font-black text-white uppercase tracking-tight">
                {getGiftLabel(fullscreenGift.label)}
              </h3>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ad Prompt Modal */}
      <AnimatePresence>
        {showAdPrompt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl relative"
            >
              <button
                onClick={() => setShowAdPrompt(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
                disabled={isAdLoading}
              >
                <X size={20} />
              </button>

              <div className="text-center mb-6 mt-2">
                <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-blue-500 text-3xl">
                  🎁
                </div>
                <h3 className="text-xl font-black text-slate-800 mb-2">{t('luckyImage.limitTitle')}</h3>
                <p className="text-slate-500 font-medium text-sm">
                  {t('giftBox.limitDesc')}
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={handleWatchAd}
                  disabled={isAdLoading}
                  className="w-full py-4 bg-blue-500 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-500/30 active:scale-95 transition-transform disabled:opacity-50"
                >
                  {isAdLoading ? t('common.loading') : t('luckyImage.watch1Ad')}
                </button>
                <button
                  onClick={() => {
                    playClick();
                    setShowAdPrompt(false);
                    setPremiumModalOpen(true);
                  }}
                  disabled={isAdLoading}
                  className="w-full py-3.5 bg-gradient-to-r from-amber-400 to-yellow-400 text-amber-950 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-md active:scale-95 transition-transform"
                >
                  <Crown size={16} />
                  {t('luckyImage.goVip')}
                </button>
                <button
                  onClick={() => setShowAdPrompt(false)}
                  disabled={isAdLoading}
                  className="w-full py-3.5 bg-slate-100 text-slate-600 rounded-2xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default GiftBoxGame;
