// The React Compiler skips this file: it reads prices, the trial and the catalog straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { AppIcon, Button, Card, Text } from '../components/ui';
import { openPaywall } from '../lib/paywall';
import { openRedeem } from '../lib/share';
import { formatBytes, getCatalog, itemsForPack, packBytes, PackId } from '../lib/catalog';
import { freeSpaceBytes, remainingBytes } from '../lib/library';
import { useLibrary, useProgress } from '../lib/LibraryContext';
import {
  initPurchases,
  lifetimeKey,
  needsUnlock,
  Plan,
  priceOf,
  resetForTesting,
  restore,
  TEST_MODE,
  trialDays,
  usePlan,
} from '../lib/purchases';
import { CARD_SECTION_LOOK, cardCounts, CardSection, guideCount } from '../lib/card-tiers';
import { useTheme } from '../lib/theme';
import { whatPackAdds } from '../lib/upgrade';
import { Book, BookPage, useBook } from '../components/Book';

const PACK_ART = {
  small: require('../../assets/illustrations/pack-small.png'),
  medium: require('../../assets/illustrations/pack-medium.png'),
  large: require('../../assets/illustrations/pack-large.png'),
} as const;

// Leave some room so the phone itself keeps working after the download.
const SAFETY_MARGIN = 500 * 1024 * 1024;

