import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Image as ImageIcon, RotateCcw, Sparkles, History, X, ZoomIn, Trophy, Crown } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { LuckyImage } from '../types';
import { useDragToScroll } from '../hooks/useDragToScroll';
import { adService } from '../services/adService';
import { formatRelativeDateKey } from '../utils/date';

const COLLECTION_KEY = 'lucky_or_not_lucky_image_collection';

interface CollectibleLuckyImage extends LuckyImage {
  id: string;
}

// Dynamic image loading logic
const dynamicImagesGlob = import.meta.glob('../assets/lucky_images/*.{png,jpg,jpeg,webp}', { eager: true });

const formatLabel = (raw: string): string => {
  if (!raw) return 'Your Destiny';
  
  // Replace underscores and hyphens with spaces
  let text = raw.replace(/[_-]/g, ' ').trim();
  
  // Basic grammar: fix a/an
  text = text.replace(/\ba\s+([aeiou])/gi, 'an $1');
  
  // Capitalize first letter
  text = text.charAt(0).toUpperCase() + text.slice(1);
  
  // Add punctuation if missing
  if (!/[.!?]$/.test(text)) {
    // Check for question starters
    const isQuestion = /^(who|what|where|when|why|how|will|is|are|can|do|does)\b/i.test(text);
    text += isQuestion ? '?' : '!';
  }
  
  return text;
};

const getProcessedDynamicImages = (): CollectibleLuckyImage[] => {
  return Object.keys(dynamicImagesGlob).map((path) => {
    const filename = path.split('/').pop() || '';
    const nameWithoutExt = filename.split('.').slice(0, -1).join('.');
    
    // Check for 'poz' or 'neg' prefix
    const isLucky = nameWithoutExt.toLowerCase().startsWith('poz');
    
    // Extract label: remove pozX_ or negX_ and replace _ with spaces
    // Regular expression to match prefix and optional index followed by underscore
    const labelRaw = nameWithoutExt.replace(/^(poz|neg)\d*_/, '');
    const label = formatLabel(labelRaw);
    
    return {
      id: nameWithoutExt,
      url: (dynamicImagesGlob[path] as any).default || dynamicImagesGlob[path],
      label: label,
      type: isLucky ? 'lucky' : 'unlucky'
    };
  });
};

const LUCKY_IMAGE_TR_LABELS: Record<string, string> = {
  neg1_Get_by_for_now: 'Şimdilik bununla idare et!',
  neg2_you_are_broke_today: 'Bugün beş parasızsın!',
  neg3_you_missed: 'Kaçırdın!',
  "neg4_What's_that_stink": 'Bu koku da ne?',
  neg5_where_is_the_money: 'Paralar nerede?',
  neg6_You_poor_thing: 'Vah zavallı!',
  neg7_Cool_furniture_But: 'Güzel mobilya, ama...',
  neg8_A_romantic_retreat: 'Romantik bir kaçamak!',
  neg9_Lucifer_is_also_an_angel: 'Şeytan da bir melektir!',
  neg10_Good_night: 'İyi geceler!',
  neg12_Nothing_will_happen: 'Hiçbir şey olmayacak!',
  poz1_you_deserve_it: 'Bunu hak ettin!',
  poz2_you_are_rich_today: 'Bugün zenginsin!',
  "poz3_That's_a_bullseye": 'Tam on ikiden!',
  poz4_precious: 'Kıymetli!',
  poz5_your_pool_is_full: 'Havuzun ağzına kadar dolu!',
  poz6_Nice_atmosphere: 'Harika atmosfer!',
  poz7_Heritage_of_Millions: 'Milyonluk miras!',
  poz8_Nice_necklace: 'Şık kolye!',
  poz9_Sleep_well_tonight: 'Bu gece mışıl mışıl uyu!',
  poz10_Luckily_the_water_is_off: 'Neyse ki sular kesik!',
  "poz11_Who_wouldn't": 'Kim istemez ki?',
  poz12_This_is_you: 'İşte bu sensin!',
  poz13_Angels_surround_you: 'Melekler seni koruyor!',
  poz14_You_won_the_lottery: 'Piyangoyu kazandın!',
  poz15_A_relaxing_getaway: 'Huzurlu bir tatil kaçamağı!',
  poz16_A_furry_friend: 'Tüylü bir dost!',
  poz17_Romantic_dinner: 'Romantik akşam yemeği!',
  poz18_To_each_their_own: 'Herkesin zevki kendine!',
  "poz19_Let's_toast_to_tranquility": 'Huzura kadeh kaldıralım!',
  poz20_Money_follows_you: 'Para peşini bırakmıyor!',
};

const LUCKY_IMAGE_DE_LABELS: Record<string, string> = {
  neg1_Get_by_for_now: 'Komm erst mal so klar!',
  neg2_you_are_broke_today: 'Heute bist du pleite!',
  neg3_you_missed: 'Knapp daneben!',
  "neg4_What's_that_stink": 'Was stinkt hier so?',
  neg5_where_is_the_money: 'Wo ist das Geld?',
  neg6_You_poor_thing: 'Du Armer!',
  neg7_Cool_furniture_But: 'Coole Möbel, aber...',
  neg8_A_romantic_retreat: 'Ein romantischer Ausflug!',
  neg9_Lucifer_is_also_an_angel: 'Auch Luzifer ist ein Engel!',
  neg10_Good_night: 'Gute Nacht!',
  neg12_Nothing_will_happen: 'Es wird nichts passieren!',
  poz1_you_deserve_it: 'Das hast du dir verdient!',
  poz2_you_are_rich_today: 'Heute bist du reich!',
  "poz3_That's_a_bullseye": 'Volltreffer!',
  poz4_precious: 'Kostbar!',
  poz5_your_pool_is_full: 'Dein Pool ist randvoll!',
  poz6_Nice_atmosphere: 'Tolle Atmosphäre!',
  poz7_Heritage_of_Millions: 'Millionenerbe!',
  poz8_Nice_necklace: 'Schicke Halskette!',
  poz9_Sleep_well_tonight: 'Schlaf heute Nacht gut!',
  poz10_Luckily_the_water_is_off: 'Zum Glück ist das Wasser abgestellt!',
  "poz11_Who_wouldn't": 'Wer würde das nicht wollen?',
  poz12_This_is_you: 'Das bist genau du!',
  poz13_Angels_surround_you: 'Engel beschützen dich!',
  poz14_You_won_the_lottery: 'Du hast im Lotto gewonnen!',
  poz15_A_relaxing_getaway: 'Ein entspannter Kurzurlaub!',
  poz16_A_furry_friend: 'Ein flauschiger Freund!',
  poz17_Romantic_dinner: 'Romantisches Abendessen!',
  poz18_To_each_their_own: 'Jedem das Seine!',
  "poz19_Let's_toast_to_tranquility": 'Ein Prost auf die Ruhe!',
  poz20_Money_follows_you: 'Das Geld folgt dir!',
};

