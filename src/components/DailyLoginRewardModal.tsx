import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Flame, Check, Sparkles, X, Gift, Coins } from 'lucide-react';
import { useAppContext, DAILY_REWARD_SCHEDULE, getDailyRewardCredits } from '../context/AppContext';
import { triggerConfetti } from '../utils/confetti';

const DailyLoginRewardModal: React.FC = () => {
  const {
    isDailyRewardModalOpen,
    setDailyRewardModalOpen,
    canClaimDailyReward,
    nextRewardDay,
    nextRewardCredits,
    claimDailyReward,
    playClick,
  } = useAppContext();

  const [justClaimed, setJustClaimed] = useState<{ streak: number; credits: number } | null>(null);

  useEffect(() => {
    if (!isDailyRewardModalOpen) {
      setJustClaimed(null);
    }
  }, [isDailyRewardModalOpen]);

  const handleClaim = () => {
    playClick();
    const res = claimDailyReward();
    if (res) {
      setJustClaimed(res);
      triggerConfetti({
        particleCount: res.streak >= 7 ? 140 : 80,
        spread: 75,
        origin: { y: 0.55 },
        colors: ['#fbbf24', '#f59e0b', '#10b981', '#fde047'],
      });
    }
  };

  const handleClose = () => {
    playClick();
    setDailyRewardModalOpen(false);
  };

  // Current active day in the 1..7 visual calendar (Day 7+ stays highlighted on Day 7 as ongoing +3 daily bonus)
  const displayDay = justClaimed ? justClaimed.streak : nextRewardDay;
  const activeCalendarDay = Math.min(displayDay, 7);
  const tomorrowDay = displayDay + 1;
  const tomorrowCredits = getDailyRewardCredits(tomorrowDay);

  return (
    <AnimatePresence>
      {isDailyRewardModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-[180] bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.9, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 24, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-[2.4rem] shadow-2xl overflow-hidden border border-amber-100 relative"
          >
            {/* Header Banner */}
            <div className="bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600 px-6 pt-6 pb-5 text-white relative overflow-hidden">
              <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/15 blur-xl pointer-events-none" />
              <div className="absolute -bottom-8 -left-8 w-28 h-28 rounded-full bg-yellow-200/20 blur-xl pointer-events-none" />

              <button
                onClick={handleClose}
                aria-label="Close daily rewards"
                className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-3 relative z-10">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center shadow-inner shrink-0">
                  <Flame size={26} className="text-yellow-100 fill-yellow-200/40" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-widest mb-1">
                    <Sparkles size={10} />
                    Day {displayDay} Streak
                  </div>
                  <h3 className="text-xl font-black tracking-tight leading-tight">
                    Daily Login Rewards
                  </h3>
                </div>
              </div>
            </div>

            {/* 7-Day Reward Calendar */}
            <div className="p-5">
              <div className="grid grid-cols-3 gap-2.5 mb-2.5">
                {DAILY_REWARD_SCHEDULE.slice(0, 6).map(({ day, credits }) => {
                  const isToday = day === activeCalendarDay && displayDay <= 6;
                  const isClaimed =
                    day < activeCalendarDay ||
                    (isToday && (!canClaimDailyReward || !!justClaimed));
                  const isClaimableToday = isToday && canClaimDailyReward && !justClaimed;

                  return (
                    <div
                      key={day}
                      className={`relative rounded-2xl p-3 border-2 flex flex-col items-center text-center transition-all ${
                        isClaimableToday
                          ? 'bg-gradient-to-b from-amber-50 to-orange-50 border-amber-400 shadow-md shadow-amber-200/60 scale-[1.03]'
                          : isClaimed
                          ? 'bg-emerald-50/70 border-emerald-200'
                          : 'bg-slate-50 border-slate-100'
                      }`}
                    >
                      {isClaimableToday && (
                        <span className="absolute -top-2.5 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[9px] font-black uppercase tracking-wider shadow-sm">
                          Today
                        </span>
                      )}

                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                        Day {day}
                      </span>

                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center mb-1 ${
                          isClaimed
                            ? 'bg-emerald-500 text-white shadow-sm'
                            : isClaimableToday
                            ? 'bg-amber-400 text-amber-950 shadow-sm'
                            : 'bg-white text-slate-400 border border-slate-100'
                        }`}
                      >
                        {isClaimed ? <Check size={18} strokeWidth={3} /> : <Coins size={18} />}
                      </div>

                      <span
                        className={`text-xs font-black ${
                          isClaimed
                            ? 'text-emerald-600'
                            : isClaimableToday
                            ? 'text-amber-700'
                            : 'text-slate-600'
                        }`}
                      >
                        +{credits} {credits > 1 ? 'Credits' : 'Credit'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Day 7+ Jackpot Row */}
              {(() => {
                const isDay7Active = displayDay >= 7;
                const isDay7Claimed = isDay7Active && (!canClaimDailyReward || !!justClaimed);
                const isDay7Claimable = isDay7Active && canClaimDailyReward && !justClaimed;

                return (
                  <div
                    className={`relative rounded-2xl px-4 py-3.5 border-2 flex items-center justify-between mb-5 transition-all ${
                      isDay7Claimable
                        ? 'bg-gradient-to-r from-amber-100 via-yellow-50 to-orange-100 border-amber-400 shadow-md shadow-amber-200/70'
                        : isDay7Claimed
                        ? 'bg-emerald-50/80 border-emerald-200'
                        : 'bg-gradient-to-r from-amber-50/60 to-orange-50/60 border-amber-200/70'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-sm ${
                          isDay7Claimed
                            ? 'bg-emerald-500 text-white'
                            : 'bg-gradient-to-br from-amber-400 to-orange-500 text-white'
                        }`}
                      >
                        {isDay7Claimed ? <Check size={22} strokeWidth={3} /> : <Gift size={22} />}
                      </div>
                      <div className="text-left">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black uppercase tracking-wider text-amber-800">
                            {displayDay > 7 ? `Day ${displayDay} Bonus` : 'Day 7+ Mega Bonus'}
                          </span>
                          {isDay7Claimable && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[9px] font-black uppercase tracking-wider">
                              Today
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-medium text-slate-500">
                          Every day from Day 7 onward
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-base font-black text-amber-600">+3</span>
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Credits</div>
                    </div>
                  </div>
                );
              })()}

              {/* Action Button */}
              {justClaimed ? (
                <div className="space-y-2.5 text-center">
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="py-2.5 px-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-black text-sm flex items-center justify-center gap-2"
                  >
                    <Check size={18} strokeWidth={3} />
                    +{justClaimed.credits} Bonus {justClaimed.credits > 1 ? 'Credits' : 'Credit'} Added!
                  </motion.div>
                  <button
                    onClick={handleClose}
                    className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-black text-sm uppercase tracking-wider transition-all"
                  >
                    Awesome!
                  </button>
                </div>
              ) : canClaimDailyReward ? (
                <button
                  onClick={handleClaim}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 active:scale-95 text-white font-black text-base uppercase tracking-wider shadow-lg shadow-emerald-500/30 transition-all flex items-center justify-center gap-2"
                >
                  <Sparkles size={18} />
                  Claim +{nextRewardCredits} {nextRewardCredits > 1 ? 'Credits' : 'Credit'}
                </button>
              ) : (
                <div className="space-y-2.5 text-center">
                  <div className="py-2.5 px-4 rounded-2xl bg-slate-50 border border-slate-100 text-slate-600 font-bold text-xs">
                    Today&apos;s reward claimed! Come back tomorrow for{' '}
                    <span className="text-amber-600 font-black">
                      Day {tomorrowDay} (+{tomorrowCredits} {tomorrowCredits > 1 ? 'Credits' : 'Credit'})
                    </span>
                  </div>
                  <button
                    onClick={handleClose}
                    className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-bold text-sm transition-all"
                  >
                    Close
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default DailyLoginRewardModal;
