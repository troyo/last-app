import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Steps, Text } from '../components/ui';
import { Answer, ASK_IDEAS } from '../lib/ask';
import { AiStatus, aiStatus, SmartAnswer, smartAsk } from '../lib/ask-ai';
import { trackAsk, trackAskFeedback } from '../lib/analytics';
import { useTheme } from '../lib/theme';
import { useHop } from '../lib/way-back';
import { Book, useBook } from '../components/Book';

// One or two sentences per paragraph, so a passage never reads as a wall of text.
function sentences(text: string): string[] {
  const parts = text.match(/[^.!?]+[.!?]+["”’)]*\s*|[^.!?]+$/g) ?? [text];
  const out: string[] = [];
  for (const part of parts) {
    const last = out[out.length - 1];
    if (last && last.length + part.length < 150) out[out.length - 1] = last + part;
    else out.push(part);
  }
  return out.map((line) => line.trim()).filter(Boolean);
}

// The AI's answer as lines: numbered steps on their own lines, prose in short paragraphs.
function aiLines(text: string): string[] {
  const lines = text
    .replace(/\*\*/g, '')
    .split(/\n+/)
    .map((l) => l.replace(/^[-•*]\s+/, '').trim())
    .filter(Boolean);
  return lines.length > 1 ? lines : sentences(text);
}

type Turn = {
  id: number;
  question: string;
  answers: Answer[] | null;
  /** The phone's AI answer: `null` while it writes, then the text, or gone if it was dropped. */
  ai?: { text: string; done: boolean };
  why?: SmartAnswer['why'];
  rated?: 'up' | 'down';
};

// A chat that works with no internet. You ask in plain words; it replies with
// the matching steps and passages from the guides saved on this phone.
export default function Ask() {
  const t = useTheme();
  const hop = useHop();
  const book = useBook();
  const insets = useSafeAreaInsets();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const nextId = useRef(1);
  const tops = useRef<Record<number, number>>({}); // where each question sits in the chat
  const [ai, setAi] = useState<AiStatus>('none');
  useEffect(() => {
    aiStatus(true).then(setAi);
  }, []);

  // Is the keyboard up? Then the bar sits right on it, with no extra gap.
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const up = Keyboard.addListener('keyboardWillShow', () => setTyping(true));
    const down = Keyboard.addListener('keyboardWillHide', () => setTyping(false));
    const down2 = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => {
      up.remove();
      down.remove();
      down2.remove();
    };
  }, []);

  const send = async (text: string) => {
    const question = text.trim();
    if (question.length < 2) return;
    const id = nextId.current++;
    setDraft('');
    Keyboard.dismiss(); // so the answer has the whole screen
    const earlier = turns[turns.length - 1]?.question; // so "what about kids?" makes sense
    setTurns((all) => [...all, { id, question, answers: null }]);
    setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 50);
    const { answers, why, write } = await smartAsk(question, earlier);
    const update = (change: Partial<Turn>) =>
      setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...change } : turn)));
    update({ answers, why, ai: write ? { text: '', done: false } : undefined });
    trackAsk({ ai: !!write, found: answers.length > 0 });
    // Show the question and the start of its answer, not the bottom of a long one.
    setTimeout(
      () =>
        scroller.current?.scrollTo({ y: Math.max(0, (tops.current[id] ?? 0) - 8), animated: true }),
      80,
    );
    if (!write) return;
    // The plain-words answer appears above the guides as the phone writes it.
    const final = await write((text) => update({ ai: { text, done: false } }));
    update({ ai: final ? { text: final, done: true } : undefined });
  };

  // Home's question box hands its question over: answer it straight away.
  const { q } = useLocalSearchParams<{ q?: string }>();
  const handed = useRef(false);
  useEffect(() => {
    if (handed.current || typeof q !== 'string' || q.trim().length < 2) return;
    handed.current = true;
    send(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const starter = (
    <View style={{ gap: 12 }}>
      <View style={s.hello}>
        <View style={[s.helloIcon, { backgroundColor: t.soft }]}>
          <Ionicons name="chatbubbles" size={30} color={t.accent} />
        </View>
        <Text style={[s.helloTitle, { color: t.text }]}>Ask in your own words</Text>
        <Text style={[s.body, { color: t.text, textAlign: 'center' }]}>
          I’ll find the answer in the guides saved on this phone, so it works with no signal.
        </Text>
      </View>
      {ai === 'on' && (
        <View style={[s.tip, { backgroundColor: t.soft }]}>
          <Ionicons name="sparkles" size={20} color={t.accent} />
          <Text style={[s.tipText, { color: t.text }]}>
            Smart answers are on. Your phone’s own AI reads your guides and sums them up in plain
            words. Nothing leaves your phone.
          </Text>
        </View>
      )}
      {ai === 'turned-off' && (
        <View style={[s.tip, { backgroundColor: t.soft }]}>
          <Ionicons name="sparkles" size={20} color={t.accent} />
          <Text style={[s.tipText, { color: t.text }]}>
            Want smarter answers? Turn on Apple Intelligence in your iPhone’s Settings. It works
            with no internet.
          </Text>
        </View>
      )}
      <Text style={[s.label, { color: t.text }]}>Try one of these</Text>
      {ASK_IDEAS.map((idea) => (
        <Pressable
          key={idea}
          onPress={() => send(idea)}
          style={({ pressed }) => [
            s.idea,
            { backgroundColor: t.card, borderColor: t.cardEdge },
            pressed && { opacity: 0.7 },
          ]}
        >
          <Text style={{ color: t.text, fontSize: 16, fontWeight: '700', flex: 1 }}>{idea}</Text>
          <Ionicons name="arrow-up-circle" size={24} color={t.accent} />
        </Pressable>
      ))}
    </View>
  );
  const talk = (
    <>
      {turns.map((turn) => (
        <View
          key={turn.id}
          style={{ gap: 14 }}
          onLayout={(e) => (tops.current[turn.id] = e.nativeEvent.layout.y)}
        >
          <View style={[s.bubble, s.me, { backgroundColor: t.accent }]}>
            <Text style={[s.body, { color: t.accentText }]}>{turn.question}</Text>
          </View>

          {turn.answers === null ? (
            <View
              style={[
                s.card,
                s.thinking,
                { backgroundColor: t.card, borderColor: t.cardEdge, borderWidth: 1 },
              ]}
            >
              <ActivityIndicator color={t.accent} />
              <Text style={[s.body, { color: t.text }]}>Looking through your guides…</Text>
            </View>
          ) : turn.answers.length === 0 ? (
            <View
              style={[s.card, { backgroundColor: t.card, borderColor: t.cardEdge, borderWidth: 1 }]}
            >
              <Text style={[s.body, { color: t.text }]}>
                I couldn’t find that in your saved guides. Try fewer, simpler words, like “burn” or
                “clean water”. Unlimited also gives me more to look through.
              </Text>
              <Pressable
                onPress={() => hop({ pathname: '/search', params: { q: turn.question } })}
              >
                <Text style={[s.link, { color: t.accent }]}>Search all guides instead</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {turn.ai && (
                <View
                  style={[
                    s.card,
                    { backgroundColor: t.card, borderColor: t.accent, borderWidth: 1.5 },
                  ]}
                >
                  <View style={s.kicker}>
                    <View style={[s.pill, s.pillRow, { backgroundColor: t.accent }]}>
                      <Ionicons name="sparkles" size={14} color={t.accentText} />
                      <Text style={[s.pillText, { color: t.accentText }]}>Quick answer</Text>
                    </View>
                  </View>
                  {turn.ai.text ? (
                    aiLines(turn.ai.text).map((line, n) => (
                      <Text key={n} style={[s.body, { color: t.text }]}>
                        {line}
                      </Text>
                    ))
                  ) : (
                    <View style={s.thinking}>
                      <ActivityIndicator color={t.accent} />
                      <Text style={[s.body, { color: t.text }]}>Putting it in plain words…</Text>
                    </View>
                  )}
                  <Text style={[s.small, { color: t.muted }]}>
                    Written by your phone’s AI from the guides below. Check them before you act.
                  </Text>
                </View>
              )}
              {turn.why === 'dose' && (
                <View style={[s.tip, { backgroundColor: t.soft }]}>
                  <Ionicons name="medkit" size={20} color={t.accent} />
                  <Text style={[s.tipText, { color: t.text }]}>
                    I never work out medicine amounts. Follow the package label, or the guide below.
                  </Text>
                </View>
              )}
              {turn.why === 'checked' && (
                <View style={[s.tip, { backgroundColor: t.soft }]}>
                  <Ionicons name="shield-checkmark" size={20} color={t.accent} />
                  <Text style={[s.tipText, { color: t.text }]}>
                    These steps were written and checked by hand, so I show them word for word.
                  </Text>
                </View>
              )}
              {turn.ai && <Text style={[s.label, { color: t.text }]}>From your guides</Text>}
              {turn.answers.map((a, i) => (
                <View
                  key={a.key}
                  style={[
                    s.card,
                    { backgroundColor: t.card, borderColor: t.cardEdge, borderWidth: 1 },
                  ]}
                >
                  <View style={s.kicker}>
                    {i === 0 && turn.answers!.length > 1 && !turn.ai && (
                      <View style={[s.pill, { backgroundColor: t.good }]}>
                        <Text style={[s.pillText, { color: t.accentText }]}>Best match</Text>
                      </View>
                    )}
                    {a.from !== a.title && (
                      <View style={[s.pill, { backgroundColor: t.soft, flexShrink: 1 }]}>
                        <Text style={[s.pillText, { color: t.accent }]} numberOfLines={1}>
                          {a.from}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text style={[s.title, { color: t.text }]}>{a.title}</Text>
                  {a.steps && <Steps steps={a.steps} bare />}
                  {!!a.text &&
                    sentences(a.text).map((line, n) => (
                      <Text key={n} style={[s.body, { color: t.text }]}>
                        {line}
                      </Text>
                    ))}
                  <Pressable
                    onPress={() => router.push(a.href as never)}
                    hitSlop={6}
                    style={[s.source, { backgroundColor: t.soft }]}
                  >
                    <Ionicons name="book" size={18} color={t.accent} />
                    <Text style={[s.link, { color: t.accent, flex: 1 }]} numberOfLines={1}>
                      {a.linkLabel}
                    </Text>
                    <Ionicons name="chevron-forward" size={18} color={t.accent} />
                  </Pressable>
                </View>
              ))}
              <Pressable
                onPress={() => hop({ pathname: '/search', params: { q: turn.question } })}
                style={[s.more, { borderColor: t.accent }]}
              >
                <Ionicons name="search" size={18} color={t.accent} />
                <Text style={[s.link, { color: t.accent }]}>See every guide about this</Text>
              </Pressable>
              {/* Tells us what to fix in the next update. Sends no words, only yes/no and
                    which guide came first. */}
              <View style={s.rate}>
                {turn.rated ? (
                  <Text style={[s.rateText, { color: t.text }]}>
                    {turn.rated === 'up'
                      ? 'Thanks! Glad it helped.'
                      : 'Thanks. We’ll use this to make Ask better in the next update.'}
                  </Text>
                ) : (
                  <>
                    <Text style={[s.rateText, { color: t.text }]}>Did this help?</Text>
                    {(['up', 'down'] as const).map((r) => (
                      <Pressable
                        key={r}
                        accessibilityLabel={r === 'up' ? 'Yes, it helped' : 'No, it didn’t help'}
                        hitSlop={8}
                        onPress={() => {
                          setTurns((all) =>
                            all.map((x) => (x.id === turn.id ? { ...x, rated: r } : x)),
                          );
                          trackAskFeedback({
                            helpful: r === 'up',
                            ai: !!turn.ai,
                            top: turn.answers![0]?.key ?? '',
                          });
                        }}
                        style={[s.thumb, { backgroundColor: t.soft }]}
                      >
                        <Ionicons
                          name={r === 'up' ? 'thumbs-up' : 'thumbs-down'}
                          size={20}
                          color={t.accent}
                        />
                      </Pressable>
                    ))}
                  </>
                )}
              </View>
            </>
          )}
        </View>
      ))}
      <Text style={[s.fine, { color: t.text }]}>
        {ai === 'on'
          ? 'Answers come from your saved guides. Quick answers are written on your phone by AI and can be wrong. General information only.'
          : 'Answers come from your saved guides, not AI. General information only.'}
      </Text>
    </>
  );
  const bar = (
    <View
      style={[
        s.bar,
        {
          backgroundColor: t.card,
          borderTopColor: t.border,
          paddingBottom: typing ? 10 : Math.max(insets.bottom, 10),
        },
      ]}
    >
      <TextInput
        value={draft}
        onChangeText={setDraft}
        placeholder="Ask a question"
        placeholderTextColor={t.muted}
        style={[s.input, { color: t.text, backgroundColor: t.bg }]}
        returnKeyType="send"
        onSubmitEditing={() => send(draft)}
        blurOnSubmit={false}
      />
      <Pressable
        onPress={() => send(draft)}
        disabled={draft.trim().length < 2}
        accessibilityLabel="Send"
        style={[s.send, { backgroundColor: t.accent, opacity: draft.trim().length < 2 ? 0.4 : 1 }]}
      >
        <Ionicons name="arrow-up" size={22} color={t.accentText} />
      </Pressable>
    </View>
  );

  // Open like a book: the question box and ideas stay on the left page, and the answers
  // fill the right page, so the keyboard never covers what you are reading.
  if (book)
    return (
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: t.bg }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        // The header is part of this screen, so the keyboard needs no extra offset.
        keyboardVerticalOffset={0}
      >
        <Stack.Screen options={{ title: 'Ask anything' }} />
        <Book
          left={
            <View style={{ flex: 1 }}>
              <ScrollView
                contentContainerStyle={s.wrap}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {starter}
              </ScrollView>
              {bar}
            </View>
          }
          right={
            <ScrollView
              ref={scroller}
              contentContainerStyle={s.wrap}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
            >
              {turns.length === 0 && (
                <Text style={{ color: t.text, fontSize: 18, lineHeight: 26, fontWeight: '700' }}>
                  Your answers will show up on this page.
                </Text>
              )}
              {talk}
            </ScrollView>
          }
        />
      </KeyboardAvoidingView>
    );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      // The header is part of this screen, so the keyboard needs no extra offset.
      keyboardVerticalOffset={0}
    >
      <Stack.Screen options={{ title: 'Ask anything' }} />
      <ScrollView
        ref={scroller}
        contentContainerStyle={s.wrap}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {turns.length === 0 && starter}
        {talk}
      </ScrollView>

      {bar}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, gap: 22, paddingBottom: 28 },
  hello: { alignItems: 'center', gap: 8, paddingTop: 12, paddingBottom: 8, paddingHorizontal: 8 },
  helloIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  helloTitle: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  card: {
    alignSelf: 'stretch',
    borderRadius: 22,
    padding: 20,
    gap: 14,
    shadowColor: '#17352C',
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { paddingHorizontal: 10, height: 26, borderRadius: 13, justifyContent: 'center' },
  pillText: { fontSize: 14, fontWeight: '800' },
  pillRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tip: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 18, alignItems: 'flex-start' },
  tipText: { flex: 1, fontSize: 15, lineHeight: 22, fontWeight: '600' },
  small: { fontSize: 15, lineHeight: 21 },
  rate: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    minHeight: 44,
  },
  rateText: { fontSize: 16, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 22, fontWeight: '800', lineHeight: 28 },
  more: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  bubble: { borderRadius: 22, paddingVertical: 12, paddingHorizontal: 16, maxWidth: '85%' },
  me: { alignSelf: 'flex-end', borderBottomRightRadius: 6 },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  body: { fontSize: 17, lineHeight: 26 },
  label: { fontSize: 16, fontWeight: '800', marginTop: 10, textAlign: 'center' },
  idea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    minHeight: 54,
    borderRadius: 18,
    borderWidth: 1,
  },
  step: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  num: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  source: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 48,
    borderRadius: 16,
    marginTop: 2,
  },
  link: { fontSize: 16, fontWeight: '800' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    paddingHorizontal: 18,
    fontSize: 17,
  },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  fine: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
});