export default function Packs() {
  const t = useTheme();
  const book = useBook();
  const { width } = useWindowDimensions();
  const { state, downloading, lastFailed, start, pause, removeAll, version } = useLibrary();
  const progress = useProgress();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const free = useMemo(() => freeSpaceBytes(), [version]);

  const catalog = getCatalog();
  const plan = usePlan();
  const tier = plan.tier;
  useEffect(() => {
    initPurchases();
  }, []);

  const restorePurchase = async () => {
    const r = await restore();
    if (r === 'offline')
      Alert.alert('No connection', 'Restoring needs internet for a moment. Please try again.');
    else if (r === 'nothing')
      Alert.alert('Nothing to restore', 'We couldn’t find an earlier purchase on this account.');
    else Alert.alert('All set', 'Your purchases are back.');
  };

  const choose = (pack: PackId) => {
    const need = remainingBytes(pack);
    if (need + SAFETY_MARGIN > free) {
      Alert.alert(
        'Not quite enough room',
        `This pack needs about ${formatBytes(need)}, and your phone has ${formatBytes(free)} free. Clearing a little space, or choosing a smaller pack, will do it.`,
      );
      return;
    }
    start(pack);
  };

  const pct = progress
    ? Math.round(
        // By size, not by file count, so one big manual doesn't make the bar look stuck.
        (Math.min(progress.doneBytes + progress.currentBytes, progress.totalBytes) /
          Math.max(progress.totalBytes, 1)) *
          100,
      )
    : 0;

  // How much of the chosen pack is already on the phone, for a download that stopped part way.
  const savedPct = state.pack
    ? Math.floor((1 - remainingBytes(state.pack) / Math.max(packBytes(state.pack), 1)) * 100)
    : 0;

  // The size being looked at: the one they came for (?size=large, right after getting
  // Unlimited), else what's on the phone, or the biggest one they can have.
  const { size } = useLocalSearchParams<{ size?: string }>();
  const [sel, setSel] = useState<PackId>(
    () =>
      (size === 'large' ? size : undefined) ?? state.pack ?? (tier === 'large' ? 'large' : 'small'),
  );
  const selPack = catalog.packs.find((p) => p.id === sel);
  const selAdds = whatPackAdds(sel);
  const selCurrent = state.pack === sel;
  const selLocked = needsUnlock(sel);
  const selDone = selCurrent && state.complete && remainingBytes(sel) === 0;

  const yours = (
    <>
      <PlanCard plan={plan} />
    </>
  );
  const sizes = (
    <>
      {/* One picker instead of three big cards: tap a size, see what's in it, one button. */}
      <Card style={{ gap: 12 }}>
        <View style={{ gap: 2 }}>
          <Text style={[s.title, { color: t.text }]}>Choose your download size</Text>
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
            Bigger sizes include the smaller ones.
            {Number.isFinite(free) ? ` You have ${formatBytes(free)} free.` : ''}
          </Text>
        </View>
        <View style={{ gap: 8 }}>
          {catalog.packs.map((p) => {
            const on = sel === p.id;
            const saved = state.pack === p.id && state.complete && remainingBytes(p.id) === 0;
            return (
              <Pressable
                key={p.id}
                onPress={() => setSel(p.id)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={[s.size, { borderColor: on ? t.accent : t.border, backgroundColor: t.card }]}
              >
                <Image source={PACK_ART[p.id]} style={s.sizeArt} />
                <View style={{ flex: 1, gap: 1 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      columnGap: 8,
                      rowGap: 2,
                    }}
                  >
                    <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>
                      {p.title}
                    </Text>
                    {saved ? (
                      <View style={[s.badge, { backgroundColor: t.soft }]}>
                        <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>
                          Saved
                        </Text>
                      </View>
                    ) : needsUnlock(p.id) ? (
                      <View style={[s.badge, { backgroundColor: t.sun }]}>
                        <Text style={{ color: '#3A2A00', fontSize: 15, fontWeight: '800' }}>
                          Unlimited
                        </Text>
                      </View>
                    ) : p.id === 'small' && tier === 'free' ? (
                      <View style={[s.badge, { backgroundColor: t.soft }]}>
                        <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>
                          Free
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={{ color: t.text, fontSize: 15 }}>
                    {guideCount(p.id).toLocaleString()} guides
                  </Text>
                </View>
                <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>
                  {formatBytes(packBytes(p.id))}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Inside sel={sel} />

        {selCurrent && downloading && progress ? (
          <View style={{ gap: 8 }}>
            <View style={[s.barBg, { backgroundColor: t.soft }]}>
              <View style={[s.bar, { width: `${pct}%`, backgroundColor: t.accent }]} />
            </View>
            <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }} numberOfLines={1}>
              {pct}% saved · {formatBytes(progress.doneBytes + progress.currentBytes)} of{' '}
              {formatBytes(progress.totalBytes)}
            </Text>
            {Platform.OS === 'ios' && (
              <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
                You can switch to other apps or lock your phone. Saving keeps going.
              </Text>
            )}
            <Button label="Pause" onPress={pause} kind="secondary" icon="pause" />
          </View>
        ) : selDone ? (
          <View style={[s.doneRow, { backgroundColor: t.soft }]}>
            <Ionicons name="checkmark-circle" size={22} color={t.good} />
            <Text style={{ color: t.good, fontWeight: '700', fontSize: 16, flex: 1 }}>
              On your phone and ready offline
            </Text>
          </View>
        ) : selLocked ? (
          <Button
            label={
              trialDays() > 0
                ? `Get ${selPack?.title} · try free for ${trialDays()} days`
                : `Get ${selPack?.title} with Unlimited`
            }
            onPress={() => openPaywall('packs')}
          />
        ) : selCurrent ? (
          <View style={{ gap: 10 }}>
            {!state.complete && (
              // Show how far it got, so it's clear this is half done and the button finishes it.
              <>
                <View style={[s.barBg, { backgroundColor: t.soft }]}>
                  <View style={[s.bar, { width: `${savedPct}%`, backgroundColor: t.warn }]} />
                </View>
                <View style={s.stoppedRow}>
                  <AppIcon name="alert-circle" size={20} color={t.warn} />
                  <Text style={{ color: t.text, fontSize: 16, fontWeight: '700', flex: 1 }}>
                    {savedPct > 0 ? `Stopped at ${savedPct}%. ` : ''}Not all saved yet.
                  </Text>
                </View>
              </>
            )}
            <Button
              icon="download"
              label={
                state.complete
                  ? `Get the latest guides (${formatBytes(remainingBytes(sel))})`
                  : `Finish saving (${formatBytes(remainingBytes(sel))} left)`
              }
              onPress={() => choose(sel)}
            />
          </View>
        ) : (
          <Button
            label={`Save ${selPack?.title} to my phone (${formatBytes(remainingBytes(sel))})`}
            onPress={() => choose(sel)}
            disabled={downloading}
          />
        )}
      </Card>
    </>
  );
  const rest = (
    <>
      {lastFailed.length > 0 && !downloading && (
        <Card style={{ backgroundColor: t.soft }}>
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
            A few guides didn’t save this time, most likely a shaky connection. Nothing is lost. Tap
            “Finish saving” when your internet is back.
          </Text>
        </Card>
      )}

      {/* The plain promise, so nobody wonders about the catch. */}
      <Card style={{ gap: 14 }}>
        {PROMISES.map((r) => (
          <View key={r.title} style={s.promise}>
            <View style={[s.promiseIcon, { backgroundColor: t.soft }]}>
              <AppIcon name={r.icon} size={22} color={t.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>{r.title}</Text>
              <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>{r.body}</Text>
            </View>
          </View>
        ))}
      </Card>

      {tier !== 'large' && (
        <>
          <Button label="Already bought? Restore it" onPress={restorePurchase} kind="quiet" />
          <Button label="Got a code? Use it" onPress={() => openRedeem()} kind="quiet" />
        </>
      )}

      {TEST_MODE && (
        <Text
          style={{ color: t.warn, fontSize: 14 }}
          onPress={tier !== 'free' ? resetForTesting : undefined}
        >
          Test mode (web preview): nobody is charged.
          {tier !== 'free' ? ' Tap here to go back to the free plan.' : ''}
        </Text>
      )}

      {state.pack && (
        <Button
          label="Remove all downloads from this phone"
          kind="danger"
          onPress={() =>
            Alert.alert('Remove all downloads?', 'You’ll need internet to save them again.', [
              { text: 'Keep them', style: 'cancel' },
              { text: 'Remove', style: 'destructive', onPress: removeAll },
            ])
          }
        />
      )}
    </>
  );

  // Open like a book: what you have and our promises on the left page, the size picker and
  // its one button on the right page.
  if (book)
    return (
      <Book
        style={{ backgroundColor: t.bg }}
        left={
          <BookPage safe={false} pad={18} top={8} contentContainerStyle={{ gap: 12 }}>
            {yours}
            {rest}
          </BookPage>
        }
        right={
          <BookPage safe={false} pad={18} top={8} contentContainerStyle={{ gap: 12 }}>
            {sizes}
          </BookPage>
        }
      />
    );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={s.wrap}>
      {yours}
      {sizes}
      {rest}
    </ScrollView>
  );
}

/** Top right of each pack: Free, part of Unlimited, or already yours. */
/** What the picked size lets you do, in plain promises. Topic counts sit behind one link. */
function Inside({ sel }: { sel: PackId }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const base = whatPackAdds(sel);
  // The built-in car and power cards count too, once they are in the app.
  const cards = cardCounts(sel);
  const extra = (Object.keys(cards) as CardSection[])
    .filter((k) => cards[k] > 0)
    .map((k) => ({ id: `cards-${k}`, title: CARD_SECTION_LOOK[k].title, count: cards[k] }));
  const topics = [...base.topics, ...extra].sort((x, y) => y.count - x.count);
  const title = getCatalog().packs.find((p) => p.id === sel)?.title;
  return (
    <View style={[s.inside, { borderTopColor: t.border }]}>
      <View style={{ gap: 1 }}>
        <Text style={{ color: t.text, fontSize: 19, fontWeight: '800' }}>What’s in {title}</Text>
        <Text style={{ color: t.text, fontSize: 15 }}>{PACK_COPY[sel].goodFor}</Text>
      </View>
      <View style={{ gap: 10 }}>
        {CAN_DO[sel].map((line) => (
          <View key={line} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <View style={{ marginTop: 1 }}>
              <AppIcon name="check-circle" size={22} color={t.accent} />
            </View>
            <Text style={{ color: t.text, fontSize: 17, lineHeight: 23, flex: 1 }}>{line}</Text>
          </View>
        ))}
      </View>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        hitSlop={10}
        style={{ alignSelf: 'flex-start' }}
      >
        <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>
          {open ? 'Hide topics' : 'See all topics'}
        </Text>
      </Pressable>
      {open && (
        <View style={{ gap: 6 }}>
          {topics.map((tp) => (
            <View key={tp.id} style={{ flexDirection: 'row' }}>
              <Text style={{ color: t.text, fontSize: 16, flex: 1 }}>{tp.title}</Text>
              <Text style={{ color: t.text, fontSize: 16 }}>
                {tp.count.toLocaleString()} guides
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function PriceTag(props: { pack: PackId; locked: boolean }) {
  const t = useTheme();
  const yours = props.pack !== 'small' && !props.locked;
  return (
    <View style={[s.tag, { backgroundColor: t.soft }]}>
      {yours && <Ionicons name="checkmark" size={16} color={t.accent} />}
      <Text style={{ color: t.accent, fontSize: 15, fontWeight: '700' }}>
        {yours ? 'Yours' : props.pack === 'small' ? 'Free' : 'Unlimited'}
      </Text>
    </View>
  );
}

const MANAGE_URL = 'https://apps.apple.com/account/subscriptions';
const day = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });

/** Where this person stands: free, trial, yearly, lifetime, or an earlier pack. */
function PlanCard({ plan }: { plan: Plan }) {
  const t = useTheme();
  const Row = (p: {
    icon: React.ComponentProps<typeof AppIcon>['name'];
    title: string;
    body: string;
  }) => (
    <View style={s.promise}>
      <View style={[s.promiseIcon, { backgroundColor: t.soft }]}>
        <AppIcon name={p.icon} size={22} color={t.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>{p.title}</Text>
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>{p.body}</Text>
      </View>
    </View>
  );
  if (plan.kind === 'lifetime')
    return (
      <Card>
        <Row
          icon="infinity"
          title="Unlimited, for life"
          body="Every guide and unlimited maps are yours. Nothing renews and nothing more to pay."
        />
      </Card>
    );
  if (plan.kind === 'yearly')
    return (
      <Card style={{ gap: 12 }}>
        <Row
          icon={plan.trial ? 'gift' : 'check-decagram'}
          title={plan.trial ? 'Unlimited free trial' : 'Unlimited, yearly'}
          body={
            plan.trial
              ? `Free until ${day(plan.endsAt)}. Then ${priceOf('yearly')} a year unless you cancel before that.`
              : `Renews ${day(plan.endsAt)} at ${priceOf('yearly')}. What you save stays on your phone even if you cancel.`
          }
        />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            label="Manage"
            kind="secondary"
            onPress={() => Linking.openURL(MANAGE_URL)}
            style={{ flex: 1 }}
          />
          <Button
            label="Go Lifetime"
            kind="secondary"
            onPress={() => router.push({ pathname: '/paywall', params: { from: 'trial' } })}
            style={{ flex: 1 }}
          />
        </View>
      </Card>
    );
  if (plan.kind === 'gift')
    return (
      <Card style={{ gap: 12 }}>
        <Row
          icon="gift"
          title="Unlimited, on us"
          body={`Free until ${day(plan.endsAt)}, thanks to the friends you invited. Each new friend adds a month.`}
        />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            label="Invite friends"
            kind="secondary"
            onPress={() => router.push('/give')}
            style={{ flex: 1 }}
          />
          <Button
            label="See plans"
            kind="secondary"
            onPress={() => router.push({ pathname: '/paywall', params: { from: 'packs' } })}
            style={{ flex: 1 }}
          />
        </View>
      </Card>
    );
  const days = trialDays();
  // The pitch is the real gap: how many guides they can open against how many there are.
  const all = guideCount('large');
  const have = guideCount(plan.kind === 'medium' ? 'medium' : 'small');
  const more = (all - have).toLocaleString();
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', lineHeight: 27 }}>
          {plan.keeps
            ? 'Your membership has ended'
            : `You have ${have.toLocaleString()} of ${all.toLocaleString()} guides`}
        </Text>
        {!plan.keeps && (
          <View style={[s.barBg, { backgroundColor: t.soft }]}>
            <View
              style={[
                s.bar,
                {
                  width: `${Math.max(3, Math.round((have / all) * 100))}%`,
                  backgroundColor: t.sun,
                },
              ]}
            />
          </View>
        )}
        <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
          {plan.kind === 'medium'
            ? `Medium is yours for good. Unlimited opens the other ${more}, and Lifetime is ${priceOf('lifetimeUpgrade')} for you, not ${priceOf('lifetime')}.`
            : plan.keeps
              ? 'Everything you saved still works. Rejoin to save new guides and more maps.'
              : `Unlimited opens the other ${more}: medical care, food, repairs and more. Plus as many offline maps as you like.`}
        </Text>
      </View>
      <Button
        label={days > 0 ? `Try Unlimited free for ${days} days` : 'See Unlimited'}
        onPress={() => openPaywall('packs')}
      />
    </Card>
  );
}

const PREVIOUS: Record<PackId, PackId | undefined> = {
  small: undefined,
  medium: 'small',
  large: 'medium',
};
const PREVIOUS_NAME: Record<PackId, string> = { small: '', medium: 'Small', large: 'Medium' };

// Plain words for each pack: who it is for, then what is in it. (The catalog carries its own
// summaries too; these are the ones people read here.)
// What each size lets you do. Plain outcomes, three or four lines, no numbers.
const CAN_DO: Record<PackId, string[]> = {
  small: [
    'Stop bleeding, do CPR and treat burns',
    'Make water safe to drink',
    'Stay warm, build a fire and a shelter',
  ],
  medium: [
    'Everything in Small',
    'Grow, store and cook your own food',
    'Fix what breaks and keep the lights on',
    'Army and FEMA survival manuals',
  ],
  large: [
    'Everything in Medium',
    'Deeper medical care for when no doctor is coming',
    'Build and repair with hand tools',
    'Whole books, like the Army Ranger medic handbook',
  ],
};

const PACK_COPY: Record<PackId, { goodFor: string; about: string }> = {
  small: {
    goodFor: 'For the first few days',
    about:
      'The must-haves: first aid, safe water, fire, shelter and a basic kit, plus 1 offline map. Small enough for any phone.',
  },
  medium: {
    goodFor: 'For weeks with no power or shops',
    about:
      'How to keep going on your own: grow and store food, find and clean water, stay clean and well, fix what breaks, and use a radio. Comes with Army and FEMA survival manuals. A lighter download than Large.',
  },
  large: {
    goodFor: 'For a year or more',
    about:
      'Our whole library. Deeper medical care for when no doctor is coming, building and repairs with hand tools, and hundreds more guides on growing, storing and cooking food.',
  },
};

const PROMISES: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  title: string;
  body: string;
}[] = [
  {
    icon: 'shield-check',
    title: 'Yours to keep',
    body: 'What you save as a paying member stays on your phone and works offline, even if you cancel. Or pay once for Lifetime and never think about it again.',
  },
  {
    icon: 'wifi-off',
    title: 'Works with no signal',
    body: 'Once a pack is saved, every guide opens with no internet, no cell service and no power grid.',
  },
  {
    icon: 'refresh',
    title: 'New guides as we add them',
    body: 'Unlimited includes every guide we add and every improvement to the old ones.',
  },
  {
    icon: 'book-check',
    title: 'From sources you can trust',
    body: 'Guides come from the US Army, FEMA, the CDC, the USDA, the Peace Corps and other open sources. See them all in Settings, under Sources.',
  },
];

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 14, paddingBottom: 36 },
  h1: { fontSize: 26, fontWeight: '800', lineHeight: 32 },
  card: { padding: 0, overflow: 'hidden' },
  inner: { padding: 16, gap: 12 },
  art: { width: '100%', overflow: 'hidden' },
  ribbon: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  size: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 2.5,
  },
  sizeArt: { width: 36, height: 38 },
  inside: { borderTopWidth: 1, paddingTop: 14, gap: 14 },
  badge: { paddingHorizontal: 9, paddingVertical: 2, borderRadius: 999 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  packArt: { width: 44, height: 47 },
  title: { fontSize: 22, fontWeight: '800', lineHeight: 27 },
  label: { fontSize: 16, fontWeight: '800' },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  barBg: { height: 12, borderRadius: 6, overflow: 'hidden' },
  stoppedRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bar: { height: 12, borderRadius: 6 },
  doneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  promise: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  promiseIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
