// Which way up the app may be.
//
// A regular iPhone, and a folding phone while it is closed, stay upright: every screen is
// drawn for an upright phone, and sideways they run off the edge. A folding phone that is
// open has a big, nearly square screen and the two-page book layout, so there the app turns
// with the phone.
//
// It goes by the room the app has: the short side of an ordinary phone is about 400 points,
// of a closed iPhone Duo 466, of an open one 669.
import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

/** The short side has to be at least this for the app to be allowed to turn. */
const ROOMY = 560;

export function useTurnOnlyWhenOpen() {
  const { width, height } = useWindowDimensions();
  const roomy = Math.min(width, height) >= ROOMY;
  useEffect(() => {
    if (Platform.OS === 'web') return;
    (roomy
      ? // Not unlockAsync: that goes back to the app's starting way up, which is upright.
        ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.ALL)
      : ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP)
    ).catch(() => {
      // A phone that can't lock just keeps turning: nothing to do about it here.
    });
  }, [roomy]);
}
