import React, { useEffect, useRef, useState } from 'react';

interface GifCanvasPlayerProps {
  src: string;
  alt: string;
  className?: string;
}

/**
 * Renders an animated GIF onto an HTML5 <canvas> via WebCodecs ImageDecoder
 * to eliminate Android WebView's native <img> GIF compositing flicker/blinking.
 * Falls back cleanly to <img> if ImageDecoder is unavailable.
 */
const GifCanvasPlayer: React.FC<GifCanvasPlayerProps> = ({ src, alt, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [useFallbackImg, setUseFallbackImg] = useState(false);

  useEffect(() => {
    setUseFallbackImg(false);
    const ImageDecoderCtor = (window as any).ImageDecoder;
    if (!ImageDecoderCtor) {
      setUseFallbackImg(true);
      return;
    }

    let cancelled = false;
    let decoder: any = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let currentFrame = 0;

    const run = async () => {
      try {
        const res = await fetch(src);
        if (!res.ok) throw new Error('GIF fetch failed');
        const buf = await res.arrayBuffer();
        if (cancelled) return;

        decoder = new ImageDecoderCtor({ data: buf, type: 'image/gif' });
        await decoder.tracks.ready;
        if (cancelled) return;

        const track = decoder.tracks.selectedTrack;
        const frameCount = track?.frameCount ?? 0;
        if (frameCount <= 0) throw new Error('Empty GIF');

        const drawNext = async () => {
          if (cancelled || !decoder) return;
          try {
            const { image } = await decoder.decode({ frameIndex: currentFrame });
            if (cancelled) {
              image.close();
              return;
            }

            const canvas = canvasRef.current;
            if (canvas) {
              if (canvas.width !== image.displayWidth || canvas.height !== image.displayHeight) {
                canvas.width = image.displayWidth;
                canvas.height = image.displayHeight;
              }
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.drawImage(image, 0, 0);
              }
            }

            // ImageDecoder duration is in microseconds; default 100ms if missing/0
            const durationMs = Math.max(20, Math.round((image.duration || 100_000) / 1000));
            image.close();

            currentFrame = (currentFrame + 1) % frameCount;
            timer = setTimeout(drawNext, durationMs);
          } catch {
            if (!cancelled) setUseFallbackImg(true);
          }
        };

        drawNext();
      } catch {
        if (!cancelled) setUseFallbackImg(true);
      }
    };

    run();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      try {
        decoder?.close?.();
      } catch {}
    };
  }, [src]);

  if (useFallbackImg) {
    return (
      <img
        src={src}
        alt={alt}
        className={className}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-label={alt}
      data-gif-src={src}
      className={className}
    />
  );
};

export default GifCanvasPlayer;
