import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { closestFirst, labelArea, milesToArea } from '../../lib/area-names';
import { Area } from '../../lib/offline-maps';
import { formatMiles } from '../../lib/places-db';
import { useTheme } from '../../lib/theme';
import { AppIcon, IconTile, Text } from '../ui';

type LonLat = [number, number];

/** Where a map is from you, in a few words: "You're here" or "12 mi away". */
export function howFar(a: Area, me: LonLat | null): string | null {
  if (!me) return null;
  const d = milesToArea(a.bounds, me);
  return d < 0.5 ? 'You’re here' : `${formatMiles(d)} away`;
}

/** "Home · Town · 15 mi around" */
export function areaLine(a: Area): string {
  const l = labelArea(a.bounds, a.name);
  return [l.tag, l.size, `${l.miles} mi around`].filter(Boolean).join(' · ');
}

// A sheet listing every downloaded map, closest first, to jump between them.
export function MapSwitcher(props: {
  open: boolean;
  onClose: () => void;
  areas: Area[];
  current?: string;
  me: LonLat | null;
  onPick: (a: Area) => void;
}) {
  const t = useTheme();
  const bottom = useSafeAreaInsets().bottom;
  const list = closestFirst(props.areas, props.me);
  return (
    <Modal visible={props.open} transparent animationType="slide" onRequestClose={props.onClose}>
      <Pressable style={s.scrim} onPress={props.onClose} accessibilityLabel="Close" />
      <View style={[s.sheet, { backgroundColor: t.sheet, paddingBottom: bottom + 12 }]}>
        <View style={[s.grabber, { backgroundColor: t.border }]} />
        <Text
          style={{
            color: t.text,
            fontSize: 22,
            fontWeight: '800',
            paddingBottom: 4,
          }}
        >
          Your maps
        </Text>
        <ScrollView bounces={false} style={{ maxHeight: 460 }}>
          {list.map((a) => {
            const on = a.id === props.current;
            const far = howFar(a, props.me);
            return (
              <Pressable
                key={a.id}
                onPress={() => props.onPick(a)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={({ pressed }) => [
                  s.row,
                  on && { backgroundColor: t.soft },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <IconTile name="map" hue="green" size={40} />
                <View style={{ flex: 1 }}>
                  <Text
                    style={{ color: t.text, fontSize: 17, fontWeight: '800' }}
                    numberOfLines={1}
                  >
                    {labelArea(a.bounds, a.name).title}
                  </Text>
                  <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={1}>
                    {far ? `${far} · ` : ''}
                    {areaLine(a)}
                  </Text>
                </View>
                {on ? <AppIcon name="check-circle" size={26} color={t.good} /> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 18,
    paddingTop: 8,
    gap: 8,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 16,
  },
});
