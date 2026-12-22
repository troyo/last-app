import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import type { useGuideVoice } from '../lib/guide-voice';
import { useTheme } from '../lib/theme';
import { Text } from './ui';

// The voice in a picture guide: two matching buttons above Next, to hear the step again and to go
// hands-free. The line under them says what to say, so nobody has to remember it in an emergency.
export function VoiceBar({
  talk,
  voice,
  last,
}: {
  talk: ReturnType<typeof useGuideVoice>;
  /** Off when they turned the voice off: then there is nothing to hear again. */
  voice: boolean;
  last: boolean;
}) {
  const t = useTheme();
  const { hands, heard, stuck, problem, toggleHands } = talk;
  const hearing = talk.hearing && !stuck;
  const title = hands
    ? stuck
      ? 'Can’t listen'
      : hearing
        ? 'Listening'
        : 'One moment…'
    : problem === 'permission'
      ? 'Mic is off'
      : 'Hands-free';
  // Seeing the words it made out tells them it hears them, and what it got wrong.
  const hint = hands
    ? stuck
      ? `Tap ${last ? 'Done' : 'Next'} for now. I’ll keep trying.`
      : hearing && heard
        ? `I heard “${heard.length > 24 ? `…${heard.slice(-24)}` : heard}”`
        : last
          ? 'Say “done” or “repeat”'
          : 'Say “next”, “back” or “repeat”'
    : problem === 'permission'
      ? 'Tap it to allow Microphone and Speech Recognition'
      : problem === 'phone'
        ? 'Turn on Dictation in Settings, under Keyboard'
        : 'Hands busy? Turn it on and say “next”';
  const press =
    !hands && problem === 'permission' ? () => Linking.openSettings().catch(() => {}) : toggleHands;
  if (!voice && !talk.offered) return null;
  const on = hands && !stuck;
  const color = on ? t.accentText : t.accent;
  return (
    <View style={s.bar}>
      <View style={s.row}>
        {voice && (
          <Pressable
            onPress={talk.again}
            accessibilityRole="button"
            style={({ pressed }) => [
              s.half,
              { backgroundColor: t.card, borderColor: t.cardEdge },
              pressed && { opacity: 0.8 },
            ]}
          >
            <Ionicons name="refresh" size={21} color={t.accent} />
            <Label color={t.accent}>Say it again</Label>
          </Pressable>
        )}
        {talk.offered && (
          <Pressable
            onPress={press}
            accessibilityRole="switch"
            accessibilityState={{ checked: hands }}
            accessibilityLabel={`Hands-free. ${hands ? `${title}. ` : ''}${hint}`}
            style={({ pressed }) => [
              s.half,
              {
                backgroundColor: on ? t.accent : t.card,
                borderColor: hands ? t.accent : t.cardEdge,
              },
              pressed && { opacity: 0.8 },
            ]}
          >
            <Ionicons
              name={stuck || problem ? 'mic-off' : hands ? 'mic' : 'mic-outline'}
              size={21}
              color={color}
            />
            <Label color={color}>{title}</Label>
          </Pressable>
        )}
      </View>
      {talk.offered && <Text style={[s.hint, { color: t.text }]}>{hint}</Text>}
    </View>
  );
}

function Label({ color, children }: { color: string; children: string }) {
  return (
    <Text
      style={{ color, fontSize: 17, fontWeight: '800', flexShrink: 1 }}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.8}
    >
      {children}
    </Text>
  );
}

const s = StyleSheet.create({
  bar: { marginHorizontal: 18, marginTop: 8, gap: 6 },
  row: { flexDirection: 'row', gap: 10 },
  half: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
    borderRadius: 24,
    borderWidth: 1,
  },
  hint: { fontSize: 16, lineHeight: 21, fontWeight: '600', textAlign: 'center' },
});
