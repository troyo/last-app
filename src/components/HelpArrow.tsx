// The arrow that points to help. The places ship inside the app and the arrow is the phone's own
// compass, so it needs no map, no signal and no internet.
import { router, useFocusEffect } from 'expo-router';
import { memo, useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useHeading } from '../lib/compass';
import { formatMiles, Nearby } from '../lib/places-db';
import { useDark, useTheme } from '../lib/theme';
import { Row } from './blocks';
import { Text } from './ui';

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

// Two halves, one lighter, so the arrow looks folded and its tip is easy to spot.
const RIGHT = 'M50 6Q53.4 6 55 10L84.4 80.5Q87.4 88.8 79 86L53 75.6Q51.4 75 50 75Z';
const LEFT = 'M50 6Q46.6 6 45 10L15.6 80.5Q12.6 88.8 21 86L47 75.6Q48.6 75 50 75Z';

export function Arrow({ turn, size, color }: { turn: number; size: number; color: string }) {
  return (
    <View style={{ width: size, height: size, transform: [{ rotate: `${turn}deg` }] }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path d={LEFT} fill={color} fillOpacity={0.72} />
        <Path d={RIGHT} fill={color} />
      </Svg>
    </View>
  );
}

const DIAL = 248;
const HUB = 156;
const MID = DIAL / 2;

/** Little lines around the rim, `every` so many degrees, leaving out the ones in `skip`. */
function ticks(every: number, length: number, skip: number) {
  let d = '';
  for (let a = 0; a < 360; a += every) {
    if (a % skip === 0) continue;
    const x = Math.sin((a * Math.PI) / 180);
    const y = -Math.cos((a * Math.PI) / 180);
    const from = MID - 8;
    const to = from - length;
    d += `M${(MID + x * from).toFixed(1)} ${(MID + y * from).toFixed(1)}L${(MID + x * to).toFixed(1)} ${(MID + y * to).toFixed(1)}`;
  }
  return d;
}
const FINE = ticks(6, 6, 30);
const BOLD = ticks(30, 10, 90);

/** The rim's lines never change, so they are drawn once and only turned. */
const Rim = memo(function Rim({ color }: { color: string }) {
  return (
    <Svg width={DIAL} height={DIAL} style={StyleSheet.absoluteFill}>
      <Path d={FINE} stroke={color} strokeWidth={1.5} strokeOpacity={0.35} strokeLinecap="round" />
      <Path d={BOLD} stroke={color} strokeWidth={2.5} strokeOpacity={0.7} strokeLinecap="round" />
    </Svg>
  );
});

/**
 * The compass on Closest help. The rim turns so N, E, S and W sit on their real sides, and the
 * arrow points to the place. The mark at the top is the way the phone points: when the arrow
 * meets it, the middle fills in.
 */
export function CompassDial(props: { turn: number; heading: number; facing: boolean }) {
  const t = useTheme();
  const isDark = useDark();
  const { heading, facing } = props;
  return (
    <View
      style={[
        s.compass,
        { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF' },
        isDark && { shadowOpacity: 0 },
      ]}
    >
      <View style={[s.rim, { transform: [{ rotate: `${-heading}deg` }] }]}>
        <Rim color={t.text} />
        {['N', 'E', 'S', 'W'].map((name, i) => (
          <View key={name} style={[s.spoke, { transform: [{ rotate: `${i * 90}deg` }] }]}>
            <Text
              maxFontSizeMultiplier={1}
              style={{
                color: name === 'N' ? t.accent : t.text,
                fontSize: name === 'N' ? 25 : 20,
                lineHeight: 30,
                fontWeight: '800',
                // Turned back again, so every letter stays upright.
                transform: [{ rotate: `${heading - i * 90}deg` }],
              }}
            >
              {name}
            </Text>
          </View>
        ))}
      </View>
      <View style={[s.hub, { backgroundColor: facing ? t.accent : t.soft }]}>
        <Arrow turn={props.turn} size={130} color={facing ? t.accentText : t.accent} />
      </View>
      <View style={[s.mark, { backgroundColor: t.accent }]} />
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
  compass: {
    width: DIAL,
    height: DIAL,
    borderRadius: MID,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: '#0B3B2C',
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  rim: { position: 'absolute', left: 0, top: 0, width: DIAL, height: DIAL },
  // As tall as the dial, so turning it about its middle carries its letter around the rim.
  spoke: {
    position: 'absolute',
    left: MID - 20,
    top: 0,
    width: 40,
    height: DIAL,
    alignItems: 'center',
    paddingTop: 14,
  },
  hub: {
    width: HUB,
    height: HUB,
    borderRadius: HUB / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: { position: 'absolute', top: -7, left: MID - 3, width: 6, height: 20, borderRadius: 3 },
  dial: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