const LUCKY_IMAGE_FR_LABELS: Record<string, string> = {
  neg1_Get_by_for_now: 'Débrouille-toi pour l’instant !',
  neg2_you_are_broke_today: 'Tu es fauché aujourd’hui !',
  neg3_you_missed: 'Raté !',
  "neg4_What's_that_stink": 'Quelle est cette odeur ?',
  neg5_where_is_the_money: 'Où est passé l’argent ?',
  neg6_You_poor_thing: 'Pauvre de toi !',
  neg7_Cool_furniture_But: 'Jolis meubles, mais...',
  neg8_A_romantic_retreat: 'Une escapade romantique !',
  neg9_Lucifer_is_also_an_angel: 'Lucifer aussi est un ange !',
  neg10_Good_night: 'Bonne nuit !',
  neg12_Nothing_will_happen: 'Il ne se passera rien !',
  poz1_you_deserve_it: 'Tu le mérites bien !',
  poz2_you_are_rich_today: 'Tu es riche aujourd’hui !',
  "poz3_That's_a_bullseye": 'En plein dans le mille !',
  poz4_precious: 'Précieux !',
  poz5_your_pool_is_full: 'Ta piscine est pleine à ras bord !',
  poz6_Nice_atmosphere: 'Superbe ambiance !',
  poz7_Heritage_of_Millions: 'Héritage de millions !',
  poz8_Nice_necklace: 'Joli collier !',
  poz9_Sleep_well_tonight: 'Dors bien ce soir !',
  poz10_Luckily_the_water_is_off: 'Heureusement que l’eau est coupée !',
  "poz11_Who_wouldn't": 'Qui n’en voudrait pas ?',
  poz12_This_is_you: 'C’est tout à fait toi !',
  poz13_Angels_surround_you: 'Les anges veillent sur toi !',
  poz14_You_won_the_lottery: 'Tu as gagné à la loterie !',
  poz15_A_relaxing_getaway: 'Une escapade reposante !',
  poz16_A_furry_friend: 'Un ami à fourrure !',
  poz17_Romantic_dinner: 'Dîner romantique !',
  poz18_To_each_their_own: 'À chacun son style !',
  "poz19_Let's_toast_to_tranquility": 'Trinquons à la sérénité !',
  poz20_Money_follows_you: 'L’argent te suit partout !',
};

const LUCKY_IMAGE_ES_LABELS: Record<string, string> = {
  neg1_Get_by_for_now: '¡Arréglatelas por ahora!',
  neg2_you_are_broke_today: '¡Hoy estás sin dinero!',
  neg3_you_missed: '¡Fallaste!',
  "neg4_What's_that_stink": '¿Qué es ese olor?',
  neg5_where_is_the_money: '¿Dónde está el dinero?',
  neg6_You_poor_thing: '¡Pobrecito!',
  neg7_Cool_furniture_But: 'Muebles geniales, pero...',
  neg8_A_romantic_retreat: '¡Una escapada romántica!',
  neg9_Lucifer_is_also_an_angel: '¡Lucifer también es un ángel!',
  neg10_Good_night: '¡Buenas noches!',
  neg12_Nothing_will_happen: '¡No pasará nada!',
  poz1_you_deserve_it: '¡Te lo mereces!',
  poz2_you_are_rich_today: '¡Hoy eres rico!',
  "poz3_That's_a_bullseye": '¡Justo en el blanco!',
  poz4_precious: '¡Precioso!',
  poz5_your_pool_is_full: '¡Tu piscina está llena!',
  poz6_Nice_atmosphere: '¡Gran ambiente!',
  poz7_Heritage_of_Millions: '¡Herencia millonaria!',
  poz8_Nice_necklace: '¡Lindo collar!',
  poz9_Sleep_well_tonight: '¡Duerme bien esta noche!',
  poz10_Luckily_the_water_is_off: '¡Por suerte cortaron el agua!',
  "poz11_Who_wouldn't": '¿Quién no querría?',
  poz12_This_is_you: '¡Este eres tú!',
  poz13_Angels_surround_you: '¡Los ángeles te rodean!',
  poz14_You_won_the_lottery: '¡Ganaste la lotería!',
  poz15_A_relaxing_getaway: '¡Un descanso relajante!',
  poz16_A_furry_friend: '¡Un amigo peludo!',
  poz17_Romantic_dinner: '¡Cena romántica!',
  poz18_To_each_their_own: '¡Cada quien con su gusto!',
  "poz19_Let's_toast_to_tranquility": '¡Brindemos por la tranquilidad!',
  poz20_Money_follows_you: '¡El dinero te persigue!',
};

const ALL_IMAGES = getProcessedDynamicImages();

