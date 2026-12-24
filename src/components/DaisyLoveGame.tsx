import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Sparkles, Heart } from 'lucide-react';
import { triggerConfetti } from '../utils/confetti';

import { useAppContext } from '../context/AppContext';
import { pickLang } from '../i18n/translations';
import ShareResult from './ShareResult';

interface DaisyLoveGameProps {
  onUseCredit: () => boolean;
  onShowAd: () => void;
}

interface PluckBurst {
  id: number;
  x: number;
  y: number;
  isLove: boolean;
}

interface PetalMeta {
  index: number;
  angle: number;
  baseScale: number;
  driftDir: number;
  pullDist: number;
  fallSpread: number;
  extraSpin: number;
}

const AMBIENT_MOTES = [
  { id: 0, left: '14%', top: '22%', size: 8, delay: 0, dur: 6.2 },
  { id: 1, left: '82%', top: '18%', size: 6, delay: 1.1, dur: 5.4 },
  { id: 2, left: '74%', top: '66%', size: 10, delay: 0.6, dur: 7.0 },
  { id: 3, left: '20%', top: '72%', size: 7, delay: 2.0, dur: 6.5 },
  { id: 4, left: '52%', top: '14%', size: 5, delay: 1.6, dur: 5.8 },
  { id: 5, left: '88%', top: '44%', size: 7, delay: 2.7, dur: 6.8 },
];

const DaisyPreview: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => {
  const petalCount = 11;
  const scaleClass = size === 'sm' ? 'scale-75' : 'scale-90';

  return (
    <motion.div
      animate={{ rotate: [-2.5, 2.5, -2.5] }}
      transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
      style={{ transformOrigin: '50% 92%' }}
      className={`relative w-44 h-52 flex items-center justify-center pointer-events-none select-none ${scaleClass}`}
    >
      {/* Stem */}
      <img
        src="/images/daisy_stem.webp"
        alt=""
        draggable={false}
        className="absolute top-[94px] left-1/2 -translate-x-1/2 w-32 h-32 object-contain z-0 drop-shadow-[0_4px_8px_rgba(34,120,60,0.18)]"
      />
      {/* Flower Head */}
      <div className="relative -mt-16 w-36 h-36 flex items-center justify-center z-10">
        {Array.from({ length: petalCount }).map((_, i) => {
          const angle = (360 / petalCount) * i;
          return (
            <div
              key={i}
              className="absolute w-[28px] h-[74px] flex items-start justify-center origin-bottom"
              style={{
                bottom: '50%',
                transform: `rotate(${angle}deg)`,
                zIndex: i % 2 === 0 ? 10 : 11,
              }}
            >
              <img
                src="/images/daisy_petal.webp"
                alt=""
                draggable={false}
                className="w-[28px] h-[66px] object-contain drop-shadow-[0_2px_3px_rgba(120,80,30,0.16)]"
              />
            </div>
          );
        })}
        <img
          src="/images/daisy_center.webp"
          alt="Daisy"
          draggable={false}
          className="relative w-[52px] h-[52px] object-contain z-20 drop-shadow-[0_4px_8px_rgba(180,100,10,0.3)]"
        />
      </div>
    </motion.div>
  );
};

