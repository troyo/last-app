import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { guidePicture, PhotoRow, Picture, Row, Rows } from '../components/blocks';
import { Button, ColorIcon, FadeIn, Steps, Text } from '../components/ui';
import { Answer, ASK_IDEAS } from '../lib/ask';
import { Reply, replyTo } from '../lib/ask-reply';
import { AiStatus, aiStatus, smartAsk } from '../lib/ask-ai';
import { trackAsk, trackAskFeedback } from '../lib/analytics';
import { useOutage } from '../lib/power-out';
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

// The first questions people have in a blackout.
const OUT_IDEAS = [
  'How do I stay warm with no heat?',
  'How do I cook with no power?',
  'How do I make my phone last?',
  'How do I run a generator safely?',
];

/** The guide's own picture, when it has one. */
const pictureOf = (a: Answer) => {
  const [kind, ...id] = a.key.split('-');
  return kind === 'help' ? guidePicture(id.join('-')) : undefined;
};

/** What goes in rows under the answer. When nothing really fits, that is everything. */
const others = (turn: Turn) => (turn.answers ?? []).slice(turn.answers?.[0]?.near ? 0 : 1, 4);

/** Something Ask says, beside its lantern. */
function Voice(props: { children: React.ReactNode }) {
  return (
    <FadeIn>
      <View style={s.voice}>
        <ColorIcon name="torch" size={40} />
        <View style={s.words}>{props.children}</View>
      </View>
    </FadeIn>
  );
}

/** The one answer to the question: a picture, the steps word for word, and the way to the guide. */
function Best(props: { answer: Answer; open: boolean; onOpen: () => void }) {
  const t = useTheme();
  const a = props.answer;
  const picture = pictureOf(a);
  // Long lists open in two taps, but never hide just one or two steps.
  const long = !!a.steps && a.steps.length > 5 && !props.open;
  return (
    <View style={[s.card, { backgroundColor: t.card, borderColor: t.cardEdge, borderWidth: 1 }]}>
      {picture && <Picture source={picture} style={s.photo} />}
      <Text style={[s.title, { color: t.text }]}>{a.title}</Text>
      {a.steps && <Steps steps={long ? a.steps.slice(0, 3) : a.steps} bare />}
      {long && (
        <Pressable
          accessibilityRole="button"
          onPress={props.onOpen}
          style={[s.source, { backgroundColor: t.accent, justifyContent: 'center' }]}
        >
          <Text style={[s.link, { color: t.accentText }]}>
            Show me the other {a.steps!.length - 3} steps
          </Text>
        </Pressable>
      )}
      {!!a.text &&
        sentences(a.text).map((line, n) => (
          <Text key={n} style={[s.body, { color: t.text }]}>
            {line}
          </Text>
        ))}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(a.href as never)}
        style={[s.source, { backgroundColor: t.soft }]}
      >
        <Ionicons name="book" size={18} color={t.accent} />
        <Text style={[s.link, { color: t.accent, flex: 1 }]} numberOfLines={1}>
          {picture ? 'Open it with pictures' : a.linkLabel}
        </Text>
        <Ionicons name="chevron-forward" size={18} color={t.accent} />
      </Pressable>
    </View>
  );
}

type Turn = {
  id: number;
  question: string;
  answers: Answer[] | null;
  /** The phone's AI answer: `null` while it writes, then the text, or gone if it was dropped. */
  ai?: { text: string; done: boolean };
  reply?: Reply;
  /** Every step is showing, not only the first few. */
  open?: boolean;
  rated?: 'up' | 'down';
};

