import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertCircle, Info, Flame, X } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useAppContext();

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[250] w-full max-w-sm px-4 pointer-events-none flex flex-col gap-2">
      <AnimatePresence>
        {toasts.map(toast => {
          const styles =
            toast.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-400/50'
              : toast.type === 'error'
              ? 'bg-rose-600 text-white border-rose-400/50'
              : toast.type === 'streak'
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white border-amber-300/60'
              : 'bg-slate-800/95 text-white border-slate-700';

          const Icon =
            toast.type === 'success'
              ? CheckCircle2
              : toast.type === 'error'
              ? AlertCircle
              : toast.type === 'streak'
              ? Flame
              : Info;

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -24, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl border backdrop-blur-md ${styles}`}
            >
              <Icon size={18} className="shrink-0" />
              <p className="flex-1 text-xs font-bold leading-snug">{toast.message}</p>
              <button
                onClick={() => dismissToast(toast.id)}
                className="p-1 rounded-full hover:bg-white/15 transition-colors shrink-0"
              >
                <X size={14} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export default ToastContainer;
