// The React Compiler skips this file: it reads prices, the trial and the catalog straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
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
  View,
} from 'react-native';
import { Heading, Row, Rows, Sheet } from '../components/blocks';
import { Button, Card, ColorIcon, Text } from '../components/ui';
import { openPaywall } from '../lib/paywall';
import { openRedeem } from '../lib/share';
import { formatBytes, getCatalog, itemsForPack, packBytes, PackId } from '../lib/catalog';
import { freeSpaceBytes, remainingBytes } from '../lib/library';
import { useLibrary, useProgress } from '../lib/LibraryContext';
import {
  initPurchases,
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
  // Right after getting Unlimited the big one opens by itself: saving it is the next thing to do.
  const [open, setOpen] = useState(size === 'large');
  const look = (id: PackId) => {
    setSel(id);
    setOpen(true);
  };
  const selCurrent = state.pack === sel;
  const selLocked = needsUnlock(sel);
  const selDone = selCurrent && state.complete && remainingBytes(sel) === 0;

  const saved = selDone;
  const have = guideCount(state.pack ?? 'small');
  const ready = !!state.pack && state.complete && remainingBytes(state.pack) === 0;
  const now = catalog.packs.find((p) => p.id === state.pack);

  // What the phone has right now, and the one thing to do about it if it isn't finished.
  const status = (
    <Card style={{ gap: 14 }}>
      <View style={s.status}>
        <ColorIcon name="books" size={62} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', lineHeight: 28 }}>
            {!state.pack
              ? 'Nothing saved yet'
              : downloading
                ? `Saving, ${pct}%`
                : ready
                  ? `${have.toLocaleString()} guides saved`
                  : 'Not all saved yet'}
          </Text>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
            {!state.pack
              ? 'Pick a size below while you have internet.'
              : downloading && progress
                ? `${formatBytes(progress.doneBytes + progress.currentBytes)} of ${formatBytes(progress.totalBytes)}`
                : ready
                  ? 'They all open with no signal.'
                  : `${formatBytes(remainingBytes(state.pack))} left to save.`}
          </Text>
        </View>
      </View>
      {!!state.pack && !ready && (
        <View style={[s.barBg, { backgroundColor: t.soft }]}>
          <View
            style={[
              s.bar,
              { width: `${downloading ? pct : savedPct}%`, backgroundColor: t.accent },
            ]}
          />
        </View>
      )}
      {downloading ? (
        <>
          {Platform.OS === 'ios' && (
            <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
              You can lock your phone or use other apps. Saving keeps going.
            </Text>
          )}
          <Button label="Pause" kind="secondary" icon="pause" onPress={pause} />
        </>
      ) : state.pack && !ready ? (
        <>
          {lastFailed.length > 0 && (
            <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
              A few guides didn’t save, most likely a shaky connection. Nothing is lost.
            </Text>
          )}
          <Button
            icon="download"
            label={state.complete ? 'Get the latest guides' : 'Finish saving'}
            onPress={() => choose(state.pack!)}
          />
        </>
      ) : null}
    </Card>
  );

  const sizes = (
    <>
      <Heading>{state.pack ? 'Save more or fewer' : 'Pick a size'}</Heading>
      <Rows>
        {catalog.packs.map((p) => {
          const mine = state.pack === p.id;
          return (
            <Pressable
              key={p.id}
              onPress={() => look(p.id)}
              accessibilityRole="button"
              accessibilityLabel={`${p.title}, ${guideCount(p.id)} guides. See what’s inside.`}
              style={({ pressed }) => [s.size, pressed && { opacity: 0.6 }]}
            >
              <Image source={PACK_ART[p.id]} style={s.sizeArt} resizeMode="contain" />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', lineHeight: 22 }}>
                  {p.title}
                </Text>
                <Text style={{ color: t.muted, fontSize: 15, lineHeight: 20 }}>
                  {guideCount(p.id).toLocaleString()} guides, {formatBytes(packBytes(p.id))}
                </Text>
              </View>
              {mine ? (
                <Ionicons name="checkmark-circle" size={26} color={t.accent} />
              ) : (
                <Ionicons name="chevron-forward" size={20} color={t.muted} />
              )}
            </Pressable>
          );
        })}
      </Rows>
      {Number.isFinite(free) && (
        <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
          Your phone has {formatBytes(free)} free.
        </Text>
      )}
    </>
  );

  const rest = (
    <>
      <PlanPart plan={plan} />
      {(tier !== 'large' || !!state.pack) && <Heading>Manage</Heading>}
      <Rows>
        {tier !== 'large' && (
          <Row
            art="shield"
            title="Already bought Unlimited?"
            sub="Bring it back on this phone"
            onPress={restorePurchase}
          />
        )}
        {tier !== 'large' && (
          <Row art="gift" title="Got a code?" sub="Use it here" onPress={() => openRedeem()} />
        )}
        {!!state.pack && (
          <Row
            art="trash"
            title="Delete all guides"
            sub="Frees up space on this phone"
            onPress={() =>
              Alert.alert('Delete all guides?', 'You’ll need internet to save them again.', [
                { text: 'Keep them', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: removeAll },
              ])
            }
          />
        )}
      </Rows>
      {TEST_MODE && (
        <Text
          style={{ color: t.warn, fontSize: 15 }}
          onPress={tier !== 'free' ? resetForTesting : undefined}
        >
          Test mode (web preview): nobody is charged.
          {tier !== 'free' ? ' Tap here to go back to the free plan.' : ''}
        </Text>
      )}
    </>
  );

  // One size up close: what it lets you do, and the button that gets it.
  const inside = (
    <Sheet open={open} onClose={() => setOpen(false)}>
      <View style={s.status}>
        <Image source={PACK_ART[sel]} style={{ width: 58, height: 62 }} resizeMode="contain" />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 25, fontWeight: '800', lineHeight: 31 }}>
            {selPack?.title}
          </Text>
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 23 }}>{GOOD_FOR[sel]}</Text>
        </View>
      </View>
      <Inside key={sel} sel={sel} />
      {saved ? (
        <View style={[s.doneRow, { backgroundColor: t.soft }]}>
          <Ionicons name="checkmark-circle" size={22} color={t.good} />
          <Text style={{ color: t.good, fontWeight: '700', fontSize: 16, flex: 1 }}>
            On your phone and ready offline
          </Text>
        </View>
      ) : (
        <Button
          label={
            selLocked
              ? trialDays() > 0
                ? `Try it free for ${trialDays()} days`
                : 'Get it with Unlimited'
              : downloading && selCurrent
                ? 'Saving now'
                : `${selCurrent ? 'Finish saving' : 'Save it'} (${formatBytes(remainingBytes(sel))})`
          }
          disabled={!selLocked && downloading}
          onPress={() => {
            setOpen(false);
            if (selLocked) openPaywall('packs');
            else choose(sel);
          }}
        />
      )}
    </Sheet>
  );

  // Open like a book: what you have and the sizes on the left page, your plan on the right.
  if (book)
    return (
      <>
        <Book
          left={
            <BookPage safe={false} pad={18} top={8} contentContainerStyle={{ gap: 12 }}>
              {status}
              {sizes}
            </BookPage>
          }
          right={
            <BookPage safe={false} pad={18} top={8} contentContainerStyle={{ gap: 12 }}>
              {rest}
            </BookPage>
          }
        />
        {inside}
      </>
    );

  return (
    <>
      <ScrollView bounces={false} style={{ flex: 1 }} contentContainerStyle={s.wrap}>
        {status}
        {sizes}
        {rest}
      </ScrollView>
      {inside}
    </>
  );
}

