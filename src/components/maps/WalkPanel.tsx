// The bottom of the map while a walking route is showing: how far, how long, and each
// turn in plain words. Everything here works with no internet.
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTheme } from '../../lib/theme';
import { formatWalk, Step, WalkRoute, walkTime } from '../../lib/walk-graph';
import { AppIcon, Text } from '../ui';

const TURN_ICON: Record<Step['turn'], string> = {
  start: 'walk',
  straight: 'arrow-up',
  left: 'arrow-left-top',
  right: 'arrow-right-top',
  'sharp-left': 'arrow-u-left-top',
  'sharp-right': 'arrow-u-right-top',
  arrive: 'flag-checkered',
};

export function WalkPanel(props: {
  route: WalkRoute;
  to: string; // the place's name
  fromWords: string; // "from you"
  onClose: () => void;
  /** On its own page beside the map (an open folding phone): the list takes all the room. */
  page?: boolean;
}) {
  const t = useTheme();
  const { route } = props;
  const steps: Step[] = [
    ...route.steps,
    { text: `Arrive at ${props.to}`, meters: 0, turn: 'arrive' },
  ];
  return (
    <>
      <View style={s.head}>
        <View style={[s.pin, { backgroundColor: t.accent }]}>
          <AppIcon name="walk" size={24} color={t.accentText} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 19, fontWeight: '800' }} numberOfLines={1}>
            {formatWalk(route.meters)} · {walkTime(route.meters)}
          </Text>
          <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={1}>
            Walk to {props.to}, {props.fromWords}
          </Text>
        </View>
        <Pressable
          onPress={props.onClose}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Close the route"
          style={[s.close, { backgroundColor: t.soft }]}
        >
          <AppIcon name="close" size={20} color={t.text} />
        </Pressable>
      </View>
      <ScrollView
        style={props.page ? { flex: 1 } : { maxHeight: 230 }}
        contentContainerStyle={{ gap: 2 }}
        showsVerticalScrollIndicator
      >
        {steps.map((st, i) => (
          <View
            key={i}
            style={[
              s.step,
              i < steps.length - 1 && { borderBottomColor: t.soft, borderBottomWidth: 1 },
            ]}
          >
            <AppIcon name={TURN_ICON[st.turn]} size={24} color={t.accent} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: t.text, fontSize: 16, fontWeight: '600' }}>{st.text}</Text>
              {st.pass && (
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <AppIcon name="eye" size={16} color={t.accent} />
                  <Text style={{ color: t.text, fontSize: 15, flex: 1 }}>{st.pass}</Text>
                </View>
              )}
            </View>
            {st.meters > 0 && (
              <Text style={{ color: t.text, fontSize: 15 }}>{formatWalk(st.meters)}</Text>
            )}
          </View>
        ))}
      </ScrollView>
      <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>
        A best guess from saved map data. Roads and paths can be blocked or unsafe, so trust what
        you see.
        {route.offStart > 150 || route.offEnd > 150
          ? ' Part of the way isn’t on a mapped path.'
          : ''}
      </Text>
    </>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pin: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
});
