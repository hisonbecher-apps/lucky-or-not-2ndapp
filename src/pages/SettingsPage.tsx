import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Volume2, VolumeX, RotateCcw, Shield, Info, Music, X, Crown, ChevronRight, Gem, Globe, MessageSquarePlus } from 'lucide-react';
import { useDragToScroll } from '../hooks/useDragToScroll';
import GlobalHeader from '../components/GlobalHeader';
import FlagIcon from '../components/FlagIcon';
import LanguageRequestModal from '../components/LanguageRequestModal';
import { pickLang } from '../i18n/translations';
import { motion, AnimatePresence } from 'motion/react';
import privacyPolicyText from '../Privacy Policy.txt?raw';

interface SettingsPageProps {
  onBack: () => void;
  onOpenProfile: () => void;
}

const SettingsPage: React.FC<SettingsPageProps> = ({ onBack, onOpenProfile }) => {
  const { 
    soundVolume, setSoundVolume,
    musicVolume, setMusicVolume,
    resetMottoPreference,
    isPremiumActive,
    premiumPlan,
    setPremiumModalOpen,
    gems,
    setShopModalOpen,
    language,
    setLanguage,
    t,
    playClick,
    showToast
  } = useAppContext();
  const scrollRef = useDragToScroll();
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showLanguageRequest, setShowLanguageRequest] = useState(false);

  const handleBack = () => {
    onBack();
  };

  const confirmReset = () => {
    resetMottoPreference();
    setShowResetConfirm(false);
    showToast('Preferences reset! Daily motto will show on next launch.', 'success');
  };

  return (
    <div className="h-full w-full flex flex-col bg-slate-50 relative overflow-hidden">
      <GlobalHeader 
        showBack={true}
        onBack={handleBack}
        onOpenProfile={onOpenProfile}
      />

      <div 
        ref={scrollRef}
        className="flex-1 min-h-0 px-6 space-y-6 overflow-y-auto touch-pan-y pb-12 select-none"
      >
        {/* Lucky VIP Premium Section */}
        <button
          onClick={() => {
            playClick();
            setPremiumModalOpen(true);
          }}
          className={`w-full p-5 rounded-3xl flex items-center justify-between shadow-md border-2 transition-all active:scale-[0.98] text-left relative overflow-hidden ${
            isPremiumActive
              ? 'bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 border-amber-300/80 text-white'
              : 'bg-gradient-to-r from-amber-50 via-yellow-50 to-emerald-50 border-amber-300/70 text-slate-800'
          }`}
        >
          <div className="flex items-center gap-3.5 relative z-10">
            <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-amber-300 shadow-md shrink-0 bg-white">
              <img
                src="/images/vip_clover_badge.jpg"
                alt="VIP Clover"
                className="w-full h-full object-cover scale-[1.22]"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <Crown size={14} className={isPremiumActive ? 'text-amber-300' : 'text-amber-500'} />
                <span className={`font-black text-sm uppercase tracking-wider ${isPremiumActive ? 'text-white' : 'text-slate-900'}`}>
                  {isPremiumActive ? t('settings.vipActive') : t('settings.vipTitle')}
                </span>
              </div>
              <div className={`text-xs font-medium mt-0.5 ${isPremiumActive ? 'text-emerald-200' : 'text-slate-500'}`}>
                {isPremiumActive
                  ? t('settings.vipActiveDesc', { plan: premiumPlan === 'yearly' ? t('settings.yearly') : t('settings.monthly') })
                  : t('settings.vipPromoDesc')}
              </div>
            </div>
          </div>
          <ChevronRight size={20} className={isPremiumActive ? 'text-amber-300 shrink-0' : 'text-amber-500 shrink-0'} />
        </button>

        {/* Gems & Credits Shop Section */}
        <button
          onClick={() => {
            playClick();
            setShopModalOpen(true);
          }}
          className="w-full bg-white p-5 rounded-3xl flex items-center justify-between shadow-sm border border-sky-100 hover:border-sky-300 transition-all active:scale-[0.98] text-left"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-sky-50 text-sky-500">
              <Gem size={24} />
            </div>
            <div className="text-left">
              <div className="font-bold text-slate-800">{t('settings.shopTitle')}</div>
              <div className="text-xs text-slate-400 font-medium">
                {t('settings.shopDesc', { gems })}
              </div>
            </div>
          </div>
          <ChevronRight size={20} className="text-sky-400 shrink-0" />
        </button>

        {/* Language Section */}
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-2xl bg-violet-50 text-violet-500">
              <Globe size={24} />
            </div>
            <div className="text-left">
              <div className="font-bold text-slate-800">{t('settings.language')}</div>
              <div className="text-xs text-slate-400 font-medium">{t('settings.languageDesc')}</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {([
              { code: 'en', flag: '🇺🇸', label: 'English (US)' },
              { code: 'tr', flag: '🇹🇷', label: 'Türkçe' },
              { code: 'de', flag: '🇩🇪', label: 'Deutsch' },
              { code: 'fr', flag: '🇫🇷', label: 'Français' },
              { code: 'es', flag: '🇪🇸', label: 'Español' },
            ] as const).map(opt => (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  playClick();
                  setLanguage(opt.code);
                }}
                className={`py-3 px-3 rounded-2xl border-2 font-black text-xs flex items-center justify-center gap-2 transition-all active:scale-95 ${
                  language === opt.code
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm'
                    : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
                }`}
              >
                <FlagIcon lang={opt.code} className="w-5 h-5" />
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                playClick();
                setShowLanguageRequest(true);
              }}
              className="py-3 px-3 rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50/60 hover:bg-violet-50 text-violet-600 font-black text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95"
            >
              <MessageSquarePlus size={15} className="shrink-0" />
              {pickLang(language, {
                en: 'Request Lang',
                tr: 'Dil İste',
                de: 'Sprache +',
                fr: 'Autre langue',
                es: 'Pedir idioma',
              })}
            </button>
          </div>
        </div>

        {/* Sound Volume Section */}
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-500">
              <Volume2 size={24} />
            </div>
            <div className="text-left">
              <div className="font-bold text-slate-800">{t('settings.soundEffects')}</div>
              <div className="text-xs text-slate-400 font-medium">{t('settings.adjustVolume')}</div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <VolumeX 
              size={16} 
              className="text-slate-300 cursor-pointer hover:text-slate-500 hover:scale-125 transition-all" 
              onClick={() => setSoundVolume(0)}
            />
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={soundVolume}
              onChange={(e) => setSoundVolume(parseFloat(e.target.value))}
              className="flex-1 h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
            <Volume2 
              size={16} 
              className="text-emerald-400 cursor-pointer hover:text-emerald-600 hover:scale-125 transition-all" 
              onClick={() => setSoundVolume(1)}
            />
          </div>
        </div>

        {/* Music Volume Section */}
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-500">
              <Music size={24} />
            </div>
            <div className="text-left">
              <div className="font-bold text-slate-800">{t('settings.backgroundMusic')}</div>
              <div className="text-xs text-slate-400 font-medium">{t('settings.adjustVolume')}</div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <VolumeX 
              size={16} 
              className="text-slate-300 cursor-pointer hover:text-slate-500 hover:scale-125 transition-all" 
              onClick={() => setMusicVolume(0)}
            />
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={musicVolume}
              onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
              className="flex-1 h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <Volume2 
              size={16} 
              className="text-indigo-400 cursor-pointer hover:text-indigo-600 hover:scale-125 transition-all" 
              onClick={() => setMusicVolume(1)}
            />
          </div>
        </div>

        {/* Reset Motto */}
        <button 
          onClick={() => setShowResetConfirm(true)}
          className="w-full bg-white p-5 rounded-3xl flex items-center justify-between shadow-sm border border-slate-100 hover:border-amber-200 transition-all group text-left"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-50 text-amber-500 rounded-2xl">
              <RotateCcw size={24} />
            </div>
            <div className="text-left">
              <div className="font-bold text-slate-800">{t('settings.resetMotto')}</div>
              <div className="text-xs text-slate-400 font-medium">{t('settings.resetMottoDesc')}</div>
            </div>
          </div>
        </button>

        {/* Privacy Policy */}
        <button 
          onClick={() => setShowPrivacy(true)}
          className="w-full bg-white p-5 rounded-3xl flex items-center justify-between shadow-sm border border-slate-100 hover:border-blue-200 transition-all group text-left"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-500 rounded-2xl">
              <Shield size={24} />
            </div>
            <div className="text-left">
              <div className="font-bold text-slate-800">{t('settings.privacyPolicy')}</div>
              <div className="text-xs text-slate-400 font-medium">{t('settings.privacyDesc')}</div>
            </div>
          </div>
        </button>

        <div className="pt-8 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2 text-slate-300 font-bold text-xs uppercase tracking-widest">
            <Info size={14} />
            Lucky or Not v1.14
          </div>
          <div className="text-[10px] text-slate-300 font-medium">{t('settings.crafted')}</div>
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      <AnimatePresence>
        {showResetConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowResetConfirm(false)}
            className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 16 }}
              onClick={e => e.stopPropagation()}
              className="bg-white w-full max-w-xs rounded-[2rem] p-6 shadow-2xl text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center mx-auto mb-3">
                <RotateCcw size={24} />
              </div>
              <h3 className="font-black text-slate-800 text-lg mb-1">{t('settings.resetConfirmTitle')}</h3>
              <p className="text-xs text-slate-500 font-medium mb-6">
                {t('settings.resetConfirmDesc')}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="flex-1 py-3 rounded-2xl bg-slate-100 text-slate-500 font-bold text-sm hover:bg-slate-200 transition-colors"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={confirmReset}
                  className="flex-1 py-3 rounded-2xl bg-amber-500 text-white font-bold text-sm hover:bg-amber-600 transition-colors"
                >
                  {t('settings.resetBtn')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Privacy Modal */}
      <AnimatePresence>
        {showPrivacy && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-lg max-h-[80vh] rounded-[2.5rem] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-50 text-blue-500 rounded-xl">
                    <Shield size={20} />
                  </div>
                  <h3 className="font-black text-slate-800 uppercase tracking-tight">{t('settings.privacyPolicy')}</h3>
                </div>
                <button 
                  onClick={() => setShowPrivacy(false)}
                  className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400"
                >
                  <X size={20} />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-8 text-slate-600 text-sm leading-relaxed whitespace-pre-line font-medium custom-scrollbar">
                {privacyPolicyText}
              </div>

              <div className="p-6 border-t border-slate-100 bg-slate-50/50 text-center">
                <button
                  onClick={() => setShowPrivacy(false)}
                  className="bg-slate-900 text-white px-8 py-3 rounded-full font-bold text-sm hover:bg-slate-800 transition-all active:scale-95"
                >
                  {t('settings.gotIt')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <LanguageRequestModal
        isOpen={showLanguageRequest}
        onClose={() => setShowLanguageRequest(false)}
      />
    </div>
  );
};

export default SettingsPage;

