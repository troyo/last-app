import Constants from 'expo-constants';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Button, Card, IconTile, Text } from '../components/ui';
import { SUPPORT_URL } from '../lib/config';
import { useTier } from '../lib/purchases';
import { useTheme } from '../lib/theme';

// "Contact support" in Settings: a form that our server emails to Troy (server/api/support.js).
// The support address is never shown or stored in the app (Troy, 2026-12-11).

const EMAIL_OK = /^[^\s@<>]+@[^\s@<>]+\.[a-zA-Z]{2,}$/;

export default function Support() {
  const t = useTheme();
  const tier = useTier();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error' | 'offline'>('idle');
  const emailOk = EMAIL_OK.test(email.trim());
  const ready = emailOk && message.trim().length >= 2 && state !== 'sending';

  const send = async () => {
    if (!ready) return;
    setState('sending');
    const version = Constants.expoConfig?.version ?? '';
    const build = Constants.expoConfig?.ios?.buildNumber ?? '';
    try {
      const res = await fetch(SUPPORT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          message: message.trim(),
          about: `Last App ${version} (${build}), ${Platform.OS} ${Platform.Version}, ${tier}`,
        }),
      });
      setState(res.ok ? 'sent' : 'error');
    } catch {
      setState('offline');
    }
  };

  const input = [s.input, { color: t.text, borderColor: t.border, backgroundColor: t.solid }];

  if (state === 'sent')
    return (
      <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={s.wrap}>
        <Card style={s.hero}>
          <IconTile name="check-circle" hue="green" size={64} />
          <Text style={[s.h1, { color: t.text }]}>Thanks, we got it</Text>
          <Text style={[s.body, { color: t.text }]}>
            We read every message and will reply to {email.trim()} as soon as we can.
          </Text>
        </Card>
      </ScrollView>
    );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
        <Text style={[s.lead, { color: t.text }]}>
          A question, a problem, or a mistake in a guide? Tell us and we will get back to you by
          email.
        </Text>
        <View style={{ gap: 6 }}>
          <Text style={[s.label, { color: t.text }]}>Your email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={t.muted}
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Your email"
            style={input}
          />
        </View>
        <View style={{ gap: 6 }}>
          <Text style={[s.label, { color: t.text }]}>Message</Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="How can we help?"
            placeholderTextColor={t.muted}
            multiline
            textAlignVertical="top"
            maxLength={5000}
            accessibilityLabel="Message"
            style={[input, s.message]}
          />
        </View>
        {state === 'error' && (
          <Text style={[s.note, { color: t.text }]}>
            That didn’t go through. Please try again in a moment.
          </Text>
        )}
        {state === 'offline' && (
          <Text style={[s.note, { color: t.text }]}>
            No connection. Sending needs internet for a moment. Your message is still here.
          </Text>
        )}
        <Button
          label={state === 'sending' ? 'Sending…' : 'Send'}
          onPress={send}
          style={[{ alignSelf: 'stretch' }, !ready && { opacity: 0.5 }]}
        />
        <Text style={[s.note, { color: t.muted }]}>
          We only use your email to reply. Your app version is sent along to help us help you.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 14, paddingBottom: 40 },
  hero: { alignItems: 'center', gap: 12, paddingVertical: 24 },
  h1: { fontSize: 26, lineHeight: 31, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5 },
  body: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
  lead: { fontSize: 17, lineHeight: 24 },
  label: { fontSize: 15, fontWeight: '800' },
  input: {
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
  },
  message: { minHeight: 160 },
  note: { fontSize: 15, lineHeight: 21 },
});
