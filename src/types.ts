export type WineType = 'Red' | 'White' | 'Rosé' | 'Sparkling' | 'Natural Red' | 'Natural White' | 'Pet Nat' | 'Orange' | 'Sato' | 'Sake';
export type WineBody = 'Light' | 'Medium-Minus' | 'Medium' | 'Medium-Plus' | 'Full';

export interface WineBottle {
  id: string;
  name: string;
  producer: string;
  year: string; // "YYYY" or "NV"
  type: WineType;
  region: string;
  country: string;
  grape: string[];
  tastingNotes: string;
  tastingSummary?: string;
  abv?: string;
  body?: 'Light' | 'Medium-Minus' | 'Medium' | 'Medium-Plus' | 'Full' | string;
  winemaking?: string;
  winemakingPhilosophy?: string;
  viticulture?: string;
  appearance?: string;
  nose?: string;
  palate?: string;
  finish?: string;
  additionalNote?: string;
  locationPurchased?: string;
  price?: number;
  imageUrl?: string;
  foodPairing?: string[];
  dateAdded: number;
  userId: string;
}

export interface GrapeVariety {
  id: string;
  name: string;
  type: 'Red' | 'White';
  skin: string;
  locations: string[];
  body: string;
  acidity: string;
  tannin: string;
  sweetness: string;
  aromaFlavor: string;
  otherNotes: string;
  foodPairing: string[];
  additionalNotes: string;
  userId: string;
  dateAdded: number;
}

export type SortOption = 'newest' | 'year' | 'name';

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export const WINE_TYPES: WineType[] = ['Red', 'White', 'Rosé', 'Sparkling', 'Natural Red', 'Natural White', 'Pet Nat', 'Orange', 'Sato', 'Sake'];

export const WINE_TYPE_CONFIG: Record<string, { text: string, bg: string, border: string, accent: string, hex: string, activeBg: string, activeText: string }> = {
  'Red': { text: 'text-[#8F1D2C]', bg: 'bg-[#F8F1F2]', border: 'border border-[#E5CCD0]', accent: 'bg-[#8F1D2C]', hex: '#8F1D2C', activeBg: 'bg-[#8F1D2C]', activeText: 'text-white' },
  'White': { text: 'text-[#8A711D]', bg: 'bg-[#FAF6E8]', border: 'border border-[#E8DCAC]', accent: 'bg-[#D4B44A]', hex: '#D4B44A', activeBg: 'bg-[#D4B44A]', activeText: 'text-[#191919]' },
  'Rosé': { text: 'text-[#A04457]', bg: 'bg-[#FBF2F4]', border: 'border border-[#ECCFD6]', accent: 'bg-[#E08C9D]', hex: '#E08C9D', activeBg: 'bg-[#E08C9D]', activeText: 'text-[#191919]' },
  'Sparkling': { text: 'text-[#2D6E72]', bg: 'bg-[#EEF6F6]', border: 'border border-[#C2DFE0]', accent: 'bg-[#5FA8AC]', hex: '#5FA8AC', activeBg: 'bg-[#5FA8AC]', activeText: 'text-white' },
  'Natural Red': { text: 'text-[#6D1B2A]', bg: 'bg-[#F5EEF0]', border: 'border border-[#DEC4C9]', accent: 'bg-[#6D1B2A]', hex: '#6D1B2A', activeBg: 'bg-[#6D1B2A]', activeText: 'text-white' },
  'Natural White': { text: 'text-[#7F6618]', bg: 'bg-[#F9F5E8]', border: 'border border-[#E5D7A4]', accent: 'bg-[#C4A23E]', hex: '#C4A23E', activeBg: 'bg-[#C4A23E]', activeText: 'text-white' },
  'Pet Nat': { text: 'text-[#A54026]', bg: 'bg-[#FCF2EE]', border: 'border border-[#F0CDBE]', accent: 'bg-[#DF6B4E]', hex: '#DF6B4E', activeBg: 'bg-[#DF6B4E]', activeText: 'text-white' },
  'Orange': { text: 'text-[#9A4E11]', bg: 'bg-[#FBF3EC]', border: 'border border-[#EDD1B9]', accent: 'bg-[#D97828]', hex: '#D97828', activeBg: 'bg-[#D97828]', activeText: 'text-white' },
  'Sato': { text: 'text-[#316343]', bg: 'bg-[#EFF5F1]', border: 'border border-[#C3DBCB]', accent: 'bg-[#4F8A64]', hex: '#4F8A64', activeBg: 'bg-[#4F8A64]', activeText: 'text-white' },
  'Sake': { text: 'text-[#423D78]', bg: 'bg-[#F1F0F7]', border: 'border border-[#CECBDF]', accent: 'bg-[#5C5696]', hex: '#5C5696', activeBg: 'bg-[#5C5696]', activeText: 'text-white' },
};

