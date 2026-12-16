import { getLocalDateKey } from './date';

// Automatically load all images from the mottos folder (eagerly loaded)
const imageModules = import.meta.glob('../assets/mottos/*.{png,jpg,jpeg,gif,webp}', { eager: true });
export const MOTTO_IMAGES = Object.values(imageModules).map((mod: any) => mod.default as string);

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
