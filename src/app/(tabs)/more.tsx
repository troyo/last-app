import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShareAppCard } from '../../components/SharePrompt';
import { Card, IconName, IconTile, TAB_PAGE, Text } from '../../components/ui';
import { TabPage } from '../../components/ui';
import { formatBytes, packBytes } from '../../lib/catalog';
import { getProfile, GOALS } from '../../lib/place';
import { useLibrary } from '../../lib/LibraryContext';
import { guideCount } from '../../lib/card-tiers';
import { trialDays, useTier } from '../../lib/purchases';
import { pitchFor } from '../../lib/upgrade';
import { HUES, Hue, useTheme } from '../../lib/theme';
import { Book, BookPage, useBook } from '../../components/Book';

// Everything you set up once and rarely touch: your packs, and the fine print.
export default function More() {
  const t = useTheme();
  const book = useBook();
  // Your place may have changed while this tab was out of view.
  const [, refresh] = useState(0);
  useFocusEffect(useCallback(() => refresh((n) => n + 1), []));
  const { state, downloading } = useLibrary();
  const profile = getProfile();
  const packName = state.pack ? state.pack[0].toUpperCase() + state.pack.slice(1) : '';
  // A gentle nudge on the library row: what Unlimited would add.
  const pitch = pitchFor(useTier());

  const days = trialDays();
  const rows: { icon: IconName; hue: Hue; title: string; sub: string; to: string }[] = [
    // The offer, first in the list, for anyone who doesn't have everything yet.
    ...(state.pack && pitch && pitch.extra > 0
      ? [
          {
            icon: 'shield-star' as IconName,
            hue: 'green' as Hue,
            title: 'Get Unlimited',
            sub: `All ${guideCount('large').toLocaleString()} guides and unlimited maps${days > 0 ? ` · try free for ${days} days` : ''}`,
            to: '/paywall?from=more',
          },
        ]
      : []),
    {
      icon: 'bag-personal',
      hue: 'brown',
      title: 'My library',
      sub: downloading
        ? 'Saving your guides…'
        : state.pack && pitch && pitch.extra > 0
          ? `${packName} pack · Unlimited adds ${pitch.extra.toLocaleString()} guides`
          : state.pack
            ? `${packName} pack · ${formatBytes(packBytes(state.pack))} on this phone`
            : 'Get the free guides',
      to: '/packs',
    },
    {
      icon: 'share-variant',
      hue: 'blue',
      title: 'Share and codes',
      sub: 'Send Last App, or use a code',
      to: '/give',
    },
    {
      icon: 'map-marker-radius',
      hue: 'green',
      title: 'My place',
      sub: profile
        ? `${profile.place[0].toUpperCase()}${profile.place.slice(1)} · what can happen there`
        : 'Fit the guides to your area',
      to: '/place',
    },
    // Only once they've set up: before that, "My place" walks them through all of it.
    ...(profile
      ? [
          {
            icon: 'account-group',
            hue: 'violet' as Hue,
            title: 'My household',
            sub: `${profile.people} ${profile.people === 1 ? 'person' : 'people'} · ${profile.pets} ${profile.pets === 1 ? 'pet' : 'pets'} · tap to change`,
            to: '/place?only=home',
          },
          {
            icon: 'calendar-range',
            hue: 'sun' as Hue,
            title: 'How long I’m prepping for',
            sub: `${profile.goal ? GOALS[profile.goal].title : 'Not set yet'} · tap to change`,
            to: '/place?only=goal',
          },
        ]
      : []),
    {
      icon: 'clipboard-check',
      hue: 'coral',
      title: 'Get ready checklists',
      sub: '3 days, 2 weeks, 3 months and 1 year',
      to: '/prep',
    },
    {
      icon: 'information',
      hue: 'blue',
      title: 'How Last App works',
      sub: 'And why you can trust it',
      to: '/about',
    },
    {
      icon: 'shield-check',
      hue: 'sun',
      title: 'Safety and terms',
      sub: 'The agreement you accepted',
      to: '/legal',
    },
    {
      icon: 'bookshelf',
      hue: 'teal',
      title: 'Sources',
      sub: 'Where the first aid cards and guides come from',
      to: '/sources',
    },
    {
      icon: 'hand-wave',
      hue: 'violet',
      title: 'Show the welcome tour',
      sub: 'A 30-second refresher',
      to: '/welcome',
    },
  ];

  const row = (r: (typeof rows)[number]) => (
    <Card key={r.to} onPress={() => router.push(r.to as never)} style={s.row}>
      <IconTile name={r.icon} {...HUES[r.hue]} size={44} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>{r.title}</Text>
        <Text style={{ color: t.muted, fontSize: 15, lineHeight: 21 }} numberOfLines={2}>
          {r.sub}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={t.muted} />
    </Card>
  );
  // Open like a book, the list is split across the two pages so it all fits without scrolling.
  const half = Math.ceil(rows.length / 2);
  if (book)
    return (
      <TabPage>
        <Book
          left={
            <BookPage top={14} contentContainerStyle={s.page}>
              <Text style={[s.h1, { color: t.text }]}>More</Text>
              {rows.slice(0, half).map(row)}
            </BookPage>
          }
          right={
            <BookPage top={14 + 52} contentContainerStyle={s.page}>
              {rows.slice(half).map(row)}
              <ShareAppCard />
            </BookPage>
          }
        />
      </TabPage>
    );

  return (
    <TabPage>
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
        <ScrollView
          contentContainerStyle={s.wrap}
          // Leaves room for the floating tab bar, so the last card can scroll clear of it.
          contentInsetAdjustmentBehavior="always"
        >
          <Text style={[s.h1, { color: t.text }]}>More</Text>
          {rows.map(row)}
          <ShareAppCard />
        </ScrollView>
      </SafeAreaView>
    </TabPage>
  );
}

const s = StyleSheet.create({
  page: { gap: 10 },
  wrap: { padding: 18, gap: 10, paddingBottom: TAB_PAGE.bottom },
  h1: { fontSize: 36, fontWeight: '800', lineHeight: 42, letterSpacing: -1, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
