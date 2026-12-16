import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Power, RotateCcw, Smile, Clover } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { triggerConfetti } from '../utils/confetti';
import { hapticsService } from '../services/hapticsService';
import ShareResult from './ShareResult';

interface FateLightGameProps {
  onUseCredit: () => boolean;
  onShowAd: () => void;
}

type LightColor = 'red' | 'yellow' | 'green';
type GameState = 'idle' | 'playing' | 'result';

const GREEN_SLOGANS = [
  "GO FOR IT!",
  "DO IT!",
  "DON'T HESITATE!",
  "TAKE THE CHANCE!",
  "MAKE YOUR MOVE!"
];

const YELLOW_SLOGANS = [
  "WAIT A LITTLE.",
  "NOT YET.",
  "GIVE IT SOME TIME.",
  "THINK ABOUT IT.",
  "BE PATIENT.",
  "HIT THE BRAKES.",
  "TOO EARLY TO DECIDE."
];

const RED_SLOGANS = [
  "DON'T DO IT!",
  "TRY SOMETHING ELSE.",
  "CHANGE YOUR PLAN.",
  "WALK AWAY."
];

// Progressive deceleration cadence (~2.8s total) for exciting suspense
const FLASH_DELAYS_MS = [75, 80, 85, 95, 105, 115, 130, 150, 175, 205, 240, 285, 340, 410, 490];

