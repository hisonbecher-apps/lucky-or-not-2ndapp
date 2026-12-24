import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check, Sparkles, Zap, ShieldOff, Gift, Crown, Loader2, RotateCcw } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { triggerConfetti } from '../utils/confetti';
import { billingService } from '../services/billingService';
import { pickLang } from '../i18n/translations';

const VIP_PERK_KEYS = [
  { icon: Zap, titleKey: 'vip.perk1Title' as const, descKey: 'vip.perk1Desc' as const, color: 'bg-amber-50 text-amber-600' },
  { icon: Gift, titleKey: 'vip.perk2Title' as const, descKey: 'vip.perk2Desc' as const, color: 'bg-emerald-50 text-emerald-600' },
  { icon: ShieldOff, titleKey: 'vip.perk3Title' as const, descKey: 'vip.perk3Desc' as const, color: 'bg-indigo-50 text-indigo-600' },
  { icon: Crown, titleKey: 'vip.perk4Title' as const, descKey: 'vip.perk4Desc' as const, color: 'bg-yellow-50 text-yellow-600' },
];

const PremiumModal: React.FC = () => {
  const {
    isPremiumModalOpen,
    setPremiumModalOpen,
    isPremiumActive,
    premiumPlan,
    premiumExpiresAt,
    activatePremium,
    cancelPremium,
    playClick,
    showToast,
    language,
    t,
  } = useAppContext();

  const L = <T,>(en: T, tr: T, de: T, fr: T, es: T) => pickLang(language, { en, tr, de, fr, es });

  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('yearly');
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [, setPricesLoadedTick] = useState(0);

  useEffect(() => {
    if (!isPremiumModalOpen) return;
    billingService.loadProducts().then(() => setPricesLoadedTick(v => v + 1));
  }, [isPremiumModalOpen]);

  const handleClose = () => {
    playClick();
    setPremiumModalOpen(false);
  };

  const handleSubscribe = async () => {
    if (isPurchasing || isRestoring) return;
    playClick();
    setIsPurchasing(true);
    try {
      const res = await billingService.purchaseVip(selectedPlan);
      if (res.ok) {
        activatePremium(selectedPlan);
        triggerConfetti({
          particleCount: 150,
          spread: 85,
          origin: { y: 0.5 },
          colors: ['#fbbf24', '#10b981', '#fde047', '#34d399'],
        });
        setPremiumModalOpen(false);
      } else if (!res.canceled) {
        showToast(
          `${L(
            'Subscription could not be completed.',
            'Abonelik tamamlanamadı.',
            'Abo konnte nicht abgeschlossen werden.',
            'L’abonnement n’a pas pu être finalisé.',
            'No se pudo completar la suscripción.'
          )}${res.error ? ` (${res.error})` : ''}`,
          'error'
        );
      }
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleRestore = async () => {
    if (isPurchasing || isRestoring) return;
    playClick();
    setIsRestoring(true);
    try {
      const restored = await billingService.restorePurchases();
      if (restored.active && restored.plan) {
        activatePremium(restored.plan);
        setPremiumModalOpen(false);
      } else {
        showToast(
          L(
            'No active VIP subscription found on this Google Play account.',
            'Bu Google Play hesabında aktif VIP abonelik bulunamadı.',
            'Kein aktives VIP-Abo in diesem Google Play-Konto gefunden.',
            'Aucun abonnement VIP actif trouvé sur ce compte Google Play.',
            'No se encontró una suscripción VIP activa en esta cuenta.'
          ),
          'info'
        );
      }
    } finally {
      setIsRestoring(false);
    }
  };

  const formattedExpiry = premiumExpiresAt
    ? new Date(premiumExpiresAt).toLocaleDateString()
    : null;

  return (
    <AnimatePresence>
      {isPremiumModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-[200] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.9, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 24, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 310, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-[90vh] overflow-y-auto bg-white rounded-[2.4rem] shadow-2xl border-2 border-amber-200/80 relative"
          >
            {/* Luxury Emerald & Gold Header */}
            <div className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-950 px-6 pt-6 pb-5 text-white relative overflow-hidden text-center">
              <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-amber-400/20 blur-2xl pointer-events-none" />
              <div className="absolute -bottom-10 -left-10 w-32 h-32 rounded-full bg-emerald-400/20 blur-2xl pointer-events-none" />

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close VIP modal"
                className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/20 hover:bg-white/30 active:scale-90 text-white transition-all cursor-pointer"
              >
                <X size={18} />
              </button>

              {/* 3D Gold Clover VIP Badge */}
              <div className="relative w-24 h-24 mx-auto mb-3">
                <div className="absolute inset-0 rounded-full bg-amber-400/35 blur-xl animate-pulse pointer-events-none" />
                <div className="relative w-24 h-24 rounded-full overflow-hidden border-[3px] border-amber-300 shadow-[0_0_28px_rgba(251,191,36,0.55)]">
                  <img
                    src="/images/vip_clover_badge.jpg"
                    alt="VIP Gold Clover Badge"
                    className="w-full h-full object-cover scale-[1.22]"
                  />
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-black uppercase tracking-[0.22em] mb-1.5">
                <Sparkles size={10} />
                {t('vip.clubTag')}
              </div>
              <h3 className="text-2xl font-black tracking-tight text-white">
                {isPremiumActive ? t('vip.alreadyTitle') : t('vip.upgradeTitle')}
              </h3>
              <p className="text-xs text-emerald-200/85 font-medium mt-1">
                {isPremiumActive
                  ? t('vip.activeUntil', {
                      plan: premiumPlan === 'yearly' ? t('settings.yearly') : t('settings.monthly'),
                      date: formattedExpiry || '',
                    })
                  : t('vip.upgradeSubtitle')}
              </p>
            </div>

            <div className="p-5 space-y-4">
              {/* Perks List */}
              <div className="space-y-2.5">
                {VIP_PERK_KEYS.map((perk) => {
                  const Icon = perk.icon;
                  return (
                    <div
                      key={perk.titleKey}
                      className="flex items-start gap-3 p-2.5 rounded-2xl bg-slate-50/90 border border-slate-100"
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${perk.color}`}>
                        <Icon size={18} />
                      </div>
                      <div className="text-left">
                        <div className="text-xs font-black text-slate-800 leading-tight">{t(perk.titleKey)}</div>
                        <div className="text-[11px] font-medium text-slate-500 leading-snug mt-0.5">{t(perk.descKey)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Plan Selector */}
              {!isPremiumActive ? (
                <>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    {/* Monthly Plan */}
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setSelectedPlan('monthly');
                      }}
                      className={`relative rounded-2xl p-3.5 border-2 text-left transition-all ${
                        selectedPlan === 'monthly'
                          ? 'border-emerald-500 bg-emerald-50/70 shadow-md shadow-emerald-100'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                          {t('settings.monthly')}
                        </span>
                        {selectedPlan === 'monthly' && (
                          <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                            <Check size={10} strokeWidth={4} />
                          </span>
                        )}
                      </div>
                      <div className="text-2xl font-black text-slate-900 leading-none">
                        {billingService.getVipPrice('monthly', '$3')}
                      </div>
                      <div className="text-[11px] font-bold text-slate-400 mt-1">{t('vip.perMonth')}</div>
                    </button>

                    {/* Yearly Plan */}
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setSelectedPlan('yearly');
                      }}
                      className={`relative rounded-2xl p-3.5 border-2 text-left transition-all ${
                        selectedPlan === 'yearly'
                          ? 'border-amber-400 bg-gradient-to-b from-amber-50 to-yellow-50/70 shadow-md shadow-amber-100'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <span className="absolute -top-2.5 right-2 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[9px] font-black uppercase tracking-wider shadow-sm">
                        {t('vip.save58')}
                      </span>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-700">
                          {t('settings.yearly')}
                        </span>
                        {selectedPlan === 'yearly' && (
                          <span className="w-4 h-4 rounded-full bg-amber-500 text-white flex items-center justify-center">
                            <Check size={10} strokeWidth={4} />
                          </span>
                        )}
                      </div>
                      <div className="text-2xl font-black text-slate-900 leading-none">
                        {billingService.getVipPrice('yearly', '$15')}
                      </div>
                      <div className="text-[11px] font-bold text-amber-700/80 mt-1">
                        {t('vip.perMonthYearly', {
                          price: billingService.getVipYearlyMonthlyEquivalent(
                            language === 'tr' ? 'tr-TR' : language === 'de' ? 'de-DE' : language === 'fr' ? 'fr-FR' : language === 'es' ? 'es-ES' : 'en-US',
                            '$1.25'
                          ),
                        })}
                      </div>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isPurchasing || isRestoring}
                    onClick={handleSubscribe}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 active:scale-95 disabled:opacity-60 text-amber-950 font-black text-sm uppercase tracking-wider shadow-lg shadow-amber-400/35 transition-all flex items-center justify-center gap-2"
                  >
                    {isPurchasing ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Crown size={18} />
                    )}
                    {selectedPlan === 'yearly'
                      ? t('vip.activateYearly', { price: billingService.getVipPrice('yearly', '$15') })
                      : t('vip.activateMonthly', { price: billingService.getVipPrice('monthly', '$3') })}
                  </button>

                  <button
                    type="button"
                    disabled={isPurchasing || isRestoring}
                    onClick={handleRestore}
                    className="w-full py-2 text-[11px] font-bold text-slate-400 hover:text-emerald-600 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {isRestoring ? <Loader2 size={12} className="animate-spin" /> : <RotateCcw size={12} />}
                    {L('Restore Purchases', 'Satın Alımları Geri Yükle', 'Käufe wiederherstellen', 'Restaurer les achats', 'Restaurar compras')}
                  </button>
                </>
              ) : (
                <div className="space-y-2.5">
                  <div className="py-3 px-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-black text-xs text-center flex items-center justify-center gap-2">
                    <Check size={16} strokeWidth={3} />
                    {t('vip.allActive')}
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full py-3.5 rounded-2xl bg-slate-900 text-white font-black text-sm uppercase tracking-wider active:scale-95 transition-all"
                  >
                    {t('vip.continue')}
                  </button>
                  {import.meta.env.DEV && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        cancelPremium();
                      }}
                      className="w-full py-2 text-[11px] font-bold text-slate-400 hover:text-rose-500 transition-colors"
                    >
                      {t('vip.deactivateDev')}
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PremiumModal;
