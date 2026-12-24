import React, { useState } from 'react';
import { Share2, Check, Loader2 } from 'lucide-react';
import { toPng } from 'html-to-image';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { useAppContext } from '../context/AppContext';

interface ShareResultProps {
  elementId?: string;
  gameName: string;
  backgroundColor?: string;
}

// Cache decoded last-frame PNG data URLs for GIFs so repeated shares are instant
const gifLastFrameCache = new Map<string, string>();

async function extractGifLastFrame(gifUrl: string): Promise<string | null> {
  if (gifLastFrameCache.has(gifUrl)) {
    return gifLastFrameCache.get(gifUrl)!;
  }

  try {
    const ImageDecoderCtor = (window as any).ImageDecoder;
    if (!ImageDecoderCtor) return null;

    const response = await fetch(gifUrl);
    if (!response.ok) return null;
    const arrayBuffer = await response.arrayBuffer();

    const decoder = new ImageDecoderCtor({
      data: arrayBuffer,
      type: 'image/gif',
    });
    await decoder.tracks.ready;
    const frameCount = decoder.tracks.selectedTrack?.frameCount ?? 0;
    if (frameCount <= 0) {
      decoder.close();
      return null;
    }

    const { image } = await decoder.decode({ frameIndex: frameCount - 1 });
    const canvas = document.createElement('canvas');
    canvas.width = image.displayWidth;
    canvas.height = image.displayHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(image, 0, 0);
    }
    image.close();
    decoder.close();

    const dataUrl = canvas.toDataURL('image/png');
    gifLastFrameCache.set(gifUrl, dataUrl);
    return dataUrl;
  } catch {
    return null;
  }
}

const ShareResult: React.FC<ShareResultProps> = ({
  elementId = 'app-root',
  gameName,
  backgroundColor = '#f8fafc',
}) => {
  const { t } = useAppContext();
  const [isSharing, setIsSharing] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const element = document.getElementById(elementId);
    if (!element) return;

    setIsSharing(true);
    const swappedGifs: Array<{ img: HTMLImageElement; originalSrc: string }> = [];
    const swappedCanvases: Array<{ canvas: HTMLCanvasElement; overlayImg: HTMLImageElement }> = [];

    try {
      // Swap any animated GIF (<img> or <canvas data-gif-src>) inside the capture target to its LAST frame
      const imgs = Array.from(element.querySelectorAll('img'));
      for (const img of imgs) {
        const srcAttr = img.getAttribute('src') || '';
        const resolvedSrc = img.currentSrc || img.src || srcAttr;
        const cleanUrl = resolvedSrc.split('?')[0].split('#')[0].toLowerCase();
        if (cleanUrl.endsWith('.gif')) {
          const lastFrameUrl = await extractGifLastFrame(resolvedSrc);
          if (lastFrameUrl) {
            swappedGifs.push({ img, originalSrc: srcAttr });
            img.src = lastFrameUrl;
            try {
              await img.decode();
            } catch {
              await new Promise(r => setTimeout(r, 40));
            }
          }
        }
      }

      const gifCanvases = Array.from(element.querySelectorAll('canvas[data-gif-src]')) as HTMLCanvasElement[];
      for (const canvas of gifCanvases) {
        const gifSrc = canvas.getAttribute('data-gif-src') || '';
        if (!gifSrc) continue;
        const lastFrameUrl = await extractGifLastFrame(gifSrc);
        if (lastFrameUrl && canvas.parentElement) {
          const overlayImg = document.createElement('img');
          overlayImg.src = lastFrameUrl;
          overlayImg.className = canvas.className;
          overlayImg.style.zIndex = '1';
          try {
            await overlayImg.decode();
          } catch {
            await new Promise(r => setTimeout(r, 40));
          }
          canvas.parentElement.insertBefore(overlayImg, canvas.nextSibling);
          swappedCanvases.push({ canvas, overlayImg });
        }
      }

      const captureFilter = (node: HTMLElement) => {
        if (node instanceof HTMLElement && node.dataset?.shareHide === 'true') {
          return false;
        }
        return true;
      };

      let dataUrl: string;
      try {
        dataUrl = await toPng(element, {
          cacheBust: true,
          pixelRatio: 2,
          backgroundColor,
          filter: captureFilter,
        });
      } catch {
        dataUrl = await toPng(element, {
          cacheBust: false,
          pixelRatio: 2,
          skipFonts: true,
          backgroundColor,
          filter: captureFilter,
        });
      }

      // Restore original animated GIFs immediately after capture
      for (const { img, originalSrc } of swappedGifs) {
        img.setAttribute('src', originalSrc);
      }
      swappedGifs.length = 0;
      for (const { overlayImg } of swappedCanvases) {
        overlayImg.remove();
      }
      swappedCanvases.length = 0;

      const fileName = `${gameName.toLowerCase().replace(/\s+/g, '-')}-result.png`;

      // NATIVE SHARING (Android/iOS)
      if (Capacitor.isNativePlatform()) {
        try {
          // 1. Save base64 to temporary file
          const base64Data = dataUrl.split(',')[1];
          const savedFile = await Filesystem.writeFile({
            path: fileName,
            data: base64Data,
            directory: Directory.Cache,
          });

          // 2. Share the file
          await Share.share({
            title: `${gameName} Result`,
            text: `Check out my ${gameName} result!`,
            files: [savedFile.uri],
          });
          
          return; // Success
        } catch (nativeErr) {
          console.error('Native share failed, falling back to web:', nativeErr);
        }
      }

      // WEB SHARING FALLBACK
      // Convert dataUrl to Blob
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], fileName, { type: 'image/png' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${gameName} Result`,
          text: `Check out my ${gameName} result!`,
        });
      } else {
        // Fallback: Download the image
        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        link.click();
        
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (err) {
      console.error('Error sharing:', err);
    } finally {
      for (const { img, originalSrc } of swappedGifs) {
        img.setAttribute('src', originalSrc);
      }
      for (const { overlayImg } of swappedCanvases) {
        overlayImg.remove();
      }
      setIsSharing(false);
    }
  };

  return (
    <button
      onClick={handleShare}
      disabled={isSharing}
      className="flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-emerald-500 text-white rounded-full font-bold text-sm shadow-md shadow-emerald-500/20 hover:bg-emerald-600 transition-all active:scale-95 disabled:opacity-50"
    >
      {isSharing ? (
        <Loader2 size={16} className="animate-spin" />
      ) : copied ? (
        <Check size={16} />
      ) : (
        <Share2 size={16} />
      )}
      {isSharing ? t('common.capturing') : copied ? t('common.downloaded') : t('common.share')}
    </button>
  );
};

export default ShareResult;
