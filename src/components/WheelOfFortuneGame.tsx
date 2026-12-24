import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Play, Users, Sparkles, Gem, Lock } from 'lucide-react';
import { triggerConfetti } from '../utils/confetti';
import { useAppContext } from '../context/AppContext';
import { useSocket } from '../context/SocketContext';
import { pickLang } from '../i18n/translations';
import ShareResult from './ShareResult';
import DestinyWheelGame from './DestinyWheelGame';

interface WheelOfFortuneGameProps {
  onUseCredit: () => boolean;
  onShowAd: () => void;
  onPlayAgainChallenge?: () => void;
}

const INITIAL_SECTIONS = [
  { label: 'BANKRUPT', color: '#dc2626', value: 'lose', score: 0 },
  { label: 'MONEY', color: '#059669', value: 'win', score: 80 },
  { label: 'LOSER', color: '#ef4444', value: 'lose', score: 10 },
  { label: 'GOLD', color: '#10b981', value: 'win', score: 90 },
  { label: 'JACKPOT', color: '#facc15', value: 'win', isJackpot: true, score: 100 },
  { label: 'BROKE', color: '#f87171', value: 'lose', score: 20 },
  { label: 'WIN', color: '#34d399', value: 'win', score: 70 },
  { label: 'BAD LUCK', color: '#fb7185', value: 'lose', score: 30 },
  { label: 'LUCKY', color: '#2dd4bf', value: 'win', score: 60 },
];

const SECTIONS = INITIAL_SECTIONS;
const MARQUEE_BULBS = 18;

const WHEEL_LABELS: Record<'tr' | 'de' | 'fr' | 'es', Record<string, string>> = {
  tr: {
    BANKRUPT: 'İFLAS',
    MONEY: 'PARA',
    LOSER: 'KAYIP',
    GOLD: 'ALTIN',
    JACKPOT: 'BÜYÜK ÖDÜL',
    BROKE: 'SIFIR',
    WIN: 'KAZANDIN',
    'BAD LUCK': 'ŞANSSIZ',
    LUCKY: 'ŞANSLI',
  },
  de: {
    BANKRUPT: 'PLEITE',
    MONEY: 'GELD',
    LOSER: 'PECH',
    GOLD: 'GOLD',
    JACKPOT: 'JACKPOT',
    BROKE: 'NULL',
    WIN: 'GEWINN',
    'BAD LUCK': 'UNGLÜCK',
    LUCKY: 'GLÜCK',
  },
  fr: {
    BANKRUPT: 'FAILLITE',
    MONEY: 'ARGENT',
    LOSER: 'PERDU',
    GOLD: 'OR',
    JACKPOT: 'JACKPOT',
    BROKE: 'ZÉRO',
    WIN: 'GAGNÉ',
    'BAD LUCK': 'MALCHANCE',
    LUCKY: 'CHANCE',
  },
  es: {
    BANKRUPT: 'QUIEBRA',
    MONEY: 'DINERO',
    LOSER: 'PERDISTE',
    GOLD: 'ORO',
    JACKPOT: 'PREMIO MAYOR',
    BROKE: 'CERO',
    WIN: 'GANASTE',
    'BAD LUCK': 'MALA SUERTE',
    LUCKY: 'SUERTE',
  },
};

