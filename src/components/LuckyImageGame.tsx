import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Image as ImageIcon, RotateCcw, Sparkles, History, X, ZoomIn, Trophy } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { LuckyImage } from '../types';
import { useDragToScroll } from '../hooks/useDragToScroll';
import { adService } from '../services/adService';
import { formatRelativeDateKey } from '../utils/date';

const COLLECTION_KEY = 'lucky_or_not_lucky_image_collection';

interface CollectibleLuckyImage extends LuckyImage {
  id: string;
}

// Dynamic image loading logic
const dynamicImagesGlob = import.meta.glob('../assets/lucky_images/*.{png,jpg,jpeg,webp}', { eager: true });

const formatLabel = (raw: string): string => {
  if (!raw) return 'Your Destiny';
  
  // Replace underscores and hyphens with spaces
  let text = raw.replace(/[_-]/g, ' ').trim();
  
  // Basic grammar: fix a/an
  text = text.replace(/\ba\s+([aeiou])/gi, 'an $1');
  
  // Capitalize first letter
  text = text.charAt(0).toUpperCase() + text.slice(1);
  
  // Add punctuation if missing
  if (!/[.!?]$/.test(text)) {
    // Check for question starters
    const isQuestion = /^(who|what|where|when|why|how|will|is|are|can|do|does)\b/i.test(text);
    text += isQuestion ? '?' : '!';
  }
  
  return text;
};

const getProcessedDynamicImages = (): CollectibleLuckyImage[] => {
  return Object.keys(dynamicImagesGlob).map((path) => {
    const filename = path.split('/').pop() || '';
    const nameWithoutExt = filename.split('.').slice(0, -1).join('.');
    
    // Check for 'poz' or 'neg' prefix
    const isLucky = nameWithoutExt.toLowerCase().startsWith('poz');
    
    // Extract label: remove pozX_ or negX_ and replace _ with spaces
    // Regular expression to match prefix and optional index followed by underscore
    const labelRaw = nameWithoutExt.replace(/^(poz|neg)\d*_/, '');
    const label = formatLabel(labelRaw);
    
    return {
      id: nameWithoutExt,
      url: (dynamicImagesGlob[path] as any).default || dynamicImagesGlob[path],
      label: label,
      type: isLucky ? 'lucky' : 'unlucky'
    };
  });
};

const ALL_IMAGES = getProcessedDynamicImages();

import ShareResult from './ShareResult';
import ImageZoomModal from './ImageZoomModal';
import { triggerConfetti, resetConfetti } from '../utils/confetti';

interface LuckyImageGameProps {
  onUseCredit: () => boolean;
  onShowAd: () => void;
}

type RevealStyle = 'flip' | 'magic';

const MAGIC_PARTICLES = [
  { angle: 0, distance: 122, color: 'bg-amber-300', size: 'w-3 h-3', delay: 0 },
  { angle: 30, distance: 112, color: 'bg-emerald-300', size: 'w-2.5 h-2.5', delay: 0.15 },
  { angle: 60, distance: 126, color: 'bg-fuchsia-300', size: 'w-3.5 h-3.5', delay: 0.08 },
  { angle: 90, distance: 116, color: 'bg-yellow-200', size: 'w-2.5 h-2.5', delay: 0.22 },
  { angle: 120, distance: 124, color: 'bg-teal-200', size: 'w-3 h-3', delay: 0.05 },
  { angle: 150, distance: 114, color: 'bg-amber-200', size: 'w-2 h-2', delay: 0.18 },
  { angle: 180, distance: 120, color: 'bg-emerald-400', size: 'w-3.5 h-3.5', delay: 0.1 },
  { angle: 210, distance: 118, color: 'bg-violet-300', size: 'w-2.5 h-2.5', delay: 0.25 },
  { angle: 240, distance: 126, color: 'bg-amber-300', size: 'w-3 h-3', delay: 0.04 },
  { angle: 270, distance: 114, color: 'bg-teal-300', size: 'w-2.5 h-2.5', delay: 0.2 },
  { angle: 300, distance: 122, color: 'bg-yellow-200', size: 'w-3.5 h-3.5', delay: 0.12 },
  { angle: 330, distance: 116, color: 'bg-emerald-300', size: 'w-2 h-2', delay: 0.28 },
];

