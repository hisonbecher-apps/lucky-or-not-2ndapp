import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, RotateCcw, User, Users, Check, Bot, Swords } from 'lucide-react';
import { triggerConfetti } from '../utils/confetti';
import { useAppContext } from '../context/AppContext';
import { useSocket } from '../context/SocketContext';
import { hapticsService } from '../services/hapticsService';

import ShareResult from './ShareResult';

interface RockPaperScissorsGameProps {
  onUseCredit: () => boolean;
  onShowAd: () => void;
  onPlayAgainChallenge?: () => void;
}

type Choice = 'rock' | 'paper' | 'scissors';
type GameState = 'setup' | 'choosing' | 'counting' | 'result' | 'gameover' | 'matchmaking' | 'ready';

const CHOICES: { id: Choice; label: string; playerImg: string; cpuImg: string }[] = [
  { id: 'rock', label: 'Rock', playerImg: '/images/rps_player_rock.webp', cpuImg: '/images/rps_cpu_rock.webp' },
  { id: 'paper', label: 'Paper', playerImg: '/images/rps_player_paper.webp', cpuImg: '/images/rps_cpu_paper.webp' },
  { id: 'scissors', label: 'Scissors', playerImg: '/images/rps_player_scissors.webp', cpuImg: '/images/rps_cpu_scissors.webp' },
];

const ALL_HAND_IMAGES = CHOICES.flatMap(c => [c.playerImg, c.cpuImg]);

// Keyframe fractions synchronized to public/sounds/rps_round.wav (3.50s):
//   "ROCK!"     ~0.53s - 0.92s (peak down at 0.65s)
//   "PAPER!"    ~1.42s - 1.88s (peak down at 1.58s)
//   "SCISSORS!" ~2.33s - 3.35s (peak down & reveal at 2.46s)
const SHAKE_DURATION = 2.75;
const SHAKE_TIMES = [0, 0.145, 0.24, 0.47, 0.575, 0.79, 0.895, 1];

