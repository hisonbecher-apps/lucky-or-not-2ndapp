import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface VipAvatarProps {
  avatarSrc: string;
  isPremium: boolean;
  alt?: string;
  className?: string;
}

const VipAvatar: React.FC<VipAvatarProps> = ({
  avatarSrc,
  isPremium,
  alt = 'Avatar',
  className = 'w-full h-full object-cover',
}) => {
  const [showVipEmblem, setShowVipEmblem] = useState(false);

  useEffect(() => {
    if (!isPremium) {
      setShowVipEmblem(false);
      return;
    }

    const interval = setInterval(() => {
      setShowVipEmblem((prev) => !prev);
    }, 3000);

    return () => clearInterval(interval);
  }, [isPremium]);

  if (!isPremium) {
    return <img src={avatarSrc} alt={alt} className={className} />;
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-white" style={{ perspective: '600px' }}>
      <AnimatePresence mode="wait" initial={false}>
        {showVipEmblem ? (
          <motion.div
            key="vip-clover"
            initial={{ rotateY: -90, opacity: 0, scale: 0.88 }}
            animate={{ rotateY: 0, opacity: 1, scale: 1 }}
            exit={{ rotateY: 90, opacity: 0, scale: 0.88 }}
            transition={{ duration: 0.42, ease: 'easeInOut' }}
            className="w-full h-full bg-white p-[3px] flex items-center justify-center"
          >
            <div className="w-full h-full rounded-full overflow-hidden border-2 border-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.45)]">
              <img
                src="/images/vip_clover_badge.jpg"
                alt="VIP Gold Clover"
                className="w-full h-full object-cover scale-[1.22]"
              />
            </div>
          </motion.div>
        ) : (
          <motion.img
            key="user-avatar"
            src={avatarSrc}
            alt={alt}
            initial={{ rotateY: -90, opacity: 0, scale: 0.9 }}
            animate={{ rotateY: 0, opacity: 1, scale: 1 }}
            exit={{ rotateY: 90, opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.42, ease: 'easeInOut' }}
            className={className}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default VipAvatar;
