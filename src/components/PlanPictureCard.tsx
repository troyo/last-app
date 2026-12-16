// The picture that goes with a group text: a map with a pin on the meeting place, its name,
// and where to open the plan. It is sent as an image, so it has its own fixed colors and
// looks the same on every phone, light or dark.
import { Image, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from './ui';

export const PLAN_PICTURE = { width: 360, map: 280 };

export function PlanPictureCard(p: {
  /** The map as a data: picture, or empty when no map could be drawn (no signal, no saved map). */
  map: string;
  place: string;
  group: string;
  onMap?: () => void;
}) {
  return (
    <View style={s.card}>
      <View style={s.map}>
        {p.map ? (
          <Image
            source={{ uri: p.map }}
            onLoad={p.onMap}
            onError={p.onMap}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, s.noMap]} />
        )}
        {/* The pin's point sits on the exact middle of the map, which is the meeting place. */}
        <View style={s.pin}>
          <AppIcon name="map-marker" size={64} color="#D32F2F" />
        </View>
        {!!p.map && <Text style={s.credit}>© OpenStreetMap</Text>}
      </View>
      <View style={s.words}>
        <Text style={s.lead}>{p.group ? `Where ${p.group} meets` : 'Where we meet'}</Text>
        <Text style={s.place} numberOfLines={2}>
          {p.place}
        </Text>
        <Text style={s.foot}>If phones go down, go here. Open the plan in Last App.</Text>
        <Text style={s.site}>TryLastApp.com</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { width: PLAN_PICTURE.width, backgroundColor: '#FFFFFF' },
  map: { width: PLAN_PICTURE.width, height: PLAN_PICTURE.map, backgroundColor: '#DCEBE4' },
  noMap: { backgroundColor: '#DCEBE4' },
  pin: {
    position: 'absolute',
    left: PLAN_PICTURE.width / 2 - 32,
    top: PLAN_PICTURE.map / 2 - 60,
  },
  credit: {
    position: 'absolute',
    right: 6,
    bottom: 4,
    fontSize: 10,
    color: '#1B2B25',
    backgroundColor: 'rgba(255,255,255,0.75)',
    paddingHorizontal: 4,
  },
  words: { padding: 18, gap: 4 },
  lead: { fontSize: 16, fontWeight: '700', color: '#0B6B4F' },
  place: { fontSize: 26, lineHeight: 31, fontWeight: '800', color: '#10201A' },
  foot: { fontSize: 16, lineHeight: 22, color: '#10201A', marginTop: 4 },
  site: { fontSize: 13, fontWeight: '600', color: '#10201A', textAlign: 'center', marginTop: 10 },
});
