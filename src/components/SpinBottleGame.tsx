import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2, Play, RotateCcw, Users, Sparkles, MessageCircleHeart, Flame } from 'lucide-react';
import { triggerConfetti } from '../utils/confetti';
import { useAppContext } from '../context/AppContext';
import { pickLang } from '../i18n/translations';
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

const TRUTHS_TR = [
  "Arkadaşlarından sakladığın en komik sır nedir?",
  "İlk hoşlandığın kişi kimdi?",
  "Çalma listendeki en utandırıcı şarkı hangisi?",
  "Buradaki biriyle bir günlüğüne hayatını değiştirebilsen kim olurdu?",
  "Bu hafta söylediğin en büyük beyaz yalan neydi?",
  "Gizlice sahip olduğun garip bir yetenek nedir?",
  "Şimdiye kadar yaptığın en spontane şey neydi?",
  "Yarın piyangoyu kazansan alacağın ilk saçma şey ne olurdu?"
];

const DARES_TR = [
  "10 saniye boyunca en iyi ünlü taklidini yap!",
  "Bir sonraki çevirmeye kadar farklı bir aksanla konuş!",
  "Galerindeki son fotoğrafı göster (atlamak yok!).",
  "Şu an 10 kez sevinç zıplaması yap!",
  "Odadaki herkese teşekkür eden dramatik bir 15 saniyelik Oscar konuşması yap.",
  "Grubun seçtiği komik bir pozu 15 saniye boyunca bozmadan tut!",
  "En sevdiğin şarkının nakaratını yüksek sesle söyle!",
  "Çemberdeki her oyuncuya tüm içtenliğinle bir iltifat et!"
];

const TRUTHS_DE = [
  "Was ist das lustigste Geheimnis, das du vor deinen Freunden geheim gehalten hast?",
  "Wer war dein allererster Schwarm?",
  "Welcher ist der peinlichste Song in deiner Playlist?",
  "Mit wem hier würdest du für einen Tag das Leben tauschen?",
  "Was war die größte Notlüge, die du diese Woche erzählt hast?",
  "Welches seltsame Talent hast du heimlich?",
  "Was war das Spontanste, das du je getan hast?",
  "Wenn du morgen im Lotto gewinnst, was wäre das erste Verrückte, das du kaufst?"
];

const DARES_DE = [
  "Mach 10 Sekunden lang deine beste Promi-Imitation!",
  "Sprich bis zur nächsten Runde mit einem Akzent!",
  "Zeig das letzte Foto in deiner Galerie (ohne Überspringen!).",
  "Mach jetzt sofort 10 fröhliche Hampelmänner!",
  "Halte eine dramatische 15-Sekunden-Oscar-Rede und danke allen im Raum.",
  "Lass die Gruppe eine lustige Pose aussuchen und halte sie 15 Sekunden!",
  "Sing den Refrain deines Lieblingssongs laut vor!",
  "Mach jedem Spieler in der Runde ein ehrlich gemeintes Kompliment!"
];

const TRUTHS_FR = [
  "Quel est le secret le plus drôle que tu aies caché à tes amis ?",
  "Qui a été ton tout premier coup de cœur ?",
  "Quelle est la chanson la plus embarrassante de ta playlist ?",
  "Si tu pouvais échanger ta vie avec quelqu'un ici pour une journée, qui choisirais-tu ?",
  "Quel est le plus gros mensonge innocent que tu aies dit cette semaine ?",
  "Quel talent bizarre caches-tu secrètement ?",
  "Quelle est la chose la plus spontanée que tu aies jamais faite ?",
  "Si tu gagnais au loto demain, quelle serait la première folie que tu achèterais ?"
];

