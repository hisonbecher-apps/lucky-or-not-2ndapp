import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Play, Users, Sparkles } from 'lucide-react';
import { triggerConfetti } from '../utils/confetti';
import { useAppContext } from '../context/AppContext';
import { useSocket } from '../context/SocketContext';
import ShareResult from './ShareResult';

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

const WheelOfFortuneGame: React.FC<WheelOfFortuneGameProps> = ({ onUseCredit, onShowAd, onPlayAgainChallenge }) => {
  const {
    playWin, playLose, playJackpot, playClick, playWheelSpin, stopWheelSpin, user,
    recordGameResult, stopAllGameSounds, showToast
  } = useAppContext();
  const { socket, pendingMatchEvent, clearPendingMatchEvent } = useSocket();
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<any | null>(null);

  // Multiplayer states
  const [isMultiplayer, setIsMultiplayer] = useState(false);
  const [gameId, setGameId] = useState<string | null>(null);
  const [isMyTurn, setIsMyTurn] = useState(false);
  const [currentTurnName, setCurrentTurnName] = useState<string>('');
  const playersRef = useRef<{ name: string; socketId: string }[]>([]);

  const spinTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const resultTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  React.useEffect(() => {
    if (!socket) return;

    const handleStarted = (data: any) => {
      playersRef.current = data.players.map((p: any) => ({ name: p.name, socketId: p.socketId }));
      setIsMultiplayer(true);
      setGameId(data.gameId);
      setIsMyTurn(data.turnSocketId === socket.id);
      const turnPlayer = data.players.find((p: any) => p.socketId === data.turnSocketId);
      setCurrentTurnName(turnPlayer?.name || '');
      setResult(null);
      clearPendingMatchEvent();
    };

    if (pendingMatchEvent?.event === 'wheel_of_fortune_started') {
      handleStarted(pendingMatchEvent.data);
    }

    socket.on('wheel_of_fortune_started', handleStarted);

    socket.on('wheel_of_fortune_spin_result', (data: { socketId: string; rotation: number; resultValue: number }) => {
      setRotation(data.rotation);
      setIsSpinning(true);
      playWheelSpin();

      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      spinTimeoutRef.current = setTimeout(() => {
        setIsSpinning(false);
        stopWheelSpin();

        const sectionAngle = 360 / SECTIONS.length;
        const normalizedRotation = data.rotation % 360;
        const sectionIndex = Math.floor((((90 - normalizedRotation) % 360) + 360) % 360 / sectionAngle);
        const segment = SECTIONS[sectionIndex % SECTIONS.length];

        setResult({ ...segment, label: segment.label });

        if (data.socketId === socket.id) {
          setIsMyTurn(false);
          const opponent = playersRef.current.find(p => p.socketId !== socket.id);
          if (opponent) setCurrentTurnName(opponent.name);
        }
      }, 3000);
    });

    socket.on('wheel_of_fortune_draw', (data: { message: string }) => {
      showToast(data.message, 'info');
      setResult(null);
    });

    socket.on('wheel_of_fortune_result', (data: { winnerName: string; winnerSocketId: string }) => {
      if (resultTimeoutRef.current) clearTimeout(resultTimeoutRef.current);
      resultTimeoutRef.current = setTimeout(() => {
        setResult({ label: `WINNER: ${data.winnerName}`, value: 'win' });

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
    });

    return () => {
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      if (resultTimeoutRef.current) clearTimeout(resultTimeoutRef.current);
      socket.off('wheel_of_fortune_started');
      socket.off('wheel_of_fortune_spin_result');
      socket.off('wheel_of_fortune_draw');
      socket.off('wheel_of_fortune_result');
    };
  }, [socket]);

  const spinWheel = () => {
    if (isSpinning) return;

    stopAllGameSounds();

    if (isMultiplayer) {
      if (!isMyTurn) return;

      const extraSpins = 5 + Math.floor(Math.random() * 5);
      const sectionIndex = Math.floor(Math.random() * SECTIONS.length);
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

    const sectionIndex = Math.floor(Math.random() * SECTIONS.length);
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
    <div id="game-container" className="w-full h-full flex flex-col items-center justify-center relative px-4">
      {isMultiplayer && (
        <div className="mb-5 flex flex-col items-center">
          <div className="flex items-center gap-2 px-4 py-1.5 bg-slate-100 rounded-full mb-2">
            <Users size={15} className="text-slate-500" />
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Multiplayer Mode</span>
          </div>
          <p className="text-sm font-medium">
            {isSpinning ? (
              <span className="inline-flex items-center gap-2 px-6 py-2 bg-blue-500 text-white rounded-full font-black animate-pulse shadow-lg shadow-blue-500/20">
                <Sparkles size={16} fill="white" />
                {isMyTurn ? `${user?.name} IS SPINNING...` : `${currentTurnName} IS SPINNING...`}
              </span>
            ) : isMyTurn ? (
              <span className="inline-flex items-center gap-2 px-6 py-2 bg-emerald-500 text-white rounded-full font-black animate-pulse shadow-lg shadow-emerald-500/20">
                <Sparkles size={16} fill="white" />
                {user?.name}, YOUR MOVE NOW!
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 px-6 py-2 bg-amber-100 text-amber-700 rounded-full font-black border border-amber-200">
                {currentTurnName}, YOU ARE NEXT!
              </span>
            )}
          </p>
        </div>
      )}

      {/* Game-Show Golden Wheel Assembly */}
      <div className="relative w-[296px] h-[296px] mb-10 flex items-center justify-center">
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
                className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-amber-100 shadow-[0_0_8px_2px_rgba(254,240,138,0.95)]"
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
          className="absolute top-1/2 -right-4 -translate-y-1/2 z-30 w-12 h-11 flex items-center justify-center drop-shadow-[0_6px_8px_rgba(0,0,0,0.4)]"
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
          className="relative w-[256px] h-[256px] rounded-full shadow-inner overflow-hidden z-10 border-4 border-amber-200/80"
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
                    {section.label}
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
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full border-4 border-amber-200 z-20 flex items-center justify-center shadow-xl"
            style={{ background: 'radial-gradient(circle at 35% 35%, #fde047, #d97706)' }}
          >
            <div className="w-4 h-4 rounded-full bg-white/90 shadow-inner" />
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
              {result.label}
            </h3>
            <p className="text-slate-500 font-medium mb-6">
              {result.isJackpot ? 'JACKPOT! Pure golden luck!' : result.value === 'win' ? 'Incredible luck!' : 'Better luck next time!'}
            </p>
            <div className="flex flex-col gap-3 max-w-xs mx-auto">
              <button
                onClick={resetGame}
                className="flex items-center justify-center gap-2 bg-slate-100 text-slate-600 px-8 py-3 rounded-full font-bold hover:bg-slate-200 transition-colors w-full"
              >
                <RotateCcw size={18} />
                Spin Again
              </button>
              <ShareResult gameName="Wheel of Fortune" />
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
              {isSpinning ? 'SPINNING...' : 'SPIN'}
            </button>
            {!isMultiplayer && <p className="mt-4 text-slate-400 font-bold text-xs uppercase tracking-widest">Costs 1 Credit</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default WheelOfFortuneGame;
