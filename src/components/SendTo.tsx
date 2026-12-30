import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback } from 'react';

/**
 * Sends people on to another page, once. Expo's own <Redirect> goes again every time the page
 * around it redraws, and Home redraws as it opens, so the next page used to open twice.
 */
export function SendTo({ href }: { href: string }) {
  useFocusEffect(useCallback(() => router.replace(href as Href), [href]));
  return null;
}
