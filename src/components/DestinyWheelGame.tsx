import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Sparkles, Trophy, Lock, Gem, X, Check } from 'lucide-react';
import { triggerConfetti } from '../utils/confetti';
import { useAppContext } from '../context/AppContext';
import { Language, pickLang } from '../i18n/translations';
import { playDestinySliceSound, stopDestinySliceSound } from '../utils/destinySounds';
import ShareResult from './ShareResult';
import GifCanvasPlayer from './GifCanvasPlayer';

interface DestinyWheelGameProps {
  onUseCredit: () => boolean;
  onShowAd: () => void;
}

export interface DestinySlice {
  id: string;
  image: string;
  revealGif?: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  weight: number;
  gradHighlight: string;
  gradMid: string;
  gradDeep: string;
  polarity: 'positive' | 'negative' | 'mystery';
  isJackpot?: boolean;
  shortLabel: Record<Language, string>;
  title: Record<Language, string>;
  message: Record<Language, string>;
}

export const DESTINY_WHEEL_COST = 25;
const COLLECTION_KEY = 'lucky_or_not_destiny_wheel_collection';

export const DESTINY_SLICES: DestinySlice[] = [
  {
    id: 'thief',
    image: '/images/destiny_wheel/thief.jpg',
    rarity: 'common',
    weight: 15,
    gradHighlight: '#cbd5e1',
    gradMid: '#64748b',
    gradDeep: '#1e293b',
    polarity: 'negative',
    shortLabel: { en: 'WALLET', tr: 'CÜZDAN', de: 'DIEB', fr: 'VOL', es: 'ROBO' },
    title: {
      en: 'PICKPOCKET!',
      tr: 'CÜZDAN GİTTİ!',
      de: 'TASCHENDIEB!',
      fr: 'PICKPOCKET !',
      es: '¡CARTERISTA!',
    },
    message: {
      en: 'You got distracted in the crowd and a thief snatched your wallet!',
      tr: 'Kalabalıkta dikkatsiz davrandın, hırsız cüzdanını kaptı!',
      de: 'In der Menge warst du unachtsam – ein Dieb hat deine Geldbörse geschnappt!',
      fr: 'Tu as été distrait dans la foule et un voleur a pris ton portefeuille !',
      es: '¡Te distrajiste en la multitud y un ladrón se llevó tu billetera!',
    },
  },
  {
    id: 'proposal',
    image: '/images/destiny_wheel/proposal.jpg',
    rarity: 'rare',
    weight: 9,
    gradHighlight: '#fb7185',
    gradMid: '#e11d48',
    gradDeep: '#6b0f2b',
    polarity: 'positive',
    shortLabel: { en: 'RING', tr: 'TEKLİF', de: 'ANTRAG', fr: 'BAGUE', es: 'ANILLO' },
    title: {
      en: 'PROPOSAL DAY!',
      tr: 'EVLİLİK TEKLİFİ!',
      de: 'HEIRATSANTRAG!',
      fr: 'DEMANDE EN MARIAGE !',
      es: '¡PROPUESTA DE MATRIMONIO!',
    },
    message: {
      en: 'Today is a wonderful day for a marriage proposal.',
      tr: 'Bugün evlilik teklifi için güzel bir gün.',
      de: 'Heute ist ein wunderbarer Tag für einen Heiratsantrag.',
      fr: 'Aujourd’hui est une belle journée pour une demande en mariage.',
      es: 'Hoy es un gran día para una propuesta de matrimonio.',
    },
  },
  {
    id: 'flowerpot',
    image: '/images/destiny_wheel/flowerpot.jpg',
    rarity: 'common',
    weight: 15,
    gradHighlight: '#fdba74',
    gradMid: '#ea580c',
    gradDeep: '#7c2d12',
    polarity: 'negative',
    shortLabel: { en: 'BONK!', tr: 'SAKSI', de: 'TOPF', fr: 'POT', es: 'MACETA' },
    title: {
      en: 'BONK! MEMORY LOSS!',
      tr: 'SAKSI DÜŞTÜ!',
      de: 'BLUMENTOPF!',
      fr: 'POT DE FLEURS !',
      es: '¡MACETA EN LA CABEZA!',
    },
    message: {
      en: 'A flowerpot fell on your head — wait, what was your name again?',
      tr: 'Başına saksı düştü, kısa süreli hafıza kaybı yaşadın!',
      de: 'Ein Blumentopf fiel auf deinen Kopf – Moment, wie war noch dein Name?',
      fr: 'Un pot de fleurs t’est tombé sur la tête — attends, tu t’appelles comment déjà ?',
      es: '¡Te cayó una maceta en la cabeza y perdiste la memoria por un segundo!',
    },
  },
  {
    id: 'car',
    image: '/images/destiny_wheel/car.jpg',
    revealGif: '/images/destiny_wheel/sports_car.gif',
    rarity: 'epic',
    weight: 10,
    gradHighlight: '#6ee7b7',
    gradMid: '#16a34a',
    gradDeep: '#14532d',
    polarity: 'positive',
    shortLabel: { en: 'CAR', tr: 'ARABA', de: 'AUTO', fr: 'VOITURE', es: 'AUTO' },
    title: {
      en: 'SPORTS CAR!',
      tr: 'SPOR ARABA!',
      de: 'SPORTWAGEN!',
      fr: 'VOITURE DE SPORT !',
      es: '¡AUTO DEPORTIVO!',
    },
    message: {
      en: 'You won a brand-new luxury sports car in the shopping mall raffle!',
      tr: 'AVM alışveriş çekilişinden süper bir spor araba kazandın!',
      de: 'Du hast bei der Verlosung im Einkaufszentrum einen Sportwagen gewonnen!',
      fr: 'Tu as gagné une superbe voiture de sport à la tombola du centre commercial !',
      es: '¡Ganaste un auto deportivo de lujo en el sorteo del centro comercial!',
    },
  },
  {
    id: 'jackpot',
    image: '/images/destiny_wheel/jackpot.webp',
    rarity: 'legendary',
    weight: 2,
    gradHighlight: '#fef08a',
    gradMid: '#f59e0b',
    gradDeep: '#92400e',
    polarity: 'positive',
    isJackpot: true,
    shortLabel: { en: 'JACKPOT', tr: 'JACKPOT', de: 'JACKPOT', fr: 'JACKPOT', es: 'PREMIO' },
    title: {
      en: 'LOTTERY JACKPOT!',
      tr: 'BÜYÜK İKRAMİYE!',
      de: 'LOTTO-JACKPOT!',
      fr: 'JACKPOT LOTO !',
      es: '¡PREMIO MAYOR!',
    },
    message: {
      en: 'JACKPOT! Thank goodness you played those lucky numbers in the lottery!',
      tr: 'JACKPOT! İyi ki o şanslı sayılara loto oynamışsın!',
      de: 'JACKPOT! Zum Glück hast du genau diese Glückszahlen im Lotto gespielt!',
      fr: 'JACKPOT ! Heureusement que tu as joué ces numéros chance au loto !',
      es: '¡PREMIO MAYOR! ¡Qué bueno que jugaste esos números de la suerte en la lotería!',
    },
  },
  {
    id: 'manhole',
    image: '/images/destiny_wheel/manhole.jpg',
    rarity: 'common',
    weight: 15,
    gradHighlight: '#e2e8f0',
    gradMid: '#94a3b8',
    gradDeep: '#334155',
    polarity: 'negative',
    shortLabel: { en: 'MANHOLE', tr: 'RÖGAR', de: 'GULLI', fr: 'ÉGOUT', es: 'TAPA' },
    title: {
      en: 'OPEN MANHOLE!',
      tr: 'AÇIK RÖGAR!',
      de: 'OFFENER GULLI!',
      fr: 'BOUCHE D’ÉGOUT !',
      es: '¡ALCANTARILLA ABIERTA!',
    },
    message: {
      en: 'Watch your step! Someone forgot to close the metal street manhole cover!',
      tr: 'Yolda dikkatli yürü! Metal rögar kapağını kapatmayı unutmuşlar, hiç görmedin!',
      de: 'Pass auf, wo du hintrittst! Jemand hat vergessen, den Gullideckel zu schließen!',
      fr: 'Regarde où tu marches ! Quelqu’un a oublié de refermer la plaque d’égout !',
      es: '¡Fíjate por dónde caminas! ¡Olvidaron cerrar la tapa metálica de la alcantarilla!',
    },
  },
  {
    id: 'storm',
    image: '/images/destiny_wheel/storm.jpg',
    revealGif: '/images/destiny_wheel/rainy.gif',
    rarity: 'common',
    weight: 15,
    gradHighlight: '#7dd3fc',
    gradMid: '#2563eb',
    gradDeep: '#1e3a8a',
    polarity: 'negative',
    shortLabel: { en: 'STORM', tr: 'FIRTINA', de: 'GEWITTER', fr: 'ORAGE', es: 'TORMENTA' },
    title: {
      en: 'THUNDERSTORM!',
      tr: 'YAĞMUR & ŞİMŞEK!',
      de: 'GEWITTER!',
      fr: 'ORAGE ÉCLAIR !',
      es: '¡TORMENTA!',
    },
    message: {
      en: 'Rain and lightning! Why didn’t you check the weather before going out?',
      tr: 'Yağmur ve şimşek! Dışarı çıkmadan hava durumuna neden bakmadın?',
      de: 'Regen und Blitz! Warum hast du vor dem Rausgehen nicht den Wetterbericht geprüft?',
      fr: 'Pluie et éclairs ! Pourquoi n’as-tu pas regardé la météo avant de sortir ?',
      es: '¡Lluvia y relámpagos! ¿Por qué no revisaste el clima antes de salir?',
    },
  },
  {
    id: 'ufo',
    image: '/images/destiny_wheel/ufo.jpg',
    rarity: 'rare',
    weight: 8,
    gradHighlight: '#d8b4fe',
    gradMid: '#9333ea',
    gradDeep: '#4c1d95',
    polarity: 'mystery',
    shortLabel: { en: 'UFO', tr: 'UFO', de: 'UFO', fr: 'OVNI', es: 'OVNI' },
    title: {
      en: 'ALIEN COFFEE?',
      tr: 'UZAYLI KAHVESİ?',
      de: 'ALIEN-KAFFEE?',
      fr: 'CAFÉ EXTRATERRESTRE ?',
      es: '¿CAFÉ ALIENÍGENA?',
    },
    message: {
      en: 'An alien in a UFO just invited you for coffee… honestly, better not go!',
      tr: 'Bir uzaylı sana kahve içme teklifinde bulundu… bence gitme!',
      de: 'Ein Alien aus einem UFO hat dich auf einen Kaffee eingeladen… geh lieber nicht hin!',
      fr: 'Un extraterrestre t’a invité à prendre un café… franchement, n’y va pas !',
      es: 'Un extraterrestre te invitó a tomar un café… ¡mejor no vayas!',
    },
  },
  {
    id: 'love',
    image: '/images/destiny_wheel/love.jpg',
    rarity: 'rare',
    weight: 9,
    gradHighlight: '#f9a8d4',
    gradMid: '#db2777',
    gradDeep: '#831843',
    polarity: 'positive',
    shortLabel: { en: 'LOVE', tr: 'AŞK', de: 'LIEBE', fr: 'AMOUR', es: 'AMOR' },
    title: {
      en: 'TRUE LOVE?',
      tr: 'HAYATININ AŞKI?',
      de: 'GROSSE LIEBE?',
      fr: 'LE GRAND AMOUR ?',
      es: '¿AMOR DE TU VIDA?',
    },
    message: {
      en: 'Your heart is racing… could this be the love of your life?',
      tr: 'Kalbin küt küt atıyor… Yoksa o hayatının aşkı mı?',
      de: 'Dein Herz schlägt wie wild… ist das etwa die Liebe deines Lebens?',
      fr: 'Ton cœur bat la chamade… serait-ce l’amour de ta vie ?',
      es: 'Tu corazón late a mil… ¿será el amor de tu vida?',
    },
  },
  {
    id: 'genie',
    image: '/images/destiny_wheel/genie.jpg',
    revealGif: '/images/destiny_wheel/genie.gif',
    rarity: 'legendary',
    weight: 2,
    gradHighlight: '#67e8f9',
    gradMid: '#0891b2',
    gradDeep: '#164e63',
    polarity: 'positive',
    shortLabel: { en: 'GENIE', tr: 'CİN', de: 'GEIST', fr: 'GÉNIE', es: 'GENIO' },
    title: {
      en: 'MAGIC GENIE!',
      tr: 'LAMBADAKİ CİN!',
      de: 'FLASCHENGEIST!',
      fr: 'GÉNIE DE LA LAMPE !',
      es: '¡GENIO DE LA LÁMPARA!',
    },
    message: {
      en: 'The genie of the lamp has awakened: "Ask me for anything you wish!"',
      tr: 'Lambadaki cin uyandı: "Dile benden ne dilersen!"',
      de: 'Der Geist aus der Lampe ist erwacht: „Wünsch dir, was immer du willst!“',
      fr: 'Le génie de la lampe s’est réveillé : « Fais le vœu que tu veux ! »',
      es: 'El genio de la lámpara despertó: "¡Pídeme lo que desees!"',
    },
  },
];

