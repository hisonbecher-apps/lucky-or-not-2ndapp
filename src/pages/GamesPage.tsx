import React, { useMemo, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { GAMES, Game, GameId } from '../types';
import { useAppContext } from '../context/AppContext';
import GlobalHeader from '../components/GlobalHeader';
import { 
  DndContext, 
  closestCenter, 
  MouseSensor, 
  TouchSensor, 
  useSensor, 
  useSensors,
  DragEndEvent 
} from '@dnd-kit/core';
import { 
  SortableContext, 
  rectSortingStrategy, 
  useSortable,
  arrayMove
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface GamesPageProps {
  onOpenGame: (id: GameId) => void;
  onOpenSettings: () => void;
  onOpenShop: () => void;
  onOpenChallenge: () => void;
  onOpenProfile: () => void;
  onOpenNumberGenerator: () => void;
}

interface SortableGameItemProps {
  id: GameId;
  game: Game;
  onOpenGame: (id: GameId) => void;
  wasDraggingRef: React.MutableRefObject<boolean>;
}

const SortableGameItem: React.FC<SortableGameItemProps> = ({ id, game, onOpenGame, wasDraggingRef }) => {
  const { getGameTitle } = useAppContext();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1,
    width: 'calc(50% - 0.5rem)',
  };

  return (
    <button
      ref={setNodeRef}
      type="button"
      style={style}
      {...attributes}
      {...listeners}
      onClick={(e) => {
        if (isDragging || wasDraggingRef.current) {
          e.preventDefault();
          return;
        }
        onOpenGame(game.id);
      }}
      className={`relative touch-pan-y py-3 px-2 rounded-3xl flex flex-col items-center justify-center gap-2 transition-all group cursor-pointer active:scale-95 ${isDragging ? 'scale-105 opacity-90 bg-emerald-100/60 ring-2 ring-emerald-400 shadow-xl' : 'bg-transparent'}`}
    >
      <div className="w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center text-6xl group-hover:scale-105 transition-transform pointer-events-none">
        {game.image ? (
          <img
            src={game.image}
            alt={game.title}
            className={`w-full h-full ${
              game.id === 'bride-bouquet'
                ? 'object-cover rounded-3xl shadow-lg border-2 border-white/80'
                : 'object-contain drop-shadow-[0_10px_14px_rgba(15,23,42,0.18)]'
            }`}
          />
        ) : (
          game.icon
        )}
      </div>
      <div className="text-center pointer-events-none w-full px-1">
        <div className="font-extrabold text-slate-800 text-[15px] leading-tight tracking-tight drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]">
          {getGameTitle(game.id)}
        </div>
      </div>
    </button>
  );
};

const GamesPage: React.FC<GamesPageProps> = ({ 
  onOpenGame, 
  onOpenSettings, 
  onOpenShop, 
  onOpenChallenge, 
  onOpenProfile,
  onOpenNumberGenerator
}) => {
  const { gameOrder, setGameOrder, t, language } = useAppContext();
  const wasDraggingRef = useRef(false);

  // Ensure all games exist in the order
  const activeOrder = useMemo(() => {
    const baseOrder = Array.isArray(gameOrder) ? gameOrder : [];
    const missing = GAMES.map(g => g.id).filter(id => !baseOrder.includes(id));
    return missing.length > 0 ? [...baseOrder, ...missing] : baseOrder;
  }, [gameOrder]);

  useEffect(() => {
    const baseOrder = Array.isArray(gameOrder) ? gameOrder : [];
    if (activeOrder.length !== baseOrder.length) {
      setGameOrder(activeOrder);
    }
  }, [activeOrder, gameOrder, setGameOrder]);

  const handleDragStart = () => {
    wasDraggingRef.current = true;
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = activeOrder.indexOf(active.id as GameId);
      const newIndex = activeOrder.indexOf(over.id as GameId);
      if (oldIndex !== -1 && newIndex !== -1) {
        setGameOrder(arrayMove(activeOrder, oldIndex, newIndex));
      }
    }
    setTimeout(() => {
      wasDraggingRef.current = false;
    }, 100);
  };

  const handleDragCancel = () => {
    setTimeout(() => {
      wasDraggingRef.current = false;
    }, 100);
  };

  // Use MouseSensor + TouchSensor (never PointerSensor + TouchSensor together)
  // 300ms hold activates drag-to-reorder so quick clicks/taps always open the game cleanly
  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: {
        delay: 300,
        tolerance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 300,
        tolerance: 8,
      },
    })
  );

  return (
    <div 
      className="h-full w-full flex flex-col bg-emerald-50 overflow-y-auto touch-pan-y pb-20 select-none"
    >
      <GlobalHeader 
        onOpenProfile={onOpenProfile}
        onOpenShop={onOpenShop}
        showSettings={true}
        onOpenSettings={onOpenSettings}
      />

      <div className="px-6 pt-2">
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            {language === 'tr' ? 'Oyunlar' : language === 'de' ? 'Spiele' : language === 'fr' ? 'Jeux' : language === 'es' ? 'Juegos' : 'Games'}
          </h1>
        </div>

        {/* Global Challenge Button */}
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => onOpenChallenge()}
          className="w-full mb-8 relative overflow-hidden rounded-2xl shadow-lg border-2 border-orange-500/50 group h-16"
        >
          <div 
            className="absolute inset-0 bg-cover bg-center transition-opacity duration-500" 
            style={{ backgroundImage: 'url(/assets/images/flame_bg.webp)' }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-red-600/20 via-transparent to-orange-500/10 animate-pulse" />
          <div className="relative h-full px-6 flex items-center justify-center gap-3">
            <span className="text-white font-black text-2xl tracking-widest uppercase drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)]">
              {t('games.challenge')}
            </span>
          </div>
        </motion.button>

        {/* Number Generator Button */}
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => onOpenNumberGenerator()}
          className="w-full mb-8 relative overflow-hidden rounded-2xl shadow-lg border-2 border-emerald-500/50 group h-16 bg-emerald-600"
        >
          <div 
            className="absolute inset-0 bg-cover bg-center transition-opacity duration-500" 
            style={{ backgroundImage: 'url(/assets/images/lucky_numbers_bg.webp)' }}
          />
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/40 via-emerald-600/60 to-emerald-800/80" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white/20 to-transparent" />
          <div className="relative h-full px-6 flex items-center justify-center gap-3">
            <span className="text-white font-black text-[15px] sm:text-lg tracking-tight sm:tracking-wider uppercase drop-shadow-md whitespace-pre px-2">
              {language === 'tr'
                ? 'ŞANSLI   SAYILARINI   ÜRET'
                : language === 'de'
                ? 'GLÜCKSZAHLEN   GENERIEREN'
                : language === 'fr'
                ? 'GÉNÉRER   VOS   NUMÉROS'
                : language === 'es'
                ? 'GENERA   TUS   NÚMEROS'
                : 'GENERATE    YOUR    NUMBERS'}
            </span>
          </div>
        </motion.button>

        <div className="text-center mb-4 opacity-50">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">{t('games.dragHint')}</p>
        </div>

        <DndContext 
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <SortableContext 
            items={activeOrder}
            strategy={rectSortingStrategy}
          >
            <div className="flex flex-wrap gap-4 w-full">
              {activeOrder.map((id) => {
                const game = GAMES.find(g => g.id === id);
                if (!game) return null;
                return (
                  <SortableGameItem 
                    key={game.id} 
                    id={game.id}
                    game={game} 
                    onOpenGame={onOpenGame}
                    wasDraggingRef={wasDraggingRef}
                  />
                );
              })}
            </div>
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
};

export default GamesPage;
