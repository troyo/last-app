import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput } from 'react-native';
import { Button, Card, IconTile, Text } from '../components/ui';
import { claimFriendCode, cleanCode } from '../lib/referrals';
import { FRIEND_OFFER, openRedeem } from '../lib/share';
import { useTheme } from '../lib/theme';

// A friend's code: opened from their link (lastapp://friend?code=..., via our server's page) or
// from "Got a code? Use it" on the share page. It tells our server whose friend this is, so
// they get credit toward their free year (lib/referrals.ts), then opens Apple's code screen.
export default function Friend() {
  const t = useTheme();
  const params = useLocalSearchParams<{ code?: string }>();
  const [code, setCode] = useState(cleanCode(params.code ?? ''));
  const [busy, setBusy] = useState(false);
  const fromLink = !!params.code;
  const o = FRIEND_OFFER;

  const use = async () => {
    const c = cleanCode(code);
    setBusy(true);
    // Credit the friend if we can. Without internet Apple's page won't open either, but the
    // code is still worth trying: Apple's screen says what's wrong.
    if (c) await claimFriendCode(c);
    setBusy(false);
    openRedeem(c || undefined);
  };

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={s.wrap}>
      <Card style={s.hero}>
        <IconTile name="gift" hue="sun" size={64} />
        <Text style={[s.h1, { color: t.text }]}>
          {fromLink && o.ready ? `A friend sent you ${o.deal}` : 'Use a code'}
        </Text>
        <Text style={[s.body, { color: t.text }]}>
          {fromLink && o.ready
            ? `This code gives you ${o.deal} of ${o.packName}: every guide and as many offline maps as you like. Apple asks you to confirm it next.`
            : 'Type the code a friend sent you, or any Last App code. Apple asks you to confirm it next.'}
        </Text>
        <TextInput
          value={code}
          onChangeText={setCode}
          placeholder="Your code"
          placeholderTextColor={t.muted}
          autoCapitalize="characters"
          autoCorrect={false}
          accessibilityLabel="Code"
          style={[s.input, { color: t.text, borderColor: t.border, backgroundColor: t.solid }]}
        />
        <Button
          label={busy ? 'One moment…' : 'Use this code'}
          onPress={busy ? () => {} : use}
          style={{ alignSelf: 'stretch' }}
        />
        <Text style={[s.note, { color: t.text }]}>Needs internet for a moment.</Text>
      </Card>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 10, paddingBottom: 40 },
  hero: { alignItems: 'center', gap: 12, paddingVertical: 24 },
  h1: { fontSize: 26, lineHeight: 31, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5 },
  body: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
  input: {
    alignSelf: 'stretch',
    height: 52,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'center',
  },
  note: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
