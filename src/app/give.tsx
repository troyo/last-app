import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, IconTile, Text } from '../components/ui';
import { appMessage, FRIEND_OFFER, friendMessage, openRedeem, shareSheet } from '../lib/share';
import { useTheme } from '../lib/theme';

// Share Last App: hand friends a discount code (made in App Store Connect, see lib/share.ts),
// send them the app, or use a code someone sent you.
export default function Give() {
  const t = useTheme();
  const o = FRIEND_OFFER;

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={s.wrap}>
      {o.ready ? (
        <Card style={s.hero}>
          <IconTile name="gift" hue="sun" size={64} />
          <Text style={[s.h1, { color: t.text }]}>Give a friend {o.percent}% off</Text>
          <Text style={[s.body, { color: t.text }]}>
            Send them your code. They get{' '}
            <Text style={{ fontWeight: '800' }}>
              {o.percent}% off the {o.packName} pack
            </Text>
            , the whole library.
          </Text>
          <View style={[s.code, { borderColor: t.accent, backgroundColor: t.soft }]}>
            <Text selectable style={[s.codeText, { color: t.accent }]}>
              {o.code}
            </Text>
          </View>
          <Button
            label="Send to a friend"
            onPress={() => shareSheet(friendMessage())}
            style={{ alignSelf: 'stretch' }}
          />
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
      <Card onPress={() => openRedeem()} style={s.row}>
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
  code: {
    alignSelf: 'stretch',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 18,
    paddingVertical: 12,
    alignItems: 'center',
  },
  codeText: { fontSize: 30, fontWeight: '800', letterSpacing: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowText: { fontSize: 16, fontWeight: '800', flex: 1 },
  note: { fontSize: 15, lineHeight: 21, paddingHorizontal: 4, marginTop: 4 },
});