const DaisyLoveGame: React.FC<DaisyLoveGameProps> = ({ onUseCredit, onShowAd }) => {
  const { playClick, playWin, playLose, recordGameResult, stopAllGameSounds, language, t, getGameTitle } = useAppContext();
  const L = <T,>(en: T, tr: T, de: T, fr: T, es: T) => pickLang(language, { en, tr, de, fr, es });
  const [petals, setPetals] = useState<number>(11);
  const [pluckedIndices, setPluckedIndices] = useState<number[]>([]);
  const [gameState, setGameState] = useState<'setup' | 'idle' | 'playing' | 'result'>('setup');
  const [targetGender, setTargetGender] = useState<'male' | 'female'>('male');
  const [lastMessage, setLastMessage] = useState<string>('');
  const [lastIsLove, setLastIsLove] = useState<boolean | null>(null);
  const [recoil, setRecoil] = useState<{ x: number; y: number; scale: number }>({ x: 0, y: 0, scale: 1 });
  const [bursts, setBursts] = useState<PluckBurst[]>([]);
  const recoilTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (recoilTimerRef.current) clearTimeout(recoilTimerRef.current);
    };
  }, []);

  const petalMetas = useMemo<PetalMeta[]>(() => {
    return Array.from({ length: petals }, (_, i) => {
      const jitter = ((i * 13) % 5 - 2) * 0.7; // subtle ±1.4 deg organic feel
      const angle = (360 / petals) * i + jitter;
      return {
        index: i,
        angle,
        baseScale: 0.96 + ((i * 7) % 5) * 0.02,
        driftDir: i % 2 === 0 ? 1 : -1,
        pullDist: 38 + ((i * 11) % 14),
        fallSpread: 34 + ((i * 17) % 28),
        extraSpin: 55 + ((i * 23) % 45),
      };
    });
  }, [petals]);

  const selectGender = (gender: 'male' | 'female') => {
    playClick();
    setTargetGender(gender);
    setGameState('idle');
  };

  const startPlaying = () => {
    if (!onUseCredit()) {
      onShowAd();
      return;
    }
    playClick();
    setGameState('playing');
    setPetals(Math.random() > 0.5 ? 11 : 10); // Randomly choose 10 or 11 petals
    setPluckedIndices([]);
    setBursts([]);
    setLastIsLove(null);
    setLastMessage(L('Tap a petal to begin...', 'Başlamak için bir yaprağa dokun...', 'Tippe auf ein Blütenblatt...', 'Touche un pétale pour commencer...', 'Toca un pétalo para empezar...'));
  };

  const pluckPetal = (meta: PetalMeta) => {
    if (gameState !== 'playing' || pluckedIndices.includes(meta.index)) return;

    playClick();

    const newPluckedIndices = [...pluckedIndices, meta.index];
    setPluckedIndices(newPluckedIndices);

    const isLovesMe = newPluckedIndices.length % 2 !== 0;
    setLastIsLove(isLovesMe);
    const subjectEn = targetGender === 'male' ? 'He' : 'She';
    const subjectDe = targetGender === 'male' ? 'Er' : 'Sie';
    const subjectFr = targetGender === 'male' ? 'Il' : 'Elle';
    setLastMessage(
      L(
        isLovesMe ? `${subjectEn} loves me...` : `${subjectEn} loves me not...`,
        isLovesMe ? 'Seviyor...' : 'Sevmiyor...',
        isLovesMe ? `${subjectDe} liebt mich...` : `${subjectDe} liebt mich nicht...`,
        isLovesMe ? `${subjectFr} m'aime...` : `${subjectFr} ne m'aime pas...`,
        isLovesMe ? 'Me quiere...' : 'No me quiere...'
      )
    );

    // Subtle organic spring recoil opposite the plucked petal (without remounting petals!)
    const rad = (meta.angle * Math.PI) / 180;
    setRecoil({
      x: -Math.sin(rad) * 5,
      y: Math.cos(rad) * 5,
      scale: 0.96,
    });
    if (recoilTimerRef.current) clearTimeout(recoilTimerRef.current);
    recoilTimerRef.current = setTimeout(() => {
      setRecoil({ x: 0, y: 0, scale: 1 });
    }, 120);

    // Spawn floating hearts / pollen burst at petal detachment base
    const burstId = Date.now() + meta.index;
    const burstX = Math.sin(rad) * 42;
    const burstY = -Math.cos(rad) * 42;
    setBursts(prev => [...prev.slice(-5), { id: burstId, x: burstX, y: burstY, isLove: isLovesMe }]);

    if (newPluckedIndices.length >= petals) {
      setGameState('result');

      // Record result for luck statistics
      recordGameResult(isLovesMe, 'daisy');

      if (isLovesMe) {
        playWin();
        triggerConfetti({
          particleCount: 110,
          spread: 75,
          origin: { y: 0.55 },
          colors: ['#fbbf24', '#fb7185', '#ffffff', '#fef3c7'],
        });
      } else {
        playLose();
      }
    }
  };

  const resetGame = () => {
    stopAllGameSounds();
    playClick();
    setGameState('setup');
    setPluckedIndices([]);
    setBursts([]);
    setLastMessage('');
    setLastIsLove(null);
  };

  const remainingPetals = petals - pluckedIndices.length;
  const finalWon = gameState === 'result' && pluckedIndices.length % 2 !== 0;
  const finalLost = gameState === 'result' && pluckedIndices.length % 2 === 0;

  return (
    <div
      id="game-container"
      className="w-full h-full flex flex-col items-center justify-center relative px-4 overflow-hidden bg-gradient-to-b from-sky-50/80 via-emerald-50/70 to-amber-50/60 rounded-[3rem] border border-emerald-100/70"
    >
      {/* Warm sunlit radial backdrop & gentle floating meadow pollen */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full blur-3xl transition-colors duration-700"
          style={{
            background: finalWon
              ? 'radial-gradient(circle, rgba(251,113,133,0.28) 0%, rgba(253,224,71,0.22) 50%, rgba(255,255,255,0) 75%)'
              : finalLost
              ? 'radial-gradient(circle, rgba(148,163,184,0.22) 0%, rgba(203,213,225,0.12) 55%, rgba(255,255,255,0) 75%)'
              : 'radial-gradient(circle, rgba(254,240,138,0.45) 0%, rgba(167,243,208,0.22) 55%, rgba(255,255,255,0) 75%)',
          }}
        />
        {AMBIENT_MOTES.map(mote => (
          <motion.div
            key={mote.id}
            animate={{
              y: [0, -18, 6, -12, 0],
              x: [0, 8, -6, 4, 0],
              opacity: [0.25, 0.7, 0.35, 0.65, 0.25],
              scale: [0.9, 1.15, 0.95, 1.1, 0.9],
            }}
            transition={{
              duration: mote.dur,
              delay: mote.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute rounded-full bg-amber-200/80 blur-[1px]"
            style={{
              left: mote.left,
              top: mote.top,
              width: mote.size,
              height: mote.size,
            }}
          />
        ))}
      </div>

      <div className="flex-1 flex flex-col items-center justify-center w-full relative z-10">
        <AnimatePresence mode="wait">
          {gameState === 'setup' ? (
            <motion.div
              key="setup"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.08 }}
              className="text-center flex flex-col items-center"
            >
              <DaisyPreview size="sm" />
              <h2 className="text-xl font-black text-slate-500 uppercase tracking-[0.2em] mb-6 mt-1">
                {L('You are looking for', 'Kimin için bakıyorsun?', 'Für wen schaust du?', 'Pour qui cherches-tu ?', '¿Por quién preguntas?')}
              </h2>
              <div className="flex gap-6 justify-center">
                <button
                  onClick={() => selectGender('male')}
                  className="group flex flex-col items-center gap-3"
                >
                  <div className="w-24 h-24 bg-white/95 rounded-[2rem] shadow-xl border-2 border-white group-hover:border-blue-400 group-hover:scale-110 transition-all flex items-center justify-center text-4xl">
                    ♂️
                  </div>
                  <span className="font-black text-slate-500 group-hover:text-blue-500 uppercase text-xs tracking-widest">
                    {L('Male', 'Erkek', 'Mann', 'Homme', 'Hombre')}
                  </span>
                </button>
                <button
                  onClick={() => selectGender('female')}
                  className="group flex flex-col items-center gap-3"
                >
                  <div className="w-24 h-24 bg-white/95 rounded-[2rem] shadow-xl border-2 border-white group-hover:border-pink-400 group-hover:scale-110 transition-all flex items-center justify-center text-4xl">
                    ♀️
                  </div>
                  <span className="font-black text-slate-500 group-hover:text-pink-500 uppercase text-xs tracking-widest">
                    {L('Female', 'Kadın', 'Frau', 'Femme', 'Mujer')}
                  </span>
                </button>
              </div>
            </motion.div>
          ) : gameState === 'idle' ? (
            <motion.div
              key="idle"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-center flex flex-col items-center"
            >
              <DaisyPreview size="md" />
              <h2 className="text-2xl font-black text-slate-800 uppercase tracking-widest mb-2 mt-2">
                {getGameTitle('daisy-love')}
              </h2>
              <p className="text-slate-500 font-medium mb-8 max-w-xs">
                {L(
                  `Does ${targetGender === 'male' ? 'he' : 'she'} love you? Pluck the petals to find out.`,
                  'Seni seviyor mu? Öğrenmek için yaprakları kopar.',
                  `Liebt ${targetGender === 'male' ? 'er' : 'sie'} dich? Zupf die Blütenblätter, um es herauszufinden.`,
                  `${targetGender === 'male' ? "T'aime-t-il" : "T'aime-t-elle"} ? Effeuille la marguerite pour le savoir.`,
                  `¿Te quiere ${targetGender === 'male' ? 'él' : 'ella'}? Quita los pétalos para descubrirlo.`
                )}
              </p>
              <button
                onClick={startPlaying}
                className="px-12 py-4 bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-500 hover:to-yellow-500 text-slate-900 rounded-full font-black text-xl shadow-xl shadow-amber-200/70 transition-all active:scale-95"
              >
                {L('START PLUCKING', 'KOPARMAYA BAŞLA', 'JETZT ZUPFEN', 'COMMENCER', 'EMPEZAR')}
              </button>
              <p className="mt-4 text-slate-400 font-bold text-xs uppercase tracking-widest">
                {t('common.costs1Credit')}
              </p>
              <button
                onClick={() => setGameState('setup')}
                className="mt-4 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors"
              >
                {L('Change Gender', 'Cinsiyeti Değiştir', 'Geschlecht ändern', 'Changer de genre', 'Cambiar género')}
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="game"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center w-full"
            >
              {/* Status / Petal Message Pill at top */}
              <div className="mb-3 h-12 flex items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={gameState === 'result' ? 'final' : `${lastMessage}-${pluckedIndices.length}`}
                    initial={{ opacity: 0, y: 10, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.95 }}
                    transition={{ duration: 0.22 }}
                    className={`flex items-center gap-2 px-5 py-2 rounded-full shadow-sm border backdrop-blur-sm ${
                      finalWon
                        ? 'bg-rose-50/95 border-rose-200 text-rose-500 shadow-rose-100'
                        : finalLost
                        ? 'bg-slate-100/95 border-slate-200 text-slate-500'
                        : lastIsLove === true
                        ? 'bg-emerald-50/90 border-emerald-200 text-emerald-600'
                        : lastIsLove === false
                        ? 'bg-amber-50/90 border-amber-200/80 text-slate-500'
                        : 'bg-white/85 border-emerald-100 text-slate-500'
                    }`}
                  >
                    {finalWon && <Heart size={18} className="fill-rose-400 text-rose-500 animate-pulse" />}
                    {gameState === 'playing' && lastIsLove === true && (
                      <Heart size={15} className="fill-emerald-400 text-emerald-500" />
                    )}
                    {gameState === 'playing' && lastIsLove === null && (
                      <Sparkles size={15} className="text-amber-400" />
                    )}
                    <span className="text-lg sm:text-xl font-black uppercase tracking-tight">
                      {gameState === 'result'
                        ? finalWon
                          ? L(
                              targetGender === 'male' ? 'HE LOVES YOU!' : 'SHE LOVES YOU!',
                              'SENİ SEVİYOR!',
                              targetGender === 'male' ? 'ER LIEBT DICH!' : 'SIE LIEBT DICH!',
                              targetGender === 'male' ? "IL T'AIME !" : "ELLE T'AIME !",
                              '¡TE QUIERE!'
                            )
                          : L(
                              targetGender === 'male' ? 'HE LOVES YOU NOT' : 'SHE LOVES YOU NOT',
                              'SENİ SEVMİYOR',
                              targetGender === 'male' ? 'ER LIEBT DICH NICHT' : 'SIE LIEBT DICH NICHT',
                              targetGender === 'male' ? "IL NE T'AIME PAS" : "ELLE NE T'AIME PAS",
                              'NO TE QUIERE'
                            )
                        : lastMessage}
                    </span>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Living Animated Daisy Assembly */}
              <motion.div
                animate={
                  finalLost
                    ? { rotate: 12, y: 8 }
                    : finalWon
                    ? { rotate: [-3, 3, -3], scale: [1, 1.04, 1] }
                    : { rotate: [-2, 2, -2] }
                }
                transition={
                  finalLost
                    ? { duration: 1.1, ease: 'easeOut' }
                    : { duration: finalWon ? 2.6 : 5.2, repeat: Infinity, ease: 'easeInOut' }
                }
                style={{ transformOrigin: '50% 94%' }}
                className="relative w-72 h-[350px] flex items-start justify-center select-none"
              >
                {/* Botanical Stem & Leaves behind the flower head */}
                <img
                  src="/images/daisy_stem.webp"
                  alt=""
                  draggable={false}
                  className="absolute top-[152px] left-1/2 -translate-x-1/2 w-52 h-52 object-contain z-0 pointer-events-none drop-shadow-[0_8px_12px_rgba(22,101,52,0.18)]"
                />

                {/* Flower Head with tactile pluck recoil */}
                <motion.div
                  animate={{ x: recoil.x, y: recoil.y, scale: recoil.scale }}
                  transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                  className="relative mt-2 w-64 h-64 flex items-center justify-center z-10"
                  style={{ perspective: 700 }}
                >
                  {/* Golden Celebration Glow on Victory */}
                  {finalWon && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: [0.45, 0.85, 0.45], scale: [0.95, 1.18, 0.95] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute w-32 h-32 rounded-full bg-amber-300/45 blur-xl pointer-events-none z-10"
                    />
                  )}

                  {/* Interactive Botanical Petals */}
                  {petalMetas.map(meta => {
                    const isPlucked = pluckedIndices.includes(meta.index);
                    const rad = (meta.angle * Math.PI) / 180;
                    const pullX = Math.sin(rad) * meta.pullDist;
                    const pullY = -Math.cos(rad) * meta.pullDist;
                    const sway1 = pullX + meta.driftDir * meta.fallSpread;
                    const sway2 = pullX - meta.driftDir * (meta.fallSpread * 0.65);
                    const sway3 = pullX + meta.driftDir * (meta.fallSpread * 1.15);

                    return (
                      <motion.div
                        key={meta.index}
                        initial={{
                          opacity: 0,
                          scale: 0.4,
                          rotate: meta.angle - 12,
                          x: 0,
                          y: 0,
                        }}
                        animate={
                          isPlucked
                            ? {
                                x: [0, pullX, sway1, sway2, sway3],
                                y: [0, pullY, pullY + 65, pullY + 175, pullY + 305],
                                rotate: [
                                  meta.angle,
                                  meta.angle + meta.driftDir * 22,
                                  meta.angle - meta.driftDir * 16,
                                  meta.angle + meta.driftDir * 44,
                                  meta.angle + meta.driftDir * meta.extraSpin,
                                ],
                                rotateX: [0, 32, -24, 52, 68],
                                rotateY: [0, -18, 38, -32, 48],
                                scale: [
                                  meta.baseScale,
                                  meta.baseScale * 1.08,
                                  meta.baseScale * 0.94,
                                  meta.baseScale * 0.78,
                                  meta.baseScale * 0.58,
                                ],
                                opacity: [1, 1, 1, 0.8, 0],
                              }
                            : {
                                opacity: 1,
                                scale: meta.baseScale,
                                rotate: meta.angle,
                                rotateX: 0,
                                rotateY: 0,
                                x: 0,
                                y: 0,
                              }
                        }
                        transition={
                          isPlucked
                            ? {
                                duration: 1.45,
                                times: [0, 0.14, 0.42, 0.74, 1],
                                ease: 'easeInOut',
                              }
                            : {
                                type: 'spring',
                                stiffness: 260,
                                damping: 20,
                                delay: meta.index * 0.03,
                              }
                        }
                        whileHover={
                          !isPlucked && gameState === 'playing'
                            ? {
                                scale: meta.baseScale * 1.09,
                                x: Math.sin(rad) * 7,
                                y: -Math.cos(rad) * 7,
                                filter: 'brightness(1.06) drop-shadow(0 6px 10px rgba(245,158,11,0.32))',
                                transition: { duration: 0.16 },
                              }
                            : undefined
                        }
                        whileTap={
                          !isPlucked && gameState === 'playing'
                            ? {
                                scale: meta.baseScale * 1.12,
                                x: Math.sin(rad) * 14,
                                y: -Math.cos(rad) * 14,
                              }
                            : undefined
                        }
                        onClick={() => pluckPetal(meta)}
                        className={`absolute w-[46px] h-[122px] flex items-start justify-center origin-bottom select-none ${
                          isPlucked
                            ? 'pointer-events-none z-30'
                            : 'cursor-pointer'
                        }`}
                        style={{
                          bottom: '50%',
                          zIndex: isPlucked ? 30 : meta.index % 2 === 0 ? 10 : 11,
                          transformStyle: 'preserve-3d',
                        }}
                      >
                        <img
                          src="/images/daisy_petal.webp"
                          alt={`Petal ${meta.index + 1}`}
                          draggable={false}
                          className="w-[46px] h-[108px] object-contain drop-shadow-[0_3px_5px_rgba(120,80,30,0.2)]"
                        />
                      </motion.div>
                    );
                  })}

                  {/* Pluck Micro-Particle Bursts (Hearts / Pollen) */}
                  {bursts.map(burst => (
                    <div
                      key={burst.id}
                      className="absolute pointer-events-none z-40"
                      style={{
                        left: '50%',
                        top: '50%',
                        transform: `translate(${burst.x}px, ${burst.y}px)`,
                      }}
                    >
                      {[0, 1, 2].map(p => {
                        const spreadX = (p - 1) * 20;
                        const riseY = burst.isLove ? -(28 + p * 12) : 14 + p * 8;
                        return (
                          <motion.span
                            key={p}
                            initial={{ opacity: 0.95, scale: 0.4, x: 0, y: 0 }}
                            animate={{
                              opacity: [0.95, 1, 0],
                              scale: [0.5, 1.15, 0.7],
                              x: spreadX,
                              y: riseY,
                            }}
                            transition={{ duration: 0.85, delay: p * 0.05, ease: 'easeOut' }}
                            className={`absolute -translate-x-1/2 -translate-y-1/2 select-none ${
                              burst.isLove ? 'text-rose-400 text-sm' : 'text-amber-300 text-xs'
                            }`}
                          >
                            {burst.isLove ? '♥' : '✦'}
                          </motion.span>
                        );
                      })}
                    </div>
                  ))}

                  {/* Floating Victory Hearts around Center */}
                  {finalWon && (
                    <div className="absolute inset-0 pointer-events-none z-30">
                      {[
                        { x: -34, delay: 0 },
                        { x: 0, delay: 0.45 },
                        { x: 34, delay: 0.9 },
                      ].map((h, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 0, y: 10, x: h.x, scale: 0.5 }}
                          animate={{
                            opacity: [0, 0.95, 0],
                            y: [-10, -70],
                            scale: [0.6, 1.1, 0.8],
                          }}
                          transition={{
                            duration: 2.0,
                            delay: h.delay,
                            repeat: Infinity,
                            ease: 'easeOut',
                          }}
                          className="absolute left-1/2 top-1/2 -translate-x-1/2 text-rose-400 text-lg"
                        >
                          ♥
                        </motion.span>
                      ))}
                    </div>
                  )}

                  {/* Golden Botanical Daisy Center */}
                  <motion.div
                    animate={
                      finalWon
                        ? { scale: [1, 1.08, 1] }
                        : finalLost
                        ? { filter: 'saturate(0.82) brightness(0.95)' }
                        : { scale: 1 }
                    }
                    transition={
                      finalWon
                        ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
                        : { duration: 0.6 }
                    }
                    className="relative w-[86px] h-[86px] z-20 pointer-events-none"
                  >
                    <img
                      src="/images/daisy_center.webp"
                      alt="Daisy Center"
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(180,100,10,0.34)]"
                    />
                  </motion.div>
                </motion.div>
              </motion.div>

              {/* Remaining petals indicator while playing */}
              {gameState === 'playing' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-1 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-700/60"
                >
                  <span>
                    {L(
                      `${remainingPetals} ${remainingPetals === 1 ? 'petal' : 'petals'} left`,
                      `${remainingPetals} yaprak kaldı`,
                      `Noch ${remainingPetals} ${remainingPetals === 1 ? 'Blatt' : 'Blätter'}`,
                      `${remainingPetals} ${remainingPetals === 1 ? 'pétale restant' : 'pétales restants'}`,
                      `${remainingPetals === 1 ? 'Queda 1 pétalo' : `Quedan ${remainingPetals} pétalos`}`
                    )}
                  </span>
                </motion.div>
              )}

              {gameState === 'result' && (
                <div className="flex flex-col items-center gap-3 mt-2">
                  <motion.button
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={resetGame}
                    className="flex items-center gap-2 bg-white/90 text-slate-700 px-8 py-3 rounded-full font-bold shadow-md border border-slate-100 hover:bg-white hover:scale-105 transition-all active:scale-95"
                  >
                    <RotateCcw size={18} />
                    {t('common.tryAgain')}
                  </motion.button>
                  <div className="w-full max-w-[200px]">
                    <ShareResult gameName={getGameTitle('daisy-love')} />
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default DaisyLoveGame;
