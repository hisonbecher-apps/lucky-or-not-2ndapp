import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useAppContext } from '../context/AppContext';
import { MOTTOS } from '../types';
import { Quote, Image as ImageIcon, ZoomIn } from 'lucide-react';
import ImageZoomModal from '../components/ImageZoomModal';
import { getDailyMottoImage, getMottoTranslation } from '../utils/dailyMotto';

interface MottoPageProps {
  onContinue: () => void;
}

const MottoPage: React.FC<MottoPageProps> = ({ onContinue }) => {
  const { selectedMottoIndex, skipMotto, setSkipMotto, language, t } = useAppContext();
  const motto = MOTTOS[selectedMottoIndex % MOTTOS.length];

  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const translatedMotto = getMottoTranslation(imageSrc, language);

  useEffect(() => {
    setImageSrc(getDailyMottoImage());
  }, []);

  const handleContinue = () => {
    onContinue();
  };

  const handleToggleSkip = (checked: boolean) => {
    setSkipMotto(checked);
  };

  return (
    <div className="h-full w-full flex flex-col bg-white px-6 py-6 pb-10 overflow-y-auto touch-pan-y">
      <div className="flex-1 flex flex-col items-center justify-center text-center min-h-0">
        {imageSrc ? (
          <div className="w-full max-w-[260px] sm:max-w-xs flex flex-col items-center mb-4">
            <motion.button
              type="button"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              onClick={() => setIsZoomOpen(true)}
              aria-label="Zoom daily motto"
              className="w-full aspect-square rounded-3xl border-4 border-amber-100 overflow-hidden relative shadow-xl group cursor-zoom-in active:scale-[0.98] transition-transform"
            >
              <img src={imageSrc} alt="Motivation" className="w-full h-full object-cover" />
              <div className="absolute bottom-3 right-3 p-2 rounded-full bg-slate-900/55 text-white backdrop-blur-sm border border-white/25 shadow-md group-hover:scale-110 transition-transform">
                <ZoomIn size={16} />
              </div>
            </motion.button>
            {translatedMotto && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 }}
                className="mt-3 w-full px-4 py-2.5 rounded-2xl bg-amber-50/90 border border-amber-200/80 shadow-sm text-center"
              >
                <p className="text-sm font-bold italic text-amber-950 leading-snug">
                  “{translatedMotto}”
                </p>
              </motion.div>
            )}
          </div>
        ) : (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-xs aspect-square bg-amber-50 rounded-3xl border-4 border-amber-100 flex flex-col items-center justify-center p-8 relative mb-8"
          >
            <Quote size={40} className="text-amber-300 absolute top-6 left-6 -rotate-12" />

            <div className="text-2xl font-serif italic text-amber-900 leading-relaxed z-10">
              "{motto}"
            </div>

            <Quote size={40} className="text-amber-300 absolute bottom-6 right-6 rotate-168" />

            <div className="absolute inset-0 flex flex-col items-center justify-center opacity-10 pointer-events-none">
              <ImageIcon size={100} />
              <span className="text-xs font-bold mt-2">Add images to src/assets/mottos</span>
            </div>
          </motion.div>
        )}

        <h2 className="text-2xl font-bold text-slate-800 mb-2">{t('motto.title')}</h2>
        <p className="text-slate-500 text-sm mb-8">{t('motto.subtitle')}</p>
      </div>

      <div className="space-y-6">
        <label className="flex items-center justify-center gap-3 cursor-pointer group">
          <div className="relative">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={skipMotto}
              onChange={(e) => handleToggleSkip(e.target.checked)}
            />
            <div className="w-6 h-6 border-2 border-slate-300 rounded-md peer-checked:bg-emerald-500 peer-checked:border-emerald-500 transition-all"></div>
            <svg className="absolute top-1 left-1 w-4 h-4 text-white opacity-0 peer-checked:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <span className="text-sm font-medium text-slate-600 group-hover:text-slate-900 transition-colors">
            {t('motto.dontShow')}
          </span>
        </label>

        <button
          onClick={handleContinue}
          className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-emerald-200 transition-all active:scale-95"
        >
          {t('motto.continue')}
        </button>
      </div>

      <ImageZoomModal
        isOpen={isZoomOpen}
        src={imageSrc}
        alt={t('motto.title')}
        caption={translatedMotto ? `“${translatedMotto}”` : t('motto.title')}
        onClose={() => setIsZoomOpen(false)}
      />
    </div>
  );
};

export default MottoPage;
