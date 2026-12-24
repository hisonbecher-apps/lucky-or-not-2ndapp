import React, { useState, useEffect } from 'react';
import { ArrowLeft, Settings as SettingsIcon, Plus, Gem } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import DetailedClover from './DetailedClover';
import VipAvatar from './VipAvatar';
import FlagIcon from './FlagIcon';
import { getAvatarUrl } from '../lib/avatarUtils';

interface GlobalHeaderProps {
  showBack?: boolean;
  onBack?: () => void;
  showSettings?: boolean;
  onOpenSettings?: () => void;
  onOpenProfile?: () => void;
  onOpenShop?: () => void;
  isTransparent?: boolean;
  bgImage?: string;
  bgColor?: string;
}

const GlobalHeader: React.FC<GlobalHeaderProps> = ({
  showBack, onBack, showSettings, onOpenSettings, onOpenProfile, onOpenShop, isTransparent, bgImage, bgColor
}) => {
  const { user, credits, gems, selectedAvatarIndex, lastCreditUpdate, creditRegenActive, creditRegenCap, creditRegenMs, isPremiumActive, setShopModalOpen, language, setLanguage, playClick } = useAppContext();
  const [timeText, setTimeText] = useState('');

  useEffect(() => {
    const isRegenRunning = isPremiumActive
      ? credits < creditRegenCap
      : credits <= 0 && Boolean(creditRegenActive || lastCreditUpdate);
    if (credits >= creditRegenCap || !isRegenRunning || !lastCreditUpdate) {
      setTimeText('');
      return;
    }

    const updateTimer = () => {
      const now = Date.now();
      const elapsed = now - (lastCreditUpdate || now);
      const remaining = creditRegenMs - elapsed;

      if (remaining <= 0) {
        setTimeText('00:00');
      } else {
        const minutes = Math.floor(remaining / 60000);
        const seconds = Math.floor((remaining % 60000) / 1000);
        const pad = (n: number) => n < 10 ? `0${n}` : n;
        setTimeText(`${pad(minutes)}:${pad(seconds)}`);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [credits, lastCreditUpdate, creditRegenActive, creditRegenCap, creditRegenMs, isPremiumActive]);

  return (
    <div 
      className={`sticky top-0 z-50 px-6 py-4 flex items-center justify-between w-full ${bgColor ? bgColor : isTransparent && !bgImage ? 'bg-transparent' : !bgImage ? 'bg-emerald-50/80 backdrop-blur-md' : ''}`}
      style={bgImage ? { backgroundImage: `url(${bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
    >
      <div className="flex items-center gap-3">
        <button 
          onClick={onOpenProfile}
          className={`relative w-[52px] h-[52px] bg-white rounded-2xl overflow-hidden shadow-sm active:scale-90 transition-transform shrink-0 ${
            isPremiumActive ? 'border-2 border-amber-400 ring-2 ring-amber-300/45 shadow-amber-300/40' : 'border-2 border-emerald-100'
          }`}
        >
          <VipAvatar
            avatarSrc={getAvatarUrl(selectedAvatarIndex)}
            isPremium={isPremiumActive}
            alt="Avatar"
            className="w-full h-full object-cover"
          />
        </button>
        
        <div className="flex flex-col items-start justify-center min-w-[100px] gap-1 py-0.5">
          {user && (
            <button 
              onClick={onOpenProfile}
              className={`text-[11px] font-black uppercase tracking-[0.2em] transition-colors text-left truncate max-w-[120px] leading-none ${isTransparent ? 'text-yellow-400 hover:text-yellow-300 drop-shadow-md' : 'text-slate-400 hover:text-emerald-500'}`}
            >
              {user.name}
            </button>
          )}
          <div className="flex items-center gap-1.5">
            <div className="relative shrink-0">
              <div className="flex items-center gap-2 bg-emerald-200 px-3 py-1 rounded-full shadow-sm border border-black shrink-0">
                <DetailedClover size={20} className="text-emerald-700 shrink-0" />
                <span className="font-black text-sm text-slate-800 leading-none tabular-nums">{credits}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onOpenShop) onOpenShop();
                    else setShopModalOpen(true);
                  }}
                  aria-label="Open shop"
                  className="ml-0.5 w-5 h-5 bg-amber-400 rounded-full flex items-center justify-center text-white shadow-sm hover:bg-amber-500 transition-colors active:scale-90 shrink-0"
                >
                  <Plus size={12} strokeWidth={4} />
                </button>
              </div>
              {timeText && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 px-2.5 py-0.5 rounded-full bg-white/95 border border-rose-300 shadow-sm pointer-events-none">
                  <span className="text-[10px] font-black text-rose-600 tracking-tight leading-none tabular-nums block whitespace-nowrap">
                    +1 • {timeText}
                  </span>
                </div>
              )}
            </div>
            {gems > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShopModalOpen(true);
                }}
                className="flex items-center gap-1 bg-sky-100 hover:bg-sky-200 px-2.5 py-1 rounded-full shadow-sm border border-sky-300 active:scale-95 transition-all shrink-0"
              >
                <Gem size={14} className="text-sky-600 shrink-0" />
                <span className="font-black text-xs text-sky-900 leading-none">{gems}</span>
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {showSettings && (
          <button
            type="button"
            onClick={() => {
              playClick();
              const order = ['en', 'tr', 'de', 'fr', 'es'] as const;
              const next = order[(order.indexOf(language) + 1) % order.length];
              setLanguage(next);
            }}
            aria-label="Toggle language"
            title={
              language === 'en'
                ? 'English (US) → Türkçe'
                : language === 'tr'
                ? 'Türkçe → Deutsch'
                : language === 'de'
                ? 'Deutsch → Français'
                : language === 'fr'
                ? 'Français → Español'
                : 'Español → English (US)'
            }
            className="w-10 h-10 bg-white rounded-full shadow-sm border border-slate-100 hover:border-emerald-200 active:scale-90 transition-all flex items-center justify-center p-1.5"
          >
            <FlagIcon lang={language} className="w-7 h-7" />
          </button>
        )}
        {showSettings && onOpenSettings && (
          <button
            onClick={onOpenSettings}
            className="p-2 bg-white rounded-full shadow-sm border border-slate-100 text-slate-500 hover:text-slate-900 transition-colors"
          >
            <SettingsIcon size={24} />
          </button>
        )}
        {onBack && (
          <button 
            onClick={onBack}
            className="p-2 bg-white rounded-full shadow-sm border border-slate-200 text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
        )}
      </div>
    </div>
  );
};

export default GlobalHeader;
