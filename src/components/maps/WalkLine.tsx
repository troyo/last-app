// One line on a saved map's card: are its walking directions saved? If not, a button to
// get them now, because they can't be fetched once the internet is gone.
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { Area } from '../../lib/offline-maps';
import { useTheme } from '../../lib/theme';
import { getWalkRoutes, useWalkState } from '../../lib/walk-routes';
import { AppIcon, Text } from '../ui';

/** Fetch a map's walking directions, and say so plainly if there's no internet. */
export async function addWalking(area: Pick<Area, 'id' | 'bounds'>) {
  const ok = await getWalkRoutes(area.id, area.bounds);
  if (!ok)
    Alert.alert(
      'Couldn’t get walking directions',
      'They need internet to download, just this once. Connect to Wi-Fi or cell data and try again.',
    );
}

export function WalkLine({ area }: { area: Area }) {
  const t = useTheme();
  const walk = useWalkState(area.id);
  if (walk.state === 'ready')
    return (
      <View style={s.row}>
        <AppIcon name="walk" size={20} color={t.good} />
        <Text style={{ color: t.good, fontSize: 15, fontWeight: '700', flex: 1 }}>
          Walking directions saved
        </Text>
      </View>
    );
  if (walk.state === 'building')
    return (
      <View style={s.row}>
        <AppIcon name="walk" size={20} color={t.accent} />
        <Text style={{ color: t.text, fontSize: 15, fontWeight: '700', flex: 1 }}>
          Saving walking directions… {walk.percent}%
        </Text>
      </View>
    );
  return (
    <View style={[s.row, s.box, { backgroundColor: t.soft }]}>
      <AppIcon name="walk" size={22} color={t.warn} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 15, fontWeight: '800' }}>
          {walk.state === 'failed' ? 'Walking directions didn’t save' : 'No walking directions yet'}
        </Text>
        <Text style={{ color: t.text, fontSize: 15 }}>Needs internet once</Text>
      </View>
      <Pressable
        onPress={() => addWalking(area)}
        accessibilityRole="button"
        accessibilityLabel="Add walking directions to this map"
        style={({ pressed }) => [s.btn, { backgroundColor: t.accent }, pressed && { opacity: 0.8 }]}
      >
        <Text style={{ color: t.accentText, fontSize: 15, fontWeight: '800' }}>Add</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  box: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, gap: 10 },
  btn: { paddingHorizontal: 18, paddingVertical: 9, borderRadius: 12 },
});
