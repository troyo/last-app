// The Tools page: what each tool is called and how it looks.
import type { Hue } from './theme';

export type ToolId = 'sos' | 'morse' | 'compass' | 'where' | 'daylight' | 'storm';

/** SOS is not in this list: it gets its own big button at the top of the page. */
export const TOOLS: { id: ToolId; title: string; sub: string; icon: string; hue: Hue }[] = [
  { id: 'compass', title: 'Compass', sub: 'Find north', icon: 'compass', hue: 'blue' },
  {
    id: 'where',
    title: 'Where am I',
    sub: 'Your exact spot',
    icon: 'crosshairs-gps',
    hue: 'green',
  },
  {
    id: 'daylight',
    title: 'Daylight left',
    sub: 'Time until dark',
    icon: 'weather-sunset',
    hue: 'sun',
  },
  {
    id: 'storm',
    title: 'Storm distance',
    sub: 'How far is the lightning',
    icon: 'weather-lightning',
    hue: 'violet',
  },
  {
    id: 'morse',
    title: 'Flash a message',
    sub: 'Words in Morse code',
    icon: 'flashlight',
    hue: 'teal',
  },
];

const TITLES: Record<string, string> = { sos: 'SOS signal' };
export const toolTitle = (id?: string) =>
  TITLES[id ?? ''] ?? TOOLS.find((t) => t.id === id)?.title ?? 'Tools';
