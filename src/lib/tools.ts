// The Tools page: what each tool is called and how it looks.
import type { Hue } from './theme';

export type ToolId = 'sos' | 'morse' | 'compass' | 'where' | 'daylight';

export const TOOLS: { id: ToolId; title: string; sub: string; icon: string; hue: Hue }[] = [
  { id: 'sos', title: 'SOS signal', sub: 'Flash for help', icon: 'alarm-light', hue: 'red' },
  { id: 'compass', title: 'Compass', sub: 'Which way is north', icon: 'compass', hue: 'blue' },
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
    id: 'morse',
    title: 'Flash a message',
    sub: 'Words in Morse code',
    icon: 'flashlight',
    hue: 'teal',
  },
];

export const toolTitle = (id?: string) => TOOLS.find((t) => t.id === id)?.title ?? 'Tools';
