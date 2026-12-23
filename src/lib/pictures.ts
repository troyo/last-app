// Guide pictures in light and dark. The drawings are on pale paper; in dark mode the app shows
// a copy of the same drawing on dark green instead (tools/art/dark.py).
import { ImageSourcePropType } from 'react-native';
import { DARK_PICTURES } from './dark-pictures';
import { useDark, useNight } from './theme';

// The few flat drawings outside the guides that have a pale sky, and their dark copies.
const DARK_DRAWINGS = new Map<number, number>([
  [
    require('../../assets/illustrations/packs.png'),
    require('../../assets/illustrations/dark/packs.webp'),
  ],
  [
    require('../../assets/illustrations/welcome.png'),
    require('../../assets/illustrations/dark/welcome.webp'),
  ],
  [
    require('../../assets/illustrations/upgrade-large.png'),
    require('../../assets/illustrations/dark/upgrade-large.webp'),
  ],
  [require('../../assets/path/light.webp'), require('../../assets/path/dark.webp')],
]);

/** The color behind a dark copy, so a panel around it has no visible edge. */
export const PICTURE_DARK = '#21322C';

/** The copy of a picture that fits the theme. One with no dark copy comes back unchanged. */
export function usePicture<T extends ImageSourcePropType | undefined>(source: T): T | number {
  const isDark = useDark();
  const night = useNight();
  if (!(isDark || night) || !source) return source;
  const id = source as number;
  return DARK_PICTURES.get(id) ?? DARK_DRAWINGS.get(id) ?? source;
}