const DARES_FR = [
  "Fais ta meilleure imitation de célébrité pendant 10 secondes !",
  "Parle avec un accent jusqu'au prochain tour !",
  "Montre la dernière photo de ta galerie (interdit de passer !).",
  "Fais 10 sauts étoilés de victoire tout de suite !",
  "Fais un discours dramatique des Oscars de 15 secondes en remerciant tout le monde.",
  "Laisse le groupe choisir une pose drôle et tiens-la pendant 15 secondes !",
  "Chante le refrain de ta chanson préférée à voix haute !",
  "Fais un compliment sincère à chaque joueur du cercle !"
];

const TRUTHS_ES = [
  "¿Cuál es el secreto más gracioso que le has ocultado a tus amigos?",
  "¿Quién fue tu primer amor platónico?",
  "¿Cuál es la canción más vergonzosa de tu playlist?",
  "Si pudieras cambiar de vida con alguien aquí por un día, ¿con quién sería?",
  "¿Cuál es la mayor mentira piadosa que has dicho esta semana?",
  "¿Qué talento raro tienes en secreto?",
  "¿Qué es lo más espontáneo que has hecho en tu vida?",
  "Si ganaras la lotería mañana, ¿qué sería lo primero gracioso que comprarías?"
];

const DARES_ES = [
  "¡Haz tu mejor imitación de un famoso durante 10 segundos!",
  "¡Habla con otro acento hasta el próximo giro!",
  "Muestra la última foto de tu galería (¡sin saltarla!).",
  "¡Haz 10 saltos de estrella de celebración ahora mismo!",
  "Da un discurso dramático de los Óscar de 15 segundos agradeciendo a todos.",
  "¡Deja que el grupo elija una pose graciosa y mantenla 15 segundos!",
  "¡Canta el coro de tu canción favorita en voz alta!",
  "¡Hazle un cumplido sincero a cada jugador del círculo!"
];

