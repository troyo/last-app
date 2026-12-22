// A group of built-in guides: Disasters, Cars and bikes, Babies and pets.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Spread } from '../../components/Book';
import { guidePicture, Heading, PhotoRow, Tiles } from '../../components/blocks';
import { Button, Text, Tile, TitleBar } from '../../components/ui';
import { UpgradeNudge } from '../../components/UpgradeCard';
import { CARD_ART, HAZARD_ART } from '../../lib/art';
import { cardLocked } from '../../lib/card-tiers';
import { cardsOf, findCollection } from '../../lib/collections';
import { DISASTER_CARDS } from '../../lib/emergency-tiles';
import { HAZARDS } from '../../lib/hazards';
import { useTier } from '../../lib/purchases';
import { useTheme } from '../../lib/theme';

export default function Cards() {
  const t = useTheme();
  useTier(); // redraw after a purchase, so nothing still says it needs Unlimited
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = findCollection(id);
  if (!group)
    return (
      <Spread contentContainerStyle={{ padding: 18, gap: 14 }}>
        <Text style={{ color: t.text, fontSize: 18 }}>This page has moved.</Text>
        <Button label="See all guides" onPress={() => router.replace('/search')} />
      </Spread>
    );
  // The three biggest ones sit with the disasters; the rest are listed under them.
  const tiles = group.hazards ? DISASTER_CARDS : [];
  const cards = cardsOf(group).filter((c) => !tiles.some((d) => d.id === c.id));
  const locked = cards.filter((c) => cardLocked(c.id));
  const row = (c: (typeof cards)[number]) => (
    <PhotoRow
      key={c.id}
      picture={guidePicture(c.id)}
      title={c.title}
      sub={cardLocked(c.id) ? 'In Unlimited' : undefined}
      onPress={() => router.push(`/help/${c.id}`)}
    />
  );
  return (
    <>
      <Stack.Screen options={{ header: () => <TitleBar title={group.title} /> }} />
      <Spread
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, gap: 12, paddingBottom: 40 }}
      >
        {group.hazards && (
          <Tiles>
            {HAZARDS.map((h) => (
              <Tile
                key={h.id}
                small
                icon={h.icon}
                art={HAZARD_ART[h.id]}
                title={h.title.replace(' and deep cold', '')}
                onPress={() => router.push(`/hazard/${h.id}`)}
              />
            ))}
            {tiles.map((c) => (
              <Tile
                key={c.id}
                small
                art={CARD_ART[c.id]}
                title={c.title}
                onPress={() => router.push(`/help/${c.id}`)}
              />
            ))}
          </Tiles>
        )}
        {group.hazards && <Heading>More step by step</Heading>}
        {cards.filter((c) => !cardLocked(c.id)).map(row)}
        {locked.map(row)}
        {locked.length > 0 && <UpgradeNudge where="guides" from="topic" />}
      </Spread>
    </>
  );
}
