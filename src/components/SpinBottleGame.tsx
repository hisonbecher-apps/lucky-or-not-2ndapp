import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2, Play, RotateCcw, Users, Sparkles, MessageCircleHeart, Flame } from 'lucide-react';
import { triggerConfetti } from '../utils/confetti';
import { useAppContext } from '../context/AppContext';
import { useSocket } from '../context/SocketContext';
import { useDragToScroll } from '../hooks/useDragToScroll';

import ShareResult from './ShareResult';

interface SpinBottleGameProps {
  onUseCredit: () => boolean;
  onShowAd: () => void;
  onPlayAgainChallenge?: () => void;
}

const WHEEL_COLORS = [
  '#FDE68A', '#A7F3D0', '#BFDBFE', '#FBCFE8', '#DDD6FE',
  '#FED7AA', '#99F6E4', '#FECACA', '#C7D2FE', '#D9F99D',
  '#FDE047', '#BAE6FD', '#F5D0FE', '#FCA5A5'
];

const TRUTHS = [
  "What is the funniest secret you've kept from your friends?",
  "Who was your very first crush?",
  "What is the most embarrassing song on your playlist?",
  "If you could trade lives with anyone here for a day, who would it be?",
  "What's the biggest white lie you've told this week?",
  "What's a weird talent you secretly have?",
  "What's the most spontaneous thing you've ever done?",
  "If you won the lottery tomorrow, what's the first silly thing you'd buy?"
];

const DARES = [
  "Do your best celebrity impression for 10 seconds!",
  "Speak in an accent until the next spin!",
  "Show the last photo in your camera roll (no skipping!).",
  "Do 10 celebratory jumping jacks right now!",
  "Give a dramatic 15-second Oscar speech thanking everyone in the room.",
  "Let the group pick a funny pose and hold it for 15 seconds!",
  "Sing the chorus of your favorite song out loud!",
  "Compliment every player in the circle with total sincerity!"
];

