// The React Compiler skips this file: it reads the invite switch straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Button, Card, IconTile, Text } from '../components/ui';
import {
  confirmJoin,
  fetchInvite,
  joinWithCode,
  JoinResult,
  sendInvite,
  useInvite,
} from '../lib/invite';
import { invitesOn } from '../lib/paywall';
import { usePlan } from '../lib/purchases';
import { appMessage, openRedeem, shareSheet } from '../lib/share';
import { useTheme } from '../lib/theme';
import { Spread } from '../components/Book';

const WHY: Record<Exclude<JoinResult, { ok: true }>['why'], string> = {
  bad: 'That code doesn’t look right. Check it and try again.',
  own: 'That’s your own code. Send it to a friend instead.',
  already: 'This phone already used an invite.',
  late: 'Invites are for people new to Last App.',
  offline: 'We couldn’t check the code just now. This needs internet for a moment.',
};

const day = (at: number) =>
  new Date(at).toLocaleDateString(undefined, { month: 'long', day: 'numeric' });

// Share Last App: invite friends (a free month of Unlimited for each one who joins), use a
// friend's invite, or use an App Store code. Low-key on purpose (Troy, 2026-12-11): reached
// from Settings and More only.
export default function Give() {
  // Invites ship switched off (see invitesOn in paywall.ts). Until they are turned on this page
  // only shares the app and takes App Store codes, the same as before invites existed.
  return invitesOn() ? <Invites /> : <JustShare />;
}

function JustShare() {
  const t = useTheme();
  return (
    <Spread style={{ backgroundColor: t.bg }} contentContainerStyle={s.wrap}>
      <Card style={s.hero}>
        <IconTile name="gift" hue="sun" size={64} />
        <Text style={[s.h1, { color: t.text }]}>Get your people ready too</Text>
        <Text style={[s.body, { color: t.text }]}>
          Send Last App to the people around you, so they have it before they need it.
        </Text>
        <Button
          label="Send Last App"
          onPress={() => shareSheet(appMessage())}
          style={{ alignSelf: 'stretch' }}
        />
      </Card>
      <CodeRow />
    </Spread>
  );
}

