import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, RotateCcw } from 'lucide-react';
import { triggerConfetti } from '../utils/confetti';
import { useAppContext } from '../context/AppContext';
import { pickLang } from '../i18n/translations';
import { hapticsService } from '../services/hapticsService';
import ShareResult from './ShareResult';

interface Magic8BallGameProps {
  onUseCredit: () => boolean;
  onShowAd: () => void;
}

interface OracleAnswer {
  text: string;
  mood: 'positive' | 'neutral' | 'negative';
}

const ORACLE_ANSWERS: OracleAnswer[] = [
  // Positive
  { text: 'IT IS CERTAIN', mood: 'positive' },
  { text: 'WITHOUT A DOUBT', mood: 'positive' },
  { text: 'YES, DEFINITELY!', mood: 'positive' },
  { text: 'SIGNS POINT TO YES', mood: 'positive' },
  { text: 'OUTLOOK GOOD', mood: 'positive' },
  { text: 'MOST LIKELY', mood: 'positive' },
  { text: 'YOU MAY RELY ON IT', mood: 'positive' },
  { text: 'AS I SEE IT, YES', mood: 'positive' },
  // Neutral
  { text: 'ASK AGAIN LATER', mood: 'neutral' },
  { text: 'REPLY HAZY, TRY AGAIN', mood: 'neutral' },
  { text: 'CANNOT PREDICT NOW', mood: 'neutral' },
  { text: 'CONCENTRATE & ASK AGAIN', mood: 'neutral' },
  // Negative
  { text: "DON'T COUNT ON IT", mood: 'negative' },
  { text: 'MY REPLY IS NO', mood: 'negative' },
  { text: 'OUTLOOK NOT SO GOOD', mood: 'negative' },
  { text: 'VERY DOUBTFUL', mood: 'negative' },
  { text: 'MY SOURCES SAY NO', mood: 'negative' },
  { text: 'NOT THIS TIME', mood: 'negative' },
];

const ORACLE_ANSWERS_TR: OracleAnswer[] = [
  // Positive
  { text: 'KESİNLİKLE EVET', mood: 'positive' },
  { text: 'ŞÜPHESİZ ÖYLE', mood: 'positive' },
  { text: 'EVET, KESİN!', mood: 'positive' },
  { text: 'İŞARETLER EVET DİYOR', mood: 'positive' },
  { text: 'GÖRÜNÜM HARİKA', mood: 'positive' },
  { text: 'BÜYÜK İHTİMALLE', mood: 'positive' },
  { text: 'BUNA GÜVENEBİLİRSİN', mood: 'positive' },
  { text: 'BANA GÖRE EVET', mood: 'positive' },
  // Neutral
  { text: 'SONRA TEKRAR SOR', mood: 'neutral' },
  { text: 'CEVAP BULANIK, TEKRAR DENE', mood: 'neutral' },
  { text: 'ŞİMDİ TAHMİN EDEMEM', mood: 'neutral' },
  { text: 'ODAKLAN VE TEKRAR SOR', mood: 'neutral' },
  // Negative
  { text: 'BUNA GÜVENME', mood: 'negative' },
  { text: 'CEVABIM HAYIR', mood: 'negative' },
  { text: 'GÖRÜNÜM PEK İYİ DEĞİL', mood: 'negative' },
  { text: 'ÇOK ŞÜPHELİ', mood: 'negative' },
  { text: 'KAYNAKLARIM HAYIR DİYOR', mood: 'negative' },
  { text: 'BU SEFER DEĞİL', mood: 'negative' },
];

const ORACLE_ANSWERS_DE: OracleAnswer[] = [
  // Positive
  { text: 'ES IST SICHER', mood: 'positive' },
  { text: 'OHNE ZWEIFEL', mood: 'positive' },
  { text: 'JA, DEFINITIV!', mood: 'positive' },
  { text: 'ZEICHEN STEHEN AUF JA', mood: 'positive' },
  { text: 'GUTE AUSSICHTEN', mood: 'positive' },
  { text: 'SEHR WAHRSCHEINLICH', mood: 'positive' },
  { text: 'VERLASS DICH DRAUF', mood: 'positive' },
  { text: 'SO WIE ICH ES SEHE: JA', mood: 'positive' },
  // Neutral
  { text: 'FRAG SPÄTER NOCHMAL', mood: 'neutral' },
  { text: 'ANTWORT UNKLAR', mood: 'neutral' },
  { text: 'JETZT NICHT VORHERSEHBAR', mood: 'neutral' },
  { text: 'KONZENTRIER DICH & FRAG NEU', mood: 'neutral' },
  // Negative
  { text: 'VERLASS DICH NICHT DRAUF', mood: 'negative' },
  { text: 'MEINE ANTWORT IST NEIN', mood: 'negative' },
  { text: 'AUSSICHTEN NICHT SO GUT', mood: 'negative' },
  { text: 'SEHR ZWEIFELHAFT', mood: 'negative' },
  { text: 'MEINE QUELLEN SAGEN NEIN', mood: 'negative' },
  { text: 'DIESMAL NICHT', mood: 'negative' },
];

