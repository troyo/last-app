import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import type { useGuideVoice } from '../lib/guide-voice';
import { useTheme } from '../lib/theme';
import { Text } from './ui';

/**
 * Everything you press in a picture guide, in one floating bar: back, hear it again and Next, with
 * the hands-free line on top. That line says what to say, so nobody has to remember it in an
 * emergency.
 */
export function GuideDock({
  talk,
  voice,
  at,
  last,
  small,
  onBack,
  onNext,
}: {
  talk: ReturnType<typeof useGuideVoice>;
  /** Off when they turned the voice off: then there is nothing to hear again. */
  voice: boolean;
  /** The step they're on, from 0. */
  at: number;
  last: boolean;
  small: boolean;
  onBack: () => void;
  onNext: () => void;
}) {
  const t = useTheme();
  const size = small ? 60 : 68;
  const round = { width: size, height: size, backgroundColor: t.soft };
  return (
    <View style={[s.dock, { backgroundColor: t.sheet, borderColor: t.cardEdge }]}>
      {talk.offered && <HandsFree talk={talk} last={last} />}
      <View style={s.row}>
        <Pressable
          onPress={onBack}
          disabled={at === 0}
          accessibilityRole="button"
          accessibilityLabel="Step before"
          style={({ pressed }) => [s.round, round, pressed && { opacity: 0.6 }]}
        >
          <Ionicons
            name="arrow-back"
            size={27}
            color={t.accent}
            style={at === 0 && { opacity: 0.3 }}
          />
        </Pressable>
        {voice && (
          <Pressable
            onPress={talk.again}
            accessibilityRole="button"
            accessibilityLabel="Say it again"
            style={({ pressed }) => [s.round, round, pressed && { opacity: 0.6 }]}
          >
            <Ionicons name="refresh" size={28} color={t.accent} />
          </Pressable>
        )}
        <Pressable
          onPress={onNext}
          accessibilityRole="button"
          style={({ pressed }) => [
            s.next,
            { height: size, backgroundColor: t.accent },
            pressed && { opacity: 0.85 },
          ]}
        >
          <Text style={{ color: t.accentText, fontSize: 24, fontWeight: '800' }}>
            {last ? 'Done' : 'Next'}
          </Text>
          <Ionicons name={last ? 'checkmark' : 'arrow-forward'} size={26} color={t.accentText} />
        </Pressable>
      </View>
    </View>
  );
}

function HandsFree({ talk, last }: { talk: ReturnType<typeof useGuideVoice>; last: boolean }) {
  const t = useTheme();
  const { hands, heard, stuck, problem, toggleHands } = talk;
  const hearing = hands && talk.hearing && !stuck;
  // Seeing the words it made out tells them it hears them, and what it got wrong.
  const line = hands
    ? stuck
      ? `Tap ${last ? 'Done' : 'Next'} for now`
      : !hearing
        ? 'One moment…'
        : heard
          ? `I heard “${heard.length > 14 ? `…${heard.slice(-13)}` : heard}”`
          : last
            ? 'Say “done” or “repeat”'
            : 'Say “next” or “repeat”'
    : problem === 'permission'
      ? 'Allow the microphone'
      : problem === 'phone'
        ? 'Turn on Dictation in Settings'
        : 'Go hands-free';
  const press =
    !hands && problem === 'permission' ? () => Linking.openSettings().catch(() => {}) : toggleHands;
  return (
    <Pressable
      onPress={press}
      accessibilityRole="switch"
      accessibilityState={{ checked: hands }}
      accessibilityLabel={
        stuck ? `I can’t listen right now. ${line}` : hands ? `Hands-free. ${line}` : line
      }
      style={({ pressed }) => [s.voice, pressed && { opacity: 0.6 }]}
    >
      <View style={[s.mic, { backgroundColor: hearing ? t.accent : t.soft }]}>
        <Ionicons
          name={stuck || problem ? 'mic-off' : 'mic'}
          size={19}
          color={hearing ? t.accentText : t.accent}
        />
      </View>
      <Text
        style={{ flex: 1, color: t.text, fontSize: 17, fontWeight: '700' }}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
      >
        {line}
      </Text>
      {(hands || problem !== 'phone') && (
        <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800' }}>
          {hands ? 'Turn off' : problem ? 'Settings' : 'Turn on'}
        </Text>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  dock: {
    marginHorizontal: 12,
    marginTop: 10,
    marginBottom: 8,
    padding: 8,
    gap: 6,
    borderRadius: 38,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#06281C',
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  row: { flexDirection: 'row', gap: 8 },
  round: { borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  next: {
    flex: 1,
    borderRadius: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  voice: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 10,
    paddingRight: 14,
  },
  mic: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