const RockPaperScissorsGame: React.FC<RockPaperScissorsGameProps> = ({ onUseCredit, onShowAd, onPlayAgainChallenge }) => {
  const { playClick, playWin, playLose, user, recordGameResult, playRpsRound, stopRpsRound, stopAllGameSounds } = useAppContext();
  const {
    socket,
    findMatch,
    challengeUser,
    makeChoice,
    pendingMatchEvent,
    clearPendingMatchEvent,
  } = useSocket();

  const [gameState, setGameState] = useState<GameState>('setup');
  const [mode, setMode] = useState<'single' | 'multi'>('single');
  const [totalRounds, setTotalRounds] = useState<number>(3);
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [playerScore, setPlayerScore] = useState<number>(0);
  const [opponentScore, setOpponentScore] = useState<number>(0);

  // Selected move before pressing Play, and committed move for the round
  const [selectedChoice, setSelectedChoice] = useState<Choice | null>(null);
  const [playerChoice, setPlayerChoice] = useState<Choice | null>(null);
  const [opponentChoice, setOpponentChoice] = useState<Choice | null>(null);

  // Synchronized 3-shake reveal state
  const [shakeId, setShakeId] = useState<number>(0);
  const [beatLabel, setBeatLabel] = useState<string>('');
  const [isRevealed, setIsRevealed] = useState<boolean>(false);
  const [roundWinner, setRoundWinner] = useState<'player' | 'opponent' | 'draw' | null>(null);

  // Multiplayer state
  const [gameId, setGameId] = useState<string | null>(null);
  const [opponentName, setOpponentName] = useState<string>('CPU');
  const [isRandom, setIsRandom] = useState<boolean>(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const roundStartTimeRef = useRef<number>(0);
  const pendingMultiResultRef = useRef<{
    myChoice: Choice;
    oppChoice: Choice;
    winner: 'player' | 'opponent' | 'draw';
    myScore: number;
    oppScore: number;
  } | null>(null);

  const clearAllTimers = () => {
    timersRef.current.forEach(t => clearTimeout(t));
    timersRef.current = [];
  };

  const scheduleTimer = (fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  // Preload all 6 hand sprites so reveal swap at 2.42s is instantaneous with zero flicker
  useEffect(() => {
    ALL_HAND_IMAGES.forEach(src => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimers();
      stopRpsRound();
    };
  }, []);

  useEffect(() => {
    if (mode === 'single') {
      setOpponentName('CPU');
    }
  }, [mode]);

  const startNewGame = () => {
    clearAllTimers();
    stopAllGameSounds();
    if (!onUseCredit()) {
      onShowAd();
      return;
    }
    playClick();
    if (mode === 'single') {
      setGameState('choosing');
      setCurrentRound(1);
      setPlayerScore(0);
      setOpponentScore(0);
      setSelectedChoice(null);
      setPlayerChoice(null);
      setOpponentChoice(null);
      setIsRevealed(false);
      setBeatLabel('');
      setRoundWinner(null);
    } else {
      setGameState('matchmaking');
      findMatch();
    }
  };

  const selectMove = (choice: Choice) => {
    if (gameState !== 'choosing') return;
    playClick();
    setSelectedChoice(choice);
  };

  const startRoundBattle = () => {
    if (gameState !== 'choosing' || !selectedChoice) return;

    clearAllTimers();
    const chosen = selectedChoice;
    setPlayerChoice(chosen);
    setOpponentChoice(null);
    setIsRevealed(false);
    setRoundWinner(null);
    setBeatLabel('');
    setShakeId(prev => prev + 1);
    setGameState('counting');
    roundStartTimeRef.current = Date.now();
    pendingMultiResultRef.current = null;

    // Start "Rock, Paper, Scissors!" audio synchronously with the 3-shake animation
    playRpsRound();

    // Sync beat labels to rps_round.wav speech timestamps
    scheduleTimer(() => setBeatLabel('ROCK!'), 520);
    scheduleTimer(() => setBeatLabel('PAPER!'), 1410);
    scheduleTimer(() => setBeatLabel('SCISSORS!'), 2320);

    if (mode === 'single') {
      // Pre-compute CPU move, reveal on the 3rd downward slam (~2.44s)
      const opponentOptions: Choice[] = ['rock', 'paper', 'scissors'];
      const cpuMove = opponentOptions[Math.floor(Math.random() * 3)];

      let winner: 'player' | 'opponent' | 'draw' = 'draw';
      if (chosen !== cpuMove) {
        if (
          (chosen === 'rock' && cpuMove === 'scissors') ||
          (chosen === 'paper' && cpuMove === 'rock') ||
          (chosen === 'scissors' && cpuMove === 'paper')
        ) {
          winner = 'player';
        } else {
          winner = 'opponent';
        }
      }

      // Reveal both hands right on the 3rd downward beat!
      scheduleTimer(() => {
        hapticsService.medium();
        setOpponentChoice(cpuMove);
        setIsRevealed(true);
      }, 2440);

      // Show round result & update score right as "Scissors!" finishes (~3.30s)
      scheduleTimer(() => {
        stopRpsRound();
        setBeatLabel('');
        setRoundWinner(winner);
        if (winner === 'player') {
          setPlayerScore(prev => prev + 1);
          recordGameResult(true, 'rps');
        } else if (winner === 'opponent') {
          setOpponentScore(prev => prev + 1);
          recordGameResult(false, 'rps');
        } else {
          recordGameResult(false, 'rps');
        }
        setGameState('result');
      }, 3300);
    } else if (gameId) {
      makeChoice(gameId, chosen);
    }
  };

  // Socket listeners for multiplayer
  useEffect(() => {
    if (!socket) return;

    const handleMatchFound = (data: { gameId: string; opponent: string; isRandom?: boolean }) => {
      clearAllTimers();
      setMode('multi');
      setGameId(data.gameId);
      setOpponentName(data.opponent);
      setIsRandom(data.isRandom || false);
      setGameState('ready');
      setCurrentRound(1);
      setPlayerScore(0);
      setOpponentScore(0);
      setSelectedChoice(null);
      setPlayerChoice(null);
      setOpponentChoice(null);
      setIsRevealed(false);
      setBeatLabel('');
      setRoundWinner(null);
      clearPendingMatchEvent();
    };

    if (pendingMatchEvent?.event === 'match_found') {
      handleMatchFound(pendingMatchEvent.data);
    }

    socket.on('match_found', handleMatchFound);

    socket.on('round_result', (data: { choices: any[]; winner: string | 'draw'; scores: any[] }) => {
      const myChoice = data.choices.find(c => c.socketId === socket.id)?.choice as Choice;
      const oppChoice = data.choices.find(c => c.socketId !== socket.id)?.choice as Choice;
      const myScore = data.scores.find(s => s.socketId === socket.id)?.score ?? 0;
      const oppScore = data.scores.find(s => s.socketId !== socket.id)?.score ?? 0;
      const winner: 'player' | 'opponent' | 'draw' =
        data.winner === 'draw' ? 'draw' : data.winner === socket.id ? 'player' : 'opponent';

      pendingMultiResultRef.current = { myChoice, oppChoice, winner, myScore, oppScore };

      const elapsed = Date.now() - roundStartTimeRef.current;
      const revealWait = Math.max(0, 2440 - elapsed);
      const resultWait = Math.max(revealWait + 600, 3300 - elapsed);

      scheduleTimer(() => {
        setPlayerChoice(myChoice);
        setOpponentChoice(oppChoice);
        setIsRevealed(true);
      }, revealWait);

      scheduleTimer(() => {
        stopRpsRound();
        setBeatLabel('');
        setRoundWinner(winner);
        setPlayerScore(myScore);
        setOpponentScore(oppScore);
        recordGameResult(winner === 'player', 'rps');
        setGameState('result');
      }, resultWait);
    });

    return () => {
      socket.off('match_found');
      socket.off('round_result');
      socket.off('challenge_sent');
      socket.off('user_not_found');
    };
  }, [socket, stopRpsRound, recordGameResult]);

  // Automatically advance to the next round (or game over) after displaying the round result
  useEffect(() => {
    if (gameState !== 'result') return;
    const timer = setTimeout(() => {
      nextRound(false);
    }, 2200);
    return () => clearTimeout(timer);
  }, [gameState, roundWinner, currentRound, totalRounds, playerScore, opponentScore]);

  const nextRound = (fromClick: boolean = true) => {
    clearAllTimers();
    stopAllGameSounds();
    if (fromClick) playClick();

    if (roundWinner === 'draw') {
      setSelectedChoice(null);
      setPlayerChoice(null);
      setOpponentChoice(null);
      setIsRevealed(false);
      setBeatLabel('');
      setRoundWinner(null);
      setGameState('choosing');
      return;
    }

    if (currentRound < totalRounds) {
      setCurrentRound(prev => prev + 1);
      setSelectedChoice(null);
      setPlayerChoice(null);
      setOpponentChoice(null);
      setIsRevealed(false);
      setBeatLabel('');
      setRoundWinner(null);
      setGameState('choosing');
    } else {
      setGameState('gameover');
      if (playerScore > opponentScore) {
        triggerConfetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#6366f1', '#818cf8', '#fb7185', '#fbbf24'],
        });
        playWin();
      } else if (playerScore < opponentScore) {
        playLose();
      }
    }
  };

  const handlePlayAgain = () => {
    clearAllTimers();
    playClick();
    if (mode === 'single') {
      startNewGame();
    } else if (mode === 'multi') {
      if (onPlayAgainChallenge) {
        onPlayAgainChallenge();
      } else if (!isRandom) {
        setGameState('matchmaking');
        challengeUser(opponentName);
      } else {
        resetToSetup();
      }
    }
  };

  const resetToSetup = () => {
    clearAllTimers();
    playClick();
    const wasMulti = mode === 'multi';
    setMode('single');
    setGameId(null);
    setIsRandom(false);
    setOpponentName('CPU');
    setGameState('setup');
    setIsRevealed(false);
    setBeatLabel('');
    stopRpsRound();
    if (wasMulti && onPlayAgainChallenge) {
      onPlayAgainChallenge();
    }
  };

  const getPlayerHandSrc = (): string => {
    const active: Choice = isRevealed && playerChoice ? playerChoice : 'rock';
    return `/images/rps_player_${active}.webp`;
  };

  const getCpuHandSrc = (): string => {
    const active: Choice = isRevealed && opponentChoice ? opponentChoice : 'rock';
    return `/images/rps_cpu_${active}.webp`;
  };

  if (gameState === 'setup') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center px-6">
        <div className="flex items-center gap-3 mb-8">
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="w-[74px] h-[74px] bg-white rounded-2xl shadow-lg border border-indigo-50 flex items-center justify-center p-2 rotate-[-8deg]"
          >
            <img src="/images/rps_player_rock.webp" alt="Rock" className="w-full h-full object-contain" />
          </motion.div>
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 2.2, delay: 0.25, repeat: Infinity, ease: 'easeInOut' }}
            className="w-[80px] h-[80px] bg-white rounded-2xl shadow-xl border border-indigo-100 flex items-center justify-center p-2 z-10 scale-105"
          >
            <img src="/images/rps_player_paper.webp" alt="Paper" className="w-full h-full object-contain" />
          </motion.div>
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 2.2, delay: 0.5, repeat: Infinity, ease: 'easeInOut' }}
            className="w-[74px] h-[74px] bg-white rounded-2xl shadow-lg border border-indigo-50 flex items-center justify-center p-2 rotate-[8deg]"
          >
            <img src="/images/rps_player_scissors.webp" alt="Scissors" className="w-full h-full object-contain" />
          </motion.div>
        </div>

        <p className="text-slate-500 font-medium mb-4">How many rounds?</p>
        <div className="flex items-center gap-4 mb-8">
          {[1, 3, 5, 10].map(num => (
            <button
              key={num}
              onClick={() => setTotalRounds(num)}
              className={`w-12 h-12 rounded-xl font-black text-lg transition-all ${
                totalRounds === num
                  ? 'bg-indigo-500 text-white shadow-lg'
                  : 'bg-slate-50 text-slate-400 border-2 border-slate-100'
              }`}
            >
              {num}
            </button>
          ))}
        </div>

        <button
          onClick={startNewGame}
          className="w-full py-5 bg-indigo-500 text-white rounded-3xl font-black text-xl shadow-xl shadow-indigo-100 hover:bg-indigo-600 transition-all active:scale-95 flex items-center justify-center gap-3"
        >
          <Play fill="currentColor" />
          START GAME
        </button>
        <p className="mt-4 text-slate-400 font-bold text-xs uppercase tracking-widest">Costs 1 Credit</p>
      </div>
    );
  }

  if (gameState === 'matchmaking') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center px-6">
        <div className="relative w-40 h-40 mb-8 flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 rounded-full border-2 border-indigo-100"
            style={{
              background: 'conic-gradient(from 0deg, transparent 0%, transparent 70%, rgba(99, 102, 241, 0.2) 100%)',
            }}
          />
          <motion.div
            animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-4 rounded-full border-2 border-indigo-400"
          />
          <motion.div
            animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut', delay: 0.75 }}
            className="absolute inset-4 rounded-full border-2 border-indigo-400"
          />
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="bg-white p-4 rounded-full shadow-lg"
            >
              <Users size={32} className="text-indigo-500" />
            </motion.div>
          </div>
        </div>
        <h3 className="text-2xl font-black text-slate-800 mb-2 uppercase tracking-widest">Matchmaking</h3>
        <motion.p
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="text-slate-400 font-medium uppercase tracking-widest text-sm"
        >
          Searching for opponent...
        </motion.p>

        <button
          onClick={() => {
            setMode('single');
            setGameId(null);
            setIsRandom(false);
            setGameState('setup');
          }}
          className="mt-12 px-8 py-3 bg-slate-100 text-slate-500 rounded-full font-bold hover:bg-slate-200 transition-colors"
        >
          Cancel
        </button>
      </div>
    );
  }

  if (gameState === 'ready') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center">
        <h2 className="text-3xl font-black text-slate-800 mb-2 uppercase tracking-widest">Match Found!</h2>
        <p className="text-slate-500 font-medium mb-8">
          You are playing against <span className="font-bold text-indigo-500">{opponentName}</span>
        </p>
        <button
          onClick={() => setGameState('choosing')}
          className="w-full py-5 bg-emerald-500 text-white rounded-3xl font-black text-xl shadow-xl shadow-emerald-100 hover:bg-emerald-600 transition-all active:scale-95 flex items-center justify-center gap-3"
        >
          <Check size={24} />
          START MATCH
        </button>
      </div>
    );
  }

  return (
    <div
      id="game-container"
      className="w-full h-full flex flex-col items-center relative overflow-hidden bg-gradient-to-b from-indigo-50/60 via-white to-rose-50/40 rounded-[3rem]"
    >
      {/* Subtle Duel Arena Center Glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full blur-3xl transition-all duration-500"
          style={{
            background:
              roundWinner === 'player'
                ? 'radial-gradient(circle, rgba(99,102,241,0.28) 0%, rgba(16,185,129,0.16) 50%, rgba(255,255,255,0) 75%)'
                : roundWinner === 'opponent'
                ? 'radial-gradient(circle, rgba(244,63,94,0.26) 0%, rgba(251,113,133,0.12) 50%, rgba(255,255,255,0) 75%)'
                : 'radial-gradient(circle, rgba(99,102,241,0.14) 0%, rgba(244,63,94,0.10) 50%, rgba(255,255,255,0) 75%)',
          }}
        />
      </div>

      {/* Scoreboard */}
      <div className="absolute top-0 left-0 right-0 flex justify-between items-start px-4 py-2 z-20 mt-12">
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">{user?.name || 'You'}</span>
          <div className="flex items-center gap-2 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full border border-indigo-100 shadow-sm">
            <User size={16} className="text-indigo-500" />
            <span className="font-black text-slate-700">{playerScore}</span>
          </div>
        </div>

        <div className="bg-indigo-500 text-white px-4 py-1 rounded-full font-black text-xs shadow-sm mt-4 tracking-wider">
          ROUND {currentRound} / {totalRounds}
        </div>

        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest">{opponentName}</span>
          <div className="flex items-center gap-2 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full border border-rose-100 shadow-sm">
            <span className="font-black text-slate-700">{opponentScore}</span>
            <Bot size={16} className="text-rose-500" />
          </div>
        </div>
      </div>

      {/* Main Arena: Left & Right Hands from Wrists in the Middle of the Screen */}
      <div className="relative w-full flex-1 flex items-center justify-center z-10">
        {/* Beat Callout Banner ("ROCK!" / "PAPER!" / "SCISSORS!") above hands */}
        <div className="absolute top-[22%] left-1/2 -translate-x-1/2 z-30 pointer-events-none h-12 flex items-center justify-center">
          <AnimatePresence mode="wait">
            {gameState === 'counting' && beatLabel && (
              <motion.div
                key={beatLabel}
                initial={{ opacity: 0, scale: 0.55, y: 12 }}
                animate={{ opacity: 1, scale: 1.1, y: 0 }}
                exit={{ opacity: 0, scale: 1.35, y: -10 }}
                transition={{ duration: 0.2 }}
                className={`px-6 py-1.5 rounded-full font-black text-2xl sm:text-3xl tracking-widest uppercase shadow-lg border ${
                  beatLabel === 'SCISSORS!'
                    ? 'bg-gradient-to-r from-indigo-500 to-rose-500 text-white border-white/40'
                    : 'bg-white/95 text-indigo-600 border-indigo-100'
                }`}
              >
                {beatLabel}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Impact Shockwave Burst between hands on 3rd-motion Reveal */}
        <AnimatePresence>
          {isRevealed && gameState === 'counting' && (
            <motion.div
              key={`clash-${shakeId}`}
              initial={{ opacity: 0.9, scale: 0.25 }}
              animate={{ opacity: 0, scale: 2.2 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border-4 border-amber-400/80 bg-amber-200/30 pointer-events-none z-20"
            />
          )}
        </AnimatePresence>

        {/* Left Hand (Player — from left edge wrist) */}
        <div
          className="absolute left-0 top-[44%] -translate-y-1/2 w-[48%] max-w-[235px] pointer-events-none z-10"
          style={{ marginLeft: '-6px' }}
        >
          <motion.div
            key={`left-${shakeId}-${gameState === 'counting' ? 'shake' : 'still'}`}
            style={{ transformOrigin: '0% 50%' }}
            animate={
              gameState === 'counting'
                ? {
                    rotate: [0, -24, 14, -26, 15, -32, 4, 0],
                    y: [0, -22, 16, -24, 17, -30, 8, 0],
                    x: [0, -4, 4, -4, 4, -6, 14, 8],
                  }
                : gameState === 'result'
                ? {
                    rotate: roundWinner === 'player' ? [0, -6, 0] : roundWinner === 'opponent' ? 8 : 0,
                    y: 0,
                    x: roundWinner === 'player' ? 12 : 4,
                    scale: roundWinner === 'player' ? 1.07 : roundWinner === 'opponent' ? 0.94 : 1,
                  }
                : {
                    rotate: [-2.5, 2.5, -2.5],
                    y: [-3, 3, -3],
                    x: 0,
                    scale: 1,
                  }
            }
            transition={
              gameState === 'counting'
                ? { duration: SHAKE_DURATION, times: SHAKE_TIMES, ease: 'easeInOut' }
                : gameState === 'result'
                ? { duration: 0.45, ease: 'easeOut' }
                : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
            }
            className="w-full"
          >
            <img
              src={getPlayerHandSrc()}
              alt="Your Hand"
              draggable={false}
              className={`w-full h-auto object-contain select-none transition-all duration-200 ${
                gameState === 'result' && roundWinner === 'player'
                  ? 'drop-shadow-[0_12px_24px_rgba(99,102,241,0.45)]'
                  : 'drop-shadow-[0_10px_18px_rgba(15,23,42,0.18)]'
              }`}
            />
          </motion.div>
        </div>

        {/* Right Hand (CPU / Opponent — from right edge wrist) */}
        <div
          className="absolute right-0 top-[44%] -translate-y-1/2 w-[48%] max-w-[235px] pointer-events-none z-10"
          style={{ marginRight: '-6px' }}
        >
          <motion.div
            key={`right-${shakeId}-${gameState === 'counting' ? 'shake' : 'still'}`}
            style={{ transformOrigin: '100% 50%' }}
            animate={
              gameState === 'counting'
                ? {
                    rotate: [0, 24, -14, 26, -15, 32, -4, 0],
                    y: [0, -22, 16, -24, 17, -30, 8, 0],
                    x: [0, 4, -4, 4, -4, 6, -14, -8],
                  }
                : gameState === 'result'
                ? {
                    rotate: roundWinner === 'opponent' ? [0, 6, 0] : roundWinner === 'player' ? -8 : 0,
                    y: 0,
                    x: roundWinner === 'opponent' ? -12 : -4,
                    scale: roundWinner === 'opponent' ? 1.07 : roundWinner === 'player' ? 0.94 : 1,
                  }
                : {
                    rotate: [2.5, -2.5, 2.5],
                    y: [-3, 3, -3],
                    x: 0,
                    scale: 1,
                  }
            }
            transition={
              gameState === 'counting'
                ? { duration: SHAKE_DURATION, times: SHAKE_TIMES, ease: 'easeInOut' }
                : gameState === 'result'
                ? { duration: 0.45, ease: 'easeOut' }
                : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
            }
            className="w-full"
          >
            <img
              src={getCpuHandSrc()}
              alt={`${opponentName} Hand`}
              draggable={false}
              className={`w-full h-auto object-contain select-none transition-all duration-200 ${
                gameState === 'result' && roundWinner === 'opponent'
                  ? 'drop-shadow-[0_12px_24px_rgba(244,63,94,0.45)]'
                  : 'drop-shadow-[0_10px_18px_rgba(15,23,42,0.18)]'
              }`}
            />
          </motion.div>
        </div>

        {/* Bottom Selection Dock (Choose Move + Play Button) */}
        <AnimatePresence mode="wait">
          {gameState === 'choosing' && (
            <motion.div
              key="choosing"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20, scale: 0.96 }}
              transition={{ duration: 0.25 }}
              className="absolute bottom-6 left-0 right-0 px-5 flex flex-col items-center z-20"
            >
              <p className="text-xs font-black text-slate-400 mb-3 uppercase tracking-[0.2em]">
                Choose Your Move
              </p>
              <div className="flex gap-3 mb-4">
                {CHOICES.map(choice => {
                  const isSelected = selectedChoice === choice.id;
                  return (
                    <motion.button
                      key={choice.id}
                      whileTap={{ scale: 0.93 }}
                      onClick={() => selectMove(choice.id)}
                      className={`relative w-[92px] h-[94px] rounded-3xl transition-all flex flex-col items-center justify-center gap-1 p-2 ${
                        isSelected
                          ? 'bg-indigo-50 border-2 border-indigo-500 shadow-lg shadow-indigo-200/70 scale-105'
                          : 'bg-white/95 border-2 border-slate-100 shadow-md hover:border-indigo-200 hover:scale-105'
                      }`}
                    >
                      {isSelected && (
                        <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-indigo-500 text-white flex items-center justify-center shadow">
                          <Check size={13} strokeWidth={3} />
                        </div>
                      )}
                      <img
                        src={choice.playerImg}
                        alt={choice.label}
                        draggable={false}
                        className="w-14 h-12 object-contain"
                      />
                      <span
                        className={`text-[10px] font-black uppercase tracking-wider ${
                          isSelected ? 'text-indigo-600' : 'text-slate-400'
                        }`}
                      >
                        {choice.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <motion.button
                whileTap={selectedChoice ? { scale: 0.96 } : undefined}
                disabled={!selectedChoice}
                onClick={startRoundBattle}
                className={`w-full max-w-[296px] py-3.5 rounded-2xl font-black text-base uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${
                  selectedChoice
                    ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-xl shadow-indigo-200 hover:from-indigo-600 hover:to-violet-600 cursor-pointer'
                    : 'bg-slate-200/80 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Swords size={18} />
                {selectedChoice ? 'PLAY ROUND' : 'SELECT A MOVE'}
              </motion.button>
            </motion.div>
          )}

          {/* Round Result Banner (auto-advances after 2.2s, or tap to continue immediately) */}
          {gameState === 'result' && (
            <motion.div
              key="result"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => nextRound(true)}
              className="absolute inset-0 z-40 flex flex-col items-center justify-end pb-12 cursor-pointer"
            >
              <motion.div
                initial={{ scale: 0.8, y: 18 }}
                animate={{ scale: 1, y: 0 }}
                className="bg-white/95 backdrop-blur-md px-8 py-4 rounded-3xl shadow-2xl border border-slate-100 flex flex-col items-center text-center"
              >
                <div
                  className={`text-2xl font-black uppercase tracking-tight ${
                    roundWinner === 'player'
                      ? 'text-emerald-500'
                      : roundWinner === 'opponent'
                      ? 'text-rose-500'
                      : 'text-amber-500'
                  }`}
                >
                  {roundWinner === 'player'
                    ? `${user?.name || 'You'} Won!`
                    : roundWinner === 'opponent'
                    ? `${opponentName} Won!`
                    : 'Draw! Replay Round'}
                </div>
                <div className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-400">
                  {playerChoice} vs {opponentChoice}
                </div>
              </motion.div>
            </motion.div>
          )}

          {/* Game Over Modal */}
          {gameState === 'gameover' && (
            <motion.div
              key="gameover"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/15 backdrop-blur-sm p-6"
            >
              <div className="flex flex-col items-center bg-white p-8 rounded-[2.5rem] shadow-2xl border-2 border-indigo-50 w-full max-w-xs">
                <div className="text-4xl mb-2">
                  {playerScore > opponentScore ? '🏆' : playerScore < opponentScore ? '💀' : '🤝'}
                </div>
                <h2 className="text-xl font-black text-slate-900 mb-1 uppercase text-center">
                  {playerScore > opponentScore
                    ? `${user?.name || 'You'} Victory!`
                    : playerScore < opponentScore
                    ? `${opponentName} Victory!`
                    : "It's a Tie!"}
                </h2>
                <div className="flex items-center gap-4 my-4">
                  <div className="text-center">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">You</div>
                    <div className="text-2xl font-black text-indigo-500">{playerScore}</div>
                  </div>
                  <div className="text-xl font-black text-slate-200">-</div>
                  <div className="text-center">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">{opponentName}</div>
                    <div className="text-2xl font-black text-rose-500">{opponentScore}</div>
                  </div>
                </div>
                <div className="w-full space-y-2">
                  {mode === 'multi' && isRandom ? (
                    <button
                      onClick={resetToSetup}
                      className="w-full py-3 bg-indigo-500 text-white rounded-xl font-black text-base shadow-lg shadow-indigo-100 hover:bg-indigo-600 transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                      <RotateCcw size={18} />
                      BACK TO MENU
                    </button>
                  ) : (
                    <button
                      onClick={handlePlayAgain}
                      className="w-full py-3 bg-indigo-500 text-white rounded-xl font-black text-base shadow-lg shadow-indigo-100 hover:bg-indigo-600 transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                      <RotateCcw size={18} />
                      PLAY AGAIN
                    </button>
                  )}
                  <button
                    onClick={resetToSetup}
                    className="w-full py-1.5 text-slate-400 font-bold text-xs hover:text-slate-600 transition-colors"
                  >
                    Change Mode
                  </button>
                  <div className="pt-2">
                    <ShareResult gameName="Rock Paper Scissors" />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default RockPaperScissorsGame;