const SpinBottleGame: React.FC<SpinBottleGameProps> = ({ onUseCredit, onShowAd, onPlayAgainChallenge }) => {
  const { playClick, playBottleSpin, stopBottleSpin, playBottleResult, user, stopAllGameSounds, showToast } = useAppContext();
  const { socket, pendingMatchEvent, clearPendingMatchEvent } = useSocket();
  const scrollRef = useDragToScroll();
  const [players, setPlayers] = useState<string[]>(['', '']);
  const [isGameStarted, setIsGameStarted] = useState(false);

  useEffect(() => {
    if (user?.name && !isGameStarted && players[0] === '') {
      setPlayers(prev => {
        const next = [...prev];
        next[0] = user.name;
        return next;
      });
    }
  }, [user, isGameStarted]);

  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [winnerSlice, setWinnerSlice] = useState<number | null>(null);
  const [promptCard, setPromptCard] = useState<{ type: 'truth' | 'dare'; text: string } | null>(null);

  // Multiplayer states
  const [isMultiplayer, setIsMultiplayer] = useState(false);
  const [gameId, setGameId] = useState<string | null>(null);
  const [isMyTurn, setIsMyTurn] = useState(false);
  const [currentTurnName, setCurrentTurnName] = useState<string>('');
  const [winnerName, setWinnerName] = useState<string | null>(null);

  const spinTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const confettiIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      if (confettiIntervalRef.current) clearInterval(confettiIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleStarted = (data: any) => {
      setPlayers(data.players.map((p: any) => p.name));
      setIsGameStarted(true);
      setIsMultiplayer(true);
      setGameId(data.gameId);
      setIsMyTurn(data.turnSocketId === socket.id);
      const turnPlayer = data.players.find((p: any) => p.socketId === data.turnSocketId);
      setCurrentTurnName(turnPlayer?.name || '');
      setWinnerName(null);
      setWinner(null);
      setWinnerSlice(null);
      setPromptCard(null);
      clearPendingMatchEvent();
    };

    if (pendingMatchEvent?.event === 'spin_bottle_started') {
      handleStarted(pendingMatchEvent.data);
    }

    socket.on('spin_bottle_started', handleStarted);

    socket.on('spin_bottle_result', (data) => {
      setRotation(data.rotation);
      setIsSpinning(true);
      setPromptCard(null);
      setWinnerSlice(null);
      playBottleSpin();

      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      spinTimeoutRef.current = setTimeout(() => {
        setIsSpinning(false);
        stopBottleSpin();
        setWinner(data.winnerName);
        setWinnerName(data.winnerName);
        setIsMyTurn(data.winnerSocketId === socket.id);
        setCurrentTurnName(data.winnerName);
        playBottleResult();
        triggerEffects();
      }, 2800);
    });

    return () => {
      socket.off('spin_bottle_started');
      socket.off('spin_bottle_result');
    };
  }, [socket, playBottleSpin, stopBottleSpin]);

  const triggerEffects = () => {
    triggerConfetti({
      particleCount: 90,
      spread: 70,
      origin: { y: 0.6 },
      startVelocity: 25,
      gravity: 0.7,
      ticks: 260,
      colors: ['#10b981', '#34d399', '#6ee7b7', '#fbbf24', '#f59e0b'],
    });

    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = {
      startVelocity: 15,
      spread: 360,
      ticks: 180,
      gravity: 0.5,
      decay: 0.96,
      zIndex: 0,
    };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    if (confettiIntervalRef.current) clearInterval(confettiIntervalRef.current);
    confettiIntervalRef.current = setInterval(function () {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) {
        if (confettiIntervalRef.current) {
          clearInterval(confettiIntervalRef.current);
          confettiIntervalRef.current = null;
        }
        return;
      }
      const particleCount = 26 * (timeLeft / duration);
      triggerConfetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
      triggerConfetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 650);
  };

  const addPlayer = () => {
    if (players.length < 14) {
      setPlayers([...players, '']);
    }
  };

  const updatePlayer = (index: number, name: string) => {
    const newPlayers = [...players];
    newPlayers[index] = name;
    setPlayers(newPlayers);
  };

  const removePlayer = (index: number) => {
    if (players.length > 2) {
      const newPlayers = players.filter((_, i) => i !== index);
      setPlayers(newPlayers);
    }
  };

  const startGame = () => {
    const validPlayers = players.filter(p => p.trim() !== '');
    if (validPlayers.length < 2 || validPlayers.length > 14) {
      showToast('Please enter between 2 and 14 players.', 'error');
      return;
    }
    setPlayers(validPlayers);
    setIsGameStarted(true);
    setIsMultiplayer(false);
  };

  const spinBottle = () => {
    if (isSpinning) return;

    if (isMultiplayer) {
      if (!isMyTurn) return;

      const sliceAngle = 360 / players.length;
      const margin = sliceAngle * 0.15;
      const targetSlice = Math.floor(Math.random() * players.length);
      const safeAngle = margin + Math.random() * (sliceAngle - 2 * margin);
      const finalTargetAngle = targetSlice * sliceAngle + safeAngle;

      const currentVisualAngle = rotation % 360;
      let angleDiff = finalTargetAngle - currentVisualAngle;
      if (angleDiff <= 0) angleDiff += 360;

      const extraSpins = 6 + Math.floor(Math.random() * 4);
      const newRotation = rotation + extraSpins * 360 + angleDiff;
      const winnerIndex = targetSlice;

      socket?.emit('spin_bottle_spin', { gameId, rotation: newRotation, winnerIndex });
      return;
    }

    if (!onUseCredit()) {
      onShowAd();
      return;
    }

    setIsSpinning(true);
    setWinner(null);
    setWinnerSlice(null);
    setPromptCard(null);
    playBottleSpin();

    const sliceAngle = 360 / players.length;
    const margin = sliceAngle * 0.15;
    const targetSlice = Math.floor(Math.random() * players.length);
    const safeAngle = margin + Math.random() * (sliceAngle - 2 * margin);
    const finalTargetAngle = targetSlice * sliceAngle + safeAngle;

    const currentVisualAngle = rotation % 360;
    let angleDiff = finalTargetAngle - currentVisualAngle;
    if (angleDiff <= 0) angleDiff += 360;

    const extraSpins = 6 + Math.floor(Math.random() * 4);
    const newRotation = rotation + extraSpins * 360 + angleDiff;
    setRotation(newRotation);

    if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
    spinTimeoutRef.current = setTimeout(() => {
      setIsSpinning(false);
      stopBottleSpin();
      const winName = players[targetSlice];
      setWinner(winName);
      setWinnerSlice(targetSlice);
      playBottleResult();
      triggerEffects();
    }, 2800);
  };

  const drawPrompt = (type: 'truth' | 'dare') => {
    playClick();
    const list = type === 'truth' ? TRUTHS : DARES;
    const text = list[Math.floor(Math.random() * list.length)];
    setPromptCard({ type, text });
  };

  const resetGame = () => {
    if (confettiIntervalRef.current) {
      clearInterval(confettiIntervalRef.current);
      confettiIntervalRef.current = null;
    }
    stopAllGameSounds();
    playClick();
    setIsGameStarted(false);
    setIsMultiplayer(false);
    setWinner(null);
    setWinnerSlice(null);
    setWinnerName(null);
    setPromptCard(null);
    setRotation(0);
    setGameId(null);
  };

  if (!isGameStarted) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center">
        <motion.img
          src="/images/spin_bottle.webp"
          alt="Bottle"
          animate={{ rotate: [-8, 8, -8] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="w-12 h-24 object-contain mb-3 drop-shadow-lg"
        />
        <h2 className="text-xl font-black text-slate-800 mb-5 uppercase tracking-wider">
          Enter Players
        </h2>

        <div
          ref={scrollRef}
          className="w-full space-y-3 max-h-[36vh] overflow-y-auto pr-2 select-none"
        >
          {players.map((player, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={player}
                placeholder={`Player ${index + 1}`}
                onChange={(e) => updatePlayer(index, e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-400 transition-colors font-medium"
              />
              {players.length > 2 && (
                <button
                  onClick={() => removePlayer(index)}
                  className="p-3 text-red-400 hover:bg-red-50 rounded-xl transition-colors"
                >
                  <Trash2 size={20} />
                </button>
              )}
            </motion.div>
          ))}
        </div>

        {players.length < 14 && (
          <button
            onClick={addPlayer}
            className="mt-4 flex items-center gap-2 text-emerald-600 font-bold text-sm hover:bg-emerald-50 px-4 py-2 rounded-full transition-colors"
          >
            <Plus size={18} />
            Add Player
          </button>
        )}

        <button
          onClick={startGame}
          className="mt-6 w-full py-4 bg-emerald-500 text-white rounded-2xl font-black shadow-lg shadow-emerald-100 hover:bg-emerald-600 transition-all active:scale-95"
        >
          SAVE PLAYERS
        </button>
      </div>
    );
  }

  const displayPlayers = isMultiplayer ? players.slice(0, 2) : players;
  const count = displayPlayers.length;

  return (
    <div id="game-container" className="w-full h-full flex flex-col items-center justify-center">
      {isMultiplayer && (
        <div className="mb-4 flex flex-col items-center">
          <div className="flex items-center gap-2 px-4 py-1.5 bg-slate-100 rounded-full mb-2">
            <Users size={15} className="text-slate-500" />
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Multiplayer Mode</span>
          </div>
          <p className="text-sm font-medium">
            {isMyTurn ? (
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

      {/* Rich Tabletop Wheel + 3D Glass Bottle */}
      <div className="relative w-72 h-72 mb-6 shrink-0">
        {/* Outer Warm Wooden/Gold Table Ring */}
        <div className="absolute -inset-2.5 rounded-full bg-gradient-to-br from-amber-600 via-amber-800 to-amber-950 shadow-2xl border-2 border-amber-300/60" />

        <svg viewBox="0 0 100 100" className="relative w-full h-full rounded-full shadow-inner overflow-hidden z-0">
          {displayPlayers.map((player, index) => {
            const sAngle = 360 / count;
            const startAngle = index * sAngle;
            const endAngle = (index + 1) * sAngle;
            const x1 = 50 + 50 * Math.cos((Math.PI * (startAngle - 90)) / 180);
            const y1 = 50 + 50 * Math.sin((Math.PI * (startAngle - 90)) / 180);
            const x2 = 50 + 50 * Math.cos((Math.PI * (endAngle - 90)) / 180);
            const y2 = 50 + 50 * Math.sin((Math.PI * (endAngle - 90)) / 180);
            const largeArcFlag = sAngle > 180 ? 1 : 0;
            const pathData = `M 50 50 L ${x1} ${y1} A 50 50 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
            const textAngle = startAngle + sAngle / 2;
            const tx = 50 + 34 * Math.cos((Math.PI * (textAngle - 90)) / 180);
            const ty = 50 + 34 * Math.sin((Math.PI * (textAngle - 90)) / 180);
            const isWinSlice = winnerSlice === index;

            return (
              <g key={index}>
                <path
                  d={pathData}
                  fill={WHEEL_COLORS[index % WHEEL_COLORS.length]}
                  stroke="#ffffff"
                  strokeWidth="0.9"
                  opacity={winnerSlice !== null && !isWinSlice ? 0.65 : 1}
                />
                {isWinSlice && (
                  <path
                    d={pathData}
                    fill="rgba(251, 191, 36, 0.28)"
                    stroke="#f59e0b"
                    strokeWidth="1.4"
                  />
                )}
                <text
                  x={tx}
                  y={ty}
                  fill="#1e293b"
                  fontSize={count > 8 ? '3.3' : '4.2'}
                  fontWeight="800"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${textAngle}, ${tx}, ${ty})`}
                >
                  {player.length > 10 ? player.slice(0, 9) + '…' : player}
                </text>
              </g>
            );
          })}
          {/* Soft center coaster medallion */}
          <circle cx="50" cy="50" r="14" fill="#ffffff" fillOpacity="0.88" stroke="#d97706" strokeWidth="1" />
        </svg>

        {/* Glossy 3D Emerald Glass Bottle */}
        <motion.div
          animate={{ rotate: rotation }}
          transition={{ duration: isSpinning ? 2.8 : 0, ease: [0.12, 0.88, 0.2, 1] }}
          onClick={spinBottle}
          className={`absolute inset-0 flex items-center justify-center z-10 ${
            isMyTurn || !isMultiplayer ? 'cursor-pointer' : 'cursor-not-allowed opacity-80'
          }`}
        >
          <img
            src="/images/spin_bottle.webp"
            alt="Spin Bottle"
            draggable={false}
            className="w-[74px] h-[176px] object-contain select-none drop-shadow-[0_12px_16px_rgba(6,78,59,0.45)]"
          />
        </motion.div>
      </div>

      <AnimatePresence>
        {winner && (
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-center mb-4 w-full max-w-xs"
            style={{ transform: 'translateZ(0)' }}
          >
            <div className="text-3xl font-black text-slate-900 break-words px-4">{winner}</div>
            <div className="text-sm font-black text-emerald-500 uppercase tracking-widest mt-0.5">
              Truth or Dare?
            </div>

            {/* Interactive Truth / Dare Card Drawer */}
            <div className="flex gap-2 justify-center mt-3">
              <button
                onClick={() => drawPrompt('truth')}
                className="flex-1 py-2 px-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-sky-100 active:scale-95 transition-all"
              >
                <MessageCircleHeart size={14} />
                Truth
              </button>
              <button
                onClick={() => drawPrompt('dare')}
                className="flex-1 py-2 px-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-rose-100 active:scale-95 transition-all"
              >
                <Flame size={14} />
                Dare
              </button>
            </div>

            <AnimatePresence mode="wait">
              {promptCard && (
                <motion.div
                  key={promptCard.text}
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  className={`mt-3 p-3 rounded-2xl text-xs font-bold border shadow-sm ${
                    promptCard.type === 'truth'
                      ? 'bg-sky-50/90 border-sky-200 text-sky-900'
                      : 'bg-rose-50/90 border-rose-200 text-rose-900'
                  }`}
                >
                  {promptCard.text}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-3 max-w-[180px] mx-auto">
              <ShareResult gameName="Spin the Bottle" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full space-y-2">
        <button
          disabled={isSpinning || (isMultiplayer && !isMyTurn)}
          onClick={spinBottle}
          className={`w-full py-4 rounded-3xl font-black text-xl flex items-center justify-center gap-3 shadow-xl transition-all active:scale-95 ${
            isSpinning || (isMultiplayer && !isMyTurn)
              ? 'bg-slate-100 text-slate-300 shadow-none'
              : 'bg-emerald-500 text-white shadow-emerald-100 hover:bg-emerald-600'
          }`}
        >
          <Play fill="currentColor" />
          {isSpinning
            ? 'SPINNING...'
            : isMultiplayer
            ? isMyTurn
              ? 'YOUR TURN TO SPIN'
              : `${currentTurnName?.toUpperCase()} SPIN`
            : winnerName
            ? `${winnerName.toUpperCase()} SPIN`
            : 'SPIN BOTTLE'}
        </button>

        <button
          onClick={() => {
            resetGame();
            if (isMultiplayer && onPlayAgainChallenge) {
              onPlayAgainChallenge();
            }
          }}
          className="w-full py-2.5 text-slate-400 font-bold text-sm flex items-center justify-center gap-2 hover:text-slate-600 transition-colors"
        >
          <RotateCcw size={16} />
          {isMultiplayer ? 'Back to Menu' : 'Change Players'}
        </button>
      </div>
    </div>
  );
};

export default SpinBottleGame;
