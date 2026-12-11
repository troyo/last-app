import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, IconTile, Text } from '../components/ui';
import { fetchMyCodes, useMyCodes } from '../lib/friend-codes';
import { refreshReferrals, useReferrals } from '../lib/referrals';
import { appMessage, FRIEND_OFFER, sendFriendCode, shareSheet } from '../lib/share';
import { useTheme } from '../lib/theme';

// Share Last App: hand friends a discount code (made in App Store Connect, see lib/share.ts),
// send them the app, or use a code someone sent you.
export default function Give() {
  const t = useTheme();
  const o = FRIEND_OFFER;
  const codes = useMyCodes();
  const refs = useReferrals();
  // Opening this page fetches this phone's codes, if it has none yet. Until they arrive the
  // page says so; it never shows a code shared by everyone (Troy, 2026-12-09).
  const [getting, setGetting] = useState(o.ready && codes.length === 0);
  const getCodes = useCallback(() => {
    setGetting(true);
    fetchMyCodes(true).finally(() => setGetting(false));
  }, []);
  useEffect(() => {
    if (!o.ready) return;
    getCodes();
    refreshReferrals();
  }, [o.ready, getCodes]);

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={s.wrap}>
      {o.ready && codes.length > 0 ? (
        // This phone's own codes: each one works for one friend.
        <Card style={s.hero}>
          <IconTile name="gift" hue="sun" size={64} />
          <Text style={[s.h1, { color: t.text }]}>
            Give {codes.length === 1 ? 'a friend' : `${codes.length} friends`} {o.deal}
          </Text>
          <Text style={[s.body, { color: t.text }]}>
            These codes are yours alone. Each one gets one friend{' '}
            <Text style={{ fontWeight: '800' }}>
              {o.deal} of {o.packName}
            </Text>
            .{' '}
            {refs.rewarded
              ? 'Thank you: your free year is on.'
              : `When ${refs.goal} friends start ${o.packName}, you get a year free.`}
          </Text>
          {!refs.rewarded && (
            <View style={{ alignSelf: 'stretch', gap: 6 }}>
              <View style={[s.track, { backgroundColor: t.soft }]}>
                <View
                  style={[
                    s.fill,
                    {
                      backgroundColor: t.accent,
                      width: `${Math.max(4, (Math.min(refs.friends, refs.goal) / refs.goal) * 100)}%`,
                    },
                  ]}
                />
              </View>
              <Text style={{ color: t.text, fontSize: 15, textAlign: 'center' }}>
                {Math.min(refs.friends, refs.goal)} of {refs.goal} friends so far
              </Text>
            </View>
          )}
          <View style={{ alignSelf: 'stretch', gap: 8 }}>
            {codes.map((c) => (
              <View
                key={c.code}
                style={[s.mine, { borderColor: t.accent, backgroundColor: t.soft }]}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    selectable
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={[s.mineCode, { color: t.accent }]}
                  >
                    {c.code}
                  </Text>
                  {!!c.sentAt && (
                    <Text style={{ color: t.text, fontSize: 15 }}>Sent to a friend</Text>
                  )}
                </View>
                <Pressable
                  onPress={() => sendFriendCode(c.code)}
                  accessibilityRole="button"
                  accessibilityLabel={`Send code ${c.code} to a friend`}
                  style={({ pressed }) => [
                    s.send,
                    { backgroundColor: c.sentAt ? t.card : t.accent, borderColor: t.accent },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Text
                    style={{
                      color: c.sentAt ? t.accent : t.accentText,
                      fontSize: 16,
                      fontWeight: '800',
                    }}
                  >
                    {c.sentAt ? 'Send again' : 'Send'}
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
        </Card>
      ) : o.ready ? (
        // No codes on this phone yet: still fetching, or the phone is offline.
        <Card style={s.hero}>
          <IconTile name="gift" hue="sun" size={64} />
          <Text style={[s.h1, { color: t.text }]}>Give friends {o.deal}</Text>
          {getting ? (
            <>
              <ActivityIndicator color={t.accent} />
              <Text style={[s.body, { color: t.text }]}>Getting your codes…</Text>
            </>
          ) : (
            <>
              <Text style={[s.body, { color: t.text }]}>
                We couldn’t get your codes just now. This needs internet for a moment.
              </Text>
              <Button label="Try again" onPress={getCodes} style={{ alignSelf: 'stretch' }} />
            </>
          )}
        </Card>
      ) : (
        <Card style={s.hero}>
          <IconTile name="account-group" hue="violet" size={64} />
          <Text style={[s.h1, { color: t.text }]}>Get your people ready too</Text>
          <Text style={[s.body, { color: t.text }]}>
            In an emergency, it helps when the people around you know what to do. Send them Last App
            so they have it before they need it.
          </Text>
          <Button
            label="Send to a friend"
            onPress={() => shareSheet(appMessage())}
            style={{ alignSelf: 'stretch' }}
          />
        </Card>
      )}

      {o.ready && (
        <Card onPress={() => shareSheet(appMessage())} style={s.row}>
          <IconTile name="share-variant" hue="blue" size={44} />
          <Text style={[s.rowText, { color: t.text }]}>Just send the app</Text>
          <Ionicons name="chevron-forward" size={18} color={t.muted} />
        </Card>
      )}
      <Card onPress={() => router.push('/friend')} style={s.row}>
        <IconTile name="ticket-percent" hue="green" size={44} />
        <View style={{ flex: 1 }}>
          <Text style={[s.rowText, { color: t.text }]}>Got a code? Use it</Text>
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
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 10, paddingBottom: 40 },
  hero: { alignItems: 'center', gap: 12, paddingVertical: 24 },
  h1: { fontSize: 26, lineHeight: 31, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5 },
  body: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
  mine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 18,
    paddingVertical: 8,
    paddingLeft: 14,
    paddingRight: 8,
  },
  mineCode: { fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
  send: {
    height: 42,
    paddingHorizontal: 18,
    borderRadius: 21,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5 },
  rowText: { fontSize: 16, fontWeight: '800', flex: 1 },
  note: { fontSize: 15, lineHeight: 21, paddingHorizontal: 4, marginTop: 4 },
});
