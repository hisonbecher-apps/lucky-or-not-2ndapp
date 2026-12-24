import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAppContext } from '../context/AppContext';
import { useSocket } from '../context/SocketContext';
import { GAMES, GameId } from '../types';
import { X, Loader2 } from 'lucide-react';
import { resetConfetti } from '../utils/confetti';
import { useDragToScroll } from '../hooks/useDragToScroll';
import SpinBottleGame from '../components/SpinBottleGame';
import LuckyImageGame from '../components/LuckyImageGame';
import FortuneCookieGame from '../components/FortuneCookieGame';
import ShortStrawGame from '../components/ShortStrawGame';
import RockPaperScissorsGame from '../components/RockPaperScissorsGame';
import GiftBoxGame from '../components/GiftBoxGame';
import CoinFlipGame from '../components/CoinFlipGame';
import WheelOfFortuneGame from '../components/WheelOfFortuneGame';
import DaisyLoveGame from '../components/DaisyLoveGame';
import BrideBouquetGame from '../components/BrideBouquetGame';
import FateLightGame from '../components/FateLightGame';
import Magic8BallGame from '../components/Magic8BallGame';
import GlobalHeader from '../components/GlobalHeader';

interface GameDetailPageProps {
  gameId: GameId;
  onBack: (wasChallenge?: boolean) => void;
  onShowAd: () => void;
  onOpenShop: () => void;
  onOpenProfile?: () => void;
}