// A chat that works with no internet. You ask in plain words; it replies with
// the matching steps and passages from the guides saved on this phone.
export default function Ask() {
  const t = useTheme();
  const hop = useHop();
  const book = useBook();
  const insets = useSafeAreaInsets();
  const outage = useOutage();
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

  // `meaning` is what to look up when a button's label is shorter than the full question.
  const send = async (text: string, meaning?: string) => {
    const question = text.trim();
    if (question.length < 2) return;
    const id = nextId.current++;
    setDraft('');
    Keyboard.dismiss(); // so the answer has the whole screen
    const earlier = turns[turns.length - 1]?.question; // so "what about kids?" makes sense
    setTurns((all) => [...all, { id, question, answers: null }]);
    setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 50);
    const { answers, why, write } = await smartAsk(
      meaning ?? question,
      meaning ? undefined : earlier,
    );
    const update = (change: Partial<Turn>) =>
      setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...change } : turn)));
    const reply = replyTo(meaning ?? question, answers, why, outage, Date.now());
    update({ answers, reply, ai: write ? { text: '', done: false } : undefined });
    if (!reply.care) trackAsk({ ai: !!write, found: answers.length > 0 });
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
  const { q, type } = useLocalSearchParams<{ q?: string; type?: string }>();
  const handed = useRef('');
  useEffect(() => {
    if (typeof q !== 'string' || q.trim().length < 2 || handed.current === q) return;
    handed.current = q;
    send(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const line = (text: string) => <Text style={[s.said, { color: t.text }]}>{text}</Text>;
  const chips = (items: { label: string; onPress: () => void }[]) => (
    <View style={s.chips}>
      {items.map((c) => (
        <Pressable
          key={c.label}
          accessibilityRole="button"
          onPress={c.onPress}
          style={({ pressed }) => [
            s.chip,
            { backgroundColor: t.card, borderColor: t.accent },
            pressed && { opacity: 0.7 },
          ]}
        >
          <Text style={[s.chipText, { color: t.accent }]}>{c.label}</Text>
        </Pressable>
      ))}
    </View>
  );
  const ideas = outage ? ['Is the food in my fridge still safe?', ...OUT_IDEAS] : ASK_IDEAS;

  const starter = (
    <View style={{ gap: 14 }}>
      <Voice>
        <Text style={[s.helloTitle, { color: t.text }]}>
          {outage ? 'Power’s still out. How can I help?' : 'What’s going on?'}
        </Text>
        {line(
          'Tell me like you’d tell a friend. I answer from the guides on this phone, so I work with no signal.',
        )}
        {ai === 'on' &&
          line(
            'Your phone’s own AI helps me put things in plain words. Nothing leaves your phone.',
          )}
        {ai === 'turned-off' &&
          line(
            'I get better at this with Apple Intelligence on. It’s in your iPhone’s Settings and works with no internet.',
          )}
      </Voice>
      <View style={s.under}>
        {chips(ideas.map((idea) => ({ label: idea, onPress: () => send(idea) })))}
      </View>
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

          {turn.answers === null || !turn.reply ? (
            <Voice>
              <View style={s.thinking}>
                <ActivityIndicator color={t.accent} />
                {line('Looking through your guides…')}
              </View>
            </Voice>
          ) : turn.reply.care ? (
            <Voice>
              {turn.reply.say.split('\n').map((x) => (
                <View key={x}>{line(x)}</View>
              ))}
              {line(
                'If your phone works, you can call or text 988 in the US at any hour. It’s free.',
              )}
              <Button label="Call 988" onPress={() => Linking.openURL('tel:988').catch(() => {})} />
              <Pressable hitSlop={8} onPress={() => router.push('/help/morale')}>
                <Text style={[s.link, { color: t.accent }]}>Things that help on hard days</Text>
              </Pressable>
            </Voice>
          ) : turn.answers.length === 0 ? (
            <Voice>
              {line(turn.reply.say)}
              {turn.reply.back &&
                chips(
                  turn.reply.back.options.map((o) => ({
                    label: o.label,
                    onPress: () => send(o.label, o.query),
                  })),
                )}
              <Pressable
                hitSlop={8}
                onPress={() => hop({ pathname: '/search', params: { q: turn.question } })}
              >
                <Text style={[s.link, { color: t.accent }]}>Look through every guide</Text>
              </Pressable>
            </Voice>
          ) : (
            <>
              <Voice>
                {turn.reply.outage && line(turn.reply.outage)}
                {turn.ai
                  ? turn.ai.text
                    ? aiLines(turn.ai.text).map((x, n) => <View key={n}>{line(x)}</View>)
                    : line('Give me a second to put this in plain words…')
                  : line(turn.reply.say)}
                {turn.ai && (
                  <Text style={[s.small, { color: t.muted }]}>
                    Written by your phone’s AI from the guide below. Check it before you act.
                  </Text>
                )}
                {turn.reply.back && line(turn.reply.back.title)}
                {turn.reply.back &&
                  chips(
                    turn.reply.back.options.map((o) => ({
                      label: o.label,
                      onPress: () => send(o.label, o.query),
                    })),
                  )}
                {turn.reply.back && !turn.answers[0].near && line('Not sure? Start with this.')}
              </Voice>
              {!turn.answers[0].near && (
                <FadeIn delay={120}>
                  <Best
                    answer={turn.answers[0]}
                    open={!!turn.open}
                    onOpen={() =>
                      setTurns((all) =>
                        all.map((x) => (x.id === turn.id ? { ...x, open: true } : x)),
                      )
                    }
                  />
                </FadeIn>
              )}
              {others(turn).length > 0 && (
                <View style={{ gap: 10 }}>
                  {!turn.answers[0].near && (
                    <Text style={[s.label, { color: t.text }]}>This may help too</Text>
                  )}
                  {others(turn).map((a) => {
                    const title = a.title.replace(': if it’s happening now', '');
                    const open = () => router.push(a.href as never);
                    const picture = pictureOf(a);
                    return picture ? (
                      <PhotoRow key={a.key} picture={picture} title={title} onPress={open} />
                    ) : (
                      <Rows key={a.key}>
                        <Row icon="book-open-variant" title={title} onPress={open} />
                      </Rows>
                    );
                  })}
                </View>
              )}
              {turn.reply.next.length > 0 && (
                <View style={{ gap: 10 }}>
                  <Text style={[s.label, { color: t.text }]}>Ask me next</Text>
                  {chips(turn.reply.next.map((n) => ({ label: n, onPress: () => send(n) })))}
                </View>
              )}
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
          : 'Answers come word for word from the guides on this phone. General information only.'}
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
        placeholder={turns.length ? 'Ask me anything else' : 'Tell me what’s happening'}
        autoFocus={type === '1'}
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
        <Stack.Screen options={{ title: 'Ask' }} />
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
      <Stack.Screen options={{ title: 'Ask' }} />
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
  helloTitle: { fontSize: 26, fontWeight: '800', lineHeight: 32 },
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
  voice: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  words: { flex: 1, gap: 12, paddingTop: 6 },
  said: { fontSize: 18, lineHeight: 26, fontWeight: '600' },
  under: { paddingLeft: 50 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    maxWidth: '100%',
    borderWidth: 1.5,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
  },
  chipText: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  photo: { width: '100%', aspectRatio: 1.5, borderRadius: 16, overflow: 'hidden' },
  bubble: { borderRadius: 22, paddingVertical: 12, paddingHorizontal: 16, maxWidth: '85%' },
  me: { alignSelf: 'flex-end', borderBottomRightRadius: 6 },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  body: { fontSize: 17, lineHeight: 26 },
  label: { fontSize: 18, fontWeight: '800', marginTop: 6 },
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
