// The arrow that points to help. The places ship inside the app and the arrow is the phone's own
// compass, so it needs no map, no signal and no internet.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useHeading } from '../lib/compass';
import { formatMiles, Nearby } from '../lib/places-db';
import { useTheme } from '../lib/theme';
import { Row } from './blocks';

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
          d="M50 14 78 50H61V84a5 5 0 0 1-5 5H44a5 5 0 0 1-5-5V50H22Z"
          fill={color}
          stroke={color}
          strokeWidth={5}
          strokeLinejoin="round"
        />
      </Svg>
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
  dial: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
