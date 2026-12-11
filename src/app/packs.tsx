import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo } from 'react';
import {
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { AppIcon, Button, Card, Text } from '../components/ui';
import { openPaywall } from '../lib/paywall';
import { openRedeem } from '../lib/share';
import { Chips, Highlights, UPGRADE_ART } from '../components/UpgradeCard';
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
import { useTheme } from '../lib/theme';
import { pitchFor, whatPackAdds } from '../lib/upgrade';

const PACK_ART = {
  small: require('../../assets/illustrations/pack-small.png'),
  medium: require('../../assets/illustrations/pack-medium.png'),
  large: require('../../assets/illustrations/pack-large.png'),
} as const;

// Leave some room so the phone itself keeps working after the download.
const SAFETY_MARGIN = 500 * 1024 * 1024;

export default function Packs() {
  const t = useTheme();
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

  const pitch = pitchFor(tier);
  // The picture fills the card's width (page padding is 18 on each side).
  const artHeight = Math.round((Math.min(width, 700) - 36) * 0.56);
  const onPhone = state.pack ? catalog.packs.find((p) => p.id === state.pack) : undefined;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={s.wrap}>
      {/* Where you stand, in one glance. */}
      <View style={{ gap: 4, marginBottom: 2 }}>
        <Text style={[s.h1, { color: t.text }]}>
          {onPhone ? `The ${onPhone.title} pack is on your phone` : 'Pick your pack'}
        </Text>
        <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
          {onPhone
            ? 'Bigger packs include everything in the smaller ones. Pick the size that fits your phone.'
            : 'Save one while you have internet and it works anywhere after that. Bigger packs include everything in the smaller ones.'}
          {Number.isFinite(free) ? ` Your phone has ${formatBytes(free)} of free space.` : ''}
        </Text>
      </View>

      <PlanCard plan={plan} />

      {catalog.packs.map((p) => {
        const isCurrent = state.pack === p.id;
        const count = itemsForPack(p.id).length;
        const locked = needsUnlock(p.id);
        const done = isCurrent && state.complete && remainingBytes(p.id) === 0;
        // The next pack up gets the spotlight: the picture, and real books you'd get.
        const featured = pitch?.target === p.id;
        const adds = whatPackAdds(p.id, PREVIOUS[p.id]);
        return (
          <Card
            key={p.id}
            style={[
              s.card,
              {
                borderWidth: 2,
                borderColor: isCurrent ? t.accent : featured ? t.sun : t.card,
              },
            ]}
          >
            {featured && (
              <View>
                <View style={[s.art, { height: artHeight }]}>
                  <Image
                    source={UPGRADE_ART[p.id as 'medium' | 'large']}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="cover"
                  />
                </View>
                <View style={[s.ribbon, { backgroundColor: t.sun }]}>
                  <AppIcon name="star-four-points" size={15} color="#3A2A00" />
                  <Text style={{ color: '#3A2A00', fontSize: 15, fontWeight: '700' }}>
                    Unlimited
                  </Text>
                </View>
              </View>
            )}
            <View style={s.inner}>
              <View style={s.cardHead}>
                <Image source={PACK_ART[p.id]} style={s.packArt} />
                <View style={{ flex: 1 }}>
                  <Text style={[s.title, { color: t.text }]}>{p.title}</Text>
                  <Text style={{ color: t.text, fontSize: 15 }}>
                    {count.toLocaleString()} guides · {formatBytes(packBytes(p.id))}
                  </Text>
                </View>
                <PriceTag pack={p.id} locked={locked} />
              </View>

              <View style={{ gap: 2 }}>
                {!!PACK_COPY[p.id] && (
                  <Text style={{ color: t.accent, fontSize: 16, fontWeight: '700' }}>
                    {PACK_COPY[p.id].goodFor}
                  </Text>
                )}
                <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
                  {PACK_COPY[p.id]?.about ?? p.summary}
                </Text>
              </View>

              {adds.topics.length > 0 && (
                <View style={{ gap: 8 }}>
                  <Text style={[s.label, { color: t.text }]}>
                    {PREVIOUS[p.id]
                      ? `Everything in ${PREVIOUS_NAME[p.id]}, plus ${adds.extra.toLocaleString()} more guides`
                      : 'What’s inside'}
                  </Text>
                  <Chips p={adds} max={featured ? 6 : 4} plus={!!PREVIOUS[p.id]} />
                </View>
              )}
              {featured && adds.highlights.length > 0 && (
                <View style={{ gap: 8 }}>
                  <Text style={[s.label, { color: t.text }]}>Whole books inside, like</Text>
                  <Highlights p={adds} />
                </View>
              )}

              {isCurrent && downloading && progress ? (
                <View style={{ gap: 8 }}>
                  <View style={[s.barBg, { backgroundColor: t.soft }]}>
                    <View style={[s.bar, { width: `${pct}%`, backgroundColor: t.accent }]} />
                  </View>
                  <Text
                    style={{ color: t.text, fontSize: 15, fontWeight: '700' }}
                    numberOfLines={1}
                  >
                    {pct}% saved · {formatBytes(progress.doneBytes + progress.currentBytes)} of{' '}
                    {formatBytes(progress.totalBytes)}
                  </Text>
                  <Button label="Pause" onPress={pause} kind="secondary" />
                </View>
              ) : done ? (
                <View style={[s.doneRow, { backgroundColor: t.soft }]}>
                  <Ionicons name="checkmark-circle" size={22} color={t.good} />
                  <Text style={{ color: t.good, fontWeight: '700', fontSize: 16, flex: 1 }}>
                    On your phone and ready offline
                  </Text>
                </View>
              ) : isCurrent ? (
                <Button
                  label={
                    state.complete
                      ? `Get the latest guides (${formatBytes(remainingBytes(p.id))})`
                      : 'Finish saving'
                  }
                  onPress={() => choose(p.id)}
                />
              ) : locked ? (
                <Button
                  label={
                    trialDays() > 0
                      ? `Unlock with Unlimited · ${trialDays()} days free`
                      : 'Unlock with Unlimited'
                  }
                  onPress={() => openPaywall('packs')}
                  kind={featured ? 'primary' : 'secondary'}
                />
              ) : (
                <Button
                  label={`Save ${p.title} to my phone`}
                  onPress={() => choose(p.id)}
                  disabled={downloading}
                  // A pack they paid for but haven't saved yet is the main thing to do here.
                  kind={state.pack && p.id === 'small' ? 'secondary' : 'primary'}
                />
              )}
            </View>
          </Card>
        );
      })}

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
    </ScrollView>
  );
}

/** Top right of each pack: Free, part of Unlimited, or already yours. */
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
  const days = trialDays();
  // The pitch is the real gap: how many guides they can open against how many there are.
  const all = itemsForPack('large').length;
  const have = itemsForPack(plan.kind === 'medium' ? 'medium' : 'small').length;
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
    body: 'Guides come from the US Army, FEMA, the CDC, the USDA, the Peace Corps and other open sources. See them all under More.',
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
