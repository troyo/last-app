// The Tools page: what each tool is called and how it looks. The name has to say what it does.
import type { Href } from 'expo-router';
import type { Art } from './art';

export type ToolId =
  | 'sos'
  | 'where'
  | 'mark'
  | 'compass'
  | 'food'
  | 'watch'
  | 'light'
  | 'retrace'
  | 'ration'
  | 'plant'
  | 'solar';

type Tool = { title: string; art: Art; href: Href };
const tool = (id: ToolId, title: string, art: Art): Tool => ({ title, art, href: `/tools/${id}` });

/** Free. SOS is not in this list: it gets its own big button at the top of the page. */
export const TOOL_GROUPS: { title: string; tools: Tool[] }[] = [
  {
    title: 'Find your way',
    tools: [
      tool('where', 'Where am I', 'where'),
      tool('mark', 'Mark a spot', 'starpin'),
      tool('compass', 'Compass', 'compass'),
    ],
  },
  {
    title: 'When the power is out',
    tools: [
      tool('food', 'Is the food still good?', 'fridge'),
      { title: 'Clean water with bleach', art: 'nowater', href: '/calc/bleach' },
      tool('watch', 'Is a storm coming?', 'gauge'),
    ],
  },
];

export type PaidTool = {
  id: ToolId;
  title: string;
  art: Art;
  /** What it does, for someone who doesn't have it yet. */
  lead: string;
  points: string[];
};

/** Part of Unlimited. Nothing someone needs in danger belongs here. */
export const PAID_TOOLS: PaidTool[] = [
  {
    id: 'retrace',
    title: 'Retrace my steps',
    art: 'trail',
    lead: 'Records your walk, then leads you back the same way.',
    points: [
      'Works in the woods, with no signal and no map.',
      'Keeps going with your screen locked.',
      'An arrow shows every turn back to where you started.',
    ],
  },
  {
    id: 'ration',
    title: 'Make food last',
    art: 'plate',
    lead: 'Type in the food you have. See what everyone can eat each day.',
    points: [
      'How many days your food lasts.',
      'How much of each food to use a day.',
      'Tells you when shares get too small.',
    ],
  },
  {
    id: 'plant',
    title: 'What to plant',
    art: 'seedling',
    lead: 'What to put in the ground right now, where you live.',
    points: [
      'Uses the frost dates for your own area.',
      'How deep to plant, and how long until you eat.',
      'What to get ready for next.',
    ],
  },
  {
    id: 'solar',
    title: 'Aim a solar panel',
    art: 'solar',
    lead: 'Which way to point a panel, and how far to tilt it.',
    points: [
      'An arrow turns until the panel faces the right way.',
      'Lay your phone on the panel to measure its tilt.',
      'Changes with the season and where you are.',
    ],
  },
];

const TITLES: Partial<Record<ToolId, string>> = { sos: 'SOS signal', light: 'Screen light' };
export const toolTitle = (id?: string): string =>
  TITLES[id as ToolId] ??
  PAID_TOOLS.find((t) => t.id === id)?.title ??
  TOOL_GROUPS.flatMap((g) => g.tools).find((t) => t.href === `/tools/${id}`)?.title ??
  'Tools';
