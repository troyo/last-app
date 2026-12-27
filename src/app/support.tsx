import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ComponentRef, ReactNode, useRef, useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Choice, FLOAT_BAR, FloatBar, Heading, Row, Rows } from '../components/blocks';
import { Spread, useBook } from '../components/Book';
import { KeyboardPage, useBoxInView } from '../components/KeyboardPage';
import { Button, Card, ColorIcon, Text } from '../components/ui';
import type { Art } from '../lib/art';
import { SUPPORT_FORM_KEY, SUPPORT_FORM_URL } from '../lib/config';
import { restore, useTier } from '../lib/purchases';
import { useTheme } from '../lib/theme';
import { TypeBox } from '../components/TypeBox';

// Support: the answers people need most, then a short form that emails the team. No address is
// shown anywhere (Troy): the form posts to SUPPORT_FORM_URL, which forwards it to the inbox.
// Writing needs internet, and the page says so.

const okEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export default function Support() {
  const { write } = useLocalSearchParams<{ write?: string }>();
  return write ? <Write /> : <Fixes />;
}

const bringBack = async () => {
  const r = await restore();
  if (r === 'offline')
    Alert.alert('No connection', 'This needs internet for a moment. Please try again.');
  else if (r === 'nothing')
    Alert.alert('Nothing to restore', 'We couldn’t find an earlier purchase on this account.');
  else Alert.alert('All set', 'Your purchases are back.');
};

const FIXES: { art: Art; q: string; a: string; go?: { label: string; press: () => void } }[] = [
  {
    art: 'books',
    q: 'My guides won’t save',
    a: 'Connect to Wi-Fi, open My library and tap “Finish saving”. It picks up where it stopped, so nothing is lost.',
    go: { label: 'Open My library', press: () => router.push('/packs') },
  },
  {
    art: 'cash',
    q: 'I paid, but it’s still locked',
    a: 'Check that this phone uses the same App Store account you paid with, then bring your purchase back.',
    go: { label: 'Bring it back', press: bringBack },
  },
  {
    art: 'map',
    q: 'My map is blank',
    a: 'Only areas you saved show their streets. Save the area while you have internet and it works with no signal.',
    go: { label: 'Open Maps', press: () => router.push('/maps') },
  },
  {
    art: 'compass',
    q: 'The arrow points the wrong way',
    a: 'Hold the phone flat, step away from cars and metal, and move it slowly in a figure eight.',
  },
  {
    art: 'calendar',
    q: 'How do I cancel?',
    a: 'Unlimited is billed by the App Store, so you cancel it there. What you already saved keeps working.',
    go: {
      label: 'Open my subscriptions',
      press: () => {
        Linking.openURL('https://apps.apple.com/account/subscriptions').catch(() => {});
      },
    },
  },
];

function Fixes() {
  const t = useTheme();
  const [open, setOpen] = useState(-1);
  return (
    <Spread split={2} contentContainerStyle={[s.wrap, { paddingBottom: 40 }]}>
      <Heading>Quick fixes</Heading>
      <Rows>
        {FIXES.map((f, i) => (
          <View key={f.q}>
            <Row
              art={f.art}
              title={f.q}
              end={
                <Ionicons
                  name={open === i ? 'chevron-up' : 'chevron-down'}
                  size={22}
                  color={t.accent}
                />
              }
              onPress={() => setOpen(open === i ? -1 : i)}
            />
            {open === i && (
              <View style={{ gap: 12, paddingBottom: 14 }}>
                <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>{f.a}</Text>
                {f.go && <Button label={f.go.label} kind="secondary" onPress={f.go.press} />}
              </View>
            )}
          </View>
        ))}
      </Rows>
      <Heading>Still stuck?</Heading>
      <Rows>
        <Row
          art="chat"
          title="Write to us"
          sub="A real person reads every message"
          onPress={() => router.push('/support?write=1')}
        />
      </Rows>
    </Spread>
  );
}

const ABOUT = ['Something’s broken', 'I have a question', 'I have an idea'] as const;

