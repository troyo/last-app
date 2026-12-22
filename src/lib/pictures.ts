// Guide pictures in light and dark. The drawings are on pale paper; in dark mode the app shows
// a copy of the same drawing on dark green instead (tools/art/dark.py).
import { ImageSourcePropType } from 'react-native';
import { DARK_PICTURES } from './dark-pictures';
import { useDark, useNight } from './theme';

/** The color behind a dark copy, so a panel around it has no visible edge. */
export const PICTURE_DARK = '#21322C';

/** The copy of a guide picture that fits the theme. Anything else comes back unchanged. */
export function usePicture<T extends ImageSourcePropType | undefined>(source: T): T | number {
  const isDark = useDark();
  const night = useNight();
  if (!(isDark || night) || !source) return source;
  return DARK_PICTURES.get(source as number) ?? source;
}
