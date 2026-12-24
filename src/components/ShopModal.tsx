import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Gem, ArrowRightLeft, Play, Crown, Sparkles, Ticket, Loader2, ShoppingBag, Check, Lock } from 'lucide-react';
import { useAppContext, CREDITS_PER_GEM } from '../context/AppContext';
import DetailedClover from './DetailedClover';
import { triggerConfetti } from '../utils/confetti';
import { pickLang } from '../i18n/translations';
import { DESTINY_WHEEL_COST } from './DestinyWheelGame';
import { billingService, type GemPackId } from '../services/billingService';

interface ShopModalProps {
  onWatchAdForCredits: () => void;
}

const GEM_PACKS = [
  {
    id: 'gems_10',
    gems: 10,
    price: '$2',
    badge: null,
    gradient: 'from-sky-50 to-blue-50 border-sky-200',
    button: 'bg-sky-500 hover:bg-sky-600 text-white',
  },
  {
    id: 'gems_50',
    gems: 50,
    price: '$8',
    badge: 'POPULAR • SAVE 20%',
    gradient: 'from-violet-50 to-fuchsia-50 border-violet-300',
    button: 'bg-violet-600 hover:bg-violet-700 text-white',
  },
  {
    id: 'gems_100',
    gems: 100,
    price: '$12',
    badge: 'BEST VALUE • SAVE 40%',
    gradient: 'from-amber-50 to-yellow-50 border-amber-300',
    button: 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white',
  },
];

