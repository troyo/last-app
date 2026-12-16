import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Card, IconName, IconTile, Text } from '../components/ui';
import { SUPPORT_FORM_KEY } from '../lib/config';
import { invitesOn } from '../lib/paywall';
import { getProfile, GOALS } from '../lib/place';
import { HUES, Hue, useTheme } from '../lib/theme';
import { Spread } from '../components/Book';

// The answers from setup, in one place, so they are easy to change later.
export default function Settings() {
  const t = useTheme();
  // An answer may have changed on the page we just came back from.
  const [, refresh] = useState(0);
  useFocusEffect(useCallback(() => refresh((n) => n + 1), []));
  const profile = getProfile();
  const place = profile ? `${profile.place[0].toUpperCase()}${profile.place.slice(1)}` : '';

  const rows: { icon: IconName; hue: Hue; title: string; sub: string; to: string }[] = [
    {
      icon: 'account-group',
      hue: 'violet',
      title: 'My household',
      sub: profile
        ? `${profile.people} ${profile.people === 1 ? 'person' : 'people'} · ${profile.pets} ${profile.pets === 1 ? 'pet' : 'pets'}`
        : 'Who we are getting ready',
      to: profile ? '/place?only=home' : '/place',
    },
    {
      icon: 'calendar-range',
      hue: 'sun',
      title: 'How long I’m prepping for',
      sub: profile?.goal ? GOALS[profile.goal].title : 'Not set yet',
      to: profile ? '/place?only=goal' : '/place',
    },
    {
      icon: 'map-marker-radius',
      hue: 'green',
      title: 'My place',
      sub: profile ? place : 'Fit the guides to your area',
      to: '/place',
    },
    {
      icon: 'bag-personal',
      hue: 'brown',
      title: 'My library',
      sub: 'Guides on this phone',
      to: '/packs',
    },
    {
      icon: 'gift',
      hue: 'coral',
      title: 'Invite friends',
      sub: invitesOn() ? 'Get a free month for each friend' : 'Send them Last App',
      to: '/give',
    },
    // Hidden until the form has somewhere to send to.
    ...(SUPPORT_FORM_KEY
      ? [
          {
            icon: 'forum' as IconName,
            hue: 'blue' as Hue,
            title: 'Support',
            sub: 'Send us a message',
            to: '/support',
          },
        ]
      : []),
  ];

  return (
    <Spread contentContainerStyle={s.wrap}>
      {rows.map((r) => (
        <Card key={r.title} onPress={() => router.push(r.to as never)} style={s.row}>
          <IconTile name={r.icon} {...HUES[r.hue]} size={44} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>{r.title}</Text>
            <Text style={{ color: t.muted, fontSize: 15, lineHeight: 21 }} numberOfLines={1}>
              {r.sub}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={t.muted} />
        </Card>
      ))}
    </Spread>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 10, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
