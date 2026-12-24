import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, RotateCcw, Plus, Trash2, Sparkles, Check } from 'lucide-react';
import { triggerConfetti } from '../utils/confetti';
import { useAppContext } from '../context/AppContext';
import { pickLang } from '../i18n/translations';
import { useSocket } from '../context/SocketContext';

import ShareResult from './ShareResult';

interface ShortStrawGameProps {
  onUseCredit: () => boolean;
  onShowAd: () => void;
  onPlayAgainChallenge?: () => void;
}

interface Straw {
  id: number;
  isShort: boolean;
  isPulled: boolean;
}

const ShortStrawGame: React.FC<ShortStrawGameProps> = ({ onUseCredit, onShowAd, onPlayAgainChallenge }) => {
  const { playClick, playWin, playLose, playBottleResult, user, recordGameResult, stopAllGameSounds, showToast, language, t, getGameTitle } = useAppContext();
  const L = <T,>(en: T, tr: T, de: T, fr: T, es: T) => pickLang(language, { en, tr, de, fr, es });
  const { socket, pendingMatchEvent, clearPendingMatchEvent } = useSocket();
  const [playerCount, setPlayerCount] = useState<number | null>(null);
  const [players, setPlayers] = useState<string[]>(['', '']);
  const [gamePlayers, setGamePlayers] = useState<string[]>([]);
  const [straws, setStraws] = useState<Straw[]>([]);
  const [gameOver, setGameOver] = useState(false);
  const [cupShake, setCupShake] = useState(0);

  const [isGameStarted, setIsGameStarted] = useState(false);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);

  useEffect(() => {
    if (user?.name && !isGameStarted && players[0] === '') {
      setPlayers(prev => {
        const next = [...prev];
        next[0] = user.name;
        return next;
      });
    }
  }, [user, isGameStarted]);

  // Multiplayer state
  const [isMultiplayer, setIsMultiplayer] = useState(false);
  const [gameId, setGameId] = useState<string | null>(null);
  const [isMyTurn, setIsMyTurn] = useState(false);
  const [currentTurnName, setCurrentTurnName] = useState<string | null>(null);
  const [loserName, setLoserName] = useState<string | null>(null);

  useEffect(() => {
    if (!socket) return;

    const handleStarted = (data: any) => {
      setGameId(data.gameId);
      setStraws(data.straws);
      setPlayerCount(data.players.length);
      setIsGameStarted(true);
      setIsMultiplayer(true);
      setIsMyTurn(data.turnSocketId === socket.id);
      const currentPlayer = data.players.find((p: any) => p.socketId === data.turnSocketId);
      setCurrentTurnName(currentPlayer?.name || 'Player');
      clearPendingMatchEvent();
    };

    if (pendingMatchEvent?.event === 'short_straw_started') {
      handleStarted(pendingMatchEvent.data);
    }

    const handleUpdate = (data: any) => {
      setStraws(prev => {
        const next = [...prev];
        next[data.index] = { ...next[data.index], isPulled: true };
        return next;
      });
      playBottleResult();
      if (isMultiplayer) {
        setCurrentTurnName(data.nextTurnName);
        setIsMyTurn(data.nextTurnSocketId === socket.id);
      }
    };

    const handleResult = (data: any) => {
      setStraws(prev => {
        const next = [...prev];
        next[data.index] = { ...next[data.index], isPulled: true };
        return next;
      });
      setCupShake(prev => prev + 1);
      setGameOver(true);
      setLoserName(data.loserName);

      if (data.loserSocketId !== socket.id) {
        playWin();
        recordGameResult(true, 'straw');
        triggerConfetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      } else {
        playLose();
        recordGameResult(false, 'straw');
      }
    };

    socket.on('short_straw_started', handleStarted);
    socket.on('short_straw_update', handleUpdate);
    socket.on('short_straw_result', handleResult);

    return () => {
      socket.off('short_straw_started', handleStarted);
      socket.off('short_straw_update', handleUpdate);
      socket.off('short_straw_result', handleResult);
    };
  }, [socket, isMultiplayer]);

  const initGame = (names: string[]) => {
    const shuffledNames = [...names];
    for (let i = shuffledNames.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledNames[i], shuffledNames[j]] = [shuffledNames[j], shuffledNames[i]];
    }
    setGamePlayers(shuffledNames);

    const count = names.length;
    const newStraws: Straw[] = [];
    const shortIndex = Math.floor(Math.random() * count);
    for (let i = 0; i < count; i++) {
      newStraws.push({
        id: i + 1,
        isShort: i === shortIndex,
        isPulled: false,
      });
    }
    setStraws(newStraws);
    setPlayerCount(names.length);
    setIsGameStarted(true);
    setGameOver(false);
    setLoserName(null);
    setCurrentPlayerIndex(0);
  };

  const handleStart = () => {
    stopAllGameSounds();
    const validPlayers = players.filter(p => p.trim() !== '');
    if (validPlayers.length < 2 || validPlayers.length > 14) {
      showToast(L('Please enter between 2 and 14 players.', 'Lütfen 2 ile 14 arasında oyuncu girin.', 'Bitte gib zwischen 2 und 14 Spieler ein.', 'Veuillez entrer entre 2 et 14 joueurs.', 'Por favor ingresa entre 2 y 14 jugadores.'), 'error');
      return;
    }

    if (!onUseCredit()) {
      onShowAd();
      return;
    }

    playClick();
    setPlayers(validPlayers);
    initGame(validPlayers);
  };

  const addPlayer = () => {
    if (players.length < 14) {
      setPlayers([...players, '']);
    }
  };

  const updatePlayer = (index: number, name: string) => {
    const next = [...players];
    next[index] = name;
    setPlayers(next);
  };

  const removePlayer = (index: number) => {
    if (players.length > 2) {
      setPlayers(players.filter((_, i) => i !== index));
    }
  };

  const pullStraw = (index: number) => {
    if (gameOver || straws[index].isPulled) return;

    if (isMultiplayer) {
      if (!isMyTurn) return;
      socket?.emit('pull_straw_straw', { gameId, index });
      return;
    }

    const newStraws = straws.map((s, i) => (i === index ? { ...s, isPulled: true } : s));
    setStraws(newStraws);

    if (newStraws[index].isShort) {
      setCupShake(prev => prev + 1);
      setGameOver(true);
      setLoserName(gamePlayers[currentPlayerIndex] || `Player ${currentPlayerIndex + 1}`);
      recordGameResult(false, 'straw');
      playLose();
    } else {
      recordGameResult(true, 'straw');
      playBottleResult();
      setCurrentPlayerIndex(prev => (prev + 1) % players.length);
    }
  };

  const resetGame = () => {
    stopAllGameSounds();
    playClick();
    setIsGameStarted(false);
    setPlayerCount(null);
    setStraws([]);
    setGameOver(false);
    setIsMultiplayer(false);
    setGameId(null);
    setCurrentTurnName(null);
    setLoserName(null);
    setCurrentPlayerIndex(0);
    setGamePlayers([]);
  };

  if (!isGameStarted) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center">
        <img
          src="/images/icon_short_straw.webp"
          alt="Short Straw"
          className="w-24 h-24 object-contain mb-3 drop-shadow-md"
        />
        <p className="text-slate-600 font-black uppercase tracking-wider text-sm mb-5">{L('Enter Players', 'Oyuncuları Gir', 'Spieler eingeben', 'Entrer les joueurs', 'Ingresar jugadores')}</p>

        <div className="w-full space-y-3 max-h-[36vh] overflow-y-auto pr-2 mb-5">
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
                placeholder={L(`Player ${index + 1}`, `Oyuncu ${index + 1}`, `Spieler ${index + 1}`, `Joueur ${index + 1}`, `Jugador ${index + 1}`)}
                onChange={(e) => updatePlayer(index, e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:border-green-400 transition-colors font-medium"
              />
              {players.length > 2 && (
                <button
                  onClick={() => removePlayer(index)}
                  className="p-3 bg-red-50 hover:bg-red-100 text-red-500 rounded-xl transition-colors"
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
            className="mb-6 flex items-center gap-2 text-green-600 font-bold text-sm hover:bg-green-50 px-4 py-2 rounded-full transition-colors"
          >
            <Plus size={18} />
            {L('Add Player', 'Oyuncu Ekle', 'Spieler hinzufügen', 'Ajouter un joueur', 'Agregar jugador')}
          </button>
        )}

        <div className="w-full space-y-3">
          <button
            onClick={handleStart}
            className="w-full py-5 bg-green-500 text-white rounded-3xl font-black text-xl shadow-xl shadow-green-100 hover:bg-green-600 transition-all active:scale-95 flex items-center justify-center gap-3"
          >
            <Play fill="currentColor" />
            {t('game.startGame')}
          </button>
          <p className="mt-4 text-center text-slate-400 font-bold text-xs uppercase tracking-widest">{t('common.costs1Credit')}</p>
        </div>
      </div>
    );
  }

  const total = straws.length || 2;
  // Fit all straws neatly inside the cup opening (~148px wide opening on a 256px cup)
  const strawWidth = total <= 5 ? 18 : total <= 9 ? 14 : 10;

  return (
    <div id="game-container" className="w-full h-full flex flex-col items-center pt-0 relative">
      <div className="mb-2 text-center shrink-0 z-30">
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0">
          {gameOver
            ? L('Game Over', 'Oyun Bitti', 'Spiel vorbei', 'Partie terminée', 'Fin del juego')
            : isMultiplayer
            ? L('Multiplayer Match', 'Çok Oyunculu Maç', 'Mehrspieler-Match', 'Match Multijoueur', 'Partida Multijugador')
            : L('Pull a straw from the cup', 'Bardaktan bir çöp çek', 'Zieh einen Strohhalm aus dem Becher', 'Tire une paille du gobelet', 'Saca una pajita del vaso')}
        </h3>
        <div className="text-slate-900 font-black text-base leading-tight mt-1">
          {gameOver ? (
            <p className="text-red-500">
              {L(`${loserName} got the short straw!`, `${loserName} kısa çöpü çekti!`, `${loserName} hat den kürzeren gezogen!`, `${loserName} a tiré la courte paille !`, `¡${loserName} sacó la pajita corta!`)}
            </p>
          ) : isMultiplayer ? (
            isMyTurn ? (
              <span className="inline-flex items-center gap-2 px-6 py-1.5 bg-emerald-500 text-white rounded-full font-black animate-pulse shadow-lg shadow-emerald-500/20 text-xs">
                <Sparkles size={14} fill="white" />
                {L(`${user?.name}, YOUR MOVE NOW!`, `${user?.name}, SIRA SENDE!`, `${user?.name}, DU BIST DRAN!`, `${user?.name}, À TOI DE JOUER !`, `¡${user?.name}, ES TU TURNO!`)}
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 px-6 py-1.5 bg-amber-100 text-amber-700 rounded-full font-black border border-amber-200 text-xs uppercase">
                {L(`${currentTurnName}, YOU ARE NEXT!`, `${currentTurnName}, SIRADAKİ SENSİN!`, `${currentTurnName} IST DRAN!`, `C'EST AU TOUR DE ${currentTurnName} !`, `¡ES EL TURNO DE ${currentTurnName}!`)}
              </span>
            )
          ) : (
            <span className="inline-flex items-center gap-2 px-6 py-1.5 bg-amber-500 text-white rounded-full font-black shadow-lg shadow-amber-500/20 text-xs uppercase">
              <Sparkles size={14} fill="white" />
              {L(`${gamePlayers[currentPlayerIndex]} pick a straw`, `${gamePlayers[currentPlayerIndex]} bir çöp seç`, `${gamePlayers[currentPlayerIndex]}, zieh einen Halm`, `${gamePlayers[currentPlayerIndex]}, tire une paille`, `${gamePlayers[currentPlayerIndex]}, elige una pajita`)}
            </span>
          )}
        </div>
      </div>

      {/* Cup + Emerging Bamboo Straws Stage */}
      <div className="flex-1 w-full flex items-center justify-center relative">
        <motion.div
          animate={cupShake > 0 ? { x: [0, -10, 10, -7, 7, -3, 0] } : { x: 0 }}
          transition={{ duration: 0.45 }}
          key={`stage-${cupShake}`}
          className="relative w-72 h-[330px] flex items-end justify-center select-none"
        >
          {/* Back Layer of Rustic Wooden Cup (shows back rim & dark interior cavity) */}
          <img
            src="/images/straw_cup_back.webp"
            alt=""
            draggable={false}
            className="absolute bottom-0 left-1/2 -translate-x-1/2 w-60 h-60 object-contain z-0 pointer-events-none drop-shadow-[0_14px_20px_rgba(120,53,15,0.22)]"
          />

          {/* Interactive Bamboo Straws sitting INSIDE the cup (between z-0 back and z-20 front!) */}
          <div className="absolute bottom-[122px] left-1/2 -translate-x-1/2 w-[158px] h-[190px] flex items-end justify-center gap-1 z-10">
            {straws.map((straw, idx) => {
              // Subtle natural fan spread from center
              const norm = total > 1 ? (idx / (total - 1)) * 2 - 1 : 0; // -1..+1
              const fanAngle = norm * Math.min(12, total * 1.4);

              return (
                <motion.div
                  key={straw.id}
                  initial={{ y: 30, opacity: 0 }}
                  animate={{
                    y: straw.isPulled ? (straw.isShort ? -66 : -118) : 0,
                    rotate: straw.isPulled ? fanAngle * 1.35 : fanAngle,
                    opacity: 1,
                    scale: straw.isPulled ? 1.06 : 1,
                  }}
                  whileHover={
                    !straw.isPulled && !gameOver && (!isMultiplayer || isMyTurn)
                      ? { y: -14, transition: { duration: 0.16 } }
                      : undefined
                  }
                  transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                  onClick={() => pullStraw(idx)}
                  style={{ transformOrigin: 'bottom center' }}
                  className={`relative flex flex-col items-center ${
                    straw.isPulled || gameOver || (isMultiplayer && !isMyTurn)
                      ? 'pointer-events-none'
                      : 'cursor-pointer'
                  }`}
                >
                  {/* Status Pop Badge when pulled */}
                  <AnimatePresence>
                    {straw.isPulled && (
                      <motion.div
                        initial={{ scale: 0, y: 6, opacity: 0 }}
                        animate={{ scale: 1, y: 0, opacity: 1 }}
                        className={`mb-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase shadow-sm whitespace-nowrap ${
                          straw.isShort
                            ? 'bg-red-500 text-white'
                            : 'bg-emerald-500 text-white'
                        }`}
                      >
                        {straw.isShort ? L('😱 SHORT!', '😱 KISA!', '😱 KURZ!', '😱 COURTE !', '😱 ¡CORTA!') : <Check size={10} strokeWidth={3} />}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Number tag on unpulled straw tip */}
                  {!straw.isPulled && (
                    <span className="mb-1 text-[9px] font-black text-amber-700/70">
                      {straw.id}
                    </span>
                  )}

                  {/* 3D Shaded Bamboo Straw Body */}
                  <div
                    style={{
                      width: `${strawWidth}px`,
                      height: straw.isPulled ? (straw.isShort ? '76px' : '168px') : '128px',
                      background: straw.isPulled && straw.isShort
                        ? 'linear-gradient(90deg, #b91c1c 0%, #ef4444 45%, #fca5a5 72%, #991b1b 100%)'
                        : straw.isPulled
                        ? 'linear-gradient(90deg, #b45309 0%, #f59e0b 40%, #fef08a 70%, #92400e 100%)'
                        : 'linear-gradient(90deg, #a16207 0%, #eab308 38%, #fef9c3 68%, #854d0e 100%)',
                    }}
                    className="rounded-t-full rounded-b-sm shadow-md border border-amber-900/20 relative overflow-hidden transition-[height] duration-300"
                  >
                    {/* Bamboo node rings */}
                    <div className="absolute top-[28%] inset-x-0 h-[2px] bg-amber-950/25" />
                    <div className="absolute top-[64%] inset-x-0 h-[2px] bg-amber-950/25" />
                    {/* Snapped jagged end indicator on short straw */}
                    {straw.isPulled && straw.isShort && (
                      <div className="absolute bottom-0 inset-x-0 h-3 bg-red-900/60" />
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Front Lip Layer of Rustic Wooden Cup (hides bottom of straws!) */}
          <img
            src="/images/straw_cup_front.webp"
            alt=""
            draggable={false}
            className="absolute bottom-0 left-1/2 -translate-x-1/2 w-60 h-60 object-contain z-20 pointer-events-none"
          />
        </motion.div>
      </div>

      <div className="w-full space-y-2 shrink-0 z-30">
        {!gameOver && (
          <button
            onClick={resetGame}
            className="w-full py-2.5 text-slate-400 font-bold text-sm flex items-center justify-center gap-2 hover:text-slate-600 transition-colors"
          >
            {L('Cancel Game', 'Oyunu İptal Et', 'Spiel abbrechen', 'Annuler la partie', 'Cancelar juego')}
          </button>
        )}
      </div>

      <AnimatePresence>
        {gameOver && (
          <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 w-full max-w-[300px] px-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: -20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: -20 }}
              className="bg-white/95 backdrop-blur-md rounded-[2rem] p-5 text-center shadow-2xl border border-slate-100"
            >
              <div className="flex items-center justify-center gap-3 mb-3">
                <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center text-xl">
                  😱
                </div>
                <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">
                  {L('Game Over!', 'Oyun Bitti!', 'Spiel vorbei!', 'Partie terminée !', '¡Fin del juego!')}
                </h3>
              </div>

              <p className="text-slate-500 text-xs font-bold mb-4">
                <span className="font-black text-red-500">{loserName}</span> {L('got the short straw!', 'kısa çöpü çekti!', 'hat den kürzeren gezogen!', 'a tiré la courte paille !', 'sacó la pajita corta!')}
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    if (isMultiplayer) {
                      resetGame();
                      if (onPlayAgainChallenge) onPlayAgainChallenge();
                    } else {
                      if (!onUseCredit()) {
                        onShowAd();
                        return;
                      }
                      playClick();
                      initGame(players);
                    }
                  }}
                  className="flex-1 py-2.5 bg-green-500 hover:bg-green-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-green-100 transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <RotateCcw size={16} />
                  {t('common.playAgain')}
                </button>

                <button
                  onClick={resetGame}
                  className="flex-1 py-2.5 bg-slate-100 text-slate-500 rounded-xl font-bold text-sm hover:bg-slate-200 transition-all active:scale-95"
                >
                  {L('Menu', 'Menü', 'Menü', 'Menu', 'Menú')}
                </button>
              </div>
              <div className="mt-3">
                <ShareResult gameName={getGameTitle('short-straw')} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ShortStrawGame;