const ShopModal: React.FC<ShopModalProps> = ({ onWatchAdForCredits }) => {
  const {
    isShopModalOpen,
    setShopModalOpen,
    gems,
    credits,
    addGems,
    convertGemsToCredits,
    redeemCoupon,
    destinyWheelUnlocked,
    unlockDestinyWheel,
    isPremiumActive,
    setPremiumModalOpen,
    playClick,
    showToast,
    language,
    t,
  } = useAppContext();

  const L = <T,>(en: T, tr: T, de: T, fr: T, es: T) => pickLang(language, { en, tr, de, fr, es });

  const [activeTab, setActiveTab] = useState<'gems' | 'items'>('gems');
  const [couponCode, setCouponCode] = useState('');
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [purchasingPackId, setPurchasingPackId] = useState<GemPackId | null>(null);
  const [, setPricesLoadedTick] = useState(0);

  useEffect(() => {
    if (!isShopModalOpen) return;
    billingService.loadProducts().then(() => setPricesLoadedTick(v => v + 1));
  }, [isShopModalOpen]);

  const handleClose = () => {
    playClick();
    setCouponFeedback(null);
    setShopModalOpen(false);
  };

  const handleRedeemCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRedeeming || !couponCode.trim()) return;
    playClick();
    setIsRedeeming(true);
    setCouponFeedback(null);
    const result = await redeemCoupon(couponCode);
    setIsRedeeming(false);
    setCouponFeedback({ ok: result.ok, message: result.message });
    if (result.ok) {
      setCouponCode('');
      triggerConfetti({
        particleCount: 110,
        spread: 80,
        origin: { y: 0.55 },
        colors: ['#38bdf8', '#fbbf24', '#10b981', '#a855f7'],
      });
    }
  };

  const handleBuyPack = async (packId: GemPackId, amount: number) => {
    if (purchasingPackId) return;
    playClick();
    setPurchasingPackId(packId);
    try {
      const res = await billingService.purchaseGemPack(packId);
      if (res.ok) {
        addGems(amount);
        triggerConfetti({
          particleCount: amount >= 100 ? 120 : 70,
          spread: 75,
          origin: { y: 0.55 },
          colors: ['#38bdf8', '#a855f7', '#fbbf24', '#10b981'],
        });
      } else if (!res.canceled) {
        showToast(
          `${L(
            'Purchase could not be completed.',
            'Satın alma tamamlanamadı.',
            'Kauf konnte nicht abgeschlossen werden.',
            'L’achat n’a pas pu être finalisé.',
            'No se pudo completar la compra.'
          )}${res.error ? ` (${res.error})` : ''}`,
          'error'
        );
      }
    } finally {
      setPurchasingPackId(null);
    }
  };

  const handleConvert = (gemAmount: number) => {
    playClick();
    if (convertGemsToCredits(gemAmount)) {
      triggerConfetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.55 },
        colors: ['#10b981', '#34d399', '#fbbf24'],
      });
    }
  };

  return (
    <AnimatePresence>
      {isShopModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-[190] bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.9, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 24, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 310, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-[90vh] overflow-y-auto bg-white rounded-[2.4rem] shadow-2xl border border-slate-100 relative"
          >
            {/* Header */}
            <div className="bg-gradient-to-br from-indigo-900 via-violet-900 to-slate-900 px-6 pt-6 pb-5 text-white relative overflow-hidden">
              <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-sky-400/20 blur-2xl pointer-events-none" />
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close shop"
                className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/20 hover:bg-white/30 active:scale-90 text-white transition-all cursor-pointer"
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-11 h-11 rounded-2xl bg-sky-400/20 border border-sky-300/40 flex items-center justify-center">
                  <Gem size={24} className="text-sky-300" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.22em] text-sky-300">
                    <Sparkles size={10} />
                    {t('shop.storeTag')}
                  </div>
                  <h3 className="text-xl font-black tracking-tight leading-tight">
                    {t('shop.title')}
                  </h3>
                </div>
              </div>

              {/* Balance Strip */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5">
                  <Gem size={20} className="text-sky-300 shrink-0" />
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-200/80">{t('common.gems')}</div>
                    <div className="text-lg font-black leading-none">{gems}</div>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5">
                  <DetailedClover size={20} className="text-emerald-300 shrink-0" />
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-200/80">{t('common.credits')}</div>
                    <div className="text-lg font-black leading-none">{credits}</div>
                  </div>
                </div>
              </div>

              {/* Shop Tabs: Gems & Credits | Items */}
              <div className="mt-4 grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-white/10 border border-white/15">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setActiveTab('gems');
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                    activeTab === 'gems'
                      ? 'bg-white text-indigo-900 shadow-sm'
                      : 'text-white/80 hover:text-white'
                  }`}
                >
                  <Gem size={13} />
                  {L('Gems & Credits', 'Elmas & Kredi', 'Edelsteine', 'Gemmes', 'Gemas')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setActiveTab('items');
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                    activeTab === 'items'
                      ? 'bg-white text-indigo-900 shadow-sm'
                      : 'text-white/80 hover:text-white'
                  }`}
                >
                  <ShoppingBag size={13} />
                  {L('Items', 'Ürünler', 'Artikel', 'Articles', 'Artículos')}
                </button>
              </div>
            </div>

            {activeTab === 'items' ? (
              <div className="p-5 space-y-4">
                {/* Exclusive Item 1: Destiny Wheel 3D */}
                <div className="rounded-3xl p-4 bg-gradient-to-br from-indigo-50 via-violet-50 to-cyan-50 border-2 border-indigo-200/90 shadow-sm">
                  <div className="flex items-start gap-3.5">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-md border-2 border-amber-300 shrink-0 bg-indigo-950 grid grid-cols-2 grid-rows-2">
                      <img src="/images/destiny_wheel/genie.jpg" alt="" className="w-full h-full object-cover" />
                      <img src="/images/destiny_wheel/proposal.jpg" alt="" className="w-full h-full object-cover" />
                      <img src="/images/destiny_wheel/ufo.jpg" alt="" className="w-full h-full object-cover" />
                      <img src="/images/destiny_wheel/car.jpg" alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[9px] font-black uppercase tracking-wider mb-1">
                        <Sparkles size={9} />
                        {L('Wheel of Fortune', 'Şans Çarkı', 'Glücksrad', 'Roue', 'Ruleta')}
                      </div>
                      <h4 className="text-base font-black text-slate-900 leading-tight">
                        {L('Destiny Wheel 3D', 'Kader Çarkı 3D', 'Schicksalsrad 3D', 'Roue du Destin 3D', 'Ruleta del Destino 3D')}
                      </h4>
                      <p className="text-[11px] font-semibold text-slate-600 mt-1 leading-snug">
                        {L(
                          '10 vivid 3D fates, Destiny Collection (10 cards) & shareable fate cards. Permanent unlock!',
                          '10 canlı 3D kader dilimi, Kader Koleksiyonu ve paylaşılabilir kader kartları. Kalıcı açılış!',
                          '10 bunte 3D-Schicksale, Sammlung & teilbare Karten. Dauerhafte Freischaltung!',
                          '10 destins 3D, Collection & cartes partageables. Déblocage permanent !',
                          '10 destinos 3D, Colección y tarjetas compartibles. ¡Desbloqueo permanente!'
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    {destinyWheelUnlocked ? (
                      <div className="w-full py-3 rounded-2xl bg-emerald-100 border border-emerald-200 text-emerald-700 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5">
                        <Check size={15} />
                        {L('Unlocked & Owned', 'Açıldı • Sahipsin', 'Freigeschaltet', 'Débloqué', 'Desbloqueado')}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          playClick();
                          if (gems < DESTINY_WHEEL_COST) {
                            setActiveTab('gems');
                            showToast(
                              L(
                                `Need ${DESTINY_WHEEL_COST} Gems — top up here!`,
                                `${DESTINY_WHEEL_COST} Elmas gerekli — buradan elmas alabilirsiniz!`,
                                `Du brauchst ${DESTINY_WHEEL_COST} Edelsteine!`,
                                `Il faut ${DESTINY_WHEEL_COST} Gemmes !`,
                                `¡Necesitas ${DESTINY_WHEEL_COST} Gemas!`
                              ),
                              'error'
                            );
                            return;
                          }
                          if (unlockDestinyWheel()) {
                            triggerConfetti({
                              particleCount: 130,
                              spread: 85,
                              origin: { y: 0.55 },
                              colors: ['#fbbf24', '#38bdf8', '#a855f7', '#ffffff'],
                            });
                            showToast(
                              L(
                                'Destiny Wheel 3D unlocked forever!',
                                'Kader Çarkı 3D kalıcı olarak açıldı!',
                                'Schicksalsrad 3D dauerhaft freigeschaltet!',
                                'Roue du Destin 3D débloquée à vie !',
                                '¡Ruleta del Destino 3D desbloqueada!'
                              ),
                              'success'
                            );
                          }
                        }}
                        className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:brightness-105 text-white font-black text-sm shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 active:scale-95 transition-all"
                      >
                        <Lock size={15} />
                        {L(`Unlock Forever — ${DESTINY_WHEEL_COST} 💎`, `Kalıcı Aç — ${DESTINY_WHEEL_COST} 💎`, `Freischalten — ${DESTINY_WHEEL_COST} 💎`, `Débloquer — ${DESTINY_WHEEL_COST} 💎`, `Desbloquear — ${DESTINY_WHEEL_COST} 💎`)}
                      </button>
                    )}
                  </div>
                </div>

                {/* Coming Soon Teaser */}
                <div className="rounded-3xl p-4 bg-slate-50 border-2 border-dashed border-slate-200 text-center">
                  <Sparkles size={20} className="text-slate-400 mx-auto mb-1.5" />
                  <p className="text-xs font-black text-slate-600 uppercase tracking-wider">
                    {L('More Exclusive Items Coming Soon', 'Yeni Özel Ürünler Yakında', 'Weitere exklusive Artikel folgen', 'Bientôt plus d’articles exclusifs', 'Más artículos exclusivos pronto')}
                  </p>
                  <p className="text-[11px] font-medium text-slate-400 mt-1">
                    {L(
                      'Special themes, premium wheels & collectible packs.',
                      'Özel temalar, yeni çarklar ve koleksiyon paketleri.',
                      'Spezial-Themes, neue Räder & Sammlerpakete.',
                      'Thèmes spéciaux, roues premium et packs.',
                      'Temas especiales, ruletas y colecciones.'
                    )}
                  </p>
                </div>
              </div>
            ) : (
            <div className="p-5 space-y-5">
              {/* Section 1: Gem -> Credit Converter */}
              <div className="rounded-3xl p-4 bg-emerald-50/70 border border-emerald-200/80">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <ArrowRightLeft size={16} className="text-emerald-600" />
                    <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                      {t('shop.convertGems')}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                    {t('shop.rate')}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={gems < 1}
                    onClick={() => handleConvert(1)}
                    className="py-3 px-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black text-xs active:scale-95 transition-all shadow-sm"
                  >
                    1 💎 → +{CREDITS_PER_GEM} {t('common.credits')}
                  </button>
                  <button
                    type="button"
                    disabled={gems < 5}
                    onClick={() => handleConvert(5)}
                    className="py-3 px-3 rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black text-xs active:scale-95 transition-all shadow-sm"
                  >
                    5 💎 → +{5 * CREDITS_PER_GEM} {t('common.credits')}
                  </button>
                </div>
              </div>

              {/* Section 2: Gem Packs */}
              <div>
                <div className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2.5 px-1">
                  {t('shop.gemPacks')}
                </div>
                <div className="space-y-2.5">
                  {GEM_PACKS.map((pack) => (
                    <div
                      key={pack.id}
                      className={`relative rounded-2xl p-3.5 bg-gradient-to-r border-2 flex items-center justify-between ${pack.gradient}`}
                    >
                      {pack.badge && (
                        <span className="absolute -top-2.5 left-3 px-2 py-0.5 rounded-full bg-slate-900 text-amber-300 text-[9px] font-black uppercase tracking-wider shadow-sm">
                          {pack.id === 'gems_50' ? t('shop.popularBadge') : t('shop.bestValueBadge')}
                        </span>
                      )}
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-white shadow-sm border border-white flex items-center justify-center">
                          <Gem size={22} className="text-sky-500" />
                        </div>
                        <div className="text-left">
                          <div className="text-base font-black text-slate-900 leading-tight">
                            {pack.gems} {t('common.gems')}
                          </div>
                          <div className="text-[11px] font-bold text-slate-500">
                            = {(pack.gems * CREDITS_PER_GEM).toLocaleString()} {t('common.credits')}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={purchasingPackId !== null}
                        onClick={() => handleBuyPack(pack.id as GemPackId, pack.gems)}
                        className={`px-4 py-2.5 rounded-xl font-black text-sm shadow-sm active:scale-95 transition-all disabled:opacity-60 min-w-[68px] flex items-center justify-center ${pack.button}`}
                      >
                        {purchasingPackId === pack.id ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          billingService.getGemPrice(pack.id as GemPackId, pack.price)
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 3: Redeem Coupon Code */}
              <form
                onSubmit={handleRedeemCoupon}
                className="rounded-3xl p-4 bg-indigo-50/70 border border-indigo-200/80 space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <Ticket size={16} className="text-indigo-600" />
                  <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                    {t('shop.redeemTitle')}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => {
                      setCouponCode(e.target.value.toUpperCase());
                      if (couponFeedback) setCouponFeedback(null);
                    }}
                    placeholder={t('shop.enterCode')}
                    maxLength={32}
                    disabled={isRedeeming}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-indigo-200 text-xs font-black tracking-widest uppercase text-slate-800 placeholder:text-slate-300 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={isRedeeming || !couponCode.trim()}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black text-xs uppercase tracking-wider active:scale-95 transition-all shrink-0 flex items-center justify-center min-w-[82px]"
                  >
                    {isRedeeming ? <Loader2 size={15} className="animate-spin" /> : t('shop.redeemBtn')}
                  </button>
                </div>
                {couponFeedback && (
                  <p
                    className={`text-[11px] font-bold px-1 ${
                      couponFeedback.ok ? 'text-emerald-600' : 'text-rose-500'
                    }`}
                  >
                    {couponFeedback.message}
                  </p>
                )}
              </form>

              {/* Section 4: Free Credits via Ad & VIP Shortcut */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setShopModalOpen(false);
                    onWatchAdForCredits();
                  }}
                  className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-all"
                >
                  <Play size={15} fill="white" />
                  {t('shop.watchFreeAd')}
                </button>

                {!isPremiumActive && (
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setShopModalOpen(false);
                      setPremiumModalOpen(true);
                    }}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 text-amber-800 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition-all"
                  >
                    <Crown size={15} className="text-amber-500" />
                    {t('shop.upgradeVip', {
                      monthly: billingService.getVipPrice('monthly', '$3'),
                      yearly: billingService.getVipPrice('yearly', '$15'),
                    })}
                  </button>
                )}
              </div>
            </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ShopModal;
