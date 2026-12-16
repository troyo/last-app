// The group, at the moment it matters. Two cards for "Need to leave" and "No signal":
// one text that tells everyone you're OK and where you're headed, and the plan everyone agreed,
// so you know what your people are doing even when you can't reach them.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { textPeople } from '../lib/contacts';
import { PLAN_PAGE } from '../lib/config';
import {
  CHECK_IN,
  getFamily,
  groupPhones,
  hasPin,
  hasPlan,
  planLink,
  tellText,
} from '../lib/family';
import { getInvite } from '../lib/invite';
import { locate } from '../lib/locate';
import { shareSheet } from '../lib/share';
import { useTheme } from '../lib/theme';
import { planPicture, PlanPictureHost } from './PlanPicture';
import { AppIcon, Button, Card, IconTile, Text } from './ui';

/** The name of a meeting place without its address: "Jackson Memorial Hospital". */
// A place pinned from GPS is named "Near Miami, FL": that one is kept whole.
const short = (place: string) =>
  /^Near /.test(place) ? place : place.split(/\s[—-]\s|,/)[0].trim();
/** How a place reads in a sentence: "heading to our meeting place near Miami, FL". */
const spoken = (place: string) =>
  /^Near /.test(place) ? `our meeting place n${place.slice(1)}` : short(place);

export function TellGroup(props: { why: 'leave' | 'no-signal' }) {
  const t = useTheme();
  const f = getFamily();
  const phones = groupPhones(f);
  const places = [f.near, f.far].map((x) => x.trim()).filter(Boolean);
  // No-signal starts on "staying here": moving is a choice. Leaving starts on meeting place 1.
  const [to, setTo] = useState<string>(props.why === 'leave' ? (places[0] ?? 'other') : 'stay');
  const [other, setOther] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  if (!hasPlan(f)) {
    return (
      <Card style={{ gap: 12 }}>
        <View style={s.head}>
          <IconTile name="account-group" hue="violet" size={44} />
          <View style={{ flex: 1 }}>
            <Text style={[s.title, { color: t.text }]}>Tell your people in one tap</Text>
            <Text style={[s.body, { color: t.text }]}>
              Set up your group once. Then one tap texts everyone that you’re OK, the time, and
              where you are.
            </Text>
          </View>
        </View>
        <Button label="Set up my group" kind="secondary" onPress={() => router.push('/family')} />
      </Card>
    );
  }

  const choices = [
    ...places.map((p) => ({ id: p, label: short(p) })),
    ...(props.why === 'no-signal' ? [{ id: 'stay', label: 'Staying where I am' }] : []),
    { id: 'other', label: 'Somewhere else' },
  ];
  const send = async () => {
    setBusy(true);
    // A quick look for GPS. With none, the text still goes, without the map link.
    const fix = await locate(6000);
    const words = tellText({
      f,
      why: props.why,
      to: to === 'stay' ? '' : to === 'other' ? other : spoken(to),
      toPin: to === f.near.trim() ? f.nearPin : to === f.far.trim() ? f.farPin : undefined,
      here: fix && hasPin(fix) ? { lat: fix.lat, lon: fix.lon } : undefined,
      planLink: planLink(f, PLAN_PAGE, getInvite().code),
    });
    // The meeting place on a map goes along as a picture.
    const pic = await planPicture();
    const ok =
      (phones.length > 0 && (await textPeople(phones, words, pic))) ||
      (await shareSheet(words, pic, 'tell_group'));
    setBusy(false);
    if (ok) setSent(true);
  };

  return (
    <Card style={{ gap: 12 }}>
      <PlanPictureHost />
      <View style={s.head}>
        <IconTile name="message-text" hue="violet" size={44} />
        <View style={{ flex: 1 }}>
          <Text style={[s.title, { color: t.text }]}>Tell my group</Text>
          <Text style={[s.body, { color: t.text }]}>
            One text to {phones.length > 1 ? `all ${phones.length} people` : 'your group'}: you’re
            OK, the time, where you’re headed, and a map link to where you are.
          </Text>
        </View>
      </View>
      <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>Where are you headed?</Text>
      <View style={{ gap: 8 }}>
        {choices.map((c) => {
          const on = to === c.id;
          return (
            <Pressable
              key={c.id}
              onPress={() => setTo(c.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={[
                s.choice,
                { borderColor: on ? t.accent : t.border, backgroundColor: on ? t.soft : t.solid },
              ]}
            >
              <AppIcon
                name={on ? 'radiobox-marked' : 'radiobox-blank'}
                size={22}
                color={on ? t.accent : t.text}
              />
              <Text
                numberOfLines={1}
                style={{ flex: 1, color: t.text, fontSize: 17, fontWeight: on ? '700' : '500' }}
              >
                {c.label}
              </Text>
            </Pressable>
          );
        })}
        {to === 'other' && (
          <TextInput
            value={other}
            onChangeText={setOther}
            placeholder="Where? Like: my sister’s in Tampa"
            placeholderTextColor={t.muted}
            returnKeyType="done"
            maxLength={60}
            accessibilityLabel="Where are you headed?"
            style={[s.input, { color: t.text, borderColor: t.border, backgroundColor: t.solid }]}
          />
        )}
      </View>
      <Button
        label={busy ? 'Finding where you are…' : sent ? 'Send it again' : 'Text my group'}
        disabled={busy}
        onPress={send}
      />
      <Text style={[s.body, { color: t.text }]}>
        {sent
          ? 'If it says “Not Delivered”, leave it. Tap it to try again each time you find a bar of signal.'
          : props.why === 'no-signal'
            ? 'Messages opens with the text written. You tap send. It needs one bar to go, so send it now and it’s ready to retry the moment you find signal.'
            : 'Your Messages app opens with the text written. You tap send.'}
      </Text>
    </Card>
  );
}

/** What everyone in the group does when phones are down, so nobody has to guess. */
export function GroupPlanNow() {
  const t = useTheme();
  const f = getFamily();
  if (!hasPlan(f)) return null;
  const lines = [
    f.near.trim() && { lead: 'They go here first', text: short(f.near) },
    f.far.trim() && { lead: 'Can’t get there? Then here', text: short(f.far) },
    { lead: 'Everyone checks their phone together', text: CHECK_IN },
    f.awayName.trim() && {
      lead: 'Everyone tells one person they’re OK',
      text: `${f.awayName.trim()}${f.awayPhone.trim() ? `, ${f.awayPhone.trim()}` : ''}`,
    },
  ].filter((x): x is { lead: string; text: string } => !!x);
  return (
    <Card style={{ gap: 12 }}>
      <View style={s.head}>
        <IconTile name="map-marker-radius" hue="green" size={44} />
        <View style={{ flex: 1 }}>
          <Text style={[s.title, { color: t.text }]}>What your people will do</Text>
          <Text style={[s.body, { color: t.text }]}>
            You all agreed this already. They are doing it now, even if you can’t reach them.
          </Text>
        </View>
      </View>
      {lines.map((l, i) => (
        <View key={l.lead} style={{ flexDirection: 'row', gap: 12 }}>
          <Text style={{ color: t.accent, fontSize: 22, fontWeight: '800', width: 20 }}>
            {i + 1}
          </Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 15 }}>{l.lead}</Text>
            <Text style={{ color: t.text, fontSize: 18, lineHeight: 24, fontWeight: '700' }}>
              {l.text}
            </Text>
          </View>
        </View>
      ))}
      <Button label="Open my group" kind="secondary" onPress={() => router.push('/family')} />
    </Card>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  title: { fontSize: 19, fontWeight: '800' },
  body: { fontSize: 15, lineHeight: 21 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
  },
});