function Invites() {
  const t = useTheme();
  const inv = useInvite();
  const plan = usePlan();
  // Opened from an invite link (lastapp:///give?code=ABC234): the code is filled in already.
  const { code: linked } = useLocalSearchParams<{ code?: string }>();

  // Opening this page asks the server for this phone's code and the latest count.
  const [getting, setGetting] = useState(!inv.code);
  const load = useCallback(() => {
    setGetting(true);
    fetchInvite(true).finally(() => setGetting(false));
    confirmJoin();
  }, []);
  useEffect(load, [load]);

  const [typed, setTyped] = useState(typeof linked === 'string' ? linked : '');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<JoinResult | null>(null);
  const join = async () => {
    setChecking(true);
    setResult(await joinWithCode(typed));
    setChecking(false);
  };
  const joinedNow = result?.ok ? result : null;

  // People who already have Unlimited for good don't need free months: they just share.
  const forLife = plan.kind === 'lifetime';
  const left = Math.max(0, inv.max - inv.months);

  return (
    <Spread
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={s.wrap}
      keyboardShouldPersistTaps="handled"
    >
      <Card style={s.hero}>
        <IconTile name="gift" hue="sun" size={64} />
        <Text style={[s.h1, { color: t.text }]}>
          {forLife ? 'Get your people ready too' : 'Invite a friend, get a free month'}
        </Text>
        <Text style={[s.body, { color: t.text }]}>
          {forLife
            ? 'Send your invite so the people around you have Last App before they need it.'
            : 'Each friend who joins and starts their free trial gets you a free month of Unlimited. 10 friends is a whole year.'}
          {inv.friendOffer ? ' Your friend gets 30 days free.' : ''}
        </Text>
        {inv.code ? (
          <>
            <View style={[s.code, { borderColor: t.accent, backgroundColor: t.soft }]}>
              <Text selectable style={[s.codeText, { color: t.accent }]}>
                {inv.code}
              </Text>
            </View>
            <Button
              label="Send my invite"
              onPress={() => sendInvite(inv)}
              style={{ alignSelf: 'stretch' }}
            />
            {inv.friends > 0 && (
              <Text style={[s.count, { color: t.text }]}>
                {inv.friends} {inv.friends === 1 ? 'friend' : 'friends'} joined
                {!forLife && inv.giftUntil > Date.now()
                  ? ` · Unlimited is free until ${day(inv.giftUntil)}`
                  : ''}
                {!forLife && left === 0 ? ' · You’ve earned the full year' : ''}
              </Text>
            )}
            {inv.waiting > 0 && !forLife && (
              <Text style={[s.count, { color: t.text }]}>
                {inv.waiting} {inv.waiting === 1 ? 'friend has' : 'friends have'} your invite. Your
                month lands when they start their free trial.
              </Text>
            )}
          </>
        ) : getting ? (
          <ActivityIndicator color={t.accent} />
        ) : (
          <>
            <Text style={[s.body, { color: t.text }]}>
              We couldn’t get your invite just now. This needs internet for a moment.
            </Text>
            <Button label="Try again" onPress={load} style={{ alignSelf: 'stretch' }} />
            <Button
              label="Just send the app"
              kind="secondary"
              onPress={() => shareSheet(appMessage())}
              style={{ alignSelf: 'stretch' }}
            />
          </>
        )}
      </Card>

      {joinedNow ? (
        <Card style={{ gap: 10 }}>
          <Text style={[s.head, { color: t.text }]}>You’re in.</Text>
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
            Your friend gets their free month when you start your free trial.
          </Text>
          {joinedNow.friendCode ? (
            <>
              <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
                Your invite comes with 30 days of Unlimited free. It opens in the App Store.
              </Text>
              <Button
                label="Start my 30 days free"
                onPress={() => openRedeem(joinedNow.friendCode ?? undefined)}
              />
            </>
          ) : null}
        </Card>
      ) : inv.joined ? null : (
        <Card style={{ gap: 10 }}>
          <Text style={[s.head, { color: t.text }]}>Got an invite from a friend?</Text>
          <>
            <TextInput
              value={typed}
              onChangeText={(v) => {
                setTyped(v.toUpperCase());
                setResult(null);
              }}
              placeholder="Their code"
              placeholderTextColor={t.muted}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={8}
              returnKeyType="done"
              onSubmitEditing={join}
              accessibilityLabel="Your friend’s invite code"
              style={[s.input, { color: t.text, borderColor: t.border, backgroundColor: t.card }]}
            />
            <Button
              label={checking ? 'Checking…' : 'Use it'}
              onPress={join}
              disabled={checking || typed.trim().length < 6}
              kind="secondary"
            />
          </>
          {result && !result.ok && (
            <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>{WHY[result.why]}</Text>
          )}
        </Card>
      )}

      <CodeRow />
    </Spread>
  );
}

// Use an App Store code, and the reminder that any card or guide can be sent too.
function CodeRow() {
  const t = useTheme();
  return (
    <>
      <Card onPress={() => openRedeem()} style={s.row}>
        <IconTile name="ticket-percent" hue="green" size={44} />
        <View style={{ flex: 1 }}>
          <Text style={[s.rowText, { color: t.text }]}>Got an App Store code? Use it</Text>
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
            Opens the App Store. Needs internet.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={t.muted} />
      </Card>
      <Text style={[s.note, { color: t.text }]}>
        You can also send any first aid card, checklist or guide. Look for “Send this to someone” at
        the bottom of a card, or the share button on a guide.
      </Text>
    </>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 10, paddingBottom: 40 },
  hero: { alignItems: 'center', gap: 12, paddingVertical: 24 },
  h1: { fontSize: 26, lineHeight: 31, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5 },
  body: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
  code: {
    alignSelf: 'stretch',
    alignItems: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 18,
    paddingVertical: 12,
  },
  codeText: { fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: 5 },
  count: { fontSize: 15, lineHeight: 21, fontWeight: '700', textAlign: 'center' },
  input: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 2,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowText: { fontSize: 16, fontWeight: '800', flex: 1 },
  head: { fontSize: 16, fontWeight: '800' },
  note: { fontSize: 15, lineHeight: 21, paddingHorizontal: 4, marginTop: 4 },
});
