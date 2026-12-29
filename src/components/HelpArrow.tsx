// The arrow that points to help. The places ship inside the app and the arrow is the phone's own
// compass, so it needs no map, no signal and no internet.
import { router, useFocusEffect } from 'expo-router';
import { ReactNode, useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Art } from '../lib/art';
import { useHeading } from '../lib/compass';
import { formatMiles, Nearby } from '../lib/places-db';
import { useDark, useTheme } from '../lib/theme';
import { Row } from './blocks';
import { ColorIcon, Text } from './ui';

type LonLat = [number, number];

/** Degrees clockwise from true north, from one place to another. */
export function bearingTo([lon1, lat1]: LonLat, [lon2, lat2]: LonLat): number {
  const r = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * r) * Math.cos(lat2 * r);
  const x =
    Math.cos(lat1 * r) * Math.sin(lat2 * r) -
    Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lon2 - lon1) * r);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function Arrow({ turn, size, color }: { turn: number; size: number; color: string }) {
  return (
    <View style={{ width: size, height: size, transform: [{ rotate: `${turn}deg` }] }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path
          d="M50 13 80 47H60V86H40V47H20Z"
          fill={color}
          stroke={color}
          strokeWidth={9}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

/** Facing it, near enough. */
export const ahead = (a: number) => a < 25 || a > 335;

/** Which way to turn, for an arrow this many degrees off straight up. */
export function turnWords(a: number): string {
  if (ahead(a)) return 'Straight ahead';
  if (a < 65) return 'A little to your right';
  if (a <= 135) return 'Turn right';
  if (a < 225) return 'Turn around';
  if (a <= 295) return 'Turn left';
  return 'A little to your left';
}

export const BOX = 252;
const MID = BOX / 2;
const OUT = 105; // how far from the middle the letters and the place sit
const at = (deg: number, half: number) => ({
  left: MID + OUT * Math.sin((deg * Math.PI) / 180) - half,
  top: MID - OUT * Math.cos((deg * Math.PI) / 180) - half,
});

/**
 * The way to go on Closest help: a big arrow, with the place it leads to at its tip. Small N, E,
 * S and W sit on their real sides. The middle fills in once you face the place.
 */
export function WayArrow(props: {
  turn: number;
  heading: number;
  facing: boolean;
  art?: Art;
  /** Someone's face at the tip, in place of a picture. */
  face?: ReactNode;
}) {
  const t = useTheme();
  const isDark = useDark();
  const { turn, heading, facing } = props;
  return (
    <View style={s.way}>
      {['N', 'E', 'S', 'W'].map((name, i) => {
        const deg = i * 90 - heading;
        // The picture of the place goes over a letter it lands on, so that one steps aside.
        const apart = Math.abs(((((deg - turn) % 360) + 540) % 360) - 180);
        if (apart < 24) return null;
        return (
          <View key={name} style={[s.letter, at(deg, 15)]}>
            <Text
              maxFontSizeMultiplier={1}
              style={{ color: t.text, fontSize: 17, lineHeight: 22, fontWeight: '700' }}
            >
              {name}
            </Text>
          </View>
        );
      })}
      <View style={[s.disc, { backgroundColor: facing ? t.accent : t.soft }]}>
        <Arrow turn={turn} size={142} color={facing ? t.accentText : t.accent} />
      </View>
      <View
        style={[
          s.place,
          at(turn, 27),
          { backgroundColor: isDark ? t.sheet : '#FFFFFF' },
          isDark && { shadowOpacity: 0 },
        ]}
      >
        {props.face ?? <ColorIcon name={props.art ?? 'where'} size={44} bare />}
      </View>
    </View>
  );
}

/** Before the phone has found you: just the sign for "arrow", not a way to go. */
function StillArrow() {
  return <Arrow turn={45} size={34} color={useTheme().accent} />;
}

/** The arrow itself, turning with the phone. */
function LiveArrow({ bearing }: { bearing: number }) {
  const t = useTheme();
  const { heading, missing } = useHeading();
  if (missing || heading === null) return <StillArrow />;
  return <Arrow turn={(bearing - heading + 360) % 360} size={34} color={t.accent} />;
}

/** Opens the arrow page. Once the phone has found you, the arrow on it already points the way. */
export function ArrowRow(props: { me: LonLat | null; to?: Nearby }) {
  const t = useTheme();
  // The compass only runs while this page is on show.
  const [showing, setShowing] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setShowing(true);
      return () => setShowing(false);
    }, []),
  );
  const { me, to } = props;
  return (
    <Row
      title="Follow the arrow to help"
      sub={
        to ? `${to.name || 'Hospital'}, ${formatMiles(to.miles)}` : 'Points to the closest hospital'
      }
      label={`Follow the arrow to ${to?.name || 'the closest hospital'}. No map or signal needed`}
      lead={
        <View style={[s.dial, { backgroundColor: t.soft }]}>
          {me && to && showing ? (
            <LiveArrow bearing={bearingTo(me, [to.lon, to.lat])} />
          ) : (
            <StillArrow />
          )}
        </View>
      }
      onPress={() => router.push('/closest')}
    />
  );
}

const s = StyleSheet.create({
  way: {
    width: BOX,
    height: BOX,
    marginBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    position: 'absolute',
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disc: {
    width: 176,
    height: 176,
    borderRadius: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  place: {
    position: 'absolute',
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0B3B2C',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  dial: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
