import { useColorScheme } from 'react-native';

// Clean and calm: a bright, neutral page, crisp near-black text and one confident green.
// Every text color here passes the strictest contrast test (AAA) on its background,
// so nothing is faint. Red is saved for real problems.
// Light and airy: a soft wash of color behind frosted-glass cards (see Backdrop in ui.tsx),
// crisp near-black text and one confident green. Every text color passes the strictest
// contrast test (AAA) on the glass, so nothing is faint. Red is saved for real problems.
const light = {
  // Pages are see-through so the soft color wash behind them shows. Use `solid` when
  // something needs a plain, opaque page color.
  bg: 'transparent',
  solid: '#F4F7F6',
  card: 'rgba(255,255,255,0.74)', // frosted glass
  cardEdge: 'rgba(255,255,255,0.95)', // the bright rim that makes glass look like glass
  sheet: '#FFFFFF', // an opaque card, for panels that sit on top of a map or photo
  soft: 'rgba(11,107,79,0.10)', // pale green, for gentle highlights
  text: '#0B1A15', // near-black
  // Secondary text. Dark on purpose: nothing in this app should be faint or hard to read.
  muted: '#33443D',
  border: 'rgba(11,26,21,0.09)',
  accent: '#0B6B4F', // green: buttons and links
  accentText: '#FFFFFF',
  header: '#0B5A43',
  ink: '#0B1A15', // the dark "Ask" widget and the Show me button
  dangerTint: '#FDECE8', // soft red behind "needs more than home care"
  sun: '#F6B93B', // highlights
  coral: '#F08A6B',
  good: '#0B6B4F',
  warn: '#8A5300',
  bad: '#B3311F',
};

// Follows the phone: when it is set to dark, so is the app. A deep, softly lit page with
// dark glass, easy on the eyes at night and kind to the battery.
const dark: typeof light = {
  bg: 'transparent',
  solid: '#0B1210',
  card: 'rgba(255,255,255,0.07)',
  cardEdge: 'rgba(255,255,255,0.12)',
  sheet: '#161F1C',
  soft: 'rgba(99,214,168,0.14)',
  text: '#F1F5F3',
  muted: '#C6D2CC',
  border: 'rgba(255,255,255,0.10)',
  accent: '#63D6A8',
  accentText: '#06231A',
  header: '#0E3B2E',
  ink: '#1C2A25',
  dangerTint: '#3A1F1B',
  sun: '#F6B93B',
  coral: '#F4A088',
  good: '#63D6A8',
  warn: '#F3C567',
  bad: '#FF9C8A',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

/** True when the phone is in dark mode. */
export const useDark = () => useColorScheme() === 'dark';

// The soft circles behind icons, re-tuned for dark mode: a deep tint with a bright drawing.
export const DARK_HUES: Record<string, { color: string; tint: string }> = {
  '#FBE3DC': { color: '#FF9C8A', tint: '#3B211D' },
  '#FDE9DF': { color: '#FFA988', tint: '#3A261D' },
  '#FCEFC9': { color: '#F3C567', tint: '#372C12' },
  '#DFF1E4': { color: '#63D6A8', tint: '#173227' },
  '#D9EFEC': { color: '#5FD0C6', tint: '#143230' },
  '#DCEBF8': { color: '#8EC1F5', tint: '#17293B' },
  '#E9E3F7': { color: '#BBA6F2', tint: '#2A2340' },
  '#F3E6D6': { color: '#E0B487', tint: '#33271A' },
};

// Icon colors: a strong color for the drawing and a soft tint behind it.
export const HUES = {
  red: { color: '#C2452F', tint: '#FBE3DC' },
  coral: { color: '#D9643F', tint: '#FDE9DF' },
  sun: { color: '#B97A06', tint: '#FCEFC9' },
  green: { color: '#1F7A55', tint: '#DFF1E4' },
  teal: { color: '#12766F', tint: '#D9EFEC' },
  blue: { color: '#2B6CB0', tint: '#DCEBF8' },
  violet: { color: '#6B4FB3', tint: '#E9E3F7' },
  brown: { color: '#8A5A2B', tint: '#F3E6D6' },
} as const;
export type Hue = keyof typeof HUES;

// How each topic looks on the home screen. Unknown topics get a book.
export const TOPIC_LOOK: Record<string, { icon: string; hue: Hue }> = {
  'first-aid': { icon: 'bandage', hue: 'red' },
  water: { icon: 'water', hue: 'blue' },
  food: { icon: 'food-apple', hue: 'coral' },
  shelter: { icon: 'campfire', hue: 'brown' },
  power: { icon: 'flashlight', hue: 'sun' },
  prep: { icon: 'bag-personal', hue: 'blue' },
  manuals: { icon: 'book-open-variant', hue: 'teal' },
  grow: { icon: 'sprout', hue: 'green' },
  sanitation: { icon: 'hand-wash', hue: 'teal' },
  security: { icon: 'account-group', hue: 'violet' },
  diy: { icon: 'hammer-wrench', hue: 'sun' },
  books: { icon: 'bookshelf', hue: 'teal' },
};

/** The icon colors for the phone's current mode. Use this when a tint is a background. */
export function useHues(): Record<Hue, { color: string; tint: string }> {
  const isDark = useDark();
  if (!isDark) return HUES;
  const out = {} as Record<Hue, { color: string; tint: string }>;
  for (const k of Object.keys(HUES) as Hue[]) out[k] = DARK_HUES[HUES[k].tint] ?? HUES[k];
  return out;
}

// The bright, two-tone fill behind each icon (top color, bottom color), like an app icon.
export const GRADIENTS: Record<Hue, [string, string]> = {
  red: ['#FF7A7E', '#E03A40'],
  coral: ['#FF9A6B', '#EE5A2C'],
  sun: ['#FFC94D', '#EE9A06'],
  green: ['#3FD18F', '#109060'],
  teal: ['#3AD6C2', '#0E9585'],
  blue: ['#6AA8FF', '#2F6FE8'],
  violet: ['#A48BFF', '#6C47F5'],
  brown: ['#D19A62', '#9A6534'],
};

/** Which hue a color (or tint) belongs to, so old call sites still get the right gradient. */
export function hueOf(color: string): Hue | undefined {
  const c = color.toUpperCase();
  for (const k of Object.keys(HUES) as Hue[]) {
    const h = HUES[k];
    const d = DARK_HUES[h.tint];
    if (h.color === c || h.tint === c || d?.color === c || d?.tint === c) return k;
  }
  return undefined;
}
