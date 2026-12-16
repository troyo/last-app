import Constants from 'expo-constants';
import { ComponentRef, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Spread } from '../components/Book';
import { Button, Card, IconTile, Text } from '../components/ui';
import { SUPPORT_FORM_KEY, SUPPORT_FORM_URL } from '../lib/config';
import { useTier } from '../lib/purchases';
import { useTheme } from '../lib/theme';

// Contact support: a short form that emails the team. No address is shown anywhere (Troy):
// the form posts to SUPPORT_FORM_URL, which forwards it to the support inbox.
// This is the one screen that needs internet, and it says so.

const okEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export default function Support() {
  const t = useTheme();
  const tier = useTier();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  // Keeps the Send button in view while the keyboard is up (it used to sit half under it).
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const showSend = () => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 350);
  const ready = okEmail(email) && message.trim().length >= 5 && state !== 'sending';

  const send = async () => {
    setState('sending');
    try {
      const res = await fetch(SUPPORT_FORM_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: SUPPORT_FORM_KEY,
          subject: 'Last App support',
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

  const input = [s.input, { color: t.text, borderColor: t.border, backgroundColor: t.solid }];

  if (state === 'sent')
    return (
      <ScrollView contentContainerStyle={s.wrap}>
        <Card style={s.center}>
          <IconTile name="check-circle" hue="green" size={64} />
          <Text style={[s.h1, { color: t.text }]}>Message sent</Text>
          <Text style={[s.body, { color: t.text }]}>
            Thanks for writing. We’ll answer at {email.trim()}, usually within a couple of days.
          </Text>
        </Card>
      </ScrollView>
    );

  return (
    <>
      <Spread
        split={3}
        ref={scroll}
        contentContainerStyle={s.wrap}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
      >
        <Text style={[s.h1, { color: t.text, textAlign: 'left' }]}>How can we help?</Text>
        <Text style={[s.body, { color: t.text, textAlign: 'left' }]}>
          Tell us what’s wrong or what you’d like to see. A real person reads every message.
        </Text>
        <View style={{ gap: 6 }}>
          <Text style={[s.label, { color: t.text }]}>Your email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="So we can write back"
            placeholderTextColor={t.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="emailAddress"
            style={input}
            accessibilityLabel="Your email"
          />
        </View>
        <View style={{ gap: 6 }}>
          <Text style={[s.label, { color: t.text }]}>Your message</Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="What happened, or what do you need?"
            placeholderTextColor={t.muted}
            multiline
            onFocus={showSend}
            textAlignVertical="top"
            maxLength={4000}
            style={[input, s.big]}
            accessibilityLabel="Your message"
          />
        </View>
        {state === 'failed' && (
          <Text style={{ color: t.bad, fontSize: 16, fontWeight: '700' }}>
            That didn’t send. This needs internet for a moment. Check your connection and try again.
          </Text>
        )}
        <Button
          label={state === 'sending' ? 'Sending…' : 'Send message'}
          onPress={send}
          disabled={!ready}
        />
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
          Sending needs internet. Your message and email go to our support inbox and are only used
          to answer you.
        </Text>
      </Spread>
    </>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 14, paddingBottom: 40 },
  center: { alignItems: 'center', gap: 10, paddingVertical: 28 },
  h1: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  body: { fontSize: 16.5, lineHeight: 23, textAlign: 'center' },
  label: { fontSize: 16, fontWeight: '800' },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
  },
  big: { minHeight: 120, maxHeight: 180 },
});
