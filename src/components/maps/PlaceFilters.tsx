import { Modal, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hideAllKinds, showAllKinds, toggleKind, useShownKinds } from '../../lib/map-prefs';
import { Kind, KINDS } from '../../lib/places-db';
import { useTheme } from '../../lib/theme';
import { AppIcon, Text } from '../ui';

/** A place kind's own colored circle and picture: the same color as its pins on the map. */
export function KindBadge(props: { kind: Kind; size?: number; faded?: boolean }) {
  const size = props.size ?? 36;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: props.kind.color,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: props.faded ? 0.35 : 1,
      }}
    >
      <AppIcon name={props.kind.icon} size={size * 0.58} color="#FFFFFF" />
    </View>
  );
}

/**
 * One switch per kind of place, with a plain-words line under each, plus
 * "Show all" and "Hide all". Used on the Maps page and in the map's Filters sheet,
 * and both share the same saved choice.
 */
export function PlaceFilterList() {
  const t = useTheme();
  const shown = useShownKinds();
  const allOn = shown.length === KINDS.length;
  return (
    <View>
      <View style={s.head}>
        <Text style={{ color: t.text, fontSize: 15, flex: 1 }}>
          {shown.length === 0
            ? 'Nothing is shown right now.'
            : `Showing ${shown.length} of ${KINDS.length}`}
        </Text>
        <Pressable
          onPress={allOn ? hideAllKinds : showAllKinds}
          hitSlop={8}
          accessibilityRole="button"
          style={({ pressed }) => [s.all, { backgroundColor: t.soft }, pressed && { opacity: 0.7 }]}
        >
          <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>
            {allOn ? 'Hide all' : 'Show all'}
          </Text>
        </Pressable>
      </View>
      {KINDS.map((k, i) => {
        const on = shown.includes(k.id);
        return (
          <Pressable
            key={k.id}
            onPress={() => toggleKind(k.id)}
            accessibilityRole="switch"
            accessibilityState={{ checked: on }}
            accessibilityLabel={k.label}
            style={[
              s.row,
              i > 0 && { borderTopColor: t.border, borderTopWidth: StyleSheet.hairlineWidth },
            ]}
          >
            <KindBadge kind={k} faded={!on} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>{k.label}</Text>
              <Text style={{ color: t.muted, fontSize: 15 }} numberOfLines={1}>
                {k.hint}
              </Text>
            </View>
            <Switch
              value={on}
              onValueChange={() => toggleKind(k.id)}
              trackColor={{ true: t.accent, false: undefined }}
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
          </Pressable>
        );
      })}
    </View>
  );
}

/** The filters as a sheet that slides up over a map. */
export function PlaceFilterSheet(props: { open: boolean; onClose: () => void }) {
  const t = useTheme();
  const bottom = useSafeAreaInsets().bottom;
  return (
    <Modal visible={props.open} transparent animationType="slide" onRequestClose={props.onClose}>
      <Pressable style={s.scrim} onPress={props.onClose} accessibilityLabel="Close filters" />
      <View style={[s.sheet, { backgroundColor: t.sheet, paddingBottom: bottom + 12 }]}>
        <View style={[s.grabber, { backgroundColor: t.border }]} />
        <View style={s.sheetHead}>
          <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', flex: 1 }}>
            Show on the map
          </Text>
          <Pressable
            onPress={props.onClose}
            accessibilityRole="button"
            hitSlop={8}
            style={({ pressed }) => [
              s.done,
              { backgroundColor: t.accent },
              pressed && { opacity: 0.8 },
            ]}
          >
            <Text style={{ color: t.accentText, fontSize: 16, fontWeight: '800' }}>Done</Text>
          </Pressable>
        </View>
        <ScrollView style={{ maxHeight: 520 }}>
          <PlaceFilterList />
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 6 },
  all: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 18,
    paddingTop: 8,
    gap: 8,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: 4 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 4 },
  done: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 18 },
});
