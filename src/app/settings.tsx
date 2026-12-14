import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Card, IconName, IconTile, Text } from '../components/ui';
import { SUPPORT_FORM_KEY } from '../lib/config';
import { getProfile, GOALS } from '../lib/place';
import { getFamily, hasPlan } from '../lib/family';
import { getMyCard, hasMyCard } from '../lib/my-card';
import { HUES, Hue, setNight, useNight, useTheme } from '../lib/theme';

// The answers from setup, in one place, so they are easy to change later.
export default function Settings() {
  const t = useTheme();
  const night = useNight();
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
      icon: 'medical-bag',
      hue: 'red',
      title: 'My emergency card',
      sub: hasMyCard()
        ? getMyCard().name.trim() || 'Show, send or change it'
        : 'What a helper needs to know',
      to: '/me',
    },
    {
      icon: 'human-male-female-child',
      hue: 'teal',
      title: 'Family plan',
      sub: hasPlan()
        ? `Meet at: ${getFamily().near.trim() || getFamily().far.trim()}`
        : 'How you’ll find each other',
      to: '/family',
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
      sub: 'Get a free month for each friend',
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
    <ScrollView contentContainerStyle={s.wrap}>
      <Card style={s.row}>
        <IconTile name="weather-night" {...HUES.violet} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>Night mode</Text>
          <Text style={{ color: t.muted, fontSize: 15, lineHeight: 21 }}>
            Black screen, dim red words. Saves battery.
          </Text>
        </View>
        <Switch
          value={night}
          onValueChange={setNight}
          accessibilityLabel="Night mode"
          trackColor={{ true: t.accent }}
        />
      </Card>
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
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 10, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
