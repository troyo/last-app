// The Tools page: what each tool is called and how it looks.
import type { Art } from './art';
import type { Hue } from './theme';

export type ToolId =
  | 'sos'
  | 'morse'
  | 'compass'
  | 'where'
  | 'daylight'
  | 'storm'
  | 'watch'
  | 'light';

/** SOS is not in this list: it gets its own big button at the top of the page. */
export const TOOLS: { id: ToolId; title: string; icon: string; hue: Hue; art: Art }[] = [
  { id: 'compass', title: 'Compass', icon: 'compass', hue: 'blue', art: 'compass' },
  { id: 'where', title: 'Where am I', icon: 'crosshairs-gps', hue: 'green', art: 'where' },
  { id: 'daylight', title: 'Daylight left', icon: 'weather-sunset', hue: 'sun', art: 'daylight' },
  {
    id: 'storm',
    title: 'Storm distance',
    icon: 'weather-lightning',
    hue: 'violet',
    art: 'lightning',
  },
  { id: 'watch', title: 'Storm watch', icon: 'gauge', hue: 'red', art: 'gauge' },
  { id: 'light', title: 'Screen light', icon: 'lightbulb-on', hue: 'coral', art: 'torch' },
  { id: 'morse', title: 'Flash a message', icon: 'flashlight', hue: 'teal', art: 'screen' },
];

const TITLES: Record<string, string> = { sos: 'SOS signal' };
export const toolTitle = (id?: string) =>
  TITLES[id ?? ''] ?? TOOLS.find((t) => t.id === id)?.title ?? 'Tools';