const FLIP_SPARKLES = [
  { top: '-6%', left: '12%', delay: 0 },
  { top: '-8%', left: '82%', delay: 0.25 },
  { top: '24%', left: '-7%', delay: 0.45 },
  { top: '28%', left: '103%', delay: 0.15 },
  { top: '74%', left: '-6%', delay: 0.35 },
  { top: '78%', left: '102%', delay: 0.55 },
  { top: '102%', left: '18%', delay: 0.2 },
  { top: '101%', left: '80%', delay: 0.4 },
];

const REVEAL_STATUS_TEXTS = [
  'READING YOUR ENERGY...',
  'DESTINY IS ALIGNING...',
  'REVEALING YOUR FATE!',
];

const LuckyImageGame: React.FC<LuckyImageGameProps> = ({ onUseCredit, onShowAd }) => {
  const { selectedLuckyImageIndex, lastLuckyImageUpdate, setLuckyImageIndex, luckyImageHistory, luckyImageHistoryDates, recordGameResult, getDailyPlays, incrementDailyPlays, playClick, playWin, stopAllGameSounds } = useAppContext();
  const scrollRef = useDragToScroll();
  const [selectedImage, setSelectedImage] = useState<CollectibleLuckyImage | null>(null);
  const [pendingImage, setPendingImage] = useState<CollectibleLuckyImage | null>(null);
  const [isRevealing, setIsRevealing] = useState(false);
  const [revealStyle, setRevealStyle] = useState<RevealStyle>('flip');
  const [revealPhase, setRevealPhase] = useState<0 | 1 | 2>(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [isNewDiscovery, setIsNewDiscovery] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showCollection, setShowCollection] = useState(false);
  const [showAdPrompt, setShowAdPrompt] = useState(false);
  const [isAdLoading, setIsAdLoading] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<{ url: string; label: string } | null>(null);

  const [collected, setCollected] = useState<string[]>(() => {
    const initial = new Set<string>();
    try {
      const saved = localStorage.getItem(COLLECTION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          parsed.forEach((id: string) => {
            if (ALL_IMAGES.some(img => img.id === id)) initial.add(id);
          });
        }
      }
    } catch {
      // ignore parse errors
    }
    return Array.from(initial);
  });

  // Backfill collection with any images already present in luckyImageHistory
  useEffect(() => {
    if (!luckyImageHistory || luckyImageHistory.length === 0) return;
    setCollected(prev => {
      const next = new Set(prev);
      let changed = false;
      luckyImageHistory.forEach(idx => {
        const img = ALL_IMAGES[idx];
        if (img && !next.has(img.id)) {
          next.add(img.id);
          changed = true;
        }
      });
      if (!changed) return prev;
      const arr = Array.from(next);
      try {
        localStorage.setItem(COLLECTION_KEY, JSON.stringify(arr));
      } catch {
        // ignore quota errors
      }
      return arr;
    });
  }, [luckyImageHistory]);

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const phase1TimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const phase2TimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const flipTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const clearRevealTimers = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (phase1TimeoutRef.current) clearTimeout(phase1TimeoutRef.current);
    if (phase2TimeoutRef.current) clearTimeout(phase2TimeoutRef.current);
    if (flipTimeoutRef.current) clearTimeout(flipTimeoutRef.current);
  };

  useEffect(() => {
    return () => {
      clearRevealTimers();
      stopAllGameSounds();
      resetConfetti();
    };
  }, []);

  useEffect(() => {
    const now = Date.now();
    const isSameDay = lastLuckyImageUpdate > 0 && new Date(now).toDateString() === new Date(lastLuckyImageUpdate).toDateString();
    
    // Check if we have a valid image for today
    if (selectedLuckyImageIndex !== null && isSameDay) {
      // It's the same day, show the already selected image
      setSelectedImage(ALL_IMAGES[selectedLuckyImageIndex]);
    } else {
      // It's a new day, reset the local state so the user can pick
      setSelectedImage(null);
    }
  }, [selectedLuckyImageIndex, lastLuckyImageUpdate]);

  const handleReveal = () => {
    if (!onUseCredit()) {
      onShowAd();
      return;
    }

    // Pick the next image upfront so the 3D card flip reveals the real photo seamlessly
    const allIndices = Array.from({ length: ALL_IMAGES.length }, (_, i) => i);
    const availableIndices = allIndices.filter(index => !(luckyImageHistory || []).includes(index));
    const pool = availableIndices.length > 0
      ? availableIndices
      : (allIndices.length > 1 ? allIndices.filter(i => i !== selectedLuckyImageIndex) : allIndices);
    const randomIndex = pool[Math.floor(Math.random() * pool.length)];
    const img = ALL_IMAGES[randomIndex];

    // Alternate between Clean 3D Flip ('flip') and Magic Glow Burst ('magic')
    const lastStyle = localStorage.getItem('lucky_image_last_reveal_style');
    const nextStyle: RevealStyle = lastStyle === 'flip' ? 'magic' : 'flip';
    localStorage.setItem('lucky_image_last_reveal_style', nextStyle);

    setRevealStyle(nextStyle);
    setPendingImage(img);
    setRevealPhase(0);
    setIsFlipping(false);
    setIsRevealing(true);

    clearRevealTimers();

    // Escalating suspense phases
    phase1TimeoutRef.current = setTimeout(() => {
      setRevealPhase(1);
    }, 950);

    phase2TimeoutRef.current = setTimeout(() => {
      setRevealPhase(2);
    }, 1900);

    if (nextStyle === 'flip') {
      // Build mystery & charge energy, then dramatic 180deg flip onto the real image
      flipTimeoutRef.current = setTimeout(() => {
        setIsFlipping(true);
      }, 1950);
    }

    const revealDuration = 2850;
    timeoutRef.current = setTimeout(() => {
      setCollected(prev => {
        const alreadyHas = prev.includes(img.id);
        setIsNewDiscovery(!alreadyHas);
        if (alreadyHas) return prev;
        const next = [...prev, img.id];
        try {
          localStorage.setItem(COLLECTION_KEY, JSON.stringify(next));
        } catch {
          // ignore quota errors
        }
        return next;
      });

      setLuckyImageIndex(randomIndex);
      setSelectedImage(img);
      setPendingImage(null);
      setIsFlipping(false);
      setIsRevealing(false);
      incrementDailyPlays('lucky-image');

      const isWin = img.type === 'rich' || img.type === 'lucky';
      // Record result for luck statistics: 'rich' or 'lucky' are wins
      recordGameResult(isWin, 'luckyimage');

      if (isWin) {
        playWin();
        triggerConfetti({
          particleCount: 85,
          spread: 75,
          origin: { y: 0.52 },
          colors: ['#10b981', '#fbbf24', '#34d399', '#fde047'],
        });
      }
    }, revealDuration);
  };

  const handleReset = () => {
    clearRevealTimers();
    stopAllGameSounds();
    resetConfetti();
    const plays = getDailyPlays('lucky-image');
    if (plays >= 1) {
      setShowAdPrompt(true);
    } else {
      setIsNewDiscovery(false);
      setSelectedImage(null);
    }
  };

  const handleWatchAd = async () => {
    stopAllGameSounds();
    resetConfetti();
    setIsAdLoading(true);
    const reward = await adService.showRewardedAd();
    setIsAdLoading(false);
    if (reward) {
      setShowAdPrompt(false);
      setIsNewDiscovery(false);
      setSelectedImage(null); // Allow another play
    }
  };

  return (
    <div id="game-container" className="w-full h-full flex flex-col items-center justify-center relative">
      <AnimatePresence mode="wait">
        {!selectedImage && !isRevealing ? (
          <motion.div
            key="start"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="flex flex-col items-center"
          >
            <button
              onClick={() => {
                playClick();
                setShowCollection(true);
              }}
              className="mb-6 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-black text-xs uppercase tracking-wider hover:bg-amber-100 active:scale-95 transition-all"
            >
              <Trophy size={13} />
              Collection: {collected.length} / {ALL_IMAGES.length}
            </button>

            <div className="w-48 h-48 bg-slate-50 rounded-[2.5rem] border-4 border-dashed border-slate-200 flex items-center justify-center mb-8">
              <ImageIcon size={64} className="text-slate-200" />
            </div>
            <button
              onClick={handleReveal}
              className="px-12 py-5 bg-emerald-500 text-white rounded-3xl font-black text-xl shadow-xl shadow-emerald-100 hover:bg-emerald-600 transition-all active:scale-95 flex items-center gap-3"
            >
              <Sparkles fill="currentColor" />
              SEE YOUR IMAGE
            </button>
            <p className="mt-4 text-slate-400 font-bold text-xs uppercase tracking-widest">Costs 1 Credit</p>
            
            {luckyImageHistory && luckyImageHistory.length > 0 && (
              <button
                onClick={() => setShowHistory(true)}
                className="mt-8 flex items-center gap-2 text-slate-400 hover:text-slate-600 font-bold text-sm transition-colors"
              >
                <History size={16} />
                View History
              </button>
            )}
          </motion.div>
        ) : isRevealing ? (
          <motion.div
            key={`revealing-${revealStyle}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: revealStyle === 'flip' ? 0.05 : 0.2 } }}
            className="flex flex-col items-center"
          >
            {revealStyle === 'flip' ? (
              /* Option 2: Mysterious & Dramatic Single 3D Card Flip */
              <div className="relative w-72 h-72 mb-8 flex items-center justify-center" style={{ perspective: '1300px' }}>
                {/* Deep cosmic aura that intensifies across phases */}
                <motion.div
                  animate={{
                    opacity: revealPhase === 0 ? [0.22, 0.42, 0.22] : revealPhase === 1 ? [0.45, 0.85, 0.55] : [0.9, 0.35],
                    scale: revealPhase === 0 ? [0.96, 1.05, 0.96] : revealPhase === 1 ? [1.04, 1.18, 1.08] : [1.22, 1.05],
                  }}
                  transition={{ duration: revealPhase === 2 ? 0.8 : 1.1, repeat: revealPhase === 2 ? 0 : Infinity, ease: 'easeInOut' }}
                  className="absolute -inset-5 rounded-[3.8rem] bg-[radial-gradient(circle,rgba(251,191,36,0.55)_0%,rgba(16,185,129,0.45)_45%,rgba(99,102,241,0.28)_75%,transparent_100%)] blur-2xl pointer-events-none"
                />

                {/* Rotating mystical halo ring behind card */}
                <motion.div
                  animate={{
                    rotate: 360,
                    scale: revealPhase === 1 ? 1.08 : 0.96,
                    opacity: isFlipping ? 0 : 0.65,
                  }}
                  transition={{ rotate: { duration: 7, repeat: Infinity, ease: 'linear' }, duration: 0.5 }}
                  className="absolute w-80 h-80 rounded-full border border-dashed border-amber-300/60 pointer-events-none"
                />

                {/* Twinkling sparkles around the card */}
                {FLIP_SPARKLES.map((sp, idx) => (
                  <motion.div
                    key={idx}
                    style={{ top: sp.top, left: sp.left }}
                    animate={{
                      scale: revealPhase === 1 ? [0.6, 1.45, 0.6] : [0.3, 1, 0.3],
                      opacity: isFlipping ? 0 : [0.2, 1, 0.2],
                      rotate: [0, 90, 180],
                    }}
                    transition={{ duration: revealPhase === 1 ? 0.75 : 1.3, delay: sp.delay, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute pointer-events-none text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]"
                  >
                    <Sparkles size={idx % 2 === 0 ? 18 : 13} />
                  </motion.div>
                ))}

                <motion.div
                  initial={{ scale: 0.88, y: 12, rotateY: 0, rotateZ: 0 }}
                  animate={
                    isFlipping
                      ? { scale: [1.06, 1.08, 1], y: 0, rotateY: 180, rotateZ: 0 }
                      : revealPhase === 1
                      ? {
                          scale: [1.02, 1.06, 1.03, 1.07, 1.04],
                          y: -8,
                          rotateZ: [0, -2.5, 2.5, -3, 3, 0],
                          rotateY: 0,
                        }
                      : {
                          scale: [0.95, 1.01, 0.98],
                          y: [4, -6, 2],
                          rotateZ: 0,
                          rotateY: 0,
                        }
                  }
                  transition={
                    isFlipping
                      ? { duration: 0.82, ease: [0.22, 1, 0.36, 1] }
                      : revealPhase === 1
                      ? { duration: 0.85, ease: 'easeInOut' }
                      : { duration: 0.95, ease: 'easeInOut' }
                  }
                  style={{ transformStyle: 'preserve-3d' }}
                  className="relative w-72 h-72 z-10"
                >
                  {/* Card Front (Ornate Mysterious Back Design) */}
                  <div
                    style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                    className="absolute inset-0 rounded-[3rem] shadow-[0_24px_55px_rgba(15,23,42,0.45)] border-4 border-amber-300/85 bg-gradient-to-br from-slate-900 via-emerald-950 to-indigo-950 p-4 flex items-center justify-center overflow-hidden"
                  >
                    {/* Repeating golden light sheen */}
                    <motion.div
                      animate={{ x: ['-150%', '240%'] }}
                      transition={{ duration: 1.05, repeat: Infinity, repeatDelay: 0.25, ease: 'easeInOut' }}
                      className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-amber-200/35 to-transparent -skew-x-12 pointer-events-none"
                    />
                    <div className="w-full h-full rounded-[2.2rem] border-2 border-amber-300/50 bg-[radial-gradient(circle_at_50%_42%,rgba(251,191,36,0.28),rgba(16,185,129,0.1)_48%,transparent_75%)] flex flex-col items-center justify-center gap-3 relative overflow-hidden">
                      {/* Inner arcane rotating ring */}
                      <motion.div
                        animate={{ rotate: -360 }}
                        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                        className="absolute w-44 h-44 rounded-full border border-amber-300/30 border-dashed"
                      />
                      <motion.div
                        animate={{
                          scale: revealPhase === 1 ? [1, 1.25, 1] : [0.95, 1.08, 0.95],
                          boxShadow:
                            revealPhase === 1
                              ? ['0 0 20px rgba(251,191,36,0.4)', '0 0 42px rgba(251,191,36,0.9)', '0 0 20px rgba(251,191,36,0.4)']
                              : '0 0 18px rgba(251,191,36,0.35)',
                        }}
                        transition={{ duration: 0.7, repeat: Infinity }}
                        className="relative z-10 w-20 h-20 rounded-full border-2 border-amber-300/80 flex items-center justify-center bg-gradient-to-br from-amber-400/25 to-emerald-500/20"
                      >
                        <Sparkles className="text-amber-300" size={38} />
                      </motion.div>
                      <span className="relative z-10 text-xs font-black tracking-[0.35em] text-amber-200/95 uppercase drop-shadow">
                        MYSTERY
                      </span>
                      <span className="relative z-10 text-[10px] font-bold tracking-[0.28em] text-emerald-200/75 uppercase">
                        LUCKY IMAGE
                      </span>
                    </div>
                  </div>

                  {/* Card Back (Actual Photo) */}
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                    className="absolute inset-0 rounded-[3rem] overflow-hidden shadow-2xl border-4 border-white bg-white"
                  >
                    {pendingImage && (
                      <img
                        src={pendingImage.url}
                        alt={pendingImage.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                </motion.div>
              </div>
            ) : (
              /* Option 4: Mysterious Cosmic Energy & Flash Burst */
              <div className="relative w-72 h-72 mb-8 flex items-center justify-center">
                {/* Deep mysterious portal backdrop */}
                <motion.div
                  animate={{
                    scale: revealPhase === 0 ? [0.85, 1.05] : revealPhase === 1 ? [1.05, 1.22] : [1.22, 1.45],
                    opacity: revealPhase === 0 ? [0.25, 0.55] : revealPhase === 1 ? [0.55, 0.88] : [0.9, 1],
                  }}
                  transition={{ duration: 0.95, ease: 'easeInOut' }}
                  className="absolute -inset-4 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.45)_0%,rgba(16,185,129,0.4)_38%,rgba(139,92,246,0.32)_68%,transparent_100%)] blur-2xl"
                />

                {/* Spinning golden light rays */}
                <motion.div
                  animate={{ rotate: 360, opacity: revealPhase === 0 ? 0.25 : 0.7, scale: revealPhase === 2 ? 1.3 : 1 }}
                  transition={{ rotate: { duration: 6, repeat: Infinity, ease: 'linear' }, duration: 0.7 }}
                  className="absolute w-72 h-72 rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,rgba(251,191,36,0.28)_25deg,transparent_50deg,rgba(16,185,129,0.25)_95deg,transparent_125deg,rgba(251,191,36,0.28)_180deg,transparent_215deg,rgba(168,85,247,0.25)_265deg,transparent_305deg)] blur-md pointer-events-none"
                />

                {/* Outer rotating arcane ring */}
                <motion.div
                  animate={{ rotate: 360, scale: revealPhase === 1 ? [1, 0.92, 1.05] : 1 }}
                  transition={{ rotate: { duration: 4.5, repeat: Infinity, ease: 'linear' }, duration: 0.9 }}
                  className="absolute w-64 h-64 rounded-full border-2 border-dashed border-emerald-400/75"
                />

                {/* Middle counter-rotating gold ring */}
                <motion.div
                  animate={{ rotate: -360, scale: revealPhase === 1 ? [0.96, 1.08, 0.96] : 1 }}
                  transition={{ rotate: { duration: 3.2, repeat: Infinity, ease: 'linear' }, duration: 0.8, repeat: Infinity }}
                  className="absolute w-48 h-48 rounded-full border-2 border-amber-300/85 shadow-[0_0_28px_rgba(251,191,36,0.45)]"
                />

                {/* Inner fast mystic violet/teal ring */}
                <motion.div
                  animate={{ rotate: 360, scale: revealPhase === 2 ? 1.35 : [0.92, 1.06, 0.92] }}
                  transition={{ rotate: { duration: 1.8, repeat: Infinity, ease: 'linear' }, duration: 0.7, repeat: Infinity }}
                  className="absolute w-32 h-32 rounded-full border-2 border-dotted border-violet-300/90"
                />

                {/* 12 converging starlight orbs across 2 waves */}
                {MAGIC_PARTICLES.map((p, idx) => {
                  const rad = (p.angle * Math.PI) / 180;
                  const startX = Math.cos(rad) * p.distance;
                  const startY = Math.sin(rad) * p.distance;
                  const midX = Math.cos(rad + 0.55) * (p.distance * 0.52);
                  const midY = Math.sin(rad + 0.55) * (p.distance * 0.52);
                  return (
                    <motion.div
                      key={idx}
                      initial={{ x: startX, y: startY, scale: 0.3, opacity: 0 }}
                      animate={{
                        x: [startX, midX, 0],
                        y: [startY, midY, 0],
                        scale: [0.4, 1.3, 0.15],
                        opacity: [0, 1, 0],
                      }}
                      transition={{
                        duration: 1.15,
                        delay: p.delay,
                        repeat: 1,
                        repeatDelay: 0.1,
                        ease: 'easeIn',
                      }}
                      className={`absolute ${p.size} rounded-full ${p.color} shadow-[0_0_14px_rgba(251,191,36,0.9)]`}
                    />
                  );
                })}

                {/* Expanding shockwave ring in phase 2 */}
                {revealPhase >= 1 && (
                  <motion.div
                    initial={{ scale: 0.4, opacity: 0.9 }}
                    animate={{ scale: 1.65, opacity: 0 }}
                    transition={{ duration: 0.95, repeat: Infinity, ease: 'easeOut' }}
                    className="absolute w-40 h-40 rounded-full border-2 border-amber-200/80 pointer-events-none"
                  />
                )}

                {/* Center mystical energy core */}
                <motion.div
                  animate={
                    revealPhase === 0
                      ? { scale: [0.85, 1.08, 0.95] }
                      : revealPhase === 1
                      ? { scale: [0.95, 1.25, 0.92, 1.3], rotate: [0, 10, -10, 0] }
                      : { scale: [1.1, 0.85, 1.75] }
                  }
                  transition={{ duration: 0.9, ease: 'easeInOut' }}
                  className="relative z-10 w-24 h-24 rounded-full bg-gradient-to-br from-indigo-600 via-emerald-500 to-amber-300 flex items-center justify-center shadow-[0_0_48px_rgba(251,191,36,0.75)] border-2 border-white/60"
                >
                  <Sparkles className="text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.9)]" size={40} />
                </motion.div>

                {/* Brilliant final flash right before photo appears */}
                <motion.div
                  initial={{ scale: 0.2, opacity: 0 }}
                  animate={
                    revealPhase === 2
                      ? { scale: [0.3, 1.55], opacity: [0, 0.98] }
                      : { scale: 0.2, opacity: 0 }
                  }
                  transition={{ duration: 0.75, ease: 'easeOut' }}
                  className="absolute inset-0 rounded-[3rem] bg-[radial-gradient(circle,#ffffff_20%,#fef08a_60%,transparent_100%)] blur-xl pointer-events-none z-20"
                />
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.p
                key={revealPhase}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="text-lg font-black text-slate-800 tracking-[0.2em] uppercase text-center"
              >
                {REVEAL_STATUS_TEXTS[revealPhase]}
              </motion.p>
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div
            key="result"
            initial={
              revealStyle === 'flip'
                ? { opacity: 1, scale: 1 }
                : { opacity: 0, scale: 0.84 }
            }
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 210, damping: 20 }}
            className="flex flex-col items-center w-full"
          >
            <button
              onClick={() => {
                playClick();
                setShowCollection(true);
              }}
              className="mb-5 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-black text-xs uppercase tracking-wider hover:bg-amber-100 active:scale-95 transition-all"
            >
              <Trophy size={13} />
              Collection: {collected.length} / {ALL_IMAGES.length}
            </button>
            <button
              type="button"
              onClick={() => setZoomedImage({ url: selectedImage.url, label: selectedImage.label })}
              className="relative group cursor-zoom-in active:scale-[0.98] transition-transform"
              aria-label="Zoom image"
            >
              <div className={`absolute -inset-4 rounded-[3.5rem] blur-xl opacity-20 transition-all duration-500 ${
                selectedImage.type === 'rich' ? 'bg-amber-400' : 
                selectedImage.type === 'lucky' ? 'bg-emerald-400' : 
                selectedImage.type === 'poor' ? 'bg-slate-400' : 'bg-red-400'
              }`} />
              <img
                src={selectedImage.url}
                alt={selectedImage.label}
                referrerPolicy="no-referrer"
                className="w-72 h-72 object-cover rounded-[3rem] shadow-2xl relative z-10 border-4 border-white"
              />
              {isNewDiscovery && (
                <motion.div
                  initial={{ scale: 0, rotate: -12 }}
                  animate={{ scale: 1, rotate: -8 }}
                  className="absolute top-3 right-3 z-20 px-3 py-1 rounded-full bg-amber-400 text-amber-950 font-black text-[10px] uppercase tracking-widest shadow-md"
                >
                  NEW!
                </motion.div>
              )}
              <div className="absolute bottom-3 right-3 z-20 p-2 rounded-full bg-slate-900/55 text-white backdrop-blur-sm border border-white/25 shadow-md group-hover:scale-110 transition-transform">
                <ZoomIn size={16} />
              </div>
            </button>
            
            <div className="mt-8 text-center">
              <h3 className={`text-3xl font-black mb-2 ${
                selectedImage.type === 'rich' ? 'text-amber-600' : 
                selectedImage.type === 'lucky' ? 'text-emerald-600' : 
                selectedImage.type === 'poor' ? 'text-slate-600' : 'text-red-600'
              }`}>
                {selectedImage.label}
              </h3>
              <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Your Destiny for Today</p>
            </div>

            <div className="flex flex-col items-center gap-4 mt-8">
              <button
                onClick={handleReset}
                className="flex items-center gap-2 px-8 py-3 bg-slate-100 text-slate-600 rounded-full font-bold hover:bg-slate-200 transition-colors"
              >
                <RotateCcw size={18} />
                Try Again
              </button>

              <div className="w-full max-w-[200px]">
                <ShareResult gameName="Lucky Image" />
              </div>

              {luckyImageHistory && luckyImageHistory.length > 0 && (
                <button
                  onClick={() => setShowHistory(true)}
                  className="flex items-center gap-2 text-slate-400 hover:text-slate-600 font-bold text-sm transition-colors"
                >
                  <History size={16} />
                  View History
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lucky Image Collection Modal */}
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
                    Image Collection ({collected.length}/{ALL_IMAGES.length})
                  </h3>
                </div>
                <button
                  onClick={() => setShowCollection(false)}
                  className="p-1.5 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5 overflow-y-auto pr-1">
                {ALL_IMAGES.map(item => {
                  const unlocked = collected.includes(item.id);
                  const isLucky = item.type === 'lucky' || item.type === 'rich';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        if (unlocked) {
                          playClick();
                          setZoomedImage({ url: item.url, label: item.label });
                        }
                      }}
                      className={`p-2 rounded-2xl border flex flex-col items-center justify-center text-center gap-1.5 transition-transform ${
                        unlocked
                          ? isLucky
                            ? 'bg-emerald-50/60 border-emerald-200 cursor-zoom-in active:scale-95'
                            : 'bg-rose-50/60 border-rose-200 cursor-zoom-in active:scale-95'
                          : 'bg-slate-50 border-slate-100 opacity-45 grayscale cursor-default'
                      }`}
                    >
                      <div className="w-full aspect-square rounded-xl overflow-hidden flex items-center justify-center bg-white/70">
                        {unlocked ? (
                          <img
                            src={item.url}
                            alt={item.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-2xl">❓</span>
                        )}
                      </div>
                      <span className="text-[10px] font-bold text-slate-700 leading-tight line-clamp-2 w-full">
                        {unlocked ? item.label : 'Locked'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* History Modal */}
      <AnimatePresence>
        {showHistory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setShowHistory(false)}
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              ref={scrollRef}
              className="relative w-full max-w-md bg-white rounded-[2.5rem] p-6 shadow-2xl max-h-[80vh] overflow-y-auto select-none"
            >
              <div className="flex items-center justify-between mb-6 sticky top-0 bg-white z-10 pb-2 border-b border-slate-100">
                <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <History size={20} className="text-slate-400" />
                  Your Destiny History
                </h3>
                <button 
                  onClick={() => setShowHistory(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 bg-slate-50 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4">
                {luckyImageHistory?.map((imageIndex, i) => {
                  const img = ALL_IMAGES[imageIndex];
                  if (!img) return null;
                  
                  return (
                    <div key={i} className="flex items-center gap-4 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <button
                        type="button"
                        onClick={() => setZoomedImage({ url: img.url, label: img.label })}
                        className="relative w-16 h-16 shrink-0 cursor-zoom-in active:scale-95 transition-transform"
                        aria-label={`Zoom ${img.label}`}
                      >
                        <img 
                          src={img.url} 
                          alt={img.label} 
                          className="w-full h-full object-cover rounded-xl shadow-sm"
                          referrerPolicy="no-referrer"
                        />
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className={`font-bold truncate ${
                          img.type === 'rich' ? 'text-amber-600' : 
                          img.type === 'lucky' ? 'text-emerald-600' : 
                          img.type === 'poor' ? 'text-slate-600' : 'text-red-600'
                        }`}>
                          {img.label}
                        </div>
                        <div className="text-xs text-slate-400 font-medium uppercase tracking-wider mt-1">
                          {luckyImageHistoryDates?.[i]
                            ? formatRelativeDateKey(luckyImageHistoryDates[i])
                            : i === 0 ? 'Latest' : `Play #${i + 1}`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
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
                <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-blue-500">
                  <ImageIcon size={32} />
                </div>
                <h3 className="text-xl font-black text-slate-800 mb-2">Daily Limit Reached</h3>
                <p className="text-slate-500 font-medium text-sm">
                  1 daily play allowed. Watch an ad to replay?
                </p>
              </div>
              
              <div className="flex flex-col gap-3">
                <button
                  onClick={handleWatchAd}
                  disabled={isAdLoading}
                  className="w-full py-4 bg-blue-500 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-500/30 active:scale-95 transition-transform disabled:opacity-50"
                >
                  {isAdLoading ? 'Loading...' : 'Watch Ad to Replay'}
                </button>
                <button
                  onClick={() => setShowAdPrompt(false)}
                  disabled={isAdLoading}
                  className="w-full py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
                >
                  Main Menu
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <ImageZoomModal
        isOpen={!!zoomedImage}
        src={zoomedImage?.url || null}
        alt={zoomedImage?.label || 'Lucky Image'}
        caption={zoomedImage?.label}
        onClose={() => setZoomedImage(null)}
      />
    </div>
  );
};

export default LuckyImageGame;