// Per-slice 3D reveal showcase effects (particles + custom 3D motion)
const SLICE_FX: Record<
  string,
  {
    particles: string[];
    rayColor: string;
    ringColor: string;
    motion: any;
    transition: any;
    specialBg?: 'storm' | 'ufo';
  }
> = {
  thief: {
    particles: ['💸', '💰', '💨', '💸', '🏃', '💸'],
    rayColor: 'rgba(244,63,94,0.45)',
    ringColor: 'border-rose-400',
    motion: { x: [0, -14, 14, -10, 10, -4, 0], rotateZ: [0, -7, 7, -4, 4, 0] },
    transition: { duration: 1.1, repeat: Infinity, repeatDelay: 0.6 },
  },
  proposal: {
    particles: ['💍', '✨', '💖', '✨', '💎', '🌹'],
    rayColor: 'rgba(251,113,133,0.55)',
    ringColor: 'border-rose-300',
    motion: { rotateY: [-12, 12, -12], scale: [1, 1.07, 1] },
    transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
  },
  flowerpot: {
    particles: ['💫', '⭐', '🌸', '💫', '⭐', '🪴'],
    rayColor: 'rgba(251,146,60,0.5)',
    ringColor: 'border-orange-400',
    motion: { rotateZ: [0, -14, 12, -9, 7, 0], y: [0, 8, -4, 0] },
    transition: { duration: 1.3, repeat: Infinity, repeatDelay: 0.4 },
  },
  car: {
    particles: ['🏎️', '🏆', '✨', '🔥', '✨', '🎉'],
    rayColor: 'rgba(52,211,153,0.55)',
    ringColor: 'border-emerald-300',
    motion: { x: [-8, 8, -5, 5, 0], scale: [1, 1.08, 1] },
    transition: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' },
  },
  jackpot: {
    particles: ['💰', '🪙', '⭐', '🏆', '💎', '✨'],
    rayColor: 'rgba(250,204,21,0.7)',
    ringColor: 'border-amber-300',
    motion: { rotateY: [-15, 15, -15], scale: [1, 1.12, 1] },
    transition: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
  },
  manhole: {
    particles: ['⚠️', '🕳️', '💨', '⚠️', '🚧', '💫'],
    rayColor: 'rgba(148,163,184,0.45)',
    ringColor: 'border-amber-400',
    motion: { y: [-18, 14, -6, 0], rotateX: [12, -10, 0] },
    transition: { duration: 1.2, repeat: Infinity, repeatDelay: 0.6 },
  },
  storm: {
    particles: ['⚡', '💧', '⛈️', '⚡', '💧', '🌧️'],
    rayColor: 'rgba(96,165,250,0.55)',
    ringColor: 'border-sky-300',
    motion: { x: [0, -6, 6, -4, 4, 0], scale: [1, 1.05, 0.98, 1] },
    transition: { duration: 0.85, repeat: Infinity, repeatDelay: 0.7 },
    specialBg: 'storm',
  },
  ufo: {
    particles: ['🛸', '☕', '👽', '✨', '💚', '🛸'],
    rayColor: 'rgba(74,222,128,0.55)',
    ringColor: 'border-emerald-400',
    motion: { y: [-10, 10, -10], rotateZ: [-6, 6, -6] },
    transition: { duration: 2.0, repeat: Infinity, ease: 'easeInOut' },
    specialBg: 'ufo',
  },
  love: {
    particles: ['❤️', '💖', '✨', '💕', '❤️', '💘'],
    rayColor: 'rgba(244,114,182,0.6)',
    ringColor: 'border-pink-300',
    motion: { scale: [1, 1.18, 1.03, 1.22, 1] },
    transition: { duration: 1.15, repeat: Infinity, ease: 'easeInOut' },
  },
  genie: {
    particles: ['🧞', '✨', '🌟', '💫', '🔮', '✨'],
    rayColor: 'rgba(34,211,238,0.6)',
    ringColor: 'border-cyan-300',
    motion: { y: [-12, 6, -12], rotateY: [-14, 14, -14] },
    transition: { duration: 2.3, repeat: Infinity, ease: 'easeInOut' },
  },
};