const SpinBottleGame: React.FC<SpinBottleGameProps> = ({ onUseCredit, onShowAd, onPlayAgainChallenge }) => {
  const { playClick, playBottleSpin, stopBottleSpin, playBottleResult, user, stopAllGameSounds, showToast, language, getGameTitle } = useAppContext();
  const L = <T,>(en: T, tr: T, de: T, fr: T, es: T) => pickLang(language, { en, tr, de, fr, es });
  const { socket, pendingMatchEvent, clearPendingMatchEvent, setWaitingForOpponent, setWaitingOpponentName } = useSocket();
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
  const [winnerSocketId, setWinnerSocketId] = useState<string | null>(null);
  const [hasPickedPrompt, setHasPickedPrompt] = useState<boolean>(true);
  const multiPlayersRef = useRef<{ name: string; socketId: string }[]>([]);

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
      setWaitingForOpponent(false);
      setWaitingOpponentName(null);
      multiPlayersRef.current = data.players.map((p: any) => ({ name: p.name, socketId: p.socketId }));
      setPlayers(data.players.map((p: any) => p.name));
      setIsGameStarted(true);
      setIsMultiplayer(true);
      setGameId(data.gameId);
      setIsMyTurn(data.turnSocketId === socket.id);
      const turnPlayer = data.players.find((p: any) => p.socketId === data.turnSocketId);
      setCurrentTurnName(turnPlayer?.name || '');
      setWinnerName(null);
      setWinnerSocketId(null);
      setHasPickedPrompt(true);
      setWinner(null);
      setWinnerSlice(null);
      setPromptCard(null);
      clearPendingMatchEvent();
    };

    if (pendingMatchEvent?.event === 'spin_bottle_started') {
      handleStarted(pendingMatchEvent.data);
    }

    const handleSpinResult = (data: any) => {
      setRotation(data.rotation);
      setIsSpinning(true);
      setPromptCard(null);
      setWinnerSlice(null);
      setHasPickedPrompt(false);
      playBottleSpin();

      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      spinTimeoutRef.current = setTimeout(() => {
        setIsSpinning(false);
        stopBottleSpin();
        const sliceIdx =
          typeof data.winnerIndex === 'number'
            ? data.winnerIndex
            : multiPlayersRef.current.findIndex(p => p.socketId === data.winnerSocketId);
        setWinner(data.winnerName);
        setWinnerName(data.winnerName);
        setWinnerSocketId(data.winnerSocketId || null);
        setWinnerSlice(sliceIdx >= 0 ? sliceIdx : null);
        setIsMyTurn(data.winnerSocketId === socket.id);
        setCurrentTurnName(data.winnerName);
        playBottleResult();
        triggerEffects();
      }, 2800);
    };

    const handlePromptSelected = (data: { type: 'truth' | 'dare'; promptIndex: number }) => {
      const list =
        data.type === 'truth'
          ? L(TRUTHS, TRUTHS_TR, TRUTHS_DE, TRUTHS_FR, TRUTHS_ES)
          : L(DARES, DARES_TR, DARES_DE, DARES_FR, DARES_ES);
      const safeIdx = Math.abs(Number(data.promptIndex) || 0) % list.length;
      setPromptCard({ type: data.type, text: list[safeIdx] });
      setHasPickedPrompt(true);
    };

    socket.on('spin_bottle_started', handleStarted);
    socket.on('spin_bottle_result', handleSpinResult);
    socket.on('spin_bottle_prompt_selected', handlePromptSelected);

    return () => {
      socket.off('spin_bottle_started', handleStarted);
      socket.off('spin_bottle_result', handleSpinResult);
      socket.off('spin_bottle_prompt_selected', handlePromptSelected);
    };
  }, [socket, playBottleSpin, stopBottleSpin, language]);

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
      showToast(L('Please enter between 2 and 14 players.', 'Lütfen 2 ile 14 arasında oyuncu girin.', 'Bitte gib zwischen 2 und 14 Spieler ein.', 'Veuillez entrer entre 2 et 14 joueurs.', 'Por favor ingresa entre 2 y 14 jugadores.'), 'error');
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
      if (winnerSocketId && !hasPickedPrompt) return;

      const activePlayers = players.slice(0, 2);
      const sliceAngle = 360 / activePlayers.length;
      const margin = sliceAngle * 0.15;
      const targetSlice = Math.floor(Math.random() * activePlayers.length);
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
    if (isMultiplayer && winnerSocketId && winnerSocketId !== socket?.id) return;
    playClick();
    const list =
      type === 'truth'
        ? L(TRUTHS, TRUTHS_TR, TRUTHS_DE, TRUTHS_FR, TRUTHS_ES)
        : L(DARES, DARES_TR, DARES_DE, DARES_FR, DARES_ES);
    const promptIndex = Math.floor(Math.random() * list.length);
    const text = list[promptIndex];
    setPromptCard({ type, text });
    setHasPickedPrompt(true);

    if (isMultiplayer && gameId) {
      socket?.emit('spin_bottle_prompt', { gameId, type, promptIndex });
    }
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
          {L('Enter Players', 'Oyuncuları Gir', 'Spieler eingeben', 'Entrer les joueurs', 'Ingresar jugadores')}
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
                placeholder={L(`Player ${index + 1}`, `Oyuncu ${index + 1}`, `Spieler ${index + 1}`, `Joueur ${index + 1}`, `Jugador ${index + 1}`)}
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
            {L('Add Player', 'Oyuncu Ekle', 'Spieler hinzufügen', 'Ajouter un joueur', 'Agregar jugador')}
          </button>
        )}

        <button
          onClick={startGame}
          className="mt-6 w-full py-4 bg-emerald-500 text-white rounded-2xl font-black shadow-lg shadow-emerald-100 hover:bg-emerald-600 transition-all active:scale-95"
        >
          {L('SAVE PLAYERS', 'OYUNCULARI KAYDET', 'SPIELER SPEICHERN', 'ENREGISTRER LES JOUEURS', 'GUARDAR JUGADORES')}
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
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              {L('Multiplayer Mode', 'Çok Oyunculu Mod', 'Mehrspielermodus', 'Mode Multijoueur', 'Modo Multijugador')}
            </span>
          </div>
          <p className="text-sm font-medium">
            {isMyTurn ? (
              <span className="inline-flex items-center gap-2 px-6 py-2 bg-emerald-500 text-white rounded-full font-black animate-pulse shadow-lg shadow-emerald-500/20">
                <Sparkles size={16} fill="white" />
                {L(`${user?.name}, YOUR MOVE NOW!`, `${user?.name}, SIRA SENDE!`, `${user?.name}, DU BIST DRAN!`, `${user?.name}, À TOI DE JOUER !`, `¡${user?.name}, ES TU TURNO!`)}
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 px-6 py-2 bg-amber-100 text-amber-700 rounded-full font-black border border-amber-200">
                {L(`${currentTurnName}, YOU ARE NEXT!`, `Sıra ${currentTurnName} oyuncusunda!`, `${currentTurnName} ist dran!`, `C'est au tour de ${currentTurnName} !`, `¡Es el turno de ${currentTurnName}!`)}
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
            !isMultiplayer || (isMyTurn && (!winnerSocketId || hasPickedPrompt))
              ? 'cursor-pointer'
              : 'cursor-not-allowed opacity-80'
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
              {L('Truth or Dare?', 'Doğruluk mu Cesaret mi?', 'Wahrheit oder Pflicht?', 'Action ou Vérité ?', '¿Verdad o Reto?')}
            </div>

            {/* Interactive Truth / Dare Card Drawer (Active ONLY for the player the bottle landed on in Multiplayer!) */}
            {(() => {
              const canPickPrompt = !isMultiplayer || winnerSocketId === socket?.id;
              return (
                <>
                  <div className="flex gap-2 justify-center mt-3">
                    <button
                      type="button"
                      disabled={!canPickPrompt}
                      onClick={() => drawPrompt('truth')}
                      className={`flex-1 py-2 px-3 rounded-xl border font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                        promptCard?.type === 'truth'
                          ? 'bg-sky-500 border-sky-500 text-white shadow-md scale-105'
                          : canPickPrompt
                          ? 'bg-sky-50 border-sky-200 text-sky-600 hover:bg-sky-100 active:scale-95'
                          : 'bg-slate-100 border-slate-200 text-slate-300 cursor-not-allowed'
                      }`}
                    >
                      <MessageCircleHeart size={14} />
                      {L('Truth', 'Doğruluk', 'Wahrheit', 'Vérité', 'Verdad')}
                    </button>
                    <button
                      type="button"
                      disabled={!canPickPrompt}
                      onClick={() => drawPrompt('dare')}
                      className={`flex-1 py-2 px-3 rounded-xl border font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                        promptCard?.type === 'dare'
                          ? 'bg-rose-500 border-rose-500 text-white shadow-md scale-105'
                          : canPickPrompt
                          ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100 active:scale-95'
                          : 'bg-slate-100 border-slate-200 text-slate-300 cursor-not-allowed'
                      }`}
                    >
                      <Flame size={14} />
                      {L('Dare', 'Cesaret', 'Pflicht', 'Action', 'Reto')}
                    </button>
                  </div>

                  {isMultiplayer && !promptCard && (
                    <p className="mt-2 text-[11px] font-bold text-amber-600">
                      {canPickPrompt
                        ? L('Pick Truth or Dare first, then spin!', 'Önce Doğruluk veya Cesaret seç, sonra şişeyi çevir!', 'Wähle zuerst Wahrheit oder Pflicht, dann drehe!', 'Choisis Vérité ou Action, puis tourne !', '¡Elige Verdad o Reto primero y luego gira!')
                        : L(`Waiting for ${winner} to pick Truth or Dare…`, `${winner} Doğruluk veya Cesaret seçiyor…`, `Warte auf ${winner} (Wahrheit oder Pflicht)…`, `${winner} choisit Vérité ou Action…`, `${winner} está eligiendo Verdad o Reto…`)}
                    </p>
                  )}
                </>
              );
            })()}

            <AnimatePresence mode="wait">
              {promptCard && (
                <motion.div
                  key={`${promptCard.type}-${promptCard.text}`}
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  className={`mt-3 p-3 rounded-2xl text-xs font-bold border shadow-sm ${
                    promptCard.type === 'truth'
                      ? 'bg-sky-50/90 border-sky-200 text-sky-900'
                      : 'bg-rose-50/90 border-rose-200 text-rose-900'
                  }`}
                >
                  <div className="text-[10px] font-black uppercase tracking-widest mb-1 opacity-75">
                    {promptCard.type === 'truth'
                      ? L('TRUTH SELECTED', 'SEÇİM: DOĞRULUK', 'WAHRHEIT GEWÄHLT', 'CHOIX : VÉRITÉ', 'ELIGIÓ: VERDAD')
                      : L('DARE SELECTED', 'SEÇİM: CESARET', 'PFLICHT GEWÄHLT', 'CHOIX : ACTION', 'ELIGIÓ: RETO')}
                  </div>
                  {promptCard.text}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-3 max-w-[180px] mx-auto">
              <ShareResult gameName={getGameTitle('spin-bottle')} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full space-y-2">
        <button
          disabled={isSpinning || (isMultiplayer && (!isMyTurn || (Boolean(winnerSocketId) && !hasPickedPrompt)))}
          onClick={spinBottle}
          className={`w-full py-4 rounded-3xl font-black text-xl flex items-center justify-center gap-3 shadow-xl transition-all active:scale-95 ${
            isSpinning || (isMultiplayer && (!isMyTurn || (Boolean(winnerSocketId) && !hasPickedPrompt)))
              ? 'bg-slate-100 text-slate-300 shadow-none cursor-not-allowed'
              : 'bg-emerald-500 text-white shadow-emerald-100 hover:bg-emerald-600'
          }`}
        >
          <Play fill="currentColor" />
          {isSpinning
            ? L('SPINNING...', 'ÇEVRİLİYOR...', 'DREHT SICH...', 'ÇA TOURNE...', 'GIRANDO...')
            : isMultiplayer
            ? isMyTurn
              ? winnerSocketId && !hasPickedPrompt
                ? L('PICK TRUTH OR DARE FIRST', 'ÖNCE DOĞRULUK / CESARET SEÇ', 'ERST WAHRHEIT / PFLICHT', 'CHOISIS VÉRITÉ / ACTION', 'ELIGE VERDAD O RETO')
                : L('YOUR TURN TO SPIN', 'ÇEVİRME SIRASI SENDE', 'DU BIST DRAN', 'À TOI DE TOURNER', 'TU TURNO DE GIRAR')
              : L(`WAITING FOR ${currentTurnName?.toUpperCase()}`, `${currentTurnName?.toUpperCase()} BEKLENİYOR`, `WARTE AUF ${currentTurnName?.toUpperCase()}`, `EN ATTENTE DE ${currentTurnName?.toUpperCase()}`, `ESPERANDO A ${currentTurnName?.toUpperCase()}`)
            : winnerName
            ? L(`${winnerName.toUpperCase()} SPIN`, `${winnerName.toUpperCase()} ÇEVİRSİN`, `${winnerName.toUpperCase()} DREHT`, `${winnerName.toUpperCase()} TOURNE`, `${winnerName.toUpperCase()} GIRA`)
            : L('SPIN BOTTLE', 'ŞİŞEYİ ÇEVİR', 'FLASCHE DREHEN', 'TOURNER LA BOUTEILLE', 'GIRAR BOTELLA')}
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
          {isMultiplayer
            ? L('Back to Menu', 'Menüye Dön', 'Zurück zum Menü', 'Retour au menu', 'Volver al menú')
            : L('Change Players', 'Oyuncuları Değiştir', 'Spieler ändern', 'Changer de joueurs', 'Cambiar jugadores')}
        </button>
      </div>
    </div>
  );
};

export default SpinBottleGame;