import ShareResult from './ShareResult';
import ImageZoomModal from './ImageZoomModal';
import { triggerConfetti, resetConfetti } from '../utils/confetti';

interface LuckyImageGameProps {
  onUseCredit: () => boolean;
  onShowAd: () => void;
}

type RevealStyle = 'flip' | 'magic';

const MAGIC_PARTICLES = [
  { angle: 0, distance: 122, color: 'bg-amber-300', size: 'w-3 h-3', delay: 0 },
  { angle: 30, distance: 112, color: 'bg-emerald-300', size: 'w-2.5 h-2.5', delay: 0.15 },
  { angle: 60, distance: 126, color: 'bg-fuchsia-300', size: 'w-3.5 h-3.5', delay: 0.08 },
  { angle: 90, distance: 116, color: 'bg-yellow-200', size: 'w-2.5 h-2.5', delay: 0.22 },
  { angle: 120, distance: 124, color: 'bg-teal-200', size: 'w-3 h-3', delay: 0.05 },
  { angle: 150, distance: 114, color: 'bg-amber-200', size: 'w-2 h-2', delay: 0.18 },
  { angle: 180, distance: 120, color: 'bg-emerald-400', size: 'w-3.5 h-3.5', delay: 0.1 },
  { angle: 210, distance: 118, color: 'bg-violet-300', size: 'w-2.5 h-2.5', delay: 0.25 },
  { angle: 240, distance: 126, color: 'bg-amber-300', size: 'w-3 h-3', delay: 0.04 },
  { angle: 270, distance: 114, color: 'bg-teal-300', size: 'w-2.5 h-2.5', delay: 0.2 },
  { angle: 300, distance: 122, color: 'bg-yellow-200', size: 'w-3.5 h-3.5', delay: 0.12 },
  { angle: 330, distance: 116, color: 'bg-emerald-300', size: 'w-2 h-2', delay: 0.28 },
];

const FLIP_SPARKLES = [
  { top: '-6%', left: '12%', delay: 0 },
  { top: '-8%', left: '82%', delay: 0.25 },
  { top: '24%', left: '-7%', delay: 0.45 },
  { top: '28%', left: '103%', delay: 0.15 },
  { top: '74%', left: '-6%', delay: 0.35 },
  { top: '78%', left: '102%', delay: 0.55 },
  { top: '102%', left: '18%', delay: 0.2 },
  { top: '101%', left: '80%', delay: 0.4 },
];

const REVEAL_STATUS_TEXTS = [
  'READING YOUR ENERGY...',
  'DESTINY IS ALIGNING...',
  'REVEALING YOUR FATE!',
];