// Rim diamond jewel positions matching the Mystic Prize Wheel style (every 45°, skipping 0° which is the top cyan pointer)
const RIM_JEWELS = [
  { deg: 45, color: '#f59e0b', inner: '#fef08a' },
  { deg: 90, color: '#22c55e', inner: '#bbf7d0' },
  { deg: 135, color: '#f59e0b', inner: '#fef08a' },
  { deg: 180, color: '#a855f7', inner: '#e9d5ff' },
  { deg: 225, color: '#f59e0b', inner: '#fef08a' },
  { deg: 270, color: '#ef4444', inner: '#fecaca' },
  { deg: 315, color: '#f59e0b', inner: '#fef08a' },
];

const DestinyWheelGame: React.FC<DestinyWheelGameProps> = ({ onUseCredit, onShowAd }) => {
  const {
    playWin,
    playLose,
    playJackpot,
    playClick,
    playWheelSpin,
    stopWheelSpin,
    playBottleResult,
    recordGameResult,
    stopAllGameSounds,
    soundVolume,
    gems,
    destinyWheelUnlocked,
    destinyWheelTrialUsed,
    unlockDestinyWheel,
    markDestinyWheelTrialUsed,
    setShopModalOpen,
    showToast,
    language,
    t,
  } = useAppContext();

  const L = <T,>(en: T, tr: T, de: T, fr: T, es: T) => pickLang(language, { en, tr, de, fr, es });

  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<DestinySlice | null>(null);
  const [isNewDiscovery, setIsNewDiscovery] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [flashMood, setFlashMood] = useState<'positive' | 'negative' | 'mystery' | null>(null);
  const [showCollection, setShowCollection] = useState(false);
  const [fullscreenSlice, setFullscreenSlice] = useState<DestinySlice | null>(null);
  const [showUnlockModal, setShowUnlockModal] = useState(false);

  const [collected, setCollected] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(COLLECTION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const spinTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const effectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSliceIndexRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      if (effectTimeoutRef.current) clearTimeout(effectTimeoutRef.current);
      stopWheelSpin();
      stopDestinySliceSound();
    };
  }, [stopWheelSpin]);

  const canUseFreeTrial = !destinyWheelUnlocked && !destinyWheelTrialUsed;
  const isLocked = !destinyWheelUnlocked && destinyWheelTrialUsed;
  const sliceAngle = 360 / DESTINY_SLICES.length; // 36 deg

  const handleUnlock = () => {
    playClick();
    if (gems < DESTINY_WHEEL_COST) {
      setShowUnlockModal(false);
      setShopModalOpen(true);
      showToast(
        L(
          `You need ${DESTINY_WHEEL_COST} Gems to unlock Destiny Wheel.`,
          `Kader Çarkı'nı açmak için ${DESTINY_WHEEL_COST} Elmas gerekiyor.`,
          `Du brauchst ${DESTINY_WHEEL_COST} Edelsteine für das Schicksalsrad.`,
          `Il faut ${DESTINY_WHEEL_COST} Gemmes pour débloquer la Roue du Destin.`,
          `Necesitas ${DESTINY_WHEEL_COST} Gemas para desbloquear la Ruleta del Destino.`
        ),
        'error'
      );
      return;
    }

    const ok = unlockDestinyWheel();
    if (ok) {
      setShowUnlockModal(false);
      triggerConfetti({
        particleCount: 140,
        spread: 90,
        origin: { y: 0.55 },
        colors: ['#fbbf24', '#38bdf8', '#a855f7', '#ffffff'],
      });
      showToast(
        L(
          'Destiny Wheel unlocked permanently!',
          'Kader Çarkı kalıcı olarak açıldı!',
          'Schicksalsrad dauerhaft freigeschaltet!',
          'Roue du Destin débloquée définitivement !',
          '¡Ruleta del Destino desbloqueada para siempre!'
        ),
        'success'
      );
    }
  };

  // Show blur + pulsing buy overlay whenever trial was already used, wheel is locked, and no active trial result/spin is showing
  const showLockedBlurOverlay = isLocked && !isSpinning && !result;

  const spinWheel = () => {
    if (isSpinning) return;

    if (isLocked) {
      handleUnlock();
      return;
    }

    const usingTrial = canUseFreeTrial;
    if (!usingTrial) {
      if (!onUseCredit()) {
        onShowAd();
        return;
      }
    } else {
      markDestinyWheelTrialUsed();
    }

    stopAllGameSounds();
    stopDestinySliceSound();
    setIsSpinning(true);
    setResult(null);
    setIsNewDiscovery(false);
    setIsShaking(false);
    setFlashMood(null);
    playWheelSpin();

    // Weighted rarity selection (Common 60%, Rare 26%, Epic 10%, Legendary 4%), never repeating previous slice
    const candidateIndices = DESTINY_SLICES.map((_, idx) => idx).filter(
      (idx) => DESTINY_SLICES.length <= 1 || idx !== lastSliceIndexRef.current
    );
    const totalWeight = candidateIndices.reduce((sum, idx) => sum + DESTINY_SLICES[idx].weight, 0);
    let roll = Math.random() * totalWeight;
    let targetIndex = candidateIndices[0];
    for (const idx of candidateIndices) {
      roll -= DESTINY_SLICES[idx].weight;
      if (roll <= 0) {
        targetIndex = idx;
        break;
      }
    }
    lastSliceIndexRef.current = targetIndex;
    const extraSpins = 6 + Math.floor(Math.random() * 4);
    // Top 12 o'clock pointer: slice i center is at i * sliceAngle clockwise from top.
    // Rotating wheel by (360 - i * sliceAngle) brings slice i center directly under the 12 o'clock pointer!
    const desiredMod = (360 - ((targetIndex * sliceAngle) % 360)) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (desiredMod - currentMod + 360) % 360;
    const jitter = (Math.random() - 0.5) * (sliceAngle * 0.42);
    const nextRotation = rotation + extraSpins * 360 + delta + jitter;

    setRotation(nextRotation);

    if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
    spinTimeoutRef.current = setTimeout(() => {
      stopWheelSpin();
      setIsSpinning(false);

      const landed = DESTINY_SLICES[targetIndex];
      setResult(landed);
      setFlashMood(landed.polarity);

      // Update Destiny Collection
      setCollected(prev => {
        if (prev.includes(landed.id)) {
          setIsNewDiscovery(false);
          return prev;
        }
        setIsNewDiscovery(true);
        const next = [...prev, landed.id];
        try {
          localStorage.setItem(COLLECTION_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });

      // Play custom tailored SFX for each of the 10 slices!
      playDestinySliceSound(landed.id, soundVolume);

      if (landed.polarity === 'positive') {
        recordGameResult(true, 'wheel');
        if (landed.isJackpot) {
          // Massive multi-wave golden coin & money celebration!
          triggerConfetti({
            particleCount: 180,
            spread: 110,
            origin: { y: 0.45 },
            colors: ['#fbbf24', '#fef08a', '#f59e0b', '#22c55e', '#ffffff'],
          });
          setTimeout(() => {
            triggerConfetti({
              particleCount: 140,
              spread: 130,
              origin: { x: 0.2, y: 0.2 },
              colors: ['#fbbf24', '#facc15', '#4ade80', '#ffffff'],
            });
            triggerConfetti({
              particleCount: 140,
              spread: 130,
              origin: { x: 0.8, y: 0.2 },
              colors: ['#fbbf24', '#facc15', '#4ade80', '#ffffff'],
            });
          }, 420);
        } else {
          triggerConfetti({
            particleCount: 105,
            spread: 80,
            origin: { y: 0.58 },
            colors: ['#fbbf24', '#ec4899', '#38bdf8', '#34d399'],
          });
        }
      } else if (landed.polarity === 'negative') {
        recordGameResult(false, 'wheel');
        setIsShaking(true);
        if (effectTimeoutRef.current) clearTimeout(effectTimeoutRef.current);
        effectTimeoutRef.current = setTimeout(() => setIsShaking(false), 550);
      } else {
        // Mystery UFO
        triggerConfetti({
          particleCount: 65,
          spread: 70,
          origin: { y: 0.55 },
          colors: ['#a855f7', '#22d3ee', '#4ade80'],
        });
      }
    }, 3100);
  };

  const resetSpin = () => {
    stopAllGameSounds();
    stopDestinySliceSound();
    playClick();
    setResult(null);
    setIsNewDiscovery(false);
    setFlashMood(null);
  };

  const wheelName = L('Destiny Wheel', 'Kader Çarkı', 'Schicksalsrad', 'Roue du Destin', 'Ruleta del Destino');

  return (
    <div id="destiny-wheel-container" className={`w-full flex flex-col items-center justify-center relative px-2 ${result ? 'invisible' : ''}`}>
      {/* Top Status Strip: Collection + Free Trial / Lock Badge */}
      <div className="flex items-center justify-center gap-2 mb-3 flex-wrap">
        <button
          type="button"
          onClick={() => {
            playClick();
            setShowCollection(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-purple-950/90 hover:bg-purple-900 border border-amber-300/60 text-amber-200 text-xs font-black tracking-wide shadow-md transition-all active:scale-95"
        >
          <Trophy size={13} className="text-amber-400" />
          {t('luckyImage.collection', { count: collected.length, total: DESTINY_SLICES.length })}
        </button>

        {canUseFreeTrial && (
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-700 text-[11px] font-black uppercase tracking-wider">
            <Sparkles size={12} />
            {L('1 Free Trial', '1 Ücretsiz Deneme', '1 Gratis-Test', '1 Essai Gratuit', '1 Prueba Gratis')}
          </span>
        )}

        {isLocked && (
          <button
            type="button"
            onClick={() => {
              playClick();
              setShowUnlockModal(true);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white text-[11px] font-black uppercase tracking-wider shadow-sm active:scale-95 transition-transform"
          >
            <Lock size={11} />
            {DESTINY_WHEEL_COST} 💎
          </button>
        )}
      </div>

      {/* Mystic Prize Wheel Assembly (No remounting key! Softly blurred when locked after free trial) */}
      <div className="relative w-full flex flex-col items-center">
        <div className={`w-full flex flex-col items-center transition-all duration-300 ${showLockedBlurOverlay ? 'blur-[3.5px] opacity-75 pointer-events-none select-none' : ''}`}>
      <motion.div
        animate={isShaking ? { x: [0, -10, 10, -8, 8, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.48, ease: 'easeInOut' }}
        className="relative w-[min(358px,88vw)] h-[min(358px,88vw)] mb-5 flex items-center justify-center shrink-0"
      >
        {/* Dynamic Outcome Aura Glow */}
        <AnimatePresence>
          {flashMood && (
            <motion.div
              key={flashMood}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: [0.45, 0.9, 0.45], scale: [0.96, 1.08, 0.96] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className={`absolute -inset-4 rounded-full blur-2xl pointer-events-none ${
                flashMood === 'positive'
                  ? 'bg-amber-400/55'
                  : flashMood === 'negative'
                  ? 'bg-rose-500/45'
                  : 'bg-cyan-400/50'
              }`}
            />
          )}
        </AnimatePresence>

        {/* Deep Royal Plum-Purple Metallic Outer Frame with Bright Brushed Gold Bevel */}
        <div
          className="absolute inset-0 rounded-full shadow-[0_20px_44px_rgba(30,14,52,0.58),inset_0_3px_8px_rgba(255,255,255,0.45)] border-[3px] border-[#c084fc]"
          style={{
            background: 'linear-gradient(145deg, #9353c4 0%, #5b2c82 38%, #34164f 78%, #1e0b30 100%)',
          }}
        >
          {/* Inner Brushed Gold Metallic Ring */}
          <div
            className="absolute inset-[9px] rounded-full border-[3.5px] border-[#fde08d] shadow-[0_0_10px_rgba(253,224,141,0.45),inset_0_2px_6px_rgba(0,0,0,0.7)] pointer-events-none"
          />

          {/* Faceted Jewel Studs around the Rim (matching Mystic Prize Wheel) */}
          {RIM_JEWELS.map((jewel, idx) => {
            const rad = ((jewel.deg - 90) * Math.PI) / 180;
            const x = 50 + 47.2 * Math.cos(rad);
            const y = 50 + 47.2 * Math.sin(rad);
            const isCardinal = jewel.deg % 90 === 0;
            return (
              <div
                key={idx}
                style={{ left: `${x}%`, top: `${y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 ${
                  isCardinal ? 'w-4 h-4' : 'w-3 h-3'
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-full h-full drop-shadow-[0_2px_3px_rgba(0,0,0,0.6)]">
                  <polygon
                    points="12,1 23,12 12,23 1,12"
                    fill={jewel.color}
                    stroke="#f3d082"
                    strokeWidth="2.2"
                  />
                  <polygon points="12,5 18,12 12,19 6,12" fill={jewel.inner} opacity="0.75" />
                </svg>
              </div>
            );
          })}
        </div>

        {/* Top 12 o'clock Glowing Cyan Crystal Pointer (Mystic Prize Wheel Signature) */}
        <motion.div
          animate={isSpinning ? { rotate: [0, -14, 6, -12, 4, -8, 0] } : { rotate: 0 }}
          transition={
            isSpinning
              ? { duration: 0.3, repeat: Infinity, ease: 'easeInOut' }
              : { type: 'spring', stiffness: 420, damping: 16 }
          }
          style={{ transformOrigin: '50% 25%' }}
          className="absolute -top-4 left-1/2 -translate-x-1/2 z-30 w-10 h-14 flex items-center justify-center drop-shadow-[0_6px_12px_rgba(34,211,238,0.65)]"
        >
          <svg viewBox="0 0 40 56" className="w-full h-full">
            <polygon
              points="20,2 35,24 20,54 5,24"
              fill="#6d28d9"
              stroke="#e9d5ff"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <polygon
              points="20,6 30,24 20,48 10,24"
              fill="#22d3ee"
              stroke="#cffafe"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <polygon points="20,10 25,24 20,38 15,24" fill="#ecfeff" opacity="0.8" />
          </svg>
        </motion.div>

        {/* Main 10-Slice Spinning Sculpted Mystic Wheel */}
        <motion.div
          animate={{ rotate: rotation }}
          transition={{ duration: 3.1, ease: [0.14, 0, 0.14, 1] }}
          className="relative w-[88%] h-[88%] rounded-full shadow-[inset_0_0_24px_rgba(0,0,0,0.65)] overflow-hidden z-10 border-[3px] border-[#1f1630]"
        >
          <svg viewBox="0 0 200 200" className="w-full h-full">
            <defs>
              {DESTINY_SLICES.map((slice, i) => {
                const midDeg = i * sliceAngle - 90;
                const midRad = (midDeg * Math.PI) / 180;
                const cx = 100 + 57 * Math.cos(midRad);
                const cy = 100 + 57 * Math.sin(midRad);
                const gx = 50 + 50 * Math.cos(midRad);
                const gy = 50 + 50 * Math.sin(midRad);
                return (
                  <React.Fragment key={`defs-${slice.id}`}>
                    {/* Luminous 3-stop brushed-metal jewel gradient */}
                    <linearGradient id={`mystic-grad-${slice.id}`} x1="50%" y1="50%" x2={`${gx}%`} y2={`${gy}%`}>
                      <stop offset="0%" stopColor={slice.gradDeep} />
                      <stop offset="52%" stopColor={slice.gradMid} />
                      <stop offset="100%" stopColor={slice.gradHighlight} />
                    </linearGradient>
                    <clipPath id={`destiny-clip-${slice.id}`}>
                      <circle cx={cx} cy={cy} r="14.5" />
                    </clipPath>
                  </React.Fragment>
                );
              })}
              {/* Radial Metallic Specular Overlay */}
              <radialGradient id="metallicShine" cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
                <stop offset="42%" stopColor="#ffffff" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#0f071a" stopOpacity="0.28" />
              </radialGradient>
            </defs>

            {DESTINY_SLICES.map((slice, i) => {
              const startDeg = i * sliceAngle - 90 - sliceAngle / 2;
              const endDeg = startDeg + sliceAngle;
              const startRad = (startDeg * Math.PI) / 180;
              const endRad = (endDeg * Math.PI) / 180;
              const x1 = 100 + 100 * Math.cos(startRad);
              const y1 = 100 + 100 * Math.sin(startRad);
              const x2 = 100 + 100 * Math.cos(endRad);
              const y2 = 100 + 100 * Math.sin(endRad);

              const midDeg = i * sliceAngle - 90;
              const midRad = (midDeg * Math.PI) / 180;
              const cx = 100 + 57 * Math.cos(midRad);
              const cy = 100 + 57 * Math.sin(midRad);
              const tx = 100 + 84 * Math.cos(midRad);
              const ty = 100 + 84 * Math.sin(midRad);
              const rivetX = 100 + 93.5 * Math.cos(startRad);
              const rivetY = 100 + 93.5 * Math.sin(startRad);

              return (
                <g key={slice.id}>
                  {/* Sculpted Metallic Gradient Wedge with Deep Groove + Bright Gold Specular Trim */}
                  <path
                    d={`M 100 100 L ${x1} ${y1} A 100 100 0 0 1 ${x2} ${y2} Z`}
                    fill={`url(#mystic-grad-${slice.id})`}
                    stroke="#140c21"
                    strokeWidth="2.8"
                  />
                  <path
                    d={`M 100 100 L ${x1} ${y1} A 100 100 0 0 1 ${x2} ${y2} Z`}
                    fill="none"
                    stroke="#fde68a"
                    strokeWidth="1"
                    opacity="0.85"
                  />

                  {/* Crisp Outer Rim Label with Bold Metallic Contrast */}
                  <text
                    x={tx}
                    y={ty}
                    fill="#fffbeb"
                    fontSize="6.5"
                    fontWeight="900"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${midDeg + 90}, ${tx}, ${ty})`}
                    style={{
                      paintOrder: 'stroke',
                      stroke: '#160d24',
                      strokeWidth: '1.9px',
                      letterSpacing: '0.35px',
                    }}
                  >
                    {slice.shortLabel[language]}
                  </text>

                  {/* Glossy Gold-Beveled 3D Figure Medallion */}
                  <circle cx={cx} cy={cy} r="16.4" fill="#140c21" stroke="#fde047" strokeWidth="1.6" />
                  <image
                    href={slice.image}
                    x={cx - 14.5}
                    y={cy - 14.5}
                    width="29"
                    height="29"
                    preserveAspectRatio="xMidYMid slice"
                    clipPath={`url(#destiny-clip-${slice.id})`}
                    transform={`rotate(${midDeg + 90}, ${cx}, ${cy})`}
                  />
                  <circle cx={cx} cy={cy} r="14.5" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9" />

                  {/* Brushed Gold Metallic Rim Rivet */}
                  <circle cx={rivetX} cy={rivetY} r="2.6" fill="#fef08a" stroke="#78350f" strokeWidth="0.9" />
                </g>
              );
            })}

            {/* Glossy Overhead Metallic Dome Reflection */}
            <circle cx="100" cy="100" r="100" fill="url(#metallicShine)" pointerEvents="none" />
          </svg>

          {/* Diagonal Specular Metallic Glint */}
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background:
                'linear-gradient(135deg, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0.05) 36%, rgba(0,0,0,0) 56%, rgba(15,7,26,0.24) 100%)',
            }}
          />

          {/* Brushed-Steel Cogwheel Center Hub with Golden 3D Star (Mystic Reference Hub) */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[74px] h-[74px] z-20 flex items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]">
            <svg viewBox="0 0 100 100" className="w-full h-full">
              <defs>
                <linearGradient id="steelGear" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#cbd5e1" />
                  <stop offset="50%" stopColor="#64748b" />
                  <stop offset="100%" stopColor="#334155" />
                </linearGradient>
                <linearGradient id="goldStar" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="55%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#b45309" />
                </linearGradient>
              </defs>
              {/* 12 Gear Teeth */}
              {Array.from({ length: 12 }).map((_, idx) => (
                <rect
                  key={idx}
                  x="44"
                  y="3"
                  width="12"
                  height="15"
                  rx="2"
                  fill="url(#steelGear)"
                  stroke="#1e293b"
                  strokeWidth="1.6"
                  transform={`rotate(${idx * 30}, 50, 50)`}
                />
              ))}
              {/* Main Steel Hub Disk */}
              <circle cx="50" cy="50" r="36" fill="url(#steelGear)" stroke="#1e293b" strokeWidth="2.5" />
              <circle cx="50" cy="50" r="27" fill="#334155" stroke="#94a3b8" strokeWidth="1.6" />
              {/* 4 Cardinal Purple-Cyan Accent Pointers */}
              <polygon points="50,15 55,24 45,24" fill="#c084fc" stroke="#1e293b" strokeWidth="1.2" />
              <polygon points="85,50 76,55 76,45" fill="#c084fc" stroke="#1e293b" strokeWidth="1.2" />
              <polygon points="50,85 55,76 45,76" fill="#c084fc" stroke="#1e293b" strokeWidth="1.2" />
              <polygon points="15,50 24,55 24,45" fill="#38bdf8" stroke="#1e293b" strokeWidth="1.2" />
              {/* Center Golden Star */}
              <polygon
                points="50,27 56.5,41 72,43 60.5,53.5 63.5,69 50,61.5 36.5,69 39.5,53.5 28,43 43.5,41"
                fill="url(#goldStar)"
                stroke="#451a03"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </motion.div>
      </motion.div>

      {/* Bottom Action (Spin Button when no result modal is active) */}
      <AnimatePresence mode="wait">
        {!result && (
          <motion.div
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center"
          >
            {/* Glossy Magenta-Pink Mystic SPIN Button */}
            <button
              type="button"
              disabled={isSpinning}
              onClick={spinWheel}
              className={`relative overflow-hidden px-12 py-4 rounded-full font-black text-lg tracking-wider uppercase shadow-xl transition-all active:scale-95 flex items-center justify-center gap-2 mx-auto border-2 ${
                isSpinning
                  ? 'bg-slate-200 border-slate-300 text-slate-400 shadow-none'
                  : 'bg-gradient-to-b from-fuchsia-400 via-pink-500 to-purple-700 border-amber-200/80 text-white shadow-[0_8px_22px_rgba(217,70,239,0.45)] hover:brightness-110'
              }`}
            >
              {!isSpinning && (
                <span className="absolute top-1 left-4 right-4 h-3 rounded-full bg-white/35 pointer-events-none" />
              )}
              {isLocked ? (
                <>
                  <Lock size={18} />
                  {L(`UNLOCK — ${DESTINY_WHEEL_COST} 💎`, `AÇ — ${DESTINY_WHEEL_COST} 💎`, `FREISCHALTEN — ${DESTINY_WHEEL_COST} 💎`, `DÉBLOQUER — ${DESTINY_WHEEL_COST} 💎`, `DESBLOQUEAR — ${DESTINY_WHEEL_COST} 💎`)}
                </>
              ) : isSpinning ? (
                L('SPINNING...', 'DÖNÜYOR...', 'DREHT SICH...', 'ÇA TOURNE...', 'GIRANDO...')
              ) : canUseFreeTrial ? (
                L('FREE TRIAL SPIN', 'ÜCRETSİZ DENE', 'GRATIS DREHEN', 'ESSAI GRATUIT', 'GIRO GRATIS')
              ) : (
                t('game.spin')
              )}
            </button>
            <p className="mt-3 text-slate-400 font-bold text-xs uppercase tracking-widest">
              {canUseFreeTrial
                ? L('First spin is free! Then 25 💎 to unlock forever', 'İlk çevirme ücretsiz! Sonrasında 25 💎 ile kalıcı açılır', 'Erster Dreh gratis! Danach dauerhaft für 25 💎', '1er tour gratuit ! Puis 25 💎 à vie', '¡1er giro gratis! Luego 25 💎 para siempre')
                : isLocked
                ? L('Permanent unlock • Uses normal credits after', 'Kalıcı açılış • Sonrasında normal kredi ile oynanır', 'Dauerhafte Freischaltung • Danach normale Credits', 'Déblocage permanent • Crédits normaux ensuite', 'Desbloqueo permanente • Usa créditos normales')
                : t('common.costs1Credit')}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
        </div>

        {/* Pulsing Interactive Unlock Overlay over Blurred Locked Wheel */}
        <AnimatePresence>
          {showLockedBlurOverlay && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute inset-0 z-40 flex items-center justify-center px-5"
            >
              <motion.button
                type="button"
                onClick={handleUnlock}
                animate={{
                  scale: [1, 1.05, 1],
                  boxShadow: [
                    '0 12px 30px rgba(217, 70, 239, 0.35)',
                    '0 16px 42px rgba(56, 189, 248, 0.55)',
                    '0 12px 30px rgba(217, 70, 239, 0.35)',
                  ],
                }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                className="w-full max-w-[290px] rounded-[2rem] bg-gradient-to-br from-purple-900/95 via-fuchsia-800/95 to-indigo-900/95 border-2 border-amber-300/90 px-6 py-5 text-white text-center backdrop-blur-md active:scale-95 transition-transform cursor-pointer"
              >
                <div className="w-12 h-12 mx-auto mb-2.5 rounded-2xl bg-white/15 border border-cyan-300/50 flex items-center justify-center shadow-inner">
                  <Gem size={26} className="text-cyan-300 animate-pulse" />
                </div>
                <div className="text-base font-black uppercase tracking-wide leading-snug text-amber-200">
                  {L(
                    `To open, buy with ${DESTINY_WHEEL_COST} Diamonds`,
                    `Açmak için ${DESTINY_WHEEL_COST} Elmas ile satın al`,
                    `Zum Öffnen für ${DESTINY_WHEEL_COST} Diamanten kaufen`,
                    `Pour ouvrir, achetez avec ${DESTINY_WHEEL_COST} Diamants`,
                    `Para abrir, compra con ${DESTINY_WHEEL_COST} Diamantes`
                  )}
                </div>
                <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold text-cyan-100">
                  <Lock size={11} />
                  {gems >= DESTINY_WHEEL_COST
                    ? L(`Tap to unlock (${gems} 💎 available)`, `Açmak için dokun (${gems} 💎 mevcut)`, `Tippen zum Freischalten (${gems} 💎)`, `Appuyer pour débloquer (${gems} 💎)`, `Toca para desbloquear (${gems} 💎)`)
                    : L(`You have ${gems} 💎 • Tap to get Diamonds`, `${gems} 💎 var • Elmas almak için dokun`, `Du hast ${gems} 💎 • Tippen für Shop`, `Tu as ${gems} 💎 • Ouvrir la boutique`, `Tienes ${gems} 💎 • Toca para comprar`)}
                </div>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Modals rendered via Portal to document.body so parent scroll/drag handlers never intercept clicks */}
      {typeof document !== 'undefined' && createPortal(
        <>
      {/* Dramatic 3D Slice Reveal Showcase Overlay */}
      {result && (() => {
        const fx = SLICE_FX[result.id] || SLICE_FX.jackpot;
        const isFullscreenGif = Boolean(result.revealGif);
        return isFullscreenGif && result.revealGif ? (
          <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/90 sm:p-4">
            {/* Plain static phone frame for animated GIFs (avoids Android WebView GPU flicker) */}
            <div
              id="destiny-result-card"
              className="relative w-full max-w-md h-full sm:h-[94vh] sm:rounded-[2.4rem] bg-black overflow-hidden flex flex-col items-center justify-end p-6 pb-10 shadow-2xl"
            >
              <GifCanvasPlayer
                key={result.revealGif}
                src={result.revealGif}
                alt={result.title[language]}
                className="absolute inset-0 w-full h-full object-cover z-0 pointer-events-none select-none"
              />
              {/* Static bottom & top scrim so text pops crisply over the GIF */}
              <div
                className="absolute inset-0 z-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.08) 38%, rgba(0,0,0,0.65) 75%, rgba(0,0,0,0.9) 100%)',
                }}
              />
              <div className="relative z-20 w-full text-center flex flex-col items-center">
                {isNewDiscovery && (
                  <span className="mb-3 px-3 py-1 rounded-full bg-amber-400 text-amber-950 text-xs font-black uppercase tracking-widest shadow-lg">
                    {t('common.new')}
                  </span>
                )}
                <span
                  className={`inline-block px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-widest mb-2 ${
                    result.isJackpot
                      ? 'bg-amber-400 text-amber-950'
                      : result.polarity === 'positive'
                      ? 'bg-emerald-500/90 text-white'
                      : result.polarity === 'negative'
                      ? 'bg-rose-500/90 text-white'
                      : 'bg-cyan-500/90 text-white'
                  }`}
                >
                  {result.isJackpot
                    ? 'JACKPOT!'
                    : result.polarity === 'positive'
                    ? L('LUCKY FATE', 'ŞANSLI KADER', 'GLÜCKSLOS', 'DESTIN CHANCEUX', 'SUERTE')
                    : result.polarity === 'negative'
                    ? L('OH NO!', 'EYVAH!', 'OH NEIN!', 'OH NON !', '¡OH NO!')
                    : L('MYSTERY!', 'GİZEMLİ!', 'MYSTERIÖS!', 'MYSTÈRE !', '¡MISTERIO!')}
                </span>

                <h3 className="text-3xl font-black text-white uppercase tracking-tight leading-tight drop-shadow-[0_3px_10px_rgba(0,0,0,0.95)]">
                  {result.title[language]}
                </h3>
                <p className="text-base font-bold text-white/95 mt-2 mb-6 leading-snug px-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                  {result.message[language]}
                </p>

                <div data-share-hide="true" className="w-full flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={resetSpin}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-fuchsia-500 via-pink-500 to-purple-600 hover:brightness-110 text-white font-black text-sm uppercase tracking-wider shadow-xl flex items-center justify-center gap-2 transition-all active:scale-95"
                  >
                    <RotateCcw size={16} />
                    {isLocked
                      ? L('Continue', 'Devam Et', 'Weiter', 'Continuer', 'Continuar')
                      : L('Spin Again', 'Tekrar Çevir', 'Nochmal drehen', 'Tourner à nouveau', 'Girar de nuevo')}
                  </button>
                  <ShareResult elementId="destiny-result-card" backgroundColor="#000000" gameName={wheelName} />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <AnimatePresence>
            <motion.div
              key={`reveal-${result.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[220] flex items-center justify-center overflow-hidden bg-slate-950/85 backdrop-blur-md p-5"
            >
              <div className="relative w-full max-w-md h-full sm:h-[94vh] sm:rounded-[2.4rem] bg-gradient-to-b from-[#1a0d2e] via-[#120820] to-[#090412] overflow-hidden flex items-center justify-center p-5 shadow-2xl">
                  {/* Special Background Pulse: Lightning Flash for Storm / Tractor Beam for UFO */}
                  {fx.specialBg === 'storm' && (
                    <motion.div
                      animate={{ opacity: [0, 0.45, 0, 0.3, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 1.1 }}
                      className="absolute inset-0 bg-sky-200 pointer-events-none"
                    />
                  )}
                  {fx.specialBg === 'ufo' && (
                    <motion.div
                      animate={{ opacity: [0.2, 0.55, 0.2], scaleX: [0.92, 1.08, 0.92] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-[65%] pointer-events-none"
                      style={{
                        background: 'linear-gradient(180deg, rgba(74,222,128,0.5) 0%, rgba(34,211,238,0.18) 65%, transparent 100%)',
                        clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
                      }}
                    />
                  )}

                  {/* Floating 3D Slice-Specific Particles (MASSIVE Coin & Money Waterfall on Jackpot — inside phone frame!) */}
                  <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    {result.isJackpot
                      ? Array.from({ length: 38 }).map((_, idx) => {
                          const icons = ['🪙', '💰', '💵', '🪙', '💎', '💵', '🪙', '⭐'];
                          const emoji = icons[idx % icons.length];
                          const leftPct = (idx * 17 + 3) % 92;
                          const dur = 1.45 + (idx % 5) * 0.28;
                          const delay = (idx % 10) * 0.14;
                          const sizeClass = idx % 3 === 0 ? 'text-4xl' : idx % 2 === 0 ? 'text-3xl' : 'text-2xl';
                          return (
                            <motion.span
                              key={`jp-${idx}`}
                              initial={{ y: '-12%', opacity: 0, rotate: -40, scale: 0.8 }}
                              animate={{
                                y: ['-10vh', '105vh'],
                                opacity: [0, 1, 1, 0.9, 0],
                                rotate: [idx % 2 === 0 ? -45 : 45, idx % 2 === 0 ? 360 : -360],
                                x: [0, idx % 2 === 0 ? 18 : -18, 0],
                              }}
                              transition={{
                                duration: dur,
                                delay,
                                repeat: Infinity,
                                ease: 'linear',
                              }}
                              style={{ left: `${leftPct}%` }}
                              className={`absolute ${sizeClass} drop-shadow-[0_4px_12px_rgba(250,204,21,0.7)]`}
                            >
                              {emoji}
                            </motion.span>
                          );
                        })
                      : fx.particles.map((emoji, idx) => {
                          const leftPct = 8 + idx * 16;
                          return (
                            <motion.span
                              key={idx}
                              initial={{ y: '80vh', opacity: 0, scale: 0.6, rotate: -20 }}
                              animate={{
                                y: ['75vh', '8vh'],
                                opacity: [0, 1, 1, 0],
                                scale: [0.7, 1.35, 1.1],
                                rotate: [idx % 2 === 0 ? -25 : 25, idx % 2 === 0 ? 30 : -30],
                              }}
                              transition={{
                                duration: 2.2 + (idx % 3) * 0.45,
                                delay: idx * 0.18,
                                repeat: Infinity,
                                ease: 'easeOut',
                              }}
                              style={{ left: `${leftPct}%` }}
                              className="absolute text-3xl drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
                            >
                              {emoji}
                            </motion.span>
                          );
                        })}
                  </div>

                  {/* 3D Perspective Card for non-GIF slices */}
                  <motion.div
                    style={{ perspective: 1100 }}
                    className="relative z-10 w-full max-w-xs flex flex-col items-center"
                  >
                <motion.div
                  id="destiny-result-card"
                  initial={{ opacity: 0, scale: 0.3, rotateY: 180, rotateX: 22 }}
                  animate={{ opacity: 1, scale: 1, rotateY: 0, rotateX: 0 }}
                  exit={{ opacity: 0, scale: 0.85, rotateY: -90 }}
                  transition={{ type: 'spring', stiffness: 210, damping: 18 }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="w-full bg-gradient-to-b from-[#2a1542] via-[#1c102e] to-[#12091f] rounded-[2.4rem] p-6 border-2 border-amber-300/80 shadow-[0_24px_60px_rgba(0,0,0,0.75)] text-center relative overflow-hidden"
                >
                  {isNewDiscovery && (
                    <span className="absolute top-4 right-4 z-20 px-2.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black uppercase tracking-wider shadow animate-bounce">
                      {t('common.new')}
                    </span>
                  )}

                  {/* Spinning Holographic Sunburst Rays behind the 3D Figure */}
                  <div className="relative w-44 h-44 mx-auto mb-4 flex items-center justify-center">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                      className="absolute -inset-6 rounded-full opacity-75 pointer-events-none"
                      style={{
                        background: `repeating-conic-gradient(from 0deg, ${fx.rayColor} 0deg 15deg, transparent 15deg 30deg)`,
                        maskImage: 'radial-gradient(circle, black 30%, transparent 72%)',
                        WebkitMaskImage: 'radial-gradient(circle, black 30%, transparent 72%)',
                      }}
                    />

                    {/* Animated 3D Hero Figure Medallion */}
                    <motion.div
                      animate={fx.motion}
                      transition={fx.transition}
                      style={{ transformStyle: 'preserve-3d' }}
                      className={`relative z-10 w-40 h-40 rounded-[2rem] overflow-hidden border-4 ${fx.ringColor} shadow-[0_14px_34px_rgba(0,0,0,0.65)]`}
                    >
                      <img
                        src={result.image}
                        alt={result.title[language]}
                        className="w-full h-full object-cover"
                      />
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: 'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, transparent 45%)',
                        }}
                      />
                    </motion.div>
                  </div>

                  {/* Polarity Pill */}
                  <span
                    className={`inline-block px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest mb-1.5 ${
                      result.isJackpot
                        ? 'bg-amber-400 text-amber-950'
                        : result.polarity === 'positive'
                        ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/40'
                        : result.polarity === 'negative'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                        : 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                    }`}
                  >
                    {result.isJackpot
                      ? 'JACKPOT!'
                      : result.polarity === 'positive'
                      ? L('LUCKY FATE', 'ŞANSLI KADER', 'GLÜCKSLOS', 'DESTIN CHANCEUX', 'SUERTE')
                      : result.polarity === 'negative'
                      ? L('OH NO!', 'EYVAH!', 'OH NEIN!', 'OH NON !', '¡OH NO!')
                      : L('MYSTERY!', 'GİZEMLİ!', 'MYSTERIÖS!', 'MYSTÈRE !', '¡MISTERIO!')}
                  </span>

                  <h3 className="text-2xl font-black text-white uppercase tracking-tight leading-tight">
                    {result.title[language]}
                  </h3>
                  <p className="text-sm font-semibold text-purple-100/90 mt-2 mb-5 leading-snug px-1">
                    {result.message[language]}
                  </p>

                  <div data-share-hide="true" className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={resetSpin}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-fuchsia-500 via-pink-500 to-purple-600 hover:brightness-110 text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-fuchsia-900/50 flex items-center justify-center gap-2 transition-all active:scale-95"
                    >
                      <RotateCcw size={16} />
                      {isLocked
                        ? L('Continue', 'Devam Et', 'Weiter', 'Continuer', 'Continuar')
                        : L('Spin Again', 'Tekrar Çevir', 'Nochmal drehen', 'Tourner à nouveau', 'Girar de nuevo')}
                    </button>
                    <ShareResult elementId="destiny-result-card" backgroundColor="#12091f" gameName={wheelName} />
                  </div>
                </motion.div>
              </motion.div>
                </div>
              </motion.div>
            </AnimatePresence>
        );
      })()}

      {/* Unlock Modal (25 Gems) */}
      <AnimatePresence>
        {showUnlockModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowUnlockModal(false)}
            className="fixed inset-0 z-[210] bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-5"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-[2.2rem] w-full max-w-xs overflow-hidden shadow-2xl border border-purple-200"
            >
              <div className="relative bg-gradient-to-br from-purple-700 via-fuchsia-700 to-indigo-800 p-6 text-center text-white">
                <button
                  type="button"
                  onClick={() => setShowUnlockModal(false)}
                  aria-label="Close"
                  className="absolute top-3.5 right-3.5 z-20 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer"
                >
                  <X size={16} />
                </button>
                <div className="w-14 h-14 mx-auto rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center mb-3 shadow-lg">
                  <Gem size={28} className="text-cyan-200" />
                </div>
                <h3 className="text-xl font-black uppercase tracking-tight">{wheelName}</h3>
                <p className="text-xs text-purple-100 font-medium mt-1">
                  {L(
                    '10 vivid 3D fates, Destiny Collection & shareable fate cards!',
                    '10 canlı 3D kader, Kader Koleksiyonu ve paylaşılabilir kartlar!',
                    '10 bunte 3D-Schicksale, Sammlung & teilbare Karten!',
                    '10 destins 3D, Collection & cartes partageables !',
                    '¡10 destinos 3D, Colección y tarjetas para compartir!'
                  )}
                </p>
              </div>
              <div className="p-5 space-y-3 text-center">
                <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs font-bold">
                  <span className="text-slate-500">
                    {L('Your Gems', 'Elmasların', 'Deine Edelsteine', 'Tes Gemmes', 'Tus Gemas')}
                  </span>
                  <span className={`font-black text-sm ${gems >= DESTINY_WHEEL_COST ? 'text-emerald-600' : 'text-rose-500'}`}>
                    {gems} / {DESTINY_WHEEL_COST} 💎
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleUnlock}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-fuchsia-500 via-pink-500 to-purple-600 hover:brightness-105 text-white font-black text-sm shadow-lg shadow-fuchsia-200 flex items-center justify-center gap-2 active:scale-95 transition-all"
                >
                  {gems >= DESTINY_WHEEL_COST ? (
                    <>
                      <Check size={16} />
                      {L(`Unlock Forever — ${DESTINY_WHEEL_COST} 💎`, `Kalıcı Aç — ${DESTINY_WHEEL_COST} 💎`, `Freischalten — ${DESTINY_WHEEL_COST} 💎`, `Débloquer — ${DESTINY_WHEEL_COST} 💎`, `Desbloquear — ${DESTINY_WHEEL_COST} 💎`)}
                    </>
                  ) : (
                    <>
                      <Gem size={16} />
                      {L('Get Gems in Shop', 'Mağazadan Elmas Al', 'Edelsteine im Shop holen', 'Obtenir des Gemmes', 'Conseguir Gemas')}
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 10-Card Destiny Collection Modal */}
      <AnimatePresence>
        {showCollection && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCollection(false)}
            className="fixed inset-0 z-[210] bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-[2rem] w-full max-w-sm max-h-[80vh] flex flex-col overflow-hidden shadow-2xl border border-slate-100"
            >
              <div className="relative px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy size={18} className="text-amber-500" />
                  <h3 className="font-black text-slate-800 text-sm uppercase tracking-wider">
                    {L('Destiny Collection', 'Kader Koleksiyonu', 'Schicksalssammlung', 'Collection Destin', 'Colección del Destino')} ({collected.length}/{DESTINY_SLICES.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onPointerDown={e => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    playClick();
                    setShowCollection(false);
                  }}
                  aria-label="Close"
                  className="z-30 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer shrink-0 active:scale-90 transition-transform"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-4 overflow-y-auto grid grid-cols-2 gap-3">
                {DESTINY_SLICES.map(slice => {
                  const unlocked = collected.includes(slice.id);
                  return (
                    <button
                      key={slice.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        if (unlocked) {
                          playClick();
                          setFullscreenSlice(slice);
                        }
                      }}
                      className={`rounded-2xl p-2.5 border text-center flex flex-col items-center transition-transform ${
                        unlocked
                          ? 'bg-white border-purple-100 shadow-sm hover:scale-[1.03] active:scale-95 cursor-zoom-in'
                          : 'bg-slate-50 border-slate-100 opacity-65 cursor-default'
                      }`}
                    >
                      <div className="w-16 h-16 rounded-xl overflow-hidden mb-2 relative bg-slate-200 flex items-center justify-center">
                        {unlocked ? (
                          <img src={slice.image} alt={slice.title[language]} className="w-full h-full object-cover" />
                        ) : (
                          <Lock size={20} className="text-slate-400" />
                        )}
                      </div>
                      <div className="text-[11px] font-black text-slate-800 uppercase leading-tight">
                        {unlocked ? slice.title[language] : '???'}
                      </div>
                      {unlocked && (
                        <p className="text-[10px] text-slate-500 font-medium mt-1 leading-snug line-clamp-2">
                          {slice.message[language]}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tap-to-Fullscreen Collection Lightbox (Tap anywhere to return) */}
      <AnimatePresence>
        {fullscreenSlice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              playClick();
              setFullscreenSlice(null);
            }}
            className="fixed inset-0 z-[260] bg-slate-950/92 backdrop-blur-md flex flex-col items-center justify-center cursor-zoom-out overflow-hidden p-0 sm:p-4"
          >
            {fullscreenSlice.revealGif ? (
              <div className="relative w-full max-w-md h-full sm:h-[92vh] sm:rounded-[2.4rem] bg-black overflow-hidden flex flex-col items-center justify-end p-6 pb-12 shadow-2xl">
                <img
                  src={fullscreenSlice.revealGif}
                  alt={fullscreenSlice.title[language]}
                  className="absolute inset-0 w-full h-full object-cover z-0"
                />
                <div
                  className="absolute inset-0 z-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.05) 45%, rgba(0,0,0,0.82) 100%)',
                  }}
                />
                <div className="relative z-10 w-full text-center">
                  <h3 className="text-3xl font-black text-white uppercase tracking-tight drop-shadow-[0_3px_10px_rgba(0,0,0,0.95)]">
                    {fullscreenSlice.title[language]}
                  </h3>
                  <p className="text-base text-white/95 font-bold mt-2 leading-snug px-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                    {fullscreenSlice.message[language]}
                  </p>
                </div>
              </div>
            ) : (
              <div className="relative w-full max-w-md h-full sm:h-[92vh] sm:rounded-[2.4rem] bg-gradient-to-b from-[#1a0d2e] via-[#120820] to-[#090412] overflow-hidden flex flex-col items-center justify-center p-6 shadow-2xl">
                <motion.div
                  initial={{ scale: 0.82, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.85, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                  className="flex flex-col items-center max-w-sm w-full text-center"
                >
                  <img
                    src={fullscreenSlice.image}
                    alt={fullscreenSlice.title[language]}
                    className="w-full max-w-[320px] aspect-square rounded-[2rem] object-cover shadow-2xl border-4 border-amber-300/80 mb-5"
                  />
                  <h3 className="text-2xl font-black text-white uppercase tracking-tight">
                    {fullscreenSlice.title[language]}
                  </h3>
                  <p className="text-sm text-slate-200 font-medium mt-2 leading-relaxed px-2">
                    {fullscreenSlice.message[language]}
                  </p>
                </motion.div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
        </>,
        document.body
      )}
    </div>
  );
};

export default DestinyWheelGame;