const WheelOfFortuneGame: React.FC<WheelOfFortuneGameProps> = ({ onUseCredit, onShowAd, onPlayAgainChallenge }) => {
  const {
    playWin, playLose, playJackpot, playClick, playWheelSpin, stopWheelSpin, user,
    recordGameResult, stopAllGameSounds, showToast, language, t, getGameTitle,
    destinyWheelUnlocked, destinyWheelTrialUsed
  } = useAppContext();
  const [activeWheelTab, setActiveWheelTab] = useState<'classic' | 'destiny'>('classic');
  const getWheelLabel = (label: string) => (language === 'en' ? label : (WHEEL_LABELS[language]?.[label] || label));
  const { socket, pendingMatchEvent, clearPendingMatchEvent, setWaitingForOpponent, setWaitingOpponentName } = useSocket();
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<any | null>(null);

  // Multiplayer states
  const [isMultiplayer, setIsMultiplayer] = useState(false);
  const [gameId, setGameId] = useState<string | null>(null);
  const [isMyTurn, setIsMyTurn] = useState(false);
  const [currentTurnName, setCurrentTurnName] = useState<string>('');
  const [multiSpinBanner, setMultiSpinBanner] = useState<{ playerName: string; label: string; score: number } | null>(null);
  const playersRef = useRef<{ name: string; socketId: string }[]>([]);
  const multiSpinCountRef = useRef<number>(0);

  const spinTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const resultTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSectionIndexRef = useRef<number | null>(null);

  React.useEffect(() => {
    if (!socket) return;

    const handleStarted = (data: any) => {
      setWaitingForOpponent(false);
      setWaitingOpponentName(null);
      playersRef.current = data.players.map((p: any) => ({ name: p.name, socketId: p.socketId }));
      multiSpinCountRef.current = 0;
      setIsMultiplayer(true);
      setGameId(data.gameId);
      setIsMyTurn(data.turnSocketId === socket.id);
      const turnPlayer = data.players.find((p: any) => p.socketId === data.turnSocketId);
      setCurrentTurnName(turnPlayer?.name || '');
      setMultiSpinBanner(null);
      setResult(null);
      clearPendingMatchEvent();
    };

    if (pendingMatchEvent?.event === 'wheel_of_fortune_started') {
      handleStarted(pendingMatchEvent.data);
    }

    const handleSpinResult = (data: { socketId: string; spinnerName?: string; rotation: number; resultValue: number; nextTurnSocketId?: string | null; isSecondSpin?: boolean }) => {
      setRotation(data.rotation);
      setIsSpinning(true);
      playWheelSpin();
      multiSpinCountRef.current += 1;
      const spinNumber = multiSpinCountRef.current;

      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      spinTimeoutRef.current = setTimeout(() => {
        setIsSpinning(false);
        stopWheelSpin();

        const sectionAngle = 360 / SECTIONS.length;
        const normalizedRotation = data.rotation % 360;
        const sectionIndex = Math.floor((((90 - normalizedRotation) % 360) + 360) % 360 / sectionAngle);
        const segment = SECTIONS[sectionIndex % SECTIONS.length];

        const spinnerPlayer = playersRef.current.find(p => p.socketId === data.socketId);
        const otherPlayer = playersRef.current.find(p => p.socketId !== data.socketId);

        setMultiSpinBanner({
          playerName: data.spinnerName || spinnerPlayer?.name || '',
          label: segment.label,
          score: segment.score,
        });

        const isSecond = data.isSecondSpin !== undefined ? data.isSecondSpin : spinNumber >= 2;
        if (!isSecond) {
          const nextId = data.nextTurnSocketId !== undefined ? data.nextTurnSocketId : otherPlayer?.socketId;
          setIsMyTurn(Boolean(nextId && nextId === socket.id));
          if (otherPlayer) setCurrentTurnName(otherPlayer.name);
        } else {
          setIsMyTurn(false);
        }
      }, 3000);
    };

    const handleDraw = (data: { message: string; nextTurnSocketId?: string }) => {
      showToast(data.message, 'info');
      multiSpinCountRef.current = 0;
      setMultiSpinBanner(null);
      setResult(null);
      const firstPlayer = playersRef.current[0];
      const nextId = data.nextTurnSocketId || firstPlayer?.socketId;
      setIsMyTurn(Boolean(nextId && nextId === socket.id));
      if (firstPlayer) setCurrentTurnName(firstPlayer.name);
    };

    const handleFinalResult = (data: { winnerName: string; winnerSocketId: string }) => {
      if (resultTimeoutRef.current) clearTimeout(resultTimeoutRef.current);
      resultTimeoutRef.current = setTimeout(() => {
        multiSpinCountRef.current = 0;
        setIsMyTurn(false);
        setResult({ label: `WINNER: ${data.winnerName}`, value: 'win', isMatchEnd: true });

        if (data.winnerSocketId === socket.id) {
          playWin();
          triggerConfetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
          });
        } else {
          playLose();
        }
      }, 3500);
    };

    socket.on('wheel_of_fortune_started', handleStarted);
    socket.on('wheel_of_fortune_spin_result', handleSpinResult);
    socket.on('wheel_of_fortune_draw', handleDraw);
    socket.on('wheel_of_fortune_result', handleFinalResult);

    return () => {
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      if (resultTimeoutRef.current) clearTimeout(resultTimeoutRef.current);
      socket.off('wheel_of_fortune_started', handleStarted);
      socket.off('wheel_of_fortune_spin_result', handleSpinResult);
      socket.off('wheel_of_fortune_draw', handleDraw);
      socket.off('wheel_of_fortune_result', handleFinalResult);
    };
  }, [socket]);

  const spinWheel = () => {
    if (isSpinning) return;

    stopAllGameSounds();

    if (isMultiplayer) {
      if (!isMyTurn) return;

      const extraSpins = 5 + Math.floor(Math.random() * 5);
      const candidates = SECTIONS.map((_, i) => i).filter(i => SECTIONS.length <= 1 || i !== lastSectionIndexRef.current);
      const sectionIndex = candidates[Math.floor(Math.random() * candidates.length)];
      lastSectionIndexRef.current = sectionIndex;
      const resultValue = SECTIONS[sectionIndex].score;
      const sectionAngle = 360 / SECTIONS.length;
      const targetAngle = 90 - sectionIndex * sectionAngle;
      const finalRotation = rotation + extraSpins * 360 + (targetAngle - (rotation % 360));

      socket?.emit('wheel_of_fortune_spin', { gameId, rotation: finalRotation, resultValue });
      return;
    }

    if (!onUseCredit()) {
      onShowAd();
      return;
    }

    playClick();

    setIsSpinning(true);
    playWheelSpin();
    setResult(null);

    const candidates = SECTIONS.map((_, i) => i).filter(i => SECTIONS.length <= 1 || i !== lastSectionIndexRef.current);
    const sectionIndex = candidates[Math.floor(Math.random() * candidates.length)];
    lastSectionIndexRef.current = sectionIndex;
    const sectionAngle = 360 / SECTIONS.length;

    setRotation(prev => {
      const extraSpins = 5 + Math.floor(Math.random() * 5);
      const targetAngle = 90 - sectionIndex * sectionAngle;
      return prev + extraSpins * 360 + (targetAngle - (prev % 360));
    });

    spinTimeoutRef.current = setTimeout(() => {
      setIsSpinning(false);
      stopWheelSpin();
      const finalResult = SECTIONS[sectionIndex];
      setResult(finalResult);

      recordGameResult(finalResult.value === 'win', 'wheel');

      if (finalResult.value === 'win') {
        if (finalResult.isJackpot) {
          playJackpot();
        } else {
          playWin();
        }
        setTimeout(() => {
          triggerConfetti({
            particleCount: finalResult.isJackpot ? 220 : 140,
            spread: 75,
            origin: { y: 0.55 },
            colors: ['#fbbf24', '#10b981', '#f472b6', '#ffffff'],
            zIndex: 9999,
          });
        }, 120);
      } else {
        playLose();
      }
    }, 3000);
  };

  const resetGame = () => {
    stopAllGameSounds();
    playClick();
    setResult(null);
    if (isMultiplayer) {
      if (onPlayAgainChallenge) {
        onPlayAgainChallenge();
      } else {
        setIsMyTurn(true);
        setCurrentTurnName(user?.name || '');
      }
    }
  };

  const sliceAngle = 360 / SECTIONS.length;

  return (
    <div id="game-container" className="w-full h-full flex flex-col items-center justify-start pt-1 relative px-4">
      {!isMultiplayer && (
        <div className="w-full max-w-sm flex items-center justify-start gap-3 px-2 z-20 shrink-0">
          {/* Circle 1 (Leftmost): Classic Wheel Mini Icon */}
          <button
            type="button"
            onClick={() => {
              if (activeWheelTab !== 'classic') {
                stopAllGameSounds();
                playClick();
                setActiveWheelTab('classic');
              }
            }}
            aria-label={pickLang(language, { en: 'Classic Wheel', tr: 'Klasik Çark', de: 'Klassisches Rad', fr: 'Roue Classique', es: 'Ruleta Clásica' })}
            className={`relative w-14 h-14 rounded-full p-1 transition-all active:scale-90 flex items-center justify-center ${
              activeWheelTab === 'classic'
                ? 'ring-3 ring-amber-400 bg-amber-50 shadow-lg scale-105'
                : 'ring-2 ring-slate-200 bg-white opacity-70 hover:opacity-100'
            }`}
          >
            <img
              src="/images/icon_wheel.webp"
              alt="Classic Wheel"
              className="w-full h-full rounded-full object-cover"
            />
          </button>

          {/* Circle 2: Mystic 3D Destiny Wheel Mini Icon */}
          <button
            type="button"
            onClick={() => {
              if (activeWheelTab !== 'destiny') {
                stopAllGameSounds();
                playClick();
                setActiveWheelTab('destiny');
              }
            }}
            aria-label={pickLang(language, { en: 'Destiny 3D Wheel', tr: 'Kader 3D Çarkı', de: 'Schicksalsrad 3D', fr: 'Roue du Destin 3D', es: 'Ruleta del Destino 3D' })}
            className={`relative w-14 h-14 rounded-full p-1 transition-all active:scale-90 flex items-center justify-center ${
              activeWheelTab === 'destiny'
                ? 'ring-3 ring-fuchsia-500 bg-purple-950 shadow-lg shadow-fuchsia-200 scale-105'
                : 'ring-2 ring-purple-200 bg-purple-950/90 opacity-80 hover:opacity-100'
            }`}
          >
            {/* Mini Mystic Purple-Gold Wheel Emblem */}
            <div className="w-full h-full rounded-full overflow-hidden border-2 border-amber-300 relative flex items-center justify-center bg-gradient-to-br from-purple-700 via-fuchsia-700 to-indigo-900">
              <svg viewBox="0 0 40 40" className="w-full h-full">
                <path d="M20,20 L20,0 A20,20 0 0,1 39,14 Z" fill="#c84b6b" stroke="#1c1426" strokeWidth="1" />
                <path d="M20,20 L39,14 A20,20 0 0,1 32,36 Z" fill="#d97736" stroke="#1c1426" strokeWidth="1" />
                <path d="M20,20 L32,36 A20,20 0 0,1 8,36 Z" fill="#4c9a68" stroke="#1c1426" strokeWidth="1" />
                <path d="M20,20 L8,36 A20,20 0 0,1 1,14 Z" fill="#4c6ea8" stroke="#1c1426" strokeWidth="1" />
                <path d="M20,20 L1,14 A20,20 0 0,1 20,0 Z" fill="#eab308" stroke="#1c1426" strokeWidth="1" />
                <circle cx="20" cy="20" r="7" fill="#64748b" stroke="#1e293b" strokeWidth="1.5" />
                <polygon
                  points="20,14 21.8,18.2 26,18.6 22.8,21.4 23.8,25.5 20,23.2 16.2,25.5 17.2,21.4 14,18.6 18.2,18.2"
                  fill="#fef08a"
                />
              </svg>
            </div>

            {/* Status dot: green pulse for free trial, or small diamond lock when locked */}
            {!destinyWheelUnlocked && !destinyWheelTrialUsed && (
              <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white shadow animate-pulse" />
            )}
            {!destinyWheelUnlocked && destinyWheelTrialUsed && (
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-fuchsia-600 border-2 border-white text-white flex items-center justify-center shadow">
                <Lock size={10} />
              </span>
            )}
          </button>
        </div>
      )}

      <div id="classic-wheel-stage" className="w-full flex-1 flex flex-col items-center justify-start pt-10">
      {!isMultiplayer && activeWheelTab === 'destiny' ? (
        <DestinyWheelGame onUseCredit={onUseCredit} onShowAd={onShowAd} />
      ) : (
        <>
      {isMultiplayer && (
        <div className="mb-5 flex flex-col items-center">
          <div className="flex items-center gap-2 px-4 py-1.5 bg-slate-100 rounded-full mb-2">
            <Users size={15} className="text-slate-500" />
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              {language === 'tr' ? 'Çok Oyunculu Mod' : language === 'de' ? 'Mehrspielermodus' : language === 'fr' ? 'Mode Multijoueur' : language === 'es' ? 'Modo Multijugador' : 'Multiplayer Mode'}
            </span>
          </div>
          <p className="text-sm font-medium">
            {isSpinning ? (
              <span className="inline-flex items-center gap-2 px-6 py-2 bg-blue-500 text-white rounded-full font-black animate-pulse shadow-lg shadow-blue-500/20">
                <Sparkles size={16} fill="white" />
                {isMyTurn
                  ? (language === 'tr' ? `${user?.name} ÇEVİRİYOR...` : language === 'de' ? `${user?.name} DREHT...` : language === 'fr' ? `${user?.name} TOURNE...` : language === 'es' ? `${user?.name} ESTÁ GIRANDO...` : `${user?.name} IS SPINNING...`)
                  : (language === 'tr' ? `${currentTurnName} ÇEVİRİYOR...` : language === 'de' ? `${currentTurnName} DREHT...` : language === 'fr' ? `${currentTurnName} TOURNE...` : language === 'es' ? `${currentTurnName} ESTÁ GIRANDO...` : `${currentTurnName} IS SPINNING...`)}
              </span>
            ) : isMyTurn ? (
              <span className="inline-flex items-center gap-2 px-6 py-2 bg-emerald-500 text-white rounded-full font-black animate-pulse shadow-lg shadow-emerald-500/20">
                <Sparkles size={16} fill="white" />
                {language === 'tr' ? `${user?.name}, SIRA SENDE!` : language === 'de' ? `${user?.name}, DU BIST DRAN!` : language === 'fr' ? `${user?.name}, À TOI DE JOUER !` : language === 'es' ? `${user?.name}, ¡ES TU TURNO!` : `${user?.name}, YOUR MOVE NOW!`}
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 px-6 py-2 bg-amber-100 text-amber-700 rounded-full font-black border border-amber-200">
                {language === 'tr' ? `Sıra ${currentTurnName} oyuncusunda!` : language === 'de' ? `${currentTurnName} ist dran!` : language === 'fr' ? `C'est au tour de ${currentTurnName} !` : language === 'es' ? `¡Es el turno de ${currentTurnName}!` : `${currentTurnName}, YOU ARE NEXT!`}
              </span>
            )}
          </p>
          {multiSpinBanner && !result && (
            <div className="mt-2 px-4 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-xs font-black text-indigo-700">
              {multiSpinBanner.playerName}: {getWheelLabel(multiSpinBanner.label)} ({multiSpinBanner.score})
            </div>
          )}
        </div>
      )}

      {/* Game-Show Golden Wheel Assembly (+20% size, mobile-safe) */}
      <div className="relative w-[min(355px,88vw)] h-[min(355px,88vw)] mb-8 flex items-center justify-center shrink-0">
        {/* Subtle Radiant Halo when Jackpot / Win */}
        {result?.value === 'win' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: [0.4, 0.8, 0.4], scale: [0.98, 1.08, 0.98] }}
            transition={{ duration: 1.8, repeat: Infinity }}
            className={`absolute -inset-4 rounded-full blur-2xl pointer-events-none ${
              result?.isJackpot ? 'bg-amber-400/50' : 'bg-emerald-400/35'
            }`}
          />
        )}

        {/* Metallic Brushed-Gold Outer Bezel with 18 Marquee Bulbs */}
        <div
          className="absolute inset-0 rounded-full shadow-2xl border-4 border-amber-300/80"
          style={{
            background: 'linear-gradient(145deg, #f59e0b 0%, #b45309 45%, #78350f 100%)',
          }}
        >
          {Array.from({ length: MARQUEE_BULBS }).map((_, i) => {
            const deg = (360 / MARQUEE_BULBS) * i;
            const rad = (deg * Math.PI) / 180;
            const x = 50 + 46.5 * Math.cos(rad);
            const y = 50 + 46.5 * Math.sin(rad);
            const isEven = i % 2 === 0;
            return (
              <motion.div
                key={i}
                animate={
                  isSpinning
                    ? { opacity: isEven ? [1, 0.25, 1] : [0.25, 1, 0.25], scale: [1, 1.25, 1] }
                    : { opacity: isEven ? [0.7, 1, 0.7] : [1, 0.7, 1] }
                }
                transition={{
                  duration: isSpinning ? 0.28 : 1.6,
                  repeat: Infinity,
                  delay: (i % 3) * 0.08,
                }}
                style={{ left: `${x}%`, top: `${y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-amber-100 shadow-[0_0_8px_2px_rgba(254,240,138,0.95)]"
              />
            );
          })}
        </div>

        {/* Spring-Loaded Pointer Needle on the Right (flickers while wheel spins!) */}
        <motion.div
          animate={
            isSpinning
              ? { rotate: [0, -22, 5, -18, 3, -14, 0] }
              : { rotate: 0 }
          }
          transition={
            isSpinning
              ? { duration: 0.34, repeat: Infinity, ease: 'easeInOut' }
              : { type: 'spring', stiffness: 400, damping: 18 }
          }
          style={{ transformOrigin: '85% 50%' }}
          className="absolute top-1/2 -right-4 -translate-y-1/2 z-30 w-14 h-[52px] flex items-center justify-center drop-shadow-[0_6px_8px_rgba(0,0,0,0.4)]"
        >
          <svg viewBox="0 0 48 44" className="w-full h-full">
            <polygon points="2,22 42,4 42,40" fill="#fef08a" stroke="#b45309" strokeWidth="3" strokeLinejoin="round" />
            <polygon points="9,22 39,9 39,35" fill="#dc2626" />
            <circle cx="38" cy="22" r="5" fill="#fbbf24" stroke="#78350f" strokeWidth="2" />
          </svg>
        </motion.div>

        {/* Main Spinning SVG Wheel */}
        <motion.div
          animate={{ rotate: rotation }}
          transition={{ duration: 3, ease: [0.15, 0, 0.15, 1] }}
          className="relative w-[86.5%] h-[86.5%] rounded-full shadow-inner overflow-hidden z-10 border-4 border-amber-200/80"
        >
          <svg viewBox="0 0 200 200" className="w-full h-full">
            {SECTIONS.map((section, i) => {
              const startDeg = i * sliceAngle - 90 - sliceAngle / 2;
              const endDeg = startDeg + sliceAngle;
              const startRad = (startDeg * Math.PI) / 180;
              const endRad = (endDeg * Math.PI) / 180;
              const x1 = 100 + 100 * Math.cos(startRad);
              const y1 = 100 + 100 * Math.sin(startRad);
              const x2 = 100 + 100 * Math.cos(endRad);
              const y2 = 100 + 100 * Math.sin(endRad);
              const midDeg = i * sliceAngle - 90;
              // Peg coordinate at outer boundary of slice
              const pegX = 100 + 93 * Math.cos(startRad);
              const pegY = 100 + 93 * Math.sin(startRad);

              return (
                <g key={i}>
                  <path
                    d={`M 100 100 L ${x1} ${y1} A 100 100 0 0 1 ${x2} ${y2} Z`}
                    fill={section.color}
                    stroke="#fffbeb"
                    strokeWidth="1.4"
                  />
                  {/* Label oriented radially */}
                  <text
                    x="152"
                    y="100"
                    fill={section.isJackpot ? '#78350f' : '#ffffff'}
                    fontSize={section.isJackpot ? '11.5' : '9.5'}
                    fontWeight="900"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${midDeg}, 100, 100)`}
                    style={{ textShadow: section.isJackpot ? 'none' : '0 1px 2px rgba(0,0,0,0.45)' }}
                  >
                    {getWheelLabel(section.label)}
                  </text>
                  {/* Metallic Golden Rim Peg */}
                  <circle cx={pegX} cy={pegY} r="3.4" fill="#fef08a" stroke="#92400e" strokeWidth="1.2" />
                </g>
              );
            })}
          </svg>

          {/* Subtle Glossy Overhead Glass Sheen */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/20 via-transparent to-black/15 pointer-events-none" />

          {/* Golden Center Hub Cap */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full border-4 border-amber-200 z-20 flex items-center justify-center shadow-xl"
            style={{ background: 'radial-gradient(circle at 35% 35%, #fde047, #d97706)' }}
          >
            <div className="w-5 h-5 rounded-full bg-white/90 shadow-inner" />
          </div>
        </motion.div>
      </div>

      <AnimatePresence mode="wait">
        {result ? (
          <motion.div
            key="result"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center w-full max-w-sm"
            style={{ transform: 'translateZ(0)' }}
          >
            <h3
              className={`text-4xl font-black uppercase tracking-tighter mb-1 ${
                result.isJackpot
                  ? 'text-amber-500'
                  : result.value === 'win'
                  ? 'text-emerald-600'
                  : 'text-slate-400'
              }`}
            >
              {getWheelLabel(result.label)}
            </h3>
            <p className="text-slate-500 font-medium mb-6">
              {result.isJackpot
                ? (language === 'tr' ? 'BÜYÜK ÖDÜL! Altın gibi bir şans!' : language === 'de' ? 'JACKPOT! Pures Goldglück!' : language === 'fr' ? 'JACKPOT ! Une chance en or !' : language === 'es' ? '¡PREMIO MAYOR! ¡Suerte pura de oro!' : 'JACKPOT! Pure golden luck!')
                : result.value === 'win'
                ? (language === 'tr' ? 'İnanılmaz şans!' : language === 'de' ? 'Unglaubliches Glück!' : language === 'fr' ? 'Une chance incroyable !' : language === 'es' ? '¡Suerte increíble!' : 'Incredible luck!')
                : (language === 'tr' ? 'Bir dahaki sefere bol şans!' : language === 'de' ? 'Mehr Glück beim nächsten Mal!' : language === 'fr' ? 'Plus de chance la prochaine fois !' : language === 'es' ? '¡Mejor suerte la próxima vez!' : 'Better luck next time!')}
            </p>
            <div data-share-hide="true" className="flex flex-col gap-3 max-w-xs mx-auto">
              <button
                onClick={resetGame}
                className="flex items-center justify-center gap-2 bg-slate-100 text-slate-600 px-8 py-3 rounded-full font-bold hover:bg-slate-200 transition-colors w-full"
              >
                <RotateCcw size={18} />
                {language === 'tr' ? 'Tekrar Çevir' : language === 'de' ? 'Nochmal drehen' : language === 'fr' ? 'Tourner à nouveau' : language === 'es' ? 'Girar de nuevo' : 'Spin Again'}
              </button>
              <ShareResult elementId="classic-wheel-stage" backgroundColor="#ffffff" gameName={getGameTitle('wheel-of-fortune')} />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center"
            style={{ transform: 'translateZ(0)' }}
          >
            <button
              disabled={isSpinning || (isMultiplayer && !isMyTurn)}
              onClick={spinWheel}
              className={`px-12 py-4 rounded-full font-black text-xl shadow-xl transition-all active:scale-95 flex items-center justify-center gap-2 ${
                isSpinning || (isMultiplayer && !isMyTurn)
                  ? 'bg-slate-100 text-slate-300'
                  : 'bg-gradient-to-r from-amber-500 to-emerald-500 text-white hover:brightness-105'
              }`}
            >
              {!isSpinning && <Play fill="currentColor" />}
              {isSpinning
                ? (language === 'tr' ? 'DÖNÜYOR...' : language === 'de' ? 'DREHT SICH...' : language === 'fr' ? 'ÇA TOURNE...' : language === 'es' ? 'GIRANDO...' : 'SPINNING...')
                : t('game.spin')}
            </button>
            {!isMultiplayer && <p className="mt-4 text-slate-400 font-bold text-xs uppercase tracking-widest">{t('common.costs1Credit')}</p>}
          </motion.div>
        )}
      </AnimatePresence>
        </>
      )}
      </div>
    </div>
  );
};

export default WheelOfFortuneGame;