/** What a size lets you do, in plain promises. Topic counts sit behind one link. */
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
  return (
    <View style={{ gap: 14, paddingVertical: 6 }}>
      {CAN_DO[sel].map((line) => (
        <View key={line} style={{ flexDirection: 'row', gap: 12 }}>
          <Ionicons name="checkmark-circle" size={24} color={t.accent} />
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, flex: 1 }}>{line}</Text>
        </View>
      ))}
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
      {open &&
        topics.map((tp) => (
          <View key={tp.id} style={{ flexDirection: 'row', gap: 12 }}>
            <Text style={{ color: t.text, fontSize: 16, flex: 1 }}>{tp.title}</Text>
            <Text style={{ color: t.text, fontSize: 16 }}>{tp.count.toLocaleString()}</Text>
          </View>
        ))}
    </View>
  );
}

const MANAGE_URL = 'https://apps.apple.com/account/subscriptions';
const day = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });

/** Where this person stands: free, trial, yearly, lifetime, or an earlier pack. */
function PlanPart({ plan }: { plan: Plan }) {
  const t = useTheme();
  const seePlans = () => router.push({ pathname: '/paywall', params: { from: 'packs' } });
  if (plan.kind === 'lifetime')
    return (
      <>
        <Heading>Your plan</Heading>
        <Rows>
          <Row
            art="shield"
            title="Unlimited, for life"
            sub="Every guide and map is yours. Nothing more to pay."
            end={<Ionicons name="checkmark-circle" size={26} color={t.accent} />}
          />
        </Rows>
      </>
    );
  if (plan.kind === 'yearly')
    return (
      <>
        <Heading>Your plan</Heading>
        <Rows>
          <Row
            art="shield"
            title={plan.trial ? 'Unlimited, free trial' : 'Unlimited, by the year'}
            sub={
              plan.trial
                ? `Free until ${day(plan.endsAt)}. Then ${priceOf('yearly')} a year unless you cancel before that.`
                : `Renews ${day(plan.endsAt)} at ${priceOf('yearly')}. What you save stays yours even if you cancel.`
            }
            end={<View />}
          />
          <Row
            art="calendar"
            title="Change or cancel"
            sub="Opens your App Store subscriptions"
            onPress={() => Linking.openURL(MANAGE_URL).catch(() => {})}
          />
          <Row
            art="cash"
            title="Pay once instead"
            sub="Own it for life"
            onPress={() => router.push({ pathname: '/paywall', params: { from: 'trial' } })}
          />
        </Rows>
      </>
    );
  if (plan.kind === 'gift')
    return (
      <>
        <Heading>Your plan</Heading>
        <Rows>
          <Row
            art="gift"
            title="Unlimited, on us"
            sub={`Free until ${day(plan.endsAt)}, thanks to the friends you invited.`}
            end={<View />}
          />
          <Row
            art="family"
            title="Invite more friends"
            sub="Each one adds a month"
            onPress={() => router.push('/give')}
          />
          <Row art="cash" title="See the plans" onPress={seePlans} />
        </Rows>
      </>
    );
  const days = trialDays();
  // The pitch is the real gap: how many guides they can open against how many there are.
  const all = guideCount('large');
  const more = (all - guideCount(plan.kind === 'medium' ? 'medium' : 'small')).toLocaleString();
  return (
    <>
      <Heading>Your plan</Heading>
      <Card style={{ gap: 12 }}>
        <Text style={{ color: t.text, fontSize: 20, fontWeight: '800', lineHeight: 26 }}>
          {plan.keeps ? 'Your membership has ended' : `Unlimited adds ${more} more guides`}
        </Text>
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
          {plan.kind === 'medium'
            ? `Medium is yours for good. Lifetime is ${priceOf('lifetimeUpgrade')} for you, not ${priceOf('lifetime')}.`
            : plan.keeps
              ? 'Everything you saved still works. Rejoin to save new guides and more maps.'
              : 'Deeper medical care, growing food, repairs, and as many offline maps as you like.'}
        </Text>
        <Button
          label={days > 0 ? `Try Unlimited free for ${days} days` : 'See Unlimited'}
          onPress={() => openPaywall('packs')}
        />
      </Card>
    </>
  );
}

const GOOD_FOR: Record<PackId, string> = {
  small: 'For the first few days',
  medium: 'For weeks with no power or stores',
  large: 'For a year or more',
};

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

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 18, paddingTop: 10, gap: 12, paddingBottom: 40 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  size: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 64, paddingVertical: 9 },
  sizeArt: { width: 46, height: 48 },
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
});
