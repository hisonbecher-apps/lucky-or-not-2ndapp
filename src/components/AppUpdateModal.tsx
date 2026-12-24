import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Sparkles, X } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

interface AppUpdateModalProps {
  isOpen: boolean;
  isUpdating: boolean;
  onUpdate: () => void;
  onLater: () => void;
}

const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  isOpen,
  isUpdating,
  onUpdate,
  onLater,
}) => {
  const { t } = useAppContext();
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={!isUpdating ? onLater : undefined}
          className="fixed inset-0 z-[220] bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-5"
        >
          <motion.div
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs bg-white rounded-[2.2rem] shadow-2xl overflow-hidden border border-emerald-100 relative"
          >
            <div className="bg-gradient-to-br from-emerald-500 via-teal-500 to-emerald-600 px-6 pt-6 pb-5 text-white relative overflow-hidden text-center">
              <div className="absolute -top-8 -right-8 w-28 h-28 rounded-full bg-white/15 blur-xl pointer-events-none" />
              {!isUpdating && (
                <button
                  type="button"
                  onClick={onLater}
                  aria-label="Close update prompt"
                  className="absolute top-3.5 right-3.5 z-20 p-2 rounded-full bg-white/20 hover:bg-white/30 active:scale-90 text-white transition-all cursor-pointer"
                >
                  <X size={16} />
                </button>
              )}

              <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center shadow-inner">
                <Download size={28} className="text-white" />
              </div>
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-widest mb-1">
                <Sparkles size={10} />
                {t('update.newVersion')}
              </div>
              <h3 className="text-xl font-black tracking-tight">{t('update.title')}</h3>
            </div>

            <div className="p-6 text-center">
              <p className="text-sm text-slate-600 font-medium leading-relaxed mb-6">
                {t('update.desc')}
              </p>

              <div className="flex flex-col gap-2.5">
                <button
                  onClick={onUpdate}
                  disabled={isUpdating}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 active:scale-95 text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-emerald-500/30 transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <Download size={16} />
                  {isUpdating ? t('update.updating') : t('update.now')}
                </button>
                <button
                  onClick={onLater}
                  disabled={isUpdating}
                  className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-600 font-bold text-sm transition-all disabled:opacity-50"
                >
                  {t('update.later')}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AppUpdateModal;
