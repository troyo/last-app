// The arrow that points to help. The places ship inside the app and the arrow is the phone's own
// compass, so it needs no map, no signal and no internet.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useHeading } from '../lib/compass';
import { formatMiles, Nearby } from '../lib/places-db';
import { useTheme } from '../lib/theme';
import { AppIcon, Card, Text } from './ui';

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
  return <Arrow turn={45} size={78} color={useTheme().accent} />;
}

/** The arrow itself, turning with the phone. */
function LiveArrow({ bearing }: { bearing: number }) {
  const t = useTheme();
  const { heading, missing } = useHeading();
  if (missing || heading === null) return <StillArrow />;
  return <Arrow turn={(bearing - heading + 360) % 360} size={78} color={t.accent} />;
}

/** Opens the arrow page. Once the phone has found you, the arrow on it already points the way. */
export function ArrowCard(props: { me: LonLat | null; to?: Nearby }) {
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
  const name = to?.name || 'the closest hospital';
  return (
    <Card
      onPress={() => router.push('/closest')}
      label={`Follow the arrow to ${name}. No map or signal needed`}
      style={s.card}
    >
      <View style={[s.dial, { backgroundColor: t.soft }]}>
        {me && to && showing ? (
          <LiveArrow bearing={bearingTo(me, [to.lon, to.lat])} />
        ) : (
          <StillArrow />
        )}
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: t.text, fontSize: 19, fontWeight: '800', lineHeight: 24 }}>
          Follow the arrow to help
        </Text>
        <Text style={{ color: t.text, fontSize: 16, lineHeight: 21 }} numberOfLines={3}>
          {to
            ? `${to.name || 'Hospital'}, ${formatMiles(to.miles)}`
            : 'Points to the closest hospital, with no map or signal'}
        </Text>
      </View>
      <AppIcon name="chevron-right" size={26} color={t.text} />
    </Card>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  dial: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
