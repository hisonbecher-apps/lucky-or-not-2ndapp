export type GameId = 
  | 'wheel-of-fortune' 
  | 'lucky-image' 
  | 'daisy-love' 
  | 'short-straw' 
  | 'gift-box' 
  | 'bride-bouquet' 
  | 'fortune-cookie' 
  | 'rps' 
  | 'coin-flip' 
  | 'spin-bottle'
  | 'fate-light'
  | 'magic-8-ball';

export interface Game {
  id: GameId;
  title: string;
  icon: string;
  image?: string;
  color: string;
}

export interface User {
  name: string;
  email: string;
}

export interface Friend {
  id: string;
  name: string;
  avatarColor: string;
  isOnline: boolean;
}

export interface LuckStats {
  wins: number;
  total: number;
}

export interface AppState {
  credits: number;
  lastCreditUpdate: number;
  creditRegenActive?: boolean;
  lastMottoUpdate: number;
  selectedMottoIndex: number;
  skipMotto: boolean;
  skipMottoUntil?: number;
  soundEnabled: boolean;
  musicEnabled: boolean;
  soundVolume: number;
  musicVolume: number;
  lastLuckyImageUpdate: number;
  selectedLuckyImageIndex: number | null;
  luckyImageHistory: number[];
  luckyImageHistoryDates?: string[];
  user: User | null;
  gamesPlayed: number;
  creditsSpent: number;
  friends: Friend[];
  selectedAvatarIndex: number;
  luckHistory: { [date: string]: LuckStats };
  gameStats?: { [gameId: string]: LuckStats };
  loginStreak?: number;
  lastStreakDate?: string;
  seenFortuneIndices: number[];
  gameOrder: GameId[];
  dailyPlays: { [gameId: string]: { date: string, count: number } };
  isPremium?: boolean;
  premiumPlan?: 'monthly' | 'yearly' | null;
  premiumExpiresAt?: number;
  gems?: number;
  redeemedCoupons?: string[];
  language?: 'en' | 'tr' | 'de' | 'fr' | 'es';
  destinyWheelUnlocked?: boolean;
  destinyWheelTrialUsed?: boolean;
}

export const GAMES: Game[] = [
  { id: 'wheel-of-fortune', title: 'Wheel of Fortune', icon: '🎡', image: '/images/icon_wheel.webp', color: 'bg-pink-100' },
  { id: 'lucky-image', title: 'Lucky Image', icon: '🖼️', image: '/images/icon_lucky_image.webp', color: 'bg-purple-100' },
  { id: 'gift-box', title: 'Gift Box', icon: '🎁', image: '/images/gift_box_blue.webp', color: 'bg-blue-100' },
  { id: 'fortune-cookie', title: 'Fortune Cookie', icon: '🥠', image: '/images/icon_fortune_cookie.webp', color: 'bg-orange-100' },
  { id: 'short-straw', title: 'Short Straw', icon: '🎋', image: '/images/icon_short_straw.webp', color: 'bg-amber-100' },
  { id: 'rps', title: 'Rock Paper Scissors', icon: '✊', image: '/images/rps_player_scissors.webp', color: 'bg-indigo-100' },
  { id: 'spin-bottle', title: 'Spin the Bottle', icon: '🍾', image: '/images/spin_bottle.webp', color: 'bg-emerald-100' },
  { id: 'coin-flip', title: 'Coin Flip', icon: '🪙', image: '/images/coin_heads.webp', color: 'bg-amber-100' },
  { id: 'bride-bouquet', title: 'Bride Bouquet', icon: '💐', image: '/images/caught_bouquet.webp', color: 'bg-rose-100' },
  { id: 'daisy-love', title: 'Daisy Love', icon: '🌼', image: '/images/icon_daisy_love.webp', color: 'bg-yellow-100' },
  { id: 'fate-light', title: 'Fate Light', icon: '🚦', image: '/images/icon_fate_light.webp', color: 'bg-slate-700' },
  { id: 'magic-8-ball', title: 'Magic 8-Ball', icon: '🎱', image: '/images/magic_8_ball.webp', color: 'bg-indigo-950' },
];

export interface LuckyImage {
  url: string;
  label: string;
  type: 'lucky' | 'unlucky' | 'poor' | 'rich';
}

export const MOTTOS = [
  "Today is your lucky day!",
  "Believe in yourself and magic will happen.",
  "A small positive thought can change your whole day.",
  "Good things come to those who wait.",
  "Your smile is your best luck charm.",
  "Fortune favors the bold.",
  "Every moment is a fresh beginning.",
  "Happiness is not by chance, but by choice.",
  "Success is falling nine times and getting up ten.",
  "The best is yet to come."
];

import fortunesData from './assets/fortunes.json';
import fortunesTrData from './assets/fortunes_tr.json';
import fortunesDeData from './assets/fortunes_de.json';
import fortunesFrData from './assets/fortunes_fr.json';
import fortunesEsData from './assets/fortunes_es.json';

export const FORTUNE_NOTES = fortunesData;
export const FORTUNE_NOTES_TR = fortunesTrData;
export const FORTUNE_NOTES_DE = fortunesDeData;
export const FORTUNE_NOTES_FR = fortunesFrData;
export const FORTUNE_NOTES_ES = fortunesEsData;

export interface GiftItem {
  emoji: string;
  image: string;
  label: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export const GIFT_ITEMS: GiftItem[] = [
  { emoji: '💎', image: '/images/gifts/diamond.webp', label: 'Diamond', rarity: 'legendary' },
  { emoji: '💰', image: '/images/gifts/money_bag.webp', label: 'Money Bag', rarity: 'epic' },
  { emoji: '🚗', image: '/images/gifts/sports_car.webp', label: 'Sports Car', rarity: 'epic' },
  { emoji: '🏠', image: '/images/gifts/mansion.webp', label: 'Mansion', rarity: 'legendary' },
  { emoji: '⌚', image: '/images/gifts/luxury_watch.webp', label: 'Luxury Watch', rarity: 'rare' },
  { emoji: '📱', image: '/images/gifts/latest_phone.webp', label: 'Latest Phone', rarity: 'rare' },
  { emoji: '🍕', image: '/images/gifts/pizza_party.webp', label: 'Pizza Party', rarity: 'common' },
  { emoji: '🧸', image: '/images/gifts/teddy_bear.webp', label: 'Teddy Bear', rarity: 'common' },
  { emoji: '🍫', image: '/images/gifts/chocolate_box.webp', label: 'Chocolate Box', rarity: 'common' },
  { emoji: '✈️', image: '/images/gifts/plane_ticket.webp', label: 'Plane Ticket', rarity: 'epic' },
  { emoji: '🎮', image: '/images/gifts/game_console.webp', label: 'Game Console', rarity: 'rare' },
  { emoji: '🚲', image: '/images/gifts/bicycle.webp', label: 'Bicycle', rarity: 'common' },
  { emoji: '👟', image: '/images/gifts/sneakers.webp', label: 'Sneakers', rarity: 'common' },
  { emoji: '🎸', image: '/images/gifts/guitar.webp', label: 'Guitar', rarity: 'rare' },
  { emoji: '💍', image: '/images/gifts/diamond_ring.webp', label: 'Diamond Ring', rarity: 'legendary' },
  { emoji: '🍦', image: '/images/gifts/ice_cream.webp', label: 'Ice Cream', rarity: 'common' },
];