const GameDetailPage: React.FC<GameDetailPageProps> = ({ gameId, onBack, onShowAd, onOpenShop, onOpenProfile }) => {
  const { useCredit, stopAllGameSounds, language, t, getGameTitle } = useAppContext();
  const { isWaitingForOpponent, setWaitingForOpponent, waitingOpponentName, setWaitingOpponentName } = useSocket();
  const scrollRef = useDragToScroll();
  const game = GAMES.find(g => g.id === gameId)!;

  useEffect(() => {
    return () => {
      stopAllGameSounds();
      resetConfetti();
    };
  }, []); // VERY IMPORTANT: empty dependency array so it only fires on true unmount

  const handleBack = (wasChallenge?: boolean) => {
    if (isWaitingForOpponent) {
      setWaitingForOpponent(false);
      setWaitingOpponentName(null);
    }
    onBack(wasChallenge);
  };

  const handleBackChallenge = () => {
    handleBack(true);
  };

  const isSpinBottle = gameId === 'spin-bottle';
  const isLuckyImage = gameId === 'lucky-image';
  const isFortuneCookie = gameId === 'fortune-cookie';
  const isShortStraw = gameId === 'short-straw';
  const isRPS = gameId === 'rps';
  const isGiftBox = gameId === 'gift-box';
  const isCoinFlip = gameId === 'coin-flip';
  const isWheelOfFortune = gameId === 'wheel-of-fortune';
  const isDaisyLove = gameId === 'daisy-love';
  const isBrideBouquet = gameId === 'bride-bouquet';
  const isFateLight = gameId === 'fate-light';
  const isMagic8Ball = gameId === 'magic-8-ball';

  return (
    <div 
      className={`h-full w-full flex flex-col relative overflow-hidden ${isFateLight ? 'bg-slate-900' : 'bg-white'}`}
    >
      {/* Background Banner for FateLight (Behind header) */}
      {isFateLight && (
        <div className="absolute top-0 left-0 w-full z-0 pointer-events-none mt-[40px] flex justify-center">
          <img 
            src={
              language === 'tr'
                ? '/fatelightheader_tr.jpg'
                : language === 'de'
                ? '/fatelightheader_de.jpg'
                : language === 'fr'
                ? '/fatelightheader_fr.jpg'
                : language === 'es'
                ? '/fatelightheader_es.jpg'
                : '/fatelightheader.webp'
            }
            alt={getGameTitle('fate-light')}
            className={`w-[80%] max-w-[400px] h-auto object-contain opacity-95 ${language !== 'en' ? 'mix-blend-lighten' : ''}`}
          />
        </div>
      )}
      
      <GlobalHeader 
        showBack={true}
        onBack={handleBack}
        onOpenShop={onOpenShop}
        onOpenProfile={onOpenProfile}
        bgColor={isFateLight ? 'bg-transparent' : undefined}
        isTransparent={isFateLight || (!isFateLight && false)}
      />

      {/* Content */}
      <div 
        ref={scrollRef}
        className={`flex-1 min-h-0 flex flex-col items-center ${isFateLight ? 'px-2 pt-0' : 'px-8 pt-2'} text-center pb-20 overflow-y-auto touch-pan-y no-scrollbar select-none`}
      >
        {!isFateLight && (
          <div className="mb-4 shrink-0 bg-white/80 rounded-full px-4 py-1 backdrop-blur-sm">
            <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">{getGameTitle(game.id)}</h1>
          </div>
        )}


        <div className="flex-1 w-full flex justify-center items-center relative">
          {isSpinBottle ? (
            <SpinBottleGame 
              onUseCredit={useCredit} 
              onShowAd={onShowAd} 
              onPlayAgainChallenge={handleBackChallenge}
            />
          ) : isLuckyImage ? (
            <LuckyImageGame 
              onUseCredit={useCredit} 
              onShowAd={onShowAd} 
            />
          ) : isFortuneCookie ? (
            <FortuneCookieGame 
              onUseCredit={useCredit} 
              onShowAd={onShowAd} 
            />
          ) : isShortStraw ? (
            <ShortStrawGame 
              onUseCredit={useCredit} 
              onShowAd={onShowAd} 
              onPlayAgainChallenge={handleBackChallenge}
            />
          ) : isRPS ? (
            <RockPaperScissorsGame 
              onUseCredit={useCredit} 
              onShowAd={onShowAd} 
              onPlayAgainChallenge={handleBackChallenge}
            />
          ) : isGiftBox ? (
            <GiftBoxGame 
              onUseCredit={useCredit} 
              onShowAd={onShowAd} 
            />
          ) : isCoinFlip ? (
            <CoinFlipGame 
              onUseCredit={useCredit} 
              onShowAd={onShowAd} 
              onPlayAgainChallenge={handleBackChallenge}
            />
          ) : isWheelOfFortune ? (
            <WheelOfFortuneGame 
              onUseCredit={useCredit} 
              onShowAd={onShowAd} 
              onPlayAgainChallenge={handleBackChallenge}
            />
          ) : isDaisyLove ? (
            <DaisyLoveGame 
              onUseCredit={useCredit} 
              onShowAd={onShowAd} 
            />
          ) : isBrideBouquet ? (
            <BrideBouquetGame 
              onUseCredit={useCredit} 
              onShowAd={onShowAd} 
              onPlayAgainChallenge={handleBackChallenge}
            />
          ) : isFateLight ? (
            <FateLightGame 
              onUseCredit={useCredit}
              onShowAd={onShowAd}
            />
          ) : isMagic8Ball ? (
            <Magic8BallGame
              onUseCredit={useCredit}
              onShowAd={onShowAd}
            />
          ) : null}
        </div>
      </div>

      {/* Waiting for Challenged Opponent Overlay */}
      <AnimatePresence>
        {isWaitingForOpponent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.92, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 12 }}
              className="w-full max-w-xs bg-white rounded-[2.2rem] p-6 shadow-2xl text-center border border-slate-100"
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center">
                <Loader2 size={32} className="animate-spin" />
              </div>
              <h3 className="text-lg font-black text-slate-800 mb-1">
                {t('challenge.sentTitle')}
              </h3>
              <p className="text-sm text-slate-500 font-medium mb-6">
                {t('challenge.waitingFor', { name: waitingOpponentName || t('common.opponent') })}
              </p>
              <button
                onClick={() => handleBack(true)}
                className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-600 font-bold text-sm transition-all flex items-center justify-center gap-2"
              >
                <X size={16} />
                {t('challenge.cancel')}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ad Popup removed - handled globally by AdModal */}
      
    </div>
  );
};

export default GameDetailPage;
