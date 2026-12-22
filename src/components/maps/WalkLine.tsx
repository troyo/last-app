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
  // A quiet row, not a second big button: Open map is the thing to do here.
  return (
    <Pressable
      onPress={() => addWalking(area)}
      accessibilityRole="button"
      accessibilityLabel="Add walking directions to this map"
      style={({ pressed }) => [s.row, { minHeight: 48 }, pressed && { opacity: 0.6 }]}
    >
      <AppIcon name="walk" size={26} color={t.accent} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>
          {walk.state === 'failed' ? 'Walking directions didn’t save' : 'Walking directions'}
        </Text>
        <Text style={{ color: t.text, fontSize: 15 }}>Needs internet to add</Text>
      </View>
      <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>
        {walk.state === 'failed' ? 'Try again' : 'Add'}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
