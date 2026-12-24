import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

interface ImageZoomModalProps {
  isOpen: boolean;
  src: string | null;
  alt?: string;
  caption?: string;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const STEP_SCALE = 0.5;

const clamp = (val: number, min: number, max: number) => Math.min(max, Math.max(min, val));

const ImageZoomModal: React.FC<ImageZoomModalProps> = ({
  isOpen,
  src,
  alt = 'Zoomed image',
  caption,
  onClose,
}) => {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);
  const pinchStartRef = useRef<{ dist: number; scale: number } | null>(null);
  const swipeStartYRef = useRef<number | null>(null);
  const lastTapRef = useRef<number>(0);

  // Reset zoom/pan when opened or image changes
  useEffect(() => {
    if (isOpen) {
      setScale(1);
      setOffset({ x: 0, y: 0 });
    }
  }, [isOpen, src]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const clampOffset = useCallback((x: number, y: number, currentScale: number) => {
    if (currentScale <= 1) return { x: 0, y: 0 };
    const rect = containerRef.current?.getBoundingClientRect();
    const maxX = ((rect?.width || 360) * (currentScale - 1)) / 2;
    const maxY = ((rect?.height || 360) * (currentScale - 1)) / 2;
    return {
      x: clamp(x, -maxX, maxX),
      y: clamp(y, -maxY, maxY),
    };
  }, []);

  const applyScale = useCallback((nextScale: number) => {
    const clamped = clamp(Number(nextScale.toFixed(2)), MIN_SCALE, MAX_SCALE);
    setScale(clamped);
    setOffset(prev => clampOffset(prev.x, prev.y, clamped));
  }, [clampOffset]);

  const handleZoomIn = () => applyScale(scale + STEP_SCALE);
  const handleZoomOut = () => applyScale(scale - STEP_SCALE);
  const handleReset = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  const toggleDoubleTapZoom = () => {
    if (scale > 1.05) {
      handleReset();
    } else {
      applyScale(2.2);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    applyScale(scale + delta);
  };

  // Mouse pan
  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, origX: offset.x, origY: offset.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.origX + dx, dragStartRef.current.origY + dy, scale));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  // Touch pinch-to-zoom, pan, double-tap, and swipe-down-to-close (when at 1x)
  const getTouchDistance = (touches: React.TouchList) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchStartRef.current = { dist: getTouchDistance(e.touches), scale };
      dragStartRef.current = null;
      swipeStartYRef.current = null;
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        toggleDoubleTapZoom();
        lastTapRef.current = 0;
        return;
      }
      lastTapRef.current = now;

      if (scale > 1) {
        setIsDragging(true);
        dragStartRef.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          origX: offset.x,
          origY: offset.y,
        };
      } else {
        swipeStartYRef.current = e.touches[0].clientY;
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const currentDist = getTouchDistance(e.touches);
      const ratio = currentDist / pinchStartRef.current.dist;
      applyScale(pinchStartRef.current.scale * ratio);
    } else if (e.touches.length === 1 && scale > 1 && dragStartRef.current) {
      const dx = e.touches[0].clientX - dragStartRef.current.x;
      const dy = e.touches[0].clientY - dragStartRef.current.y;
      setOffset(clampOffset(dragStartRef.current.origX + dx, dragStartRef.current.origY + dy, scale));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (scale <= 1 && swipeStartYRef.current !== null && e.changedTouches.length === 1) {
      const deltaY = e.changedTouches[0].clientY - swipeStartYRef.current;
      if (deltaY > 90) {
        onClose();
      }
    }
    if (e.touches.length < 2) pinchStartRef.current = null;
    if (e.touches.length === 0) {
      setIsDragging(false);
      dragStartRef.current = null;
      swipeStartYRef.current = null;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && src && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[220] bg-slate-950/92 backdrop-blur-md flex flex-col items-center justify-center select-none touch-none"
          onClick={() => {
            if (scale <= 1) onClose();
          }}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Top-Left Close Button */}
          <button
            type="button"
            aria-label="Close zoom view"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="fixed top-4 left-4 z-30 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 backdrop-blur-md flex items-center justify-center shadow-lg active:scale-90 transition-all cursor-pointer"
          >
            <X size={22} strokeWidth={2.5} />
          </button>

          {/* Top-Right Zoom Percentage Pill */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="fixed top-5 right-4 z-30 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-white/85 text-xs font-black tracking-wider backdrop-blur-md"
          >
            {Math.round(scale * 100)}%
          </div>

          {/* Zoomable Image Stage */}
          <div
            ref={containerRef}
            onClick={(e) => e.stopPropagation()}
            onDoubleClick={toggleDoubleTapZoom}
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className={`w-full h-full flex items-center justify-center p-6 overflow-hidden ${scale > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
              }`}
          >
            <motion.div
              initial={{ scale: 0.88, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.88, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 300 }}
              className="flex items-center justify-center w-full h-full"
            >
              <img
                src={src}
                alt={alt}
                draggable={false}
                referrerPolicy="no-referrer"
                style={{
                  transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
                  transition: isDragging ? 'none' : 'transform 140ms ease-out',
                  transformOrigin: 'center center',
                }}
                className="max-w-full max-h-[76vh] rounded-3xl shadow-2xl object-contain pointer-events-none will-change-transform"
              />
            </motion.div>
          </div>

          {/* Bottom Caption & Zoom Controls */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2.5 w-full max-w-xs px-4"
          >
            {caption && (
              <p className="text-white font-bold text-sm text-center drop-shadow-md line-clamp-3 max-w-full leading-snug">
                {caption}
              </p>
            )}
            <div className="flex items-center gap-2 bg-white/12 border border-white/20 backdrop-blur-md rounded-full px-3 py-1.5 shadow-xl">
              <button
                type="button"
                aria-label="Zoom out"
                disabled={scale <= MIN_SCALE}
                onClick={handleZoomOut}
                className="p-2 rounded-full text-white hover:bg-white/15 disabled:opacity-35 transition-colors cursor-pointer"
              >
                <ZoomOut size={18} />
              </button>
              <button
                type="button"
                aria-label="Reset zoom"
                disabled={scale <= MIN_SCALE}
                onClick={handleReset}
                className="px-2.5 py-1 rounded-full text-white/90 hover:bg-white/15 disabled:opacity-40 text-xs font-black tracking-wider flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RotateCcw size={13} />
                Reset
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                disabled={scale >= MAX_SCALE}
                onClick={handleZoomIn}
                className="p-2 rounded-full text-white hover:bg-white/15 disabled:opacity-35 transition-colors cursor-pointer"
              >
                <ZoomIn size={18} />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ImageZoomModal;
