import { getLocalDateKey } from './date';
import { Language } from '../i18n/translations';
import mottoTranslations from '../assets/motto_translations.json';

// Automatically load all images from the mottos folder (eagerly loaded)
const imageModules = import.meta.glob('../assets/mottos/*.{png,jpg,jpeg,gif,webp}', { eager: true });

const MOTTO_URL_TO_ID: Record<string, string> = {};
export const MOTTO_IMAGES: string[] = Object.entries(imageModules).map(([path, mod]: [string, any]) => {
  const url = mod.default as string;
  const filename = path.split('/').pop() || '';
  const id = filename.replace(/\.[^.]+$/, '');
  MOTTO_URL_TO_ID[url] = id;
  return url;
});

const TRANSLATIONS_MAP = mottoTranslations as Record<string, Record<Language, string>>;

/**
 * Returns the localized translation for a motto image URL when the active language is not English.
 * Returns null for English (already printed on the image) or image-only mottos without text.
 */
export function getMottoTranslation(imageUrl: string | null, lang: Language): string | null {
  if (!imageUrl || lang === 'en') return null;
  const id = MOTTO_URL_TO_ID[imageUrl];
  if (!id) return null;
  const text = TRANSLATIONS_MAP[id]?.[lang]?.trim();
  return text ? text : null;
}

const DAILY_MOTTO_DATE_KEY = 'lucky_or_not_daily_motto_date';
const DAILY_MOTTO_IMAGE_KEY = 'lucky_or_not_daily_motto_image';
const MOTTO_BAG_KEY = 'lucky_or_not_motto_bag';

export function getDailyMottoImage(): string | null {
  if (MOTTO_IMAGES.length === 0) return null;

  const todayKey = getLocalDateKey();
  const legacyToday = new Date().toDateString();
  const lastDate = localStorage.getItem(DAILY_MOTTO_DATE_KEY);
  const savedMotto = localStorage.getItem(DAILY_MOTTO_IMAGE_KEY);

  // Reuse today's motto only if it still exists in the current build's bundled assets
  if ((lastDate === todayKey || lastDate === legacyToday) && savedMotto && MOTTO_IMAGES.includes(savedMotto)) {
    return savedMotto;
  }

  let bag: number[] = [];
  try {
    const stored = localStorage.getItem(MOTTO_BAG_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        bag = parsed;
      }
    }
  } catch (e) {
    console.error('Failed to parse motto bag', e);
  }

  // Ensure bag elements are valid indices
  bag = bag.filter(idx => Number.isInteger(idx) && idx >= 0 && idx < MOTTO_IMAGES.length);

  if (bag.length === 0) {
    bag = Array.from({ length: MOTTO_IMAGES.length }, (_, i) => i);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }

  const pickedIndex = bag.pop();
  if (pickedIndex === undefined) return null;

  const pickedImage = MOTTO_IMAGES[pickedIndex];
  localStorage.setItem(MOTTO_BAG_KEY, JSON.stringify(bag));
  localStorage.setItem(DAILY_MOTTO_IMAGE_KEY, pickedImage);
  localStorage.setItem(DAILY_MOTTO_DATE_KEY, todayKey);

  return pickedImage;
}
