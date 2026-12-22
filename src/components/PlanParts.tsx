import { Ionicons } from '@expo/vector-icons';
import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Checklist, isGoal } from '../lib/checklists';
import { useNight, useTheme } from '../lib/theme';
import { Text } from './ui';

/** The picture on My plan. Calm and serious, no cartoon people: this is a survival app. */
export function PlanPicture({ style }: { style?: StyleProp<ViewStyle> }) {
  const night = useNight();
  return (
    <View style={[{ aspectRatio: 17 / 10, overflow: 'hidden' }, style]}>
      <Image
        source={require('../../assets/illustrations/ready-home.webp')}
        accessibilityIgnoresInvertColors
        style={{ width: '100%', height: '100%', opacity: night ? 0.5 : 1 }}
        resizeMode="cover"
      />
    </View>
  );
}

/** The way from 3 days to a year: a tick on what's done, a ring on where you are now. */
export function Trail(props: { lists: Checklist[]; step: Checklist; finished: boolean }) {
  const t = useTheme();
  const here = props.finished
    ? props.lists.length
    : props.lists.findIndex((l) => l.id === props.step.id);
  return (
    <View
      accessible
      accessibilityLabel={
        props.finished
          ? 'Every step is done'
          : `Step ${here + 1} of ${props.lists.length}: ${props.step.title}`
      }
      style={s.trail}
    >
      {props.lists.map((l, i) => {
        const done = i < here;
        const now = i === here;
        return (
          <View key={l.id} style={s.stop}>
            {i < props.lists.length - 1 && (
              <View style={[s.line, { backgroundColor: i < here ? t.accent : t.border }]} />
            )}
            <View
              style={[
                s.dot,
                { borderColor: done || now ? t.accent : t.border, backgroundColor: t.sheet },
                done && { backgroundColor: t.accent },
              ]}
            >
              {done && <Ionicons name="checkmark" size={19} color={t.accentText} />}
              {/* The goal they picked in Settings. */}
              {!done && !now && isGoal(l.id) && <Ionicons name="flag" size={15} color={t.accent} />}
              {now && <View style={[s.now, { backgroundColor: t.accent }]} />}
            </View>
            <Text
              numberOfLines={2}
              style={{
                color: t.text,
                fontSize: 15,
                lineHeight: 19,
                fontWeight: now ? '800' : '600',
                textAlign: 'center',
              }}
            >
              {l.title}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  trail: { flexDirection: 'row' },
  stop: { flex: 1, alignItems: 'center', gap: 6 },
  // Runs from the middle of this stop to the middle of the next, behind both.
  line: { position: 'absolute', top: 14, left: '50%', width: '100%', height: 4, borderRadius: 2 },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  now: { width: 14, height: 14, borderRadius: 7 },
});