const LuckyImageGame: React.FC<LuckyImageGameProps> = ({ onUseCredit, onShowAd }) => {
  const { selectedLuckyImageIndex, lastLuckyImageUpdate, setLuckyImageIndex, luckyImageHistory, luckyImageHistoryDates, recordGameResult, getDailyPlays, incrementDailyPlays, playClick, playWin, stopAllGameSounds, isPremiumActive, setPremiumModalOpen, t, language } = useAppContext();
  const getImgLabel = (img: CollectibleLuckyImage) =>
    language === 'tr'
      ? (LUCKY_IMAGE_TR_LABELS[img.id] || img.label)
      : language === 'de'
      ? (LUCKY_IMAGE_DE_LABELS[img.id] || img.label)
      : language === 'fr'
      ? (LUCKY_IMAGE_FR_LABELS[img.id] || img.label)
      : language === 'es'
      ? (LUCKY_IMAGE_ES_LABELS[img.id] || img.label)
      : img.label;
  const scrollRef = useDragToScroll();
  const [selectedImage, setSelectedImage] = useState<CollectibleLuckyImage | null>(null);
  const [pendingImage, setPendingImage] = useState<CollectibleLuckyImage | null>(null);
  const [isRevealing, setIsRevealing] = useState(false);
  const [revealStyle, setRevealStyle] = useState<RevealStyle>('flip');
  const [revealPhase, setRevealPhase] = useState<0 | 1 | 2>(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [isNewDiscovery, setIsNewDiscovery] = useState(false);
  const [hasAdEntry, setHasAdEntry] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showCollection, setShowCollection] = useState(false);
  const [fullscreenCollectionItem, setFullscreenCollectionItem] = useState<{ url: string; label: string } | null>(null);
  const [showAdPrompt, setShowAdPrompt] = useState(false);
  const [isAdLoading, setIsAdLoading] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<{ url: string; label: string } | null>(null);

  const [collected, setCollected] = useState<string[]>(() => {
    const initial = new Set<string>();
    try {
      const saved = localStorage.getItem(COLLECTION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          parsed.forEach((id: string) => {
            if (ALL_IMAGES.some(img => img.id === id)) initial.add(id);
          });
        }
      }
    } catch {
      // ignore parse errors
    }
    return Array.from(initial);
  });

  // Backfill collection with any images already present in luckyImageHistory
  useEffect(() => {
    if (!luckyImageHistory || luckyImageHistory.length === 0) return;
    setCollected(prev => {
      const next = new Set(prev);
      let changed = false;
      luckyImageHistory.forEach(idx => {
        const img = ALL_IMAGES[idx];
        if (img && !next.has(img.id)) {
          next.add(img.id);
          changed = true;
        }
      });
      if (!changed) return prev;
      const arr = Array.from(next);
      try {
        localStorage.setItem(COLLECTION_KEY, JSON.stringify(arr));
      } catch {
        // ignore quota errors
      }
      return arr;
    });
  }, [luckyImageHistory]);

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const phase1TimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const phase2TimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const flipTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastPickedIndexRef = useRef<number | null>(selectedLuckyImageIndex);

  const clearRevealTimers = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (phase1TimeoutRef.current) clearTimeout(phase1TimeoutRef.current);
    if (phase2TimeoutRef.current) clearTimeout(phase2TimeoutRef.current);
    if (flipTimeoutRef.current) clearTimeout(flipTimeoutRef.current);
  };

  useEffect(() => {
    return () => {
      clearRevealTimers();
      stopAllGameSounds();
      resetConfetti();
    };
  }, []);

  useEffect(() => {
    const now = Date.now();
    const isSameDay = lastLuckyImageUpdate > 0 && new Date(now).toDateString() === new Date(lastLuckyImageUpdate).toDateString();
    
    // Check if we have a valid image for today
    if (selectedLuckyImageIndex !== null && isSameDay) {
      // It's the same day, show the already selected image
      setSelectedImage(ALL_IMAGES[selectedLuckyImageIndex]);
    } else {
      // It's a new day, reset the local state so the user can pick
      setSelectedImage(null);
    }
  }, [selectedLuckyImageIndex, lastLuckyImageUpdate]);

  const handleReveal = () => {
    if (hasAdEntry) {
      setHasAdEntry(false);
    } else if (!onUseCredit()) {
      onShowAd();
      return;
    }

    // Pick the next image upfront (never repeat the previous image back-to-back)
    const prevIndex = lastPickedIndexRef.current ?? selectedLuckyImageIndex;
    const allIndices = Array.from({ length: ALL_IMAGES.length }, (_, i) => i);
    const availableIndices = allIndices.filter(index => !(luckyImageHistory || []).includes(index) && index !== prevIndex);
    const pool = availableIndices.length > 0
      ? availableIndices
      : (allIndices.length > 1 ? allIndices.filter(i => i !== prevIndex) : allIndices);
    const randomIndex = pool[Math.floor(Math.random() * pool.length)];
    lastPickedIndexRef.current = randomIndex;
    const img = ALL_IMAGES[randomIndex];

    // Alternate between Clean 3D Flip ('flip') and Magic Glow Burst ('magic')
    const lastStyle = localStorage.getItem('lucky_image_last_reveal_style');
    const nextStyle: RevealStyle = lastStyle === 'flip' ? 'magic' : 'flip';
    localStorage.setItem('lucky_image_last_reveal_style', nextStyle);

    setRevealStyle(nextStyle);
    setPendingImage(img);
    setRevealPhase(0);
    setIsFlipping(false);
    setIsRevealing(true);

    clearRevealTimers();

    // Escalating suspense phases
    phase1TimeoutRef.current = setTimeout(() => {
      setRevealPhase(1);
    }, 950);

    phase2TimeoutRef.current = setTimeout(() => {
      setRevealPhase(2);
    }, 1900);

    if (nextStyle === 'flip') {
      // Build mystery & charge energy, then dramatic 180deg flip onto the real image
      flipTimeoutRef.current = setTimeout(() => {
        setIsFlipping(true);
      }, 1950);
    }

    const revealDuration = 2850;
    timeoutRef.current = setTimeout(() => {
      setCollected(prev => {
        const alreadyHas = prev.includes(img.id);
        setIsNewDiscovery(!alreadyHas);
        if (alreadyHas) return prev;
        const next = [...prev, img.id];
        try {
          localStorage.setItem(COLLECTION_KEY, JSON.stringify(next));
        } catch {
          // ignore quota errors
        }
        return next;
      });

      setLuckyImageIndex(randomIndex);
      setSelectedImage(img);
      setPendingImage(null);
      setIsFlipping(false);
      setIsRevealing(false);
      incrementDailyPlays('lucky-image');

      const isWin = img.type === 'rich' || img.type === 'lucky';
      // Record result for luck statistics: 'rich' or 'lucky' are wins
      recordGameResult(isWin, 'luckyimage');

      if (isWin) {
        playWin();
        triggerConfetti({
          particleCount: 85,
          spread: 75,
          origin: { y: 0.52 },
          colors: ['#10b981', '#fbbf24', '#34d399', '#fde047'],
        });
      }
    }, revealDuration);
  };

  const handleReset = () => {
    clearRevealTimers();
    stopAllGameSounds();
    resetConfetti();
    const plays = getDailyPlays('lucky-image');
    if (!isPremiumActive && plays >= 1) {
      setShowAdPrompt(true);
    } else {
      setIsNewDiscovery(false);
      setSelectedImage(null);
    }
  };

  const handleWatchAd = async () => {
    stopAllGameSounds();
    resetConfetti();
    setIsAdLoading(true);
    const reward = await adService.showRewardedAd();
    setIsAdLoading(false);
    if (reward) {
      setShowAdPrompt(false);
      setIsNewDiscovery(false);
      setHasAdEntry(true);
      setSelectedImage(null); // 1 ad = 1 extra play
    }
  };

  return (
    <div id="game-container" className="w-full h-full flex flex-col items-center justify-center relative">
      <AnimatePresence mode="wait">
        {!selectedImage && !isRevealing ? (
          <motion.div
            key="start"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="flex flex-col items-center"
          >
            <button
              onClick={() => {
                playClick();
                setShowCollection(true);
              }}
              className="mb-6 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-black text-xs uppercase tracking-wider hover:bg-amber-100 active:scale-95 transition-all"
            >
              <Trophy size={13} />
              {t('luckyImage.collection', { count: collected.length, total: ALL_IMAGES.length })}
            </button>

            <div className="w-48 h-48 bg-slate-50 rounded-[2.5rem] border-4 border-dashed border-slate-200 flex items-center justify-center mb-8">
              <ImageIcon size={64} className="text-slate-200" />
            </div>
            <button
              onClick={handleReveal}
              className="px-12 py-5 bg-emerald-500 text-white rounded-3xl font-black text-xl shadow-xl shadow-emerald-100 hover:bg-emerald-600 transition-all active:scale-95 flex items-center gap-3"
            >
              <Sparkles fill="currentColor" />
              {t('luckyImage.seeImage')}
            </button>
            <p className="mt-4 text-slate-400 font-bold text-xs uppercase tracking-widest">{t('common.costs1Credit')}</p>
            
            {luckyImageHistory && luckyImageHistory.length > 0 && (
              <button
                onClick={() => setShowHistory(true)}
                className="mt-8 flex items-center gap-2 text-slate-400 hover:text-slate-600 font-bold text-sm transition-colors"
              >
                <History size={16} />
                {t('luckyImage.viewHistory')}
              </button>
            )}
          </motion.div>
        ) : isRevealing ? (
          <motion.div
            key={`revealing-${revealStyle}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: revealStyle === 'flip' ? 0.05 : 0.2 } }}
            className="flex flex-col items-center"
          >
            {revealStyle === 'flip' ? (
              /* Option 2: Mysterious & Dramatic Single 3D Card Flip */
              <div className="relative w-72 h-72 mb-8 flex items-center justify-center" style={{ perspective: '1300px' }}>
                {/* Deep cosmic aura that intensifies across phases */}
                <motion.div
                  animate={{
                    opacity: revealPhase === 0 ? [0.22, 0.42, 0.22] : revealPhase === 1 ? [0.45, 0.85, 0.55] : [0.9, 0.35],
                    scale: revealPhase === 0 ? [0.96, 1.05, 0.96] : revealPhase === 1 ? [1.04, 1.18, 1.08] : [1.22, 1.05],
                  }}
                  transition={{ duration: revealPhase === 2 ? 0.8 : 1.1, repeat: revealPhase === 2 ? 0 : Infinity, ease: 'easeInOut' }}
                  className="absolute -inset-5 rounded-[3.8rem] bg-[radial-gradient(circle,rgba(251,191,36,0.55)_0%,rgba(16,185,129,0.45)_45%,rgba(99,102,241,0.28)_75%,transparent_100%)] blur-2xl pointer-events-none"
                />

                {/* Rotating mystical halo ring behind card */}
                <motion.div
                  animate={{
                    rotate: 360,
                    scale: revealPhase === 1 ? 1.08 : 0.96,
                    opacity: isFlipping ? 0 : 0.65,
                  }}
                  transition={{ rotate: { duration: 7, repeat: Infinity, ease: 'linear' }, duration: 0.5 }}
                  className="absolute w-80 h-80 rounded-full border border-dashed border-amber-300/60 pointer-events-none"
                />

                {/* Twinkling sparkles around the card */}
                {FLIP_SPARKLES.map((sp, idx) => (
                  <motion.div
                    key={idx}
                    style={{ top: sp.top, left: sp.left }}
                    animate={{
                      scale: revealPhase === 1 ? [0.6, 1.45, 0.6] : [0.3, 1, 0.3],
                      opacity: isFlipping ? 0 : [0.2, 1, 0.2],
                      rotate: [0, 90, 180],
                    }}
                    transition={{ duration: revealPhase === 1 ? 0.75 : 1.3, delay: sp.delay, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute pointer-events-none text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]"
                  >
                    <Sparkles size={idx % 2 === 0 ? 18 : 13} />
                  </motion.div>
                ))}

                <motion.div
                  initial={{ scale: 0.88, y: 12, rotateY: 0, rotateZ: 0 }}
                  animate={
                    isFlipping
                      ? { scale: [1.06, 1.08, 1], y: 0, rotateY: 180, rotateZ: 0 }
                      : revealPhase === 1
                      ? {
                          scale: [1.02, 1.06, 1.03, 1.07, 1.04],
                          y: -8,
                          rotateZ: [0, -2.5, 2.5, -3, 3, 0],
                          rotateY: 0,
                        }
                      : {
                          scale: [0.95, 1.01, 0.98],
                          y: [4, -6, 2],
                          rotateZ: 0,
                          rotateY: 0,
                        }
                  }
                  transition={
                    isFlipping
                      ? { duration: 0.82, ease: [0.22, 1, 0.36, 1] }
                      : revealPhase === 1
                      ? { duration: 0.85, ease: 'easeInOut' }
                      : { duration: 0.95, ease: 'easeInOut' }
                  }
                  style={{ transformStyle: 'preserve-3d' }}
                  className="relative w-72 h-72 z-10"
                >
                  {/* Card Front (Ornate Mysterious Back Design) */}
                  <div
                    style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                    className="absolute inset-0 rounded-[3rem] shadow-[0_24px_55px_rgba(15,23,42,0.45)] border-4 border-amber-300/85 bg-gradient-to-br from-slate-900 via-emerald-950 to-indigo-950 p-4 flex items-center justify-center overflow-hidden"
                  >
                    {/* Repeating golden light sheen */}
                    <motion.div
                      animate={{ x: ['-150%', '240%'] }}
                      transition={{ duration: 1.05, repeat: Infinity, repeatDelay: 0.25, ease: 'easeInOut' }}
                      className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-amber-200/35 to-transparent -skew-x-12 pointer-events-none"
                    />
                    <div className="w-full h-full rounded-[2.2rem] border-2 border-amber-300/50 bg-[radial-gradient(circle_at_50%_42%,rgba(251,191,36,0.28),rgba(16,185,129,0.1)_48%,transparent_75%)] flex flex-col items-center justify-center gap-3 relative overflow-hidden">
                      {/* Inner arcane rotating ring */}
                      <motion.div
                        animate={{ rotate: -360 }}
                        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                        className="absolute w-44 h-44 rounded-full border border-amber-300/30 border-dashed"
                      />
                      <motion.div
                        animate={{
                          scale: revealPhase === 1 ? [1, 1.25, 1] : [0.95, 1.08, 0.95],
                          boxShadow:
                            revealPhase === 1
                              ? ['0 0 20px rgba(251,191,36,0.4)', '0 0 42px rgba(251,191,36,0.9)', '0 0 20px rgba(251,191,36,0.4)']
                              : '0 0 18px rgba(251,191,36,0.35)',
                        }}
                        transition={{ duration: 0.7, repeat: Infinity }}
                        className="relative z-10 w-20 h-20 rounded-full border-2 border-amber-300/80 flex items-center justify-center bg-gradient-to-br from-amber-400/25 to-emerald-500/20"
                      >
                        <Sparkles className="text-amber-300" size={38} />
                      </motion.div>
                      <span className="relative z-10 text-xs font-black tracking-[0.35em] text-amber-200/95 uppercase drop-shadow">
                        MYSTERY
                      </span>
                      <span className="relative z-10 text-[10px] font-bold tracking-[0.28em] text-emerald-200/75 uppercase">
                        LUCKY IMAGE
                      </span>
                    </div>
                  </div>

                  {/* Card Back (Actual Photo) */}
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                    className="absolute inset-0 rounded-[3rem] overflow-hidden shadow-2xl border-4 border-white bg-white"
                  >
                    {pendingImage && (
                      <img
                        src={pendingImage.url}
                        alt={pendingImage.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                </motion.div>
              </div>
            ) : (
              /* Option 4: Mysterious Cosmic Energy & Flash Burst (GPU-friendly, zero blur flicker) */
              <div className="relative w-72 h-72 mb-8 flex items-center justify-center">
                {/* Deep mysterious portal backdrop (soft radial gradient without heavy CSS blur) */}
                <motion.div
                  animate={{
                    scale: revealPhase === 0 ? [0.88, 1.04] : revealPhase === 1 ? [1.04, 1.18] : [1.18, 1.35],
                    opacity: revealPhase === 0 ? [0.35, 0.65] : revealPhase === 1 ? [0.65, 0.9] : [0.9, 1],
                  }}
                  transition={{ duration: 0.95, ease: 'easeInOut' }}
                  className="absolute -inset-6 rounded-full pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(251,191,36,0.42) 0%, rgba(16,185,129,0.34) 36%, rgba(139,92,246,0.22) 60%, transparent 74%)',
                  }}
                />

                {/* Spinning golden light rays (no blur filter) */}
                <motion.div
                  animate={{ rotate: 360, opacity: revealPhase === 0 ? 0.28 : 0.68, scale: revealPhase === 2 ? 1.25 : 1 }}
                  transition={{ rotate: { duration: 6, repeat: Infinity, ease: 'linear' }, duration: 0.7 }}
                  className="absolute w-72 h-72 rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,rgba(251,191,36,0.24)_25deg,transparent_50deg,rgba(16,185,129,0.22)_95deg,transparent_125deg,rgba(251,191,36,0.24)_180deg,transparent_215deg,rgba(168,85,247,0.22)_265deg,transparent_305deg)] pointer-events-none"
                />

                {/* Outer rotating arcane ring */}
                <motion.div
                  animate={{ rotate: 360, scale: revealPhase === 1 ? [1, 0.94, 1.04] : 1 }}
                  transition={{ rotate: { duration: 4.5, repeat: Infinity, ease: 'linear' }, duration: 0.9 }}
                  className="absolute w-64 h-64 rounded-full border-2 border-dashed border-emerald-400/75"
                />

                {/* Middle counter-rotating gold ring */}
                <motion.div
                  animate={{ rotate: -360, scale: revealPhase === 1 ? [0.96, 1.06, 0.96] : 1 }}
                  transition={{ rotate: { duration: 3.2, repeat: Infinity, ease: 'linear' }, duration: 0.8, repeat: Infinity }}
                  className="absolute w-48 h-48 rounded-full border-2 border-amber-300/85"
                />

                {/* Inner fast mystic violet/teal ring */}
                <motion.div
                  animate={{ rotate: 360, scale: revealPhase === 2 ? 1.3 : [0.92, 1.06, 0.92] }}
                  transition={{ rotate: { duration: 1.8, repeat: Infinity, ease: 'linear' }, duration: 0.7, repeat: Infinity }}
                  className="absolute w-32 h-32 rounded-full border-2 border-dotted border-violet-300/90"
                />

                {/* 12 converging starlight orbs across 2 waves (no per-particle box-shadow) */}
                {MAGIC_PARTICLES.map((p, idx) => {
                  const rad = (p.angle * Math.PI) / 180;
                  const startX = Math.cos(rad) * p.distance;
                  const startY = Math.sin(rad) * p.distance;
                  const midX = Math.cos(rad + 0.55) * (p.distance * 0.52);
                  const midY = Math.sin(rad + 0.55) * (p.distance * 0.52);
                  return (
                    <motion.div
                      key={idx}
                      initial={{ x: startX, y: startY, scale: 0.3, opacity: 0 }}
                      animate={{
                        x: [startX, midX, 0],
                        y: [startY, midY, 0],
                        scale: [0.4, 1.25, 0.15],
                        opacity: [0, 1, 0],
                      }}
                      transition={{
                        duration: 1.15,
                        delay: p.delay,
                        repeat: 1,
                        repeatDelay: 0.1,
                        ease: 'easeIn',
                      }}
                      className={`absolute ${p.size} rounded-full ${p.color}`}
                    />
                  );
                })}

                {/* Expanding shockwave ring in phase 2 */}
                {revealPhase >= 1 && (
                  <motion.div
                    initial={{ scale: 0.4, opacity: 0.85 }}
                    animate={{ scale: 1.55, opacity: 0 }}
                    transition={{ duration: 0.95, repeat: Infinity, ease: 'easeOut' }}
                    className="absolute w-40 h-40 rounded-full border-2 border-amber-200/80 pointer-events-none"
                  />
                )}

                {/* Center mystical energy core */}
                <motion.div
                  animate={
                    revealPhase === 0
                      ? { scale: [0.88, 1.06, 0.95] }
                      : revealPhase === 1
                      ? { scale: [0.95, 1.2, 0.94, 1.24] }
                      : { scale: [1.08, 0.9, 1.55] }
                  }
                  transition={{ duration: 0.9, ease: 'easeInOut' }}
                  className="relative z-10 w-24 h-24 rounded-full bg-gradient-to-br from-indigo-600 via-emerald-500 to-amber-300 flex items-center justify-center shadow-xl border-2 border-white/60"
                >
                  <Sparkles className="text-white" size={40} />
                </motion.div>

                {/* Brilliant final flash right before photo appears (soft radial gradient, no blur filter) */}
                <motion.div
                  initial={{ scale: 0.2, opacity: 0 }}
                  animate={
                    revealPhase === 2
                      ? { scale: [0.3, 1.45], opacity: [0, 0.92] }
                      : { scale: 0.2, opacity: 0 }
                  }
                  transition={{ duration: 0.75, ease: 'easeOut' }}
                  className="absolute inset-0 rounded-full pointer-events-none z-20"
                  style={{
                    background: 'radial-gradient(circle, #ffffff 15%, rgba(254,240,138,0.7) 48%, transparent 72%)',
                  }}
                />
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.p
                key={revealPhase}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="text-lg font-black text-slate-800 tracking-[0.2em] uppercase text-center"
              >
                {revealPhase === 0 ? t('luckyImage.phase0') : revealPhase === 1 ? t('luckyImage.phase1') : t('luckyImage.phase2')}
              </motion.p>
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div
            key="result"
            initial={
              revealStyle === 'flip'
                ? { opacity: 1, scale: 1 }
                : { opacity: 0, scale: 0.84 }
            }
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 210, damping: 20 }}
            className="flex flex-col items-center w-full"
          >
            <button
              onClick={() => {
                playClick();
                setShowCollection(true);
              }}
              className="mb-5 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-black text-xs uppercase tracking-wider hover:bg-amber-100 active:scale-95 transition-all"
            >
              <Trophy size={13} />
              {t('luckyImage.collection', { count: collected.length, total: ALL_IMAGES.length })}
            </button>
            <button
              type="button"
              onClick={() => setZoomedImage({ url: selectedImage.url, label: getImgLabel(selectedImage) })}
              className="relative group cursor-zoom-in active:scale-[0.98] transition-transform"
              aria-label="Zoom image"
            >
              <div className={`absolute -inset-4 rounded-[3.5rem] blur-xl opacity-20 transition-all duration-500 ${
                selectedImage.type === 'rich' ? 'bg-amber-400' : 
                selectedImage.type === 'lucky' ? 'bg-emerald-400' : 
                selectedImage.type === 'poor' ? 'bg-slate-400' : 'bg-red-400'
              }`} />
              <img
                src={selectedImage.url}
                alt={getImgLabel(selectedImage)}
                referrerPolicy="no-referrer"
                className="w-72 h-72 object-cover rounded-[3rem] shadow-2xl relative z-10 border-4 border-white"
              />
              {isNewDiscovery && (
                <motion.div
                  initial={{ scale: 0, rotate: -12 }}
                  animate={{ scale: 1, rotate: -8 }}
                  className="absolute top-3 right-3 z-20 px-3 py-1 rounded-full bg-amber-400 text-amber-950 font-black text-[10px] uppercase tracking-widest shadow-md"
                >
                  {t('common.new')}
                </motion.div>
              )}
              <div className="absolute bottom-3 right-3 z-20 p-2 rounded-full bg-slate-900/55 text-white backdrop-blur-sm border border-white/25 shadow-md group-hover:scale-110 transition-transform">
                <ZoomIn size={16} />
              </div>
            </button>
            
            <div className="mt-8 text-center">
              <h3 className={`text-3xl font-black mb-2 ${
                selectedImage.type === 'rich' ? 'text-amber-600' : 
                selectedImage.type === 'lucky' ? 'text-emerald-600' : 
                selectedImage.type === 'poor' ? 'text-slate-600' : 'text-red-600'
              }`}>
                {getImgLabel(selectedImage)}
              </h3>
              <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">{t('luckyImage.yourDestiny')}</p>
            </div>

            <div className="flex flex-col items-center gap-4 mt-8">
              <button
                onClick={handleReset}
                className="flex items-center gap-2 px-8 py-3 bg-slate-100 text-slate-600 rounded-full font-bold hover:bg-slate-200 transition-colors"
              >
                <RotateCcw size={18} />
                {t('common.tryAgain')}
              </button>

              <div className="w-full max-w-[200px]">
                <ShareResult gameName="Lucky Image" />
              </div>

              {luckyImageHistory && luckyImageHistory.length > 0 && (
                <button
                  onClick={() => setShowHistory(true)}
                  className="flex items-center gap-2 text-slate-400 hover:text-slate-600 font-bold text-sm transition-colors"
                >
                  <History size={16} />
                  {t('luckyImage.viewHistory')}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lucky Image Collection Modal */}
      <AnimatePresence>
        {showCollection && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setShowCollection(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-[2.2rem] p-6 w-full max-w-sm max-h-[80vh] flex flex-col shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Trophy size={18} className="text-amber-500" />
                  <h3 className="font-black text-slate-800 uppercase tracking-wider text-sm">
                    {t('luckyImage.collectionTitle', { count: collected.length, total: ALL_IMAGES.length })}
                  </h3>
                </div>
                <button
                  onClick={() => setShowCollection(false)}
                  className="p-1.5 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5 overflow-y-auto pr-1">
                {ALL_IMAGES.map(item => {
                  const unlocked = collected.includes(item.id);
                  const isLucky = item.type === 'lucky' || item.type === 'rich';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        if (unlocked) {
                          playClick();
                          setFullscreenCollectionItem({ url: item.url, label: getImgLabel(item) });
                        }
                      }}
                      className={`p-2 rounded-2xl border flex flex-col items-center justify-center text-center gap-1.5 transition-transform ${
                        unlocked
                          ? isLucky
                            ? 'bg-emerald-50/60 border-emerald-200 cursor-zoom-in active:scale-95'
                            : 'bg-rose-50/60 border-rose-200 cursor-zoom-in active:scale-95'
                          : 'bg-slate-50 border-slate-100 opacity-45 grayscale cursor-default'
                      }`}
                    >
                      <div className="w-full aspect-square rounded-xl overflow-hidden flex items-center justify-center bg-white/70">
                        {unlocked ? (
                          <img
                            src={item.url}
                            alt={getImgLabel(item)}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-2xl">❓</span>
                        )}
                      </div>
                      <span className="text-[10px] font-bold text-slate-700 leading-tight line-clamp-2 w-full">
                        {unlocked ? getImgLabel(item) : t('common.locked')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tap-to-Fullscreen Collection Lightbox (Phone-screen frame, tap anywhere to return) */}
      <AnimatePresence>
        {fullscreenCollectionItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              playClick();
              setFullscreenCollectionItem(null);
            }}
            className="fixed inset-0 z-[260] bg-black/75 backdrop-blur-sm flex items-center justify-center sm:p-4 cursor-zoom-out"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              className="relative w-full max-w-md h-full sm:h-[94vh] sm:rounded-[2.4rem] overflow-hidden bg-slate-950/95 shadow-2xl sm:border sm:border-white/15 flex flex-col items-center justify-center p-6 text-center"
            >
              <img
                src={fullscreenCollectionItem.url}
                alt={fullscreenCollectionItem.label}
                referrerPolicy="no-referrer"
                className="w-full max-w-[340px] max-h-[72vh] rounded-[2rem] object-contain shadow-2xl border-4 border-white/25 mb-4"
              />
              <h3 className="text-xl font-black text-white tracking-tight px-2">
                {fullscreenCollectionItem.label}
              </h3>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* History Modal */}
      <AnimatePresence>
        {showHistory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setShowHistory(false)}
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              ref={scrollRef}
              className="relative w-full max-w-md bg-white rounded-[2.5rem] p-6 shadow-2xl max-h-[80vh] overflow-y-auto select-none"
            >
              <div className="flex items-center justify-between mb-6 sticky top-0 bg-white z-10 pb-2 border-b border-slate-100">
                <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <History size={20} className="text-slate-400" />
                  {t('luckyImage.historyTitle')}
                </h3>
                <button 
                  onClick={() => setShowHistory(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 bg-slate-50 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4">
                {luckyImageHistory?.map((imageIndex, i) => {
                  const img = ALL_IMAGES[imageIndex];
                  if (!img) return null;
                  
                  return (
                    <div key={i} className="flex items-center gap-4 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <button
                        type="button"
                        onClick={() => setZoomedImage({ url: img.url, label: getImgLabel(img) })}
                        className="relative w-16 h-16 shrink-0 cursor-zoom-in active:scale-95 transition-transform"
                        aria-label={`Zoom ${getImgLabel(img)}`}
                      >
                        <img 
                          src={img.url} 
                          alt={getImgLabel(img)} 
                          className="w-full h-full object-cover rounded-xl shadow-sm"
                          referrerPolicy="no-referrer"
                        />
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className={`font-bold truncate ${
                          img.type === 'rich' ? 'text-amber-600' : 
                          img.type === 'lucky' ? 'text-emerald-600' : 
                          img.type === 'poor' ? 'text-slate-600' : 'text-red-600'
                        }`}>
                          {getImgLabel(img)}
                        </div>
                        <div className="text-xs text-slate-400 font-medium uppercase tracking-wider mt-1">
                          {luckyImageHistoryDates?.[i]
                            ? formatRelativeDateKey(luckyImageHistoryDates[i])
                            : i === 0 ? 'Latest' : `Play #${i + 1}`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Ad Prompt Modal */}
      <AnimatePresence>
        {showAdPrompt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl relative"
            >
              <button 
                onClick={() => setShowAdPrompt(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
                disabled={isAdLoading}
              >
                <X size={20} />
              </button>
              
              <div className="text-center mb-6 mt-2">
                <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-blue-500">
                  <ImageIcon size={32} />
                </div>
                <h3 className="text-xl font-black text-slate-800 mb-2">{t('luckyImage.limitTitle')}</h3>
                <p className="text-slate-500 font-medium text-sm">
                  {t('luckyImage.limitDesc')}
                </p>
              </div>
              
              <div className="flex flex-col gap-3">
                <button
                  onClick={handleWatchAd}
                  disabled={isAdLoading}
                  className="w-full py-4 bg-blue-500 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-500/30 active:scale-95 transition-transform disabled:opacity-50"
                >
                  {isAdLoading ? t('common.loading') : t('luckyImage.watch1Ad')}
                </button>
                <button
                  onClick={() => {
                    playClick();
                    setShowAdPrompt(false);
                    setPremiumModalOpen(true);
                  }}
                  disabled={isAdLoading}
                  className="w-full py-3.5 bg-gradient-to-r from-amber-400 to-yellow-400 text-amber-950 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-md active:scale-95 transition-transform"
                >
                  <Crown size={16} />
                  {t('luckyImage.goVip')}
                </button>
                <button
                  onClick={() => setShowAdPrompt(false)}
                  disabled={isAdLoading}
                  className="w-full py-3.5 bg-slate-100 text-slate-600 rounded-2xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <ImageZoomModal
        isOpen={!!zoomedImage}
        src={zoomedImage?.url || null}
        alt={zoomedImage?.label || 'Lucky Image'}
        caption={zoomedImage?.label}
        onClose={() => setZoomedImage(null)}
      />
    </div>
  );
};

export default LuckyImageGame;
