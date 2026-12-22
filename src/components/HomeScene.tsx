// The cabin at the top of Home. It follows the clock: sunrise, day, sunset and night, and the
// city across the lake only goes dark when they've said the power is out.
import { StatusBar } from 'expo-status-bar';
import { ReactNode } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useNight } from '../lib/theme';

const SCENES = {
  dawn: { image: require('../../assets/open/dawn.jpg'), shape: 1600 / 1152, sky: '#2B3A55' },
  day: { image: require('../../assets/open/day.jpg'), shape: 1600 / 1152, sky: '#4C7FB6' },
  dusk: { image: require('../../assets/open/dusk.jpg'), shape: 1600 / 1152, sky: '#2A2452' },
  late: { image: require('../../assets/open/late.jpg'), shape: 950 / 1000, sky: '#0C1A33' },
  out: { image: require('../../assets/open/night.jpg'), shape: 1600 / 1152, sky: '#0A1526' },
} as const;
export type SceneName = keyof typeof SCENES;

/** Which picture fits this hour. */
export function sceneNow(h = new Date().getHours()): SceneName {
  return h < 5 || h >= 21 ? 'late' : h < 8 ? 'dawn' : h < 17 ? 'day' : 'dusk';
}

export function HomeScene(props: {
  name: SceneName;
  /** How tall it is, the room behind the clock included. */
  height: number;
  /** How wide, when it isn't the whole screen (open like a book). */
  width?: number;
  /** White clock and battery, while this page is the one on show. */
  light?: boolean;
  children: ReactNode;
}) {
  const night = useNight();
  const screen = useWindowDimensions().width;
  const width = props.width ?? screen;
  const scene = SCENES[props.name];
  const tall = Math.max(width * scene.shape, props.height);
  return (
    <View style={{ height: props.height, backgroundColor: night ? '#000' : scene.sky }}>
      {props.light && <StatusBar style="light" />}
      {/* Pulling the page down shows more sky, not a gap. */}
      {!props.width && (
        <View style={[s.above, { backgroundColor: night ? '#000' : scene.sky }]} />
      )}
      {/* Night mode keeps the screen dark: no picture, just the words. */}
      {!night && (
        <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
          <Image
            source={scene.image}
            accessibilityIgnoresInvertColors
            style={{
              position: 'absolute',
              left: 0,
              width,
              height: tall,
              top: -(tall - props.height) * 0.47,
            }}
            resizeMode="cover"
          />
          {/* Keeps white words clear on the brightest sky. */}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(6,16,30,0.22)' }]} />
        </View>
      )}
      {props.children}
    </View>
  );
}

const s = StyleSheet.create({
  above: { position: 'absolute', left: 0, right: 0, top: -600, height: 601 },
});
