import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Users, Play, Send, Check, Trash2, X, Plus } from 'lucide-react';
import { triggerConfetti } from '../utils/confetti';
import { useSocket } from '../context/SocketContext';
import { useAppContext } from '../context/AppContext';
import { pickLang } from '../i18n/translations';

import ShareResult from './ShareResult';

interface BrideBouquetGameProps {
  onUseCredit: () => boolean;
  onShowAd: () => void;
  onPlayAgainChallenge?: () => void;
}



const BrideBouquetGame: React.FC<BrideBouquetGameProps> = ({ onUseCredit, onShowAd, onPlayAgainChallenge }) => {
  const { user, playClick, playWin, playLose, recordGameResult, stopAllGameSounds, language, t, getGameTitle } = useAppContext();
  const L = <T,>(en: T, tr: T, de: T, fr: T, es: T) => pickLang(language, { en, tr, de, fr, es });
  const { socket, onlineCount, brideBouquetInvite, setBrideBouquetInvite, pendingMatchEvent, clearPendingMatchEvent } = useSocket();
  const [gameState, setGameState] = useState<'setup' | 'idle' | 'tossing' | 'result' | 'matchmaking'>('setup');
  const [result, setResult] = useState<'caught' | 'missed' | null>(null);
  const [gameId, setGameId] = useState<string | null>(null);
  const [multiplayerPlayers, setMultiplayerPlayers] = useState<{ socketId: string; name: string }[]>([]);
  const [isHost, setIsHost] = useState(false);
  const [winnerName, setWinnerName] = useState<string | null>(null);

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hasResolvedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleStarted = (data: { gameId: string; players: { socketId: string; name: string }[]; isHost: boolean }) => {
      setGameId(data.gameId);
      setMultiplayerPlayers(data.players);
      setIsHost(data.isHost || false);
      setGameState('idle');
      clearPendingMatchEvent();
    };

    if (pendingMatchEvent?.event === 'bride_bouquet_started' || pendingMatchEvent?.event === 'match_found') {
      handleStarted(pendingMatchEvent.data);
    }

    const handleResult = (data: { catcherName: string; catcherSocketId: string }) => {
      setWinnerName(data.catcherName);
      setResult(data.catcherSocketId === socket.id ? 'caught' : 'missed');
      setGameState('tossing');

      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        setGameState('result');

        recordGameResult(data.catcherSocketId === socket.id, 'bouquet');

        if (data.catcherSocketId === socket.id) {
          playWin();
          triggerConfetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#ef4444', '#f87171', '#fca5a5']
          });
        } else {
          playLose();
        }
      }, 7980);
    };

    const handleMatchFound = (data: { gameId: string; opponent: string; players: any[]; isHost: boolean }) => {
      setGameId(data.gameId);
      setMultiplayerPlayers(data.players);
      setIsHost(data.isHost || false);
      setGameState('idle');
    };

    socket.on('bride_bouquet_started', handleStarted);
    socket.on('bride_bouquet_result', handleResult);
    socket.on('match_found', handleMatchFound);

    return () => {
      socket.off('bride_bouquet_started', handleStarted);
      socket.off('bride_bouquet_result', handleResult);
      socket.off('match_found', handleMatchFound);
    };
  }, [socket]);


  const tossBouquet = () => {
    if (gameState === 'tossing') return;

    if (gameId) {
      if (!socket || !gameId) return;
      
      setGameState('tossing');
      setResult(null);
      setWinnerName(null);
      
      socket.emit('bride_bouquet_toss', { gameId });
      return;
    }

    if (!onUseCredit()) {
      onShowAd();
      return;
    }

    hasResolvedRef.current = false;
    setGameState('tossing');
    setResult(null);
    
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(handleVideoEnd, 8200);
  };

  const handleVideoEnd = () => {
    if (hasResolvedRef.current) return;
    hasResolvedRef.current = true;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    if (gameId) {
      if (isHost && socket) {
        socket.emit('bride_bouquet_toss', { gameId });
      }
    } else {
      const isCaught = Math.random() > 0.4;
      setResult(isCaught ? 'caught' : 'missed');
      setGameState('result');

      // Record result for luck statistics
      recordGameResult(isCaught, 'bouquet');

      if (isCaught) {
        playWin();
        triggerConfetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#ef4444', '#f87171', '#fca5a5']
        });
      } else {
        playLose();
      }
    }
  };

  const resetGame = () => {
    stopAllGameSounds();
    hasResolvedRef.current = false;
    if (gameId && onPlayAgainChallenge) {
      onPlayAgainChallenge();
      return;
    }
    setGameState('setup');
    setResult(null);
    setWinnerName(null);
    setGameId(null);
    setIsHost(false);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  };

  if (gameState === 'setup') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center px-6">
        <motion.div
          animate={{ y: [0, -8, 0], rotate: [-2, 2, -2] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          className="w-36 h-36 rounded-[2.2rem] overflow-hidden shadow-2xl border-4 border-rose-100 mb-8 bg-rose-50"
        >
          <img src="/images/caught_bouquet.webp" alt="Bride Bouquet" className="w-full h-full object-cover" />
        </motion.div>

          <button
            onClick={tossBouquet}
            className="w-full py-5 bg-red-500 text-white rounded-3xl font-black text-xl shadow-xl shadow-red-100 hover:bg-red-600 transition-all active:scale-95 flex items-center justify-center gap-3"
          >
            <Play fill="currentColor" />
            {t('game.startGame')}
          </button>
        <p className="mt-4 text-slate-400 font-bold text-xs uppercase tracking-widest">{t('common.costs1Credit')}</p>
      </div>
    );
  }

  if (gameState === 'matchmaking') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center px-6">
        <div className="relative w-40 h-40 mb-8 flex items-center justify-center">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 rounded-full border-2 border-red-100"
            style={{
              background: 'conic-gradient(from 0deg, transparent 0%, transparent 70%, rgba(239, 68, 68, 0.2) 100%)'
            }}
          />
          <motion.div
            animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
            className="absolute inset-4 rounded-full border-2 border-red-400"
          />
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="bg-white p-4 rounded-full shadow-lg"
            >
              <Users size={32} className="text-red-500" />
            </motion.div>
          </div>
        </div>
        <h3 className="text-2xl font-black text-slate-800 mb-2 uppercase tracking-widest">{L('Matchmaking', 'Eşleştirme', 'Spielersuche', 'Matchmaking', 'Emparejando')}</h3>
        <motion.p 
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="text-slate-400 font-medium uppercase tracking-widest text-sm"
        >
          {L('Searching for opponent...', 'Rakip aranıyor...', 'Suche nach Gegner...', "Recherche d'un adversaire...", 'Buscando rival...')}
        </motion.p>
        
        <button
          onClick={() => setGameState('setup')}
          className="mt-12 px-8 py-3 bg-slate-100 text-slate-500 rounded-full font-bold hover:bg-slate-200 transition-colors"
        >
          {t('common.cancel')}
        </button>
      </div>
    );
  }

  return (
    <div id="game-container" className="w-full h-full flex flex-col items-center justify-center relative px-4">
      <div className="flex-1 flex flex-col items-center justify-center w-full">
        <AnimatePresence mode="wait">
          {gameState === 'idle' ? (
            <motion.div
              key="idle"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="text-center"
            >
              <motion.div
                animate={{ y: [0, -8, 0], rotate: [-2, 2, -2] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                className="w-32 h-32 mx-auto rounded-[2rem] overflow-hidden shadow-2xl border-4 border-rose-100 mb-6 bg-rose-50"
              >
                <img src="/images/caught_bouquet.webp" alt="Bride Bouquet" className="w-full h-full object-cover" />
              </motion.div>
              <h2 className="text-2xl font-black text-slate-800 uppercase tracking-widest mb-4">
                {L('Bride Bouquet Toss', 'Gelin Çiçeği Atışı', 'Brautstrauß-Wurf', 'Lancer du Bouquet', 'Lanzamiento del Ramo')}
              </h2>
              <p className="text-slate-500 font-medium mb-12">
                {gameId
                  ? L('Multiplayer Challenge', 'Çok Oyunculu Meydan Okuma', 'Mehrspieler-Herausforderung', 'Défi Multijoueur', 'Desafío Multijugador')
                  : L('Will you be the next one to get married?', 'Sıradaki evlenecek kişi sen misin?', 'Bist du als Nächstes an der Reihe zu heiraten?', 'Seras-tu la prochaine personne à te marier ?', '¿Serás la próxima persona en casarse?')}
              </p>
              
              {gameId && (
                <div className="mb-8 flex flex-wrap justify-center gap-2">
                  <div className="px-3 py-1 bg-red-100 text-red-600 rounded-full text-xs font-bold uppercase tracking-wider">
                    {user?.name} ({t('common.you')})
                  </div>
                  {multiplayerPlayers.filter(p => p.socketId !== socket?.id).map(p => (
                    <div key={p.socketId} className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold uppercase tracking-wider">
                      {p.name}
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={tossBouquet}
                disabled={gameId && !isHost}
                className={`px-12 py-4 bg-red-500 hover:bg-red-600 text-white rounded-full font-black text-xl shadow-xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {gameId && !isHost
                  ? L('WAITING FOR HOST...', 'EV SAHİBİ BEKLENİYOR...', 'WARTE AUF GASTGEBER...', "EN ATTENTE DE L'HÔTE...", 'ESPERANDO AL ANFITRIÓN...')
                  : t('game.tossBouquet')}
              </button>
              <p className="mt-4 text-slate-400 font-bold text-xs uppercase tracking-widest">{t('common.costs1Credit')}</p>
              
              {gameId && (
                <button 
                  onClick={resetGame}
                  className="mt-8 text-slate-400 font-bold text-xs uppercase tracking-widest hover:text-red-500 transition-colors"
                >
                  {L('Leave Game', 'Oyundan Ayrıl', 'Spiel verlassen', 'Quitter la partie', 'Salir del juego')}
                </button>
              )}
            </motion.div>
          ) : gameState === 'tossing' ? (
            <motion.div
              key="tossing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="overflow-hidden w-60 rounded-[3rem] shadow-2xl relative mx-auto bg-slate-100"
              >
              <video
                autoPlay
                playsInline
                onEnded={() => {
                  if (!gameId) handleVideoEnd();
                }}
                onError={() => {
                  if (!gameId) handleVideoEnd();
                }}
                className="w-full h-auto object-cover"
              >
                <source src="/videos/bride_toss.mp4" type="video/mp4" />
              </video>
              </motion.div>
              {!gameId && (
                <motion.button
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 2 }}
                  onClick={() => {
                    playClick();
                    handleVideoEnd();
                  }}
                  className="mt-5 px-5 py-2 rounded-full bg-white/80 border border-rose-100 text-rose-500 text-xs font-black uppercase tracking-widest shadow-sm hover:bg-rose-50 active:scale-95 transition-all"
                >
                  {L('Skip to Result', 'Sonuca Geç', 'Zum Ergebnis', 'Passer au résultat', 'Ver resultado')}
                </motion.button>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <div className="mb-8 w-64 h-64 mx-auto overflow-hidden rounded-[3rem] shadow-2xl border-4 border-slate-50 bg-slate-200 flex items-center justify-center">
                <img 
                  src={result === 'caught' ? "/images/caught_bouquet.webp" : "/images/missed_bouquet.webp"} 
                  alt={result || ''} 
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className={`text-3xl font-black uppercase tracking-tighter mb-2 ${result === 'caught' ? 'text-red-600' : 'text-slate-400'}`}>
                {result === 'caught'
                  ? L('You caught it!', 'Sen yakaladın!', 'Du hast ihn gefangen!', 'Tu l’as attrapé !', '¡Lo atrapaste!')
                  : (gameId && winnerName
                    ? L(`${winnerName} caught it!`, `${winnerName} yakaladı!`, `${winnerName} hat ihn gefangen!`, `${winnerName} l’a attrapé !`, `¡${winnerName} lo atrapó!`)
                    : L('Not this time!', 'Bu sefer olmadı!', 'Diesmal nicht!', 'Pas cette fois !', '¡Esta vez no!'))}
              </h3>
              <p className="text-slate-500 font-medium mb-12">
                {result === 'caught'
                  ? L('Get ready for the big day!', 'Büyük güne hazırlan!', 'Mach dich bereit für den großen Tag!', 'Prépare-toi pour le grand jour !', '¡Prepárate para el gran día!')
                  : (gameId && winnerName
                    ? L(`${winnerName} is next to get married!`, `Sıradaki düğün ${winnerName} için!`, `${winnerName} heiratet als Nächstes!`, `${winnerName} va se marier ensuite !`, `¡${winnerName} será la próxima boda!`)
                    : L('Try again!', 'Tekrar dene!', 'Versuch es nochmal!', 'Réessaie !', '¡Intenta de nuevo!'))}
              </p>
              <button
                onClick={resetGame}
                className="flex items-center gap-2 bg-slate-100 text-slate-600 px-8 py-3 rounded-full font-bold hover:bg-slate-200 transition-colors mx-auto"
              >
                <RotateCcw size={18} />
                {t('common.tryAgain')}
              </button>
              <div className="mt-4 max-w-[200px] mx-auto">
                <ShareResult gameName={getGameTitle('bride-bouquet')} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default BrideBouquetGame;
