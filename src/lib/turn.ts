// Which way up the app may be.
//
// A regular iPhone stays upright: every screen is drawn for an upright phone, and sideways
// they run off the edge. A folding phone turns with the hand, because open it has a big,
// nearly square screen and the two-page book layout.
//
// This is decided once, when the app starts, from the size of the phone's screen. An earlier
// version switched between "upright" and "any way" each time the phone was opened or closed,
// but iOS 27 does not act on a change like that in a running app: opened after starting
// closed, a real iPhone Duo stayed upright until the app was restarted. So a folding phone
// is simply never held upright, closed or open.
//
// The short side of an ordinary phone is at most about 440 points; of a closed iPhone Duo
// 466, of an open one 669.
import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';
import { Dimensions, Platform } from 'react-native';

/** A screen whose short side is at least this belongs to a folding phone (or a tablet). */
const FOLDING = 450;

/** True on a folding phone, open or closed. It is the phone's own size, so it never changes. */
export function isFolding(): boolean {
  const { width, height } = Dimensions.get('screen');
  return Math.min(width, height) >= FOLDING;
}

export function useTurnOnlyWhenOpen() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const { PORTRAIT_UP, ALL } = ScreenOrientation.OrientationLock;
    ScreenOrientation.lockAsync(isFolding() ? ALL : PORTRAIT_UP).catch(() => {
      // A phone that can't lock just keeps turning: nothing to do about it here.
    });
  }, []);
}