const ORACLE_ANSWERS_FR: OracleAnswer[] = [
  // Positive
  { text: 'C’EST CERTAIN', mood: 'positive' },
  { text: 'SANS AUCUN DOUTE', mood: 'positive' },
  { text: 'OUI, ABSOLUMENT !', mood: 'positive' },
  { text: 'LES SIGNES DISENT OUI', mood: 'positive' },
  { text: 'TRÈS BON PRÉSAGE', mood: 'positive' },
  { text: 'TRÈS PROBABLE', mood: 'positive' },
  { text: 'TU PEUX COMPTER DESSUS', mood: 'positive' },
  { text: 'SELON MOI, OUI', mood: 'positive' },
  // Neutral
  { text: 'REDEMANDE PLUS TARD', mood: 'neutral' },
  { text: 'RÉPONSE FLOUE, RÉESSAIE', mood: 'neutral' },
  { text: 'IMPOSSIBLE À PRÉDIRE', mood: 'neutral' },
  { text: 'CONCENTRE-TOI ET REPOSE', mood: 'neutral' },
  // Negative
  { text: 'NE COMPTE PAS DESSUS', mood: 'negative' },
  { text: 'MA RÉPONSE EST NON', mood: 'negative' },
  { text: 'PEU PROMETTEUR', mood: 'negative' },
  { text: 'TRÈS DOUTEUX', mood: 'negative' },
  { text: 'MES SOURCES DISENT NON', mood: 'negative' },
  { text: 'PAS CETTE FOIS', mood: 'negative' },
];

const ORACLE_ANSWERS_ES: OracleAnswer[] = [
  // Positive
  { text: 'ES SEGURO', mood: 'positive' },
  { text: 'SIN DUDA ALGUNA', mood: 'positive' },
  { text: '¡SÍ, DEFINITIVAMENTE!', mood: 'positive' },
  { text: 'LAS SEÑALES DICEN SÍ', mood: 'positive' },
  { text: 'BUEN PRONÓSTICO', mood: 'positive' },
  { text: 'MUY PROBABLE', mood: 'positive' },
  { text: 'PUEDES CONTAR CON ELLO', mood: 'positive' },
  { text: 'COMO YO LO VEO, SÍ', mood: 'positive' },
  // Neutral
  { text: 'PREGUNTA MÁS TARDE', mood: 'neutral' },
  { text: 'RESPUESTA CONFUSA', mood: 'neutral' },
  { text: 'NO PUEDO PREDECIR AHORA', mood: 'neutral' },
  { text: 'CONCÉNTRATE Y PREGUNTA', mood: 'neutral' },
  // Negative
  { text: 'NO CUENTES CON ELLO', mood: 'negative' },
  { text: 'MI RESPUESTA ES NO', mood: 'negative' },
  { text: 'NO PINTA BIEN', mood: 'negative' },
  { text: 'MUY DUDOSO', mood: 'negative' },
  { text: 'MIS FUENTES DICEN NO', mood: 'negative' },
  { text: 'ESTA VEZ NO', mood: 'negative' },
];

const STARS = [
  { id: 0, left: '12%', top: '16%', size: 4, delay: 0 },
  { id: 1, left: '84%', top: '14%', size: 5, delay: 0.6 },
  { id: 2, left: '22%', top: '76%', size: 4, delay: 1.2 },
  { id: 3, left: '78%', top: '72%', size: 6, delay: 0.4 },
  { id: 4, left: '48%', top: '10%', size: 3, delay: 1.8 },
  { id: 5, left: '90%', top: '46%', size: 4, delay: 1.0 },
  { id: 6, left: '8%', top: '48%', size: 5, delay: 1.5 },
];

