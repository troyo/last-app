import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, StyleSheet, Switch, View } from 'react-native';
import type { useGuideVoice } from '../lib/guide-voice';
import { useTheme } from '../lib/theme';
import { Text } from './ui';

// The hands-free switch in a picture guide. Always in view above the Next button, and it says
// what to say: nobody should have to remember the words in an emergency.
export function HandsFree({
  talk,
  last,
}: {
  talk: ReturnType<typeof useGuideVoice>;
  last: boolean;
}) {
  const t = useTheme();
  const { hands, heard, stuck, problem, toggleHands } = talk;
  const hearing = talk.hearing && !stuck;
  const title = hands
    ? stuck
      ? 'I can’t listen right now'
      : hearing
        ? 'I’m listening'
        : 'One moment…'
    : problem === 'permission'
      ? 'The microphone is off'
      : problem === 'phone'
        ? 'Your phone can’t listen yet'
        : 'Go hands-free';
  // Seeing the words it made out tells them it hears them, and what it got wrong.
  const sub = hands
    ? stuck
      ? `Tap ${last ? 'Done' : 'Next'} for now. I’ll keep trying.`
      : hearing && heard
        ? `I heard “${heard.length > 24 ? `…${heard.slice(-24)}` : heard}”`
        : last
          ? 'Say “done” or “repeat”'
          : 'Say “next”, “back” or “repeat”'
    : problem === 'permission'
      ? 'Tap here, then allow Microphone and Speech Recognition'
      : problem === 'phone'
        ? 'In your phone’s Settings, turn on Dictation under Keyboard'
        : 'Say “next” to go on';
  const press =
    !hands && problem === 'permission' ? () => Linking.openSettings().catch(() => {}) : toggleHands;
  return (
    <Pressable
      onPress={press}
      accessibilityRole="switch"
      accessibilityState={{ checked: hands }}
      accessibilityLabel={`${title}. ${sub}`}
      style={({ pressed }) => [
        s.row,
        { backgroundColor: t.soft, borderColor: hearing ? t.accent : 'transparent' },
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={[s.mic, { backgroundColor: hearing ? t.accent : t.card }]}>
        <Ionicons name="mic" size={24} color={hearing ? t.accentText : t.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', lineHeight: 23 }}>
          {title}
        </Text>
        <Text style={{ color: t.text, fontSize: 16, lineHeight: 21 }}>{sub}</Text>
      </View>
      {(hands || !problem) && (
        <Switch
          value={hands}
          onValueChange={toggleHands}
          trackColor={{ true: t.accent }}
          importantForAccessibility="no"
          accessibilityElementsHidden
        />
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 18,
    marginTop: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 22,
    borderWidth: 2,
  },
  mic: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