const FateLightGame: React.FC<FateLightGameProps> = ({ onUseCredit, onShowAd }) => {
  const { playClick, playLose, stopAllGameSounds, recordGameResult, playJackpot } = useAppContext();
  
  const [gameState, setGameState] = useState<GameState>('idle');
  const [activeLights, setActiveLights] = useState<LightColor[]>(['red', 'yellow', 'green']);
  const [resultLight, setResultLight] = useState<LightColor | null>(null);
  const [resultSlogan, setResultSlogan] = useState<string | null>(null);

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      stopAllGameSounds();
    };
  }, []);

  const handlePress = () => {
    if (gameState === 'playing') return;
    
    if (!onUseCredit()) {
      onShowAd();
      return;
    }

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    playClick();
    setGameState('playing');
    setResultLight(null);
    setResultSlogan(null);
    
    const colors: LightColor[] = ['red', 'yellow', 'green'];
    let step = 0;

    const runStep = () => {
      setActiveLights(prev => {
        const available = colors.filter(c => !prev.includes(c));
        const nextColor = available[Math.floor(Math.random() * available.length)] || colors[0];
        return [nextColor];
      });
      playClick();

      if (step < FLASH_DELAYS_MS.length) {
        const delay = FLASH_DELAYS_MS[step];
        step++;
        timeoutRef.current = setTimeout(runStep, delay);
      } else {
        finishGame(colors);
      }
    };

    runStep();
  };

  const finishGame = (colors: LightColor[]) => {
    const finalColor = colors[Math.floor(Math.random() * colors.length)];
    setActiveLights([finalColor]);
    setResultLight(finalColor);
    
    let sloganArr: string[] = [];
    if (finalColor === 'green') sloganArr = GREEN_SLOGANS;
    else if (finalColor === 'yellow') sloganArr = YELLOW_SLOGANS;
    else sloganArr = RED_SLOGANS;
    setResultSlogan(sloganArr[Math.floor(Math.random() * sloganArr.length)]);
    
    setGameState('result');
    
    if (finalColor === 'green') {
      playJackpot();
      triggerConfetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#22c55e', '#4ade80', '#86efac'] // Green shades
      });
      recordGameResult(true, 'fate-light');
    } else if (finalColor === 'red') {
      playLose();
      recordGameResult(false, 'fate-light');
    } else {
      hapticsService.medium();
      playClick();
      recordGameResult(false, 'fate-light');
    }
  };

  const resetGame = () => {
    stopAllGameSounds();
    setGameState('idle');
    setActiveLights(['red', 'yellow', 'green']);
    setResultLight(null);
    setResultSlogan(null);
  };



  return (
    <div className="w-full h-full relative overflow-hidden">
      
      {/* Top Banner Image Removed */}

      <div className="w-full h-full flex flex-col items-center justify-between py-4 px-6 relative z-10">
      
      {/* Spacer to push traffic light down and center it relative to the button */}
      <div className="flex-1 flex flex-col items-center justify-center w-full mt-24 sm:mt-32">
      
      {/* Traffic Light Container - Metal Plate */}
      <motion.div 
        className="w-[98%] max-w-[550px] p-2 flex flex-col justify-center relative mx-auto"
        style={{ 
          // Hexagonal/Chamfered cut
          clipPath: 'polygon(5% 0, 95% 0, 100% 10%, 100% 90%, 95% 100%, 5% 100%, 0 90%, 0 10%)',
          background: 'linear-gradient(135deg, #475569 0%, #1e293b 40%, #0f172a 100%)',
          boxShadow: 'inset 0 2px 10px rgba(255,255,255,0.3), inset 0 -5px 15px rgba(0,0,0,0.9)'
        }}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Dark inner frame panel */}
        <div 
          className="absolute inset-[8px] sm:inset-[12px] bg-slate-900/95 pointer-events-none" 
          style={{
            clipPath: 'polygon(4% 0, 96% 0, 100% 8%, 100% 92%, 96% 100%, 4% 100%, 0 92%, 0 8%)',
            boxShadow: 'inset 0 5px 25px rgba(0,0,0,1), 0 1px 1px rgba(255,255,255,0.1)'
          }} 
        />

        {/* Screws/Bolts in corners */}
        {[
          { top: '16px', left: '16px' },
          { top: '16px', right: '16px' },
          { bottom: '16px', left: '16px' },
          { bottom: '16px', right: '16px' }
        ].map((pos, i) => (
          <div key={i} className="absolute w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-slate-400 z-10 flex items-center justify-center" 
               style={{ 
                 ...pos, 
                 boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.8), inset 0 -2px 4px rgba(0,0,0,0.8), 0 2px 5px rgba(0,0,0,0.7)' 
               }}>
            {/* Screw slot */}
            <div className="w-2 sm:w-3 h-[1px] sm:h-[2px] bg-slate-800 rotate-45" />
          </div>
        ))}

        {/* Top Glare Effect on the metal plate */}
        <div className="absolute top-0 left-0 right-0 h-[25%] bg-gradient-to-b from-white/10 to-transparent pointer-events-none z-20" />

        {/* Lights wrapper */}
        <div className="relative w-full flex flex-row justify-between items-center gap-2 sm:gap-4 z-10 px-4 sm:px-6 pt-8 pb-[52px] sm:pt-10 sm:pb-[60px]">
          {(['green', 'yellow', 'red'] as LightColor[]).map((color) => {
            const isActive = activeLights.includes(color);
            
            // Neon glowing colors exactly matching the image
            const glowColor = color === 'red' ? 'rgba(239,68,68,' : color === 'yellow' ? 'rgba(250,204,21,' : 'rgba(34,197,94,';
            
            // Honeycomb/textured inner glow using radial gradients
            const activeBg = isActive 
              ? `radial-gradient(circle at 50% 50%, ${glowColor}1) 0%, ${glowColor}0.85) 40%, ${glowColor}0.6) 70%, #000 100%)`
              : 'radial-gradient(circle at 50% 50%, #262626 0%, #000 100%)';
              
            // Inner shadow for the glass lens
            const activeInnerShadow = isActive 
              ? `inset 0 0 20px 5px ${glowColor}0.8)`
              : 'inset 0 10px 20px rgba(0,0,0,0.9)';
              
            // Outer cloud glow for the light wrapper
            const outerShadow = isActive
              ? `0 0 40px 15px ${glowColor}0.5), 0 0 20px 5px ${glowColor}0.7), 4px 4px 10px rgba(0,0,0,0.9)`
              : `4px 4px 10px rgba(0,0,0,0.9)`;
              
            return (
              <div 
                key={color} 
                className="flex flex-col items-center w-1/3 relative"
                style={{ containerType: 'inline-size' }}
              >
                {/* Outer Wrapper for Shadow (No visible bezel) */}
                <div 
                  className="relative w-full aspect-square rounded-full transition-shadow duration-150"
                  style={{ boxShadow: outerShadow }}
                >
                  {/* The Glass Lens */}
                  <div 
                    className="w-full h-full rounded-full relative overflow-hidden flex items-center justify-center transition-all duration-150"
                    style={{
                      background: activeBg,
                      boxShadow: activeInnerShadow,
                      border: `1px solid ${isActive ? glowColor + '0.4)' : '#333'}`
                    }}
                  >
                     {/* Lens Glare (glass reflection) */}
                     <div className="absolute top-[2%] left-[10%] right-[10%] h-[40%] bg-gradient-to-b from-white/30 to-transparent rounded-full pointer-events-none" />
                     
                     {/* Honeycomb Pattern overlay */}
                     <div 
                        className="absolute inset-0 opacity-40 pointer-events-none mix-blend-overlay" 
                        style={{ 
                          backgroundImage: 'radial-gradient(circle, rgba(0,0,0,0.9) 1.5px, transparent 2.5px)', 
                          backgroundSize: '8px 8px' 
                        }} 
                     />

                     {/* Result text */}
                     <div className="absolute inset-0 z-10 flex items-center justify-center p-2 text-center pointer-events-none">
                       {gameState === 'result' && isActive && resultSlogan && (
                         <motion.span 
                           initial={{ scale: 0.5, opacity: 0 }}
                           animate={{ scale: [1, 1.15, 1], opacity: 1 }}
                           transition={{ 
                             scale: { duration: 1, repeat: Infinity, ease: "easeInOut" },
                             opacity: { duration: 0.3 }
                           }}
                           className="text-white font-black leading-tight uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,1)] inline-block"
                           style={{ fontSize: 'max(10px, 15cqi)', textShadow: `0 0 10px ${glowColor}1)` }}
                         >
                           {resultSlogan}
                         </motion.span>
                       )}
                     </div>
                  </div>
                </div>

                {/* Status Text Box (GO! / WAIT! / STOP!) */}
                <div 
                  className={`absolute -bottom-6 sm:-bottom-8 w-full text-center transition-opacity duration-300 ${gameState === 'result' && isActive ? 'opacity-100' : 'opacity-0'}`}
                >
                   {gameState === 'result' && isActive && (
                     <motion.span 
                       initial={{ scale: 1 }}
                       animate={{ scale: [1, 1.1, 1] }}
                       transition={{ duration: 1, repeat: Infinity, ease: "easeInOut", delay: 0.1 }}
                       className="font-black leading-none tracking-widest uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] inline-block" 
                       style={{ 
                         fontSize: 'max(12px, 16cqi)', 
                         color: color === 'red' ? '#ef4444' : color === 'yellow' ? '#facc15' : '#22c55e',
                         textShadow: `0 0 10px ${glowColor}0.8)` 
                       }}
                     >
                       {color === 'red' ? 'STOP!' : color === 'yellow' ? 'WAIT!' : 'GO!'}
                     </motion.span>
                   )}
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
      
      {/* Motivational Text Boxes (Sticker style) */}
      <div className="w-full flex flex-row justify-between items-center px-4 sm:px-8 mt-6 sm:mt-10 z-20">
        
        {/* Left Sticker */}
        <div className="px-3 py-2 bg-slate-800/80 border border-slate-700/50 rounded-xl flex flex-col items-center justify-center shadow-xl shadow-black/20 backdrop-blur-md rotate-[-20deg]">
          <span className="text-slate-300 font-medium tracking-wide text-[13px] sm:text-[15px] text-center drop-shadow-md leading-tight">
            Trust your<br />choices
          </span>
          <Clover className="text-yellow-400 drop-shadow-[0_0_5px_rgba(250,204,21,0.5)] mt-1" size={16} />
        </div>

        {/* Right Sticker */}
        <div className="px-3 py-2 bg-slate-800/80 border border-slate-700/50 rounded-xl flex flex-col items-center justify-center shadow-xl shadow-black/20 backdrop-blur-md rotate-[20deg]">
          <span className="text-slate-300 font-medium tracking-wide text-[13px] sm:text-[15px] text-center drop-shadow-md leading-tight">
            There is no<br />wrong choice!
          </span>
          <Smile className="text-yellow-400 drop-shadow-[0_0_5px_rgba(250,204,21,0.5)] mt-1" size={16} />
        </div>
      </div>

      </div>

      <div className="w-full shrink-0 flex flex-col items-center justify-center gap-4 pt-6 pb-10 relative z-40">
        <motion.button
          id="tap-to-decide"
          onClick={handlePress}
          whileTap={{ scale: 0.92, y: 6 }}
          animate={gameState === 'idle' ? { scale: [1, 1.05, 1], filter: ['brightness(1)', 'brightness(1.15)', 'brightness(1)'] } : { scale: 1, filter: 'brightness(1)' }}
          transition={gameState === 'idle' ? { duration: 1.5, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
          className="rounded-full z-10 cursor-pointer bg-gradient-to-b from-red-400 via-red-600 to-red-900 flex flex-col items-center justify-center border border-red-950 overflow-hidden relative shadow-[inset_0_4px_12px_rgba(255,255,255,0.5),inset_0_-4px_10px_rgba(0,0,0,0.7),0_8px_0_#450a0a,0_15px_25px_rgba(0,0,0,0.6),0_0_20px_rgba(220,38,38,0.5)] w-[120px] h-[105px] sm:w-[140px] sm:h-[120px]"
        >
          {/* Glossy Glare Reflection */}
          <div className="absolute top-[3%] left-[12%] right-[12%] h-[35%] bg-gradient-to-b from-white/70 to-transparent rounded-[100%] pointer-events-none" />
          
          <div className="flex flex-col items-center justify-center gap-0 z-10 relative mt-1">
            <span className="text-white font-black text-2xl sm:text-3xl tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] leading-none">TAP</span>
            <span className="text-white font-bold text-[10px] sm:text-xs drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] leading-none text-red-100/90 uppercase tracking-wider mt-1">to decide</span>
          </div>
        </motion.button>

        <AnimatePresence>
          {gameState === 'result' && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="w-full max-w-[200px]"
            >
              <ShareResult gameName="Fate Light" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      </div>
    </div>
  );
};

export default FateLightGame;
