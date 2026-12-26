// Two people hundreds of miles apart, on the outline of the country. It ships inside the app
// (src/data/state-shapes.ts), so it looks the same with no signal.
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { STATE_SHAPES } from '../../data/state-shapes';
import { firstName, lonLat, Person, Spot } from '../../lib/circle';
import { fitView, placeOn } from '../../lib/circle-map';
import { useBook } from '../Book';
import { Text } from '../ui';
import { Face, MapFade } from './parts';

/** The outlines cover the lower 48. Anywhere else gets the ordinary map. */
export const onOutline = (p: Spot) => p.lat > 24 && p.lat < 49.5 && p.lon > -125 && p.lon < -66.5;

export function FarMap(props: {
  you: Spot;
  person: Person;
  at: Spot;
  width: number;
  height: number;
  top: number;
}) {
  const { you, at, width, height } = props;
  const insets = useSafeAreaInsets();
  const right = useBook() ? 0 : insets.right;
  const view = fitView(
    [lonLat(you), lonLat(at)],
    { width, height, top: props.top + 40, side: 90, bottom: 80, right },
    5.6,
  );
  const paths: string[] = [];
  for (const shapes of Object.values(STATE_SHAPES))
    for (const line of shapes) {
      const pts: string[] = [];
      let seen = false;
      for (let i = 0; i < line.length; i += 2) {
        const { x, y } = placeOn([line[i + 1], line[i]], view, width, height);
        seen ||= x > -80 && x < width + 80 && y > -80 && y < height + 80;
        pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
      }
      if (seen) paths.push(`M${pts.join('L')}Z`);
    }
  const pin = (spot: Spot, face: React.ReactNode, town?: string) => {
    const { x, y } = placeOn(lonLat(spot), view, width, height);
    const left = x > width / 2;
    return (
      <View
        pointerEvents="none"
        style={[
          s.pin,
          { top: y - 28 },
          left ? { right: width - x - 28, flexDirection: 'row-reverse' } : { left: x - 28 },
        ]}
      >
        {face}
        {!!town && (
          <View style={s.town}>
            <Text
              maxFontSizeMultiplier={1}
              style={{ color: '#0B1A15', fontSize: 16, fontWeight: '800' }}
            >
              {town}
            </Text>
          </View>
        )}
      </View>
    );
  };
  return (
    <View
      style={{ width, height, backgroundColor: '#0D2546', overflow: 'hidden' }}
      accessibilityLabel={`You and ${firstName(props.person.name)} on a map of the country`}
    >
      <Svg width={width} height={height}>
        <Path d={paths.join('')} fill="#24405F" stroke="#4A6A8C" strokeWidth={1.2} />
      </Svg>
      <MapFade />
      {pin(at, <Face person={props.person} size={56} style={s.ring} />, at.town)}
      {pin(you, <Face letters="You" size={56} style={s.ring} />, you.town)}
    </View>
  );
}

const s = StyleSheet.create({
  pin: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 8 },
  ring: { borderWidth: 3, borderColor: '#FFFFFF' },
  town: { backgroundColor: '#FFFFFF', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 5 },
});
