import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Play } from 'lucide-react';
import { FORTUNE_NOTES, FORTUNE_NOTES_TR, FORTUNE_NOTES_DE, FORTUNE_NOTES_FR, FORTUNE_NOTES_ES } from '../types';
import { useAppContext } from '../context/AppContext';

import ShareResult from './ShareResult';

interface FortuneCookieGameProps {
  onUseCredit: () => boolean;
  onShowAd: () => void;
}

const FortuneCookieGame: React.FC<FortuneCookieGameProps> = ({ onUseCredit, onShowAd }) => {
  const { playClick, playCookieBreak, playBottleResult, seenFortuneIndices, markFortuneAsSeen, setSeenFortuneIndices, stopAllGameSounds, language, getGameTitle } = useAppContext();
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'revealed'>('idle');
  const [noteIndex, setNoteIndex] = useState<number | null>(null);
  const activeFortunes =
    language === 'tr'
      ? FORTUNE_NOTES_TR
      : language === 'de'
      ? FORTUNE_NOTES_DE
      : language === 'fr'
      ? FORTUNE_NOTES_FR
      : language === 'es'
      ? FORTUNE_NOTES_ES
      : FORTUNE_NOTES;
  const note = noteIndex !== null ? (activeFortunes[noteIndex] || FORTUNE_NOTES[noteIndex]) : '';
  const [luckyNums, setLuckyNums] = useState<number[]>([]);
  const [playCount, setPlayCount] = useState(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hasRevealedRef = useRef(false);
  const lastNoteIndexRef = useRef<number | null>(null);

  // Clear timeout when component unmounts
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleStartGame = () => {
    if (gameState !== 'idle') return;
    
    if (!onUseCredit()) {
      onShowAd();
      return;
    }

    hasRevealedRef.current = false;
    playClick();
    playCookieBreak();

    setGameState('playing');
    setPlayCount(prev => prev + 1);

    // Safety fallback in case video fails to fire onEnded on older WebViews
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      handleVideoEnded();
    }, 5500);
  };

  const generateNote = () => {
    const totalFortunes = FORTUNE_NOTES.length;
    if (totalFortunes === 0) return;

    // Filter out indices that have already been seen (and never repeat the immediate previous fortune)
    const availableIndices = Array.from({ length: totalFortunes }, (_, i) => i)
      .filter(i => !seenFortuneIndices.includes(i) && i !== lastNoteIndexRef.current);

    let selectedIndex: number;

    if (availableIndices.length === 0) {
      // All fortunes have been seen, reset and start over (excluding immediate previous)
      const resetPool = Array.from({ length: totalFortunes }, (_, i) => i)
        .filter(i => totalFortunes <= 1 || i !== lastNoteIndexRef.current);
      selectedIndex = resetPool[Math.floor(Math.random() * resetPool.length)];
      setSeenFortuneIndices([selectedIndex]);
    } else {
      // Pick a random index from available ones
      const poolIndex = Math.floor(Math.random() * availableIndices.length);
      selectedIndex = availableIndices[poolIndex];
      markFortuneAsSeen(selectedIndex);
    }
    lastNoteIndexRef.current = selectedIndex;

    // Generate 6 unique lucky numbers (1..49) for the fortune paper strip
    const nums = new Set<number>();
    while (nums.size < 6) {
      nums.add(Math.floor(Math.random() * 49) + 1);
    }
    setLuckyNums(Array.from(nums).sort((a, b) => a - b));
    setNoteIndex(selectedIndex);
  };

  const handleVideoEnded = () => {
    if (hasRevealedRef.current) return;
    hasRevealedRef.current = true;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setGameState('revealed');
    generateNote();
    playBottleResult(); // Play a nice reveal sound when the sentence shows up
  };

  const resetGame = () => {
    stopAllGameSounds();
    hasRevealedRef.current = false;
    setGameState('idle');
    setNoteIndex(null);
    setLuckyNums([]);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  };

  return (
    <div id="game-container" className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden px-4">
      <div className="relative w-full max-w-sm aspect-square bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100/80 rounded-3xl overflow-hidden shadow-2xl border-4 border-amber-100 flex items-center justify-center">
        
        {/* The Video/Animation Element */}
        <video
          key={playCount}
          src="/videos/fortune_cookie.mp4"
          className={`w-full h-full object-cover ${gameState === 'revealed' ? 'hidden' : 'block'}`}
          autoPlay
          playsInline
          loop={gameState === 'idle'}
          onEnded={handleVideoEnded}
          onError={() => {
            if (gameState === 'playing') handleVideoEnded();
          }}
        />

        {/* Play Overlay when Idle */}
        <AnimatePresence>
          {gameState === 'idle' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleStartGame}
              className="absolute inset-0 bg-slate-900/10 flex flex-col items-center justify-center cursor-pointer backdrop-blur-[1px] transition-all hover:bg-slate-900/20 z-10"
            >
              <div className="w-20 h-20 bg-amber-500 rounded-full flex items-center justify-center pl-2 shadow-xl shadow-amber-500/50 mb-4 animate-pulse">
                <Play size={40} className="text-white" fill="currentColor" />
              </div>
              <p className="text-white font-black text-xl drop-shadow-lg uppercase tracking-wider">
                {language === 'tr' ? 'Açmak İçin Dokun' : language === 'de' ? 'Zum Öffnen tippen' : language === 'fr' ? 'Appuyer pour ouvrir' : language === 'es' ? 'Toca para abrir' : 'Tap to open'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Note Reveal Overlay - Traditional Cream Fortune Paper Slip */}
        <AnimatePresence>
          {gameState === 'revealed' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center z-20 p-5 bg-gradient-to-br from-amber-100/90 via-orange-50 to-rose-50"
            >
              {/* Soft Golden Glow Behind Paper */}
              <div className="absolute w-56 h-56 rounded-full bg-amber-300/30 blur-3xl pointer-events-none" />

              {/* Cracked Cookie 3D Icon Header */}
              <motion.img
                src="/images/icon_fortune_cookie.webp"
                alt="Fortune Cookie"
                initial={{ scale: 0.5, y: -12, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className="w-16 h-16 object-contain drop-shadow-md mb-3 relative z-10"
              />

              {/* Paper Fortune Slip */}
              <motion.div
                initial={{ scaleX: 0.25, opacity: 0, rotate: -2 }}
                animate={{ scaleX: 1, opacity: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 220, damping: 20, delay: 0.08 }}
                className="relative z-10 w-full bg-[#fffdf7] rounded-sm shadow-xl border-y-2 border-red-200 px-5 py-5 flex flex-col items-center text-center"
                style={{
                  boxShadow: '0 10px 25px rgba(180, 83, 9, 0.16), inset 0 0 0 4px #fffdf7, inset 0 0 0 5px rgba(220, 38, 38, 0.18)',
                }}
              >
                <div className="w-full max-h-40 overflow-y-auto slim-scrollbar px-1">
                  <motion.p
                    initial={{ y: 12, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.22 }}
                    className="text-xl sm:text-2xl font-serif italic text-slate-800 leading-snug font-bold tracking-tight"
                  >
                    “{note}”
                  </motion.p>
                </div>

                {luckyNums.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.35 }}
                    className="mt-4 pt-2.5 border-t border-dashed border-red-200 w-full flex flex-col items-center"
                  >
                    <span className="text-[9px] font-black uppercase tracking-[0.25em] text-red-400 mb-1">
                      {language === 'tr' ? 'Şanslı Sayılar' : language === 'de' ? 'Glückszahlen' : language === 'fr' ? 'Numéros Chance' : language === 'es' ? 'Números de la Suerte' : 'Lucky Numbers'}
                    </span>
                    <div className="flex items-center justify-center gap-2 text-xs font-mono font-black text-red-600">
                      {luckyNums.map((n, idx) => (
                        <span key={idx} className="px-1.5 py-0.5 rounded bg-red-50 border border-red-100">
                          {n}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* Action Buttons Area */}
      <div className="flex flex-col items-center gap-4 mt-8 h-32">
        <AnimatePresence mode="wait">
          {gameState === 'playing' && (
            <motion.button
              key="skip"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.4 }}
              onClick={() => {
                playClick();
                stopAllGameSounds();
                handleVideoEnded();
              }}
              className="px-6 py-2.5 rounded-full bg-white/90 border border-amber-200 text-amber-600 text-xs font-black uppercase tracking-widest shadow-sm hover:bg-amber-50 active:scale-95 transition-all"
            >
              {language === 'tr' ? 'Videoyu Geç' : language === 'de' ? 'Video überspringen' : language === 'fr' ? 'Passer la vidéo' : language === 'es' ? 'Saltar video' : 'Skip Video'}
            </motion.button>
          )}
          {gameState === 'revealed' && (
            <motion.div
              key="actions"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="flex flex-col items-center gap-4 w-full"
            >
              <button
                onClick={resetGame}
                className="flex items-center gap-2 bg-slate-100 text-slate-600 px-8 py-3 rounded-full font-bold hover:bg-slate-200 transition-colors w-full justify-center max-w-xs"
              >
                <RotateCcw size={18} />
                {language === 'tr' ? 'Başka Kurabiye Aç' : language === 'de' ? 'Noch einen Keks öffnen' : language === 'fr' ? 'Ouvrir un autre biscuit' : language === 'es' ? 'Abrir otra galleta' : 'Try Another'}
              </button>
              <div className="w-full max-w-[200px]">
                <ShareResult gameName={getGameTitle('fortune-cookie')} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </div>
  );
};

export default FortuneCookieGame;