const Magic8BallGame: React.FC<Magic8BallGameProps> = ({ onUseCredit, onShowAd }) => {
  const { playClick, playWin, playLose, playBottleResult, recordGameResult, stopAllGameSounds, language, t, getGameTitle } = useAppContext();
  const L = <T,>(en: T, tr: T, de: T, fr: T, es: T) => pickLang(language, { en, tr, de, fr, es });
  const [question, setQuestion] = useState('');
  const [phase, setPhase] = useState<'idle' | 'shaking' | 'revealed'>('idle');
  const [answer, setAnswer] = useState<OracleAnswer | null>(null);

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      stopAllGameSounds();
    };
  }, []);

  const handleShake = () => {
    if (phase === 'shaking') return;

    if (!onUseCredit()) {
      onShowAd();
      return;
    }

    playClick();
    hapticsService.medium();
    setPhase('shaking');
    setAnswer(null);

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      const pool = L(ORACLE_ANSWERS, ORACLE_ANSWERS_TR, ORACLE_ANSWERS_DE, ORACLE_ANSWERS_FR, ORACLE_ANSWERS_ES);
      const picked = pool[Math.floor(Math.random() * pool.length)];
      setAnswer(picked);
      setPhase('revealed');

      if (picked.mood === 'positive') {
        playWin();
        recordGameResult(true, 'magic-8-ball');
        triggerConfetti({
          particleCount: 110,
          spread: 75,
          origin: { y: 0.55 },
          colors: ['#818cf8', '#c084fc', '#fbbf24', '#38bdf8'],
        });
      } else if (picked.mood === 'negative') {
        playLose();
        recordGameResult(false, 'magic-8-ball');
      } else {
        playBottleResult();
      }
    }, 1450);
  };

  const resetGame = () => {
    stopAllGameSounds();
    playClick();
    setPhase('idle');
    setAnswer(null);
    setQuestion('');
  };

  return (
    <div
      id="game-container"
      className="w-full h-full flex flex-col items-center justify-between py-5 px-5 relative overflow-hidden rounded-[2.8rem] bg-gradient-to-b from-indigo-950 via-slate-900 to-violet-950 border border-indigo-500/30 shadow-2xl"
    >
      {/* Twinkling Cosmic Starfield & Mystical Aura */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full blur-3xl transition-all duration-700"
          style={{
            background:
              answer?.mood === 'positive'
                ? 'radial-gradient(circle, rgba(52,211,153,0.32) 0%, rgba(129,140,248,0.22) 55%, rgba(0,0,0,0) 75%)'
                : answer?.mood === 'negative'
                ? 'radial-gradient(circle, rgba(244,63,94,0.28) 0%, rgba(139,92,246,0.18) 55%, rgba(0,0,0,0) 75%)'
                : 'radial-gradient(circle, rgba(139,92,246,0.34) 0%, rgba(56,189,248,0.16) 55%, rgba(0,0,0,0) 75%)',
          }}
        />
        {STARS.map(star => (
          <motion.div
            key={star.id}
            animate={{ opacity: [0.2, 0.95, 0.2], scale: [0.8, 1.3, 0.8] }}
            transition={{ duration: 2.6, delay: star.delay, repeat: Infinity, ease: 'easeInOut' }}
            style={{ left: star.left, top: star.top, width: star.size, height: star.size }}
            className="absolute rounded-full bg-indigo-200 shadow-[0_0_8px_2px_rgba(199,210,254,0.8)]"
          />
        ))}
      </div>

      {/* Optional Question Input */}
      <div className="w-full max-w-xs relative z-10">
        {phase === 'idle' ? (
          <input
            type="text"
            value={question}
            onChange={e => setQuestion(e.target.value)}
            maxLength={64}
            placeholder={L('Ask a yes/no question (optional)...', 'Evet/hayır sorusu sor (isteğe bağlı)...', 'Stelle eine Ja/Nein-Frage (optional)...', 'Pose une question oui/non (facultatif)...', 'Haz una pregunta de sí o no (opcional)...')}
            className="w-full px-4 py-3 rounded-2xl bg-white/10 border border-indigo-400/30 text-white placeholder:text-indigo-200/50 text-xs font-bold text-center focus:outline-none focus:border-violet-400 backdrop-blur-md transition-colors"
          />
        ) : (
          <div className="h-10 flex items-center justify-center">
            {question.trim() && (
              <p className="text-xs font-bold text-indigo-200/90 italic truncate max-w-full px-3">
                "{question.trim()}"
              </p>
            )}
          </div>
        )}
      </div>

      {/* Centerpiece: Glossy Obsidian 3D Magic 8-Ball */}
      <div className="relative flex items-center justify-center my-2 z-10">
        <motion.div
          onClick={phase === 'idle' ? handleShake : undefined}
          animate={
            phase === 'shaking'
              ? {
                  x: [0, -18, 18, -16, 16, -12, 12, -6, 6, 0],
                  y: [0, -14, 10, -12, 12, -8, 8, -4, 4, 0],
                  rotate: [0, -14, 14, -12, 12, -8, 8, -4, 4, 0],
                  scale: [1, 1.05, 0.97, 1.05, 0.97, 1.03, 1],
                }
              : {
                  y: [0, -8, 0],
                  rotate: [0, 1.5, -1.5, 0],
                  scale: 1,
                }
          }
          transition={
            phase === 'shaking'
              ? { duration: 1.4, ease: 'easeInOut' }
              : { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }
          }
          whileTap={phase === 'idle' ? { scale: 0.94 } : undefined}
          className={`relative w-60 h-60 flex items-center justify-center select-none ${
            phase === 'idle' ? 'cursor-pointer' : ''
          }`}
        >
          {/* Base Obsidian Sphere Sprite */}
          <img
            src="/images/magic_8_ball.webp"
            alt="Magic 8-Ball"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.65)]"
          />

          {/* Mystical Deep-Liquid Window Overlay on Reveal / Shaking */}
          <AnimatePresence>
            {(phase === 'shaking' || phase === 'revealed') && (
              <motion.div
                initial={{ opacity: 0, scale: 0.65 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.65 }}
                transition={{ duration: 0.35 }}
                className="absolute w-[118px] h-[118px] rounded-full flex items-center justify-center overflow-hidden border-[3px] border-indigo-400/50 shadow-[inset_0_0_24px_rgba(0,0,0,0.95),0_0_18px_rgba(99,102,241,0.4)]"
                style={{
                  background: 'radial-gradient(circle at 40% 35%, #1e1b4b 0%, #090d26 65%, #020617 100%)',
                }}
              >
                {/* Swirling dark blue liquid mist while shaking */}
                {phase === 'shaking' && (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1.0, repeat: Infinity, ease: 'linear' }}
                    className="w-20 h-20 rounded-full border-2 border-dashed border-indigo-400/50 flex items-center justify-center"
                  >
                    <Sparkles size={24} className="text-violet-300 animate-pulse" />
                  </motion.div>
                )}

                {/* Classic Floating Blue Triangle Rising from Liquid */}
                {phase === 'revealed' && answer && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.35, rotate: -22, y: 12 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0, y: 0 }}
                    transition={{ duration: 0.65, ease: 'easeOut' }}
                    className="relative w-[96px] h-[96px] flex items-center justify-center"
                  >
                    <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full drop-shadow-[0_0_10px_rgba(99,102,241,0.85)]">
                      <defs>
                        <linearGradient id="triGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor={answer.mood === 'positive' ? '#10b981' : answer.mood === 'negative' ? '#e11d48' : '#4f46e5'} />
                          <stop offset="100%" stopColor="#1e1b4b" />
                        </linearGradient>
                      </defs>
                      <polygon
                        points="50,10 92,84 8,84"
                        fill="url(#triGrad)"
                        stroke="rgba(199,210,254,0.65)"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="relative z-10 text-[9px] font-black text-white text-center uppercase leading-tight px-3 mt-5 tracking-wide drop-shadow">
                      {answer.text}
                    </span>
                  </motion.div>
                )}

                {/* Glass reflection dome */}
                <div className="absolute top-1 left-3 right-3 h-7 rounded-full bg-gradient-to-b from-white/25 to-transparent pointer-events-none" />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Bottom Action Controls */}
      <div className="w-full max-w-xs flex flex-col items-center gap-3 relative z-10">
        {phase === 'revealed' && answer ? (
          <>
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`text-lg font-black uppercase tracking-wider text-center ${
                answer.mood === 'positive'
                  ? 'text-emerald-300'
                  : answer.mood === 'negative'
                  ? 'text-rose-300'
                  : 'text-indigo-200'
              }`}
            >
              {answer.text}
            </motion.div>
            <button
              onClick={resetGame}
              className="w-full py-3.5 rounded-2xl bg-white/15 hover:bg-white/20 text-white border border-white/20 font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <RotateCcw size={16} />
              {L('Ask Another Question', 'Başka Bir Soru Sor', 'Noch eine Frage stellen', 'Poser une autre question', 'Hacer otra pregunta')}
            </button>
            <div className="w-full max-w-[200px]">
              <ShareResult gameName={getGameTitle('magic-8-ball')} />
            </div>
          </>
        ) : (
          <>
            <button
              disabled={phase === 'shaking'}
              onClick={handleShake}
              className={`w-full py-4 rounded-2xl font-black text-lg uppercase tracking-widest flex items-center justify-center gap-2 shadow-xl transition-all active:scale-95 ${
                phase === 'shaking'
                  ? 'bg-indigo-900/60 text-indigo-300/60 cursor-not-allowed'
                  : 'bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-400 hover:to-indigo-400 text-white shadow-violet-900/50'
              }`}
            >
              <Sparkles size={18} />
              {phase === 'shaking'
                ? L('CONSULTING FATE...', 'KADERE DANIŞILIYOR...', 'ORAKEL WIRD BEFRAGT...', 'CONSULTATION DU DESTIN...', 'CONSULTANDO AL DESTINO...')
                : t('game.shakeBall')}
            </button>
            <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-300/60">
              {t('common.costs1Credit')}
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default Magic8BallGame;