function Write() {
  const t = useTheme();
  const tier = useTier();
  const [about, setAbout] = useState<(typeof ABOUT)[number]>(ABOUT[0]);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const { frame, ...boxes } = useBoxInView(scroller, FLOAT_BAR - 10);
  const ready = okEmail(email) && message.trim().length >= 5 && state !== 'sending';

  const send = async () => {
    setState('sending');
    try {
      const res = await fetch(SUPPORT_FORM_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: SUPPORT_FORM_KEY,
          subject: `Last App support: ${about}`,
          from_name: 'Last App support form',
          email: email.trim(),
          message: message.trim(),
          // Helps answer without a back-and-forth. Nothing here identifies the person.
          app: `Last App ${Constants.expoConfig?.version ?? ''} · ${Platform.OS} ${Platform.Version} · plan: ${tier}`,
        }),
      });
      const json = await res.json().catch(() => null);
      setState(res.ok && json?.success !== false ? 'sent' : 'failed');
    } catch {
      setState('failed');
    }
  };

  // One page even when the phone is open: a letter reads top to bottom. Clear of the camera side.
  const book = useBook();
  const { left, right } = useSafeAreaInsets();
  const page = (body: ReactNode) => (
    <View style={[{ flex: 1 }, book && { paddingLeft: left, paddingRight: right }]}>
      <Stack.Screen options={{ title: 'Write to us' }} />
      {body}
    </View>
  );
  if (state === 'sent')
    return page(
      <View style={{ flex: 1 }}>
        <View style={[s.wrap, { alignItems: 'center', paddingTop: 60, gap: 14 }]}>
          <ColorIcon name="chat" size={96} />
          <Text style={{ color: t.text, fontSize: 28, fontWeight: '800', lineHeight: 34 }}>
            Message sent
          </Text>
          <Text style={{ color: t.text, fontSize: 18, lineHeight: 26, textAlign: 'center' }}>
            We’ll answer at {email.trim()}, usually within a couple of days.
          </Text>
        </View>
        <FloatBar label="Done" onPress={() => router.back()} />
      </View>,
    );

  const input = [s.input, { color: t.text, borderColor: t.border, backgroundColor: t.solid }];
  return page(
    <KeyboardPage>
      <View ref={frame} collapsable={false} style={{ flex: 1 }}>
        <ScrollView
          bounces={false}
          ref={scroller}
          contentContainerStyle={s.wrap}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          scrollEventThrottle={16}
          onScroll={boxes.onScroll}
        >
          <Heading>What’s it about?</Heading>
          <Rows>
            {ABOUT.map((a) => (
              <Choice key={a} title={a} on={about === a} onPress={() => setAbout(a)} />
            ))}
          </Rows>
          <Heading>Tell us more</Heading>
          <TypeBox
            value={message}
            onChangeText={setMessage}
            onFocus={boxes.onFocus}
            placeholder={
              about === ABOUT[0]
                ? 'What did you tap, and what happened?'
                : about === ABOUT[1]
                  ? 'Your question'
                  : 'What would help you?'
            }
            placeholderTextColor={t.muted}
            multiline
            textAlignVertical="top"
            maxLength={4000}
            style={[input, s.big]}
            accessibilityLabel="Your message"
          />
          <Heading>Your email</Heading>
          <TypeBox
            value={email}
            onChangeText={setEmail}
            onFocus={boxes.onFocus}
            placeholder="So we can write back"
            placeholderTextColor={t.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="emailAddress"
            style={input}
            accessibilityLabel="Your email"
          />
          {state === 'failed' && (
            <Card>
              <Text style={{ color: t.bad, fontSize: 17, fontWeight: '700', lineHeight: 24 }}>
                That didn’t send. Check your internet and try again.
              </Text>
            </Card>
          )}
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 23 }}>
            Sending needs internet. We only use your email to answer you.
          </Text>
        </ScrollView>
        <FloatBar
          label={state === 'sending' ? 'Sending…' : 'Send'}
          onPress={send}
          disabled={!ready}
        />
      </View>
    </KeyboardPage>,
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 18, paddingTop: 0, gap: 12, paddingBottom: FLOAT_BAR + 20 },
  input: {
    minHeight: 56,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
  },
  big: { minHeight: 130 },
});
