// The React Compiler skips this file: it reads prices, the trial and the catalog straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

// The friendly "there's more" card and its smaller cousins. They show what Unlimited adds
// (real numbers and real books from the catalog) and open the paywall, each telling it where
// it was tapped so the paywall's headline fits. Never shown to people who have everything.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Image, Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { openPaywall, PaywallSource } from '../lib/paywall';
import { guideCount } from '../lib/card-tiers';
import { useLibrary } from '../lib/LibraryContext';
import { dismissGiftEnded, priceOf, trialDays, usePlan, useTier } from '../lib/purchases';
import { usePicture } from '../lib/pictures';
import { useTheme } from '../lib/theme';
import { Pitch, pitchFor } from '../lib/upgrade';
import { AppIcon, Button, Card, Gradient, Text } from './ui';
import { guidePicture, Picture } from './blocks';

export const UPGRADE_ART = {
  medium: require('../../assets/illustrations/upgrade-medium.png'),
  large: require('../../assets/illustrations/upgrade-large.png'),
} as const;
const MORE_GUIDES_ART = require('../../assets/illustrations/more-guides.png');

// One plain sentence on what the full library is for.
const WHY =
  'Your free guides cover the first few days. Unlimited covers the long haul: deeper medical care, growing and storing food, building and repairs. With whole books like:';

/** "Get the whole library: 3,424 more guides" */
export function headline(p: Pitch) {
  return `Get the whole library: ${p.extra.toLocaleString()} more guides`;
}

/** "7 days free, then $19.99 a year" / "$19.99 a year, or $49.99 once" */
export function priceLine() {
  const days = trialDays();
  return days > 0
    ? `${days} days free, then ${priceOf('yearly')} a year`
    : `${priceOf('yearly')} a year, or pay once`;
}

/** What the button that opens the paywall says. */
export const tryLabel = () => {
  const days = trialDays();
  return days > 0 ? `Try free for ${days} days` : 'See Unlimited';
};

/**
 * The big card with the illustration (home screen). `onNotNow` adds a quiet "Not now" so it
 * can be put away.
 */
export function UpgradeCard(props: { onNotNow?: () => void; from?: PaywallSource }) {
  const t = useTheme();
  const art = usePicture(UPGRADE_ART.large);
  // Home has 20pt margins; the picture fills the card's width.
  const { width } = useWindowDimensions();
  const tier = useTier();
  const p = pitchFor(tier);
  if (!p || p.extra === 0) return null;
  const go = () => openPaywall(props.from ?? 'home');
  return (
    <Card style={s.card}>
      <Pressable
        onPress={go}
        accessibilityRole="button"
        accessibilityLabel={`${headline(p)}. ${priceLine()}.`}
        style={({ pressed }) => pressed && { opacity: 0.9 }}
      >
        <View style={[s.art, { height: Math.round((Math.min(width, 700) - 40) * 0.56) }]}>
          <Image source={art} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        </View>
        <View style={s.body}>
          <View style={[s.pill, { backgroundColor: t.soft }]}>
            <AppIcon name="star-four-points" size={15} color={t.accent} />
            <Text style={{ color: t.accent, fontSize: 15, fontWeight: '700' }}>{priceLine()}</Text>
          </View>
          <Text style={[s.h, { color: t.text }]}>{headline(p)}</Text>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>{WHY}</Text>
          <Highlights p={p} />
        </View>
      </Pressable>
      <View style={[s.body, { paddingTop: 0 }]}>
        <Button label={tryLabel()} onPress={go} />
        {props.onNotNow && (
          <Button label="Not now" kind="quiet" onPress={props.onNotNow} style={s.notNow} />
        )}
      </View>
    </Card>
  );
}

const DAY_MS = 24 * 3600 * 1000;
const MANAGE_URL = 'https://apps.apple.com/account/subscriptions';

/**
 * The reminder we promise on the paywall: in the last days of a free trial, Home says when
 * it ends, what it will cost, and how to cancel. Nothing shows the rest of the time.
 */
export function TrialBanner() {
  const t = useTheme();
  const plan = usePlan();
  if (!plan.trial || !plan.endsAt) return null;
  const left = plan.endsAt - Date.now();
  if (left > 2.5 * DAY_MS || left < 0) return null;
  const days = Math.max(1, Math.round(left / DAY_MS));
  const when = new Date(plan.endsAt).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <AppIcon name="bell-ring" size={24} color={t.accent} />
        <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', flex: 1 }}>
          Your free trial ends {days === 1 ? 'tomorrow' : `in ${days} days`}
        </Text>
      </View>
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
        On {when} your first year of Unlimited starts at {priceOf('yearly')}. Nothing to do if you
        want to stay. To stop, cancel before then and you pay nothing.
      </Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button
          label="Manage"
          kind="secondary"
          onPress={() => Linking.openURL(MANAGE_URL)}
          style={{ flex: 1 }}
        />
        <Button label="Go Lifetime" onPress={() => openPaywall('trial')} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}

/**
 * The same kind of reminder for free months earned by inviting friends (Troy, 2026-12-11):
 * a heads-up in the last days, and for a week after they end, a note that what was saved is
 * locked until they get Unlimited. Nothing shows the rest of the time.
 */
export function GiftBanner() {
  const t = useTheme();
  const plan = usePlan();
  const now = Date.now();
  const ending = plan.kind === 'gift' && plan.endsAt - now <= 2.5 * DAY_MS;
  // If a trial also ended unpaid, TrialOverBanner already says it: one card, not two.
  const ended = !plan.trialOver && plan.giftEndedAt > 0 && now - plan.giftEndedAt < 7 * DAY_MS;
  if (!ending && !ended) return null;
  const days = Math.max(1, Math.round((plan.endsAt - now) / DAY_MS));
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <AppIcon name={ended ? 'lock' : 'bell-ring'} size={24} color={t.accent} />
        <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', flex: 1 }}>
          {ended
            ? 'Your free months ended'
            : `Your free months end ${days === 1 ? 'tomorrow' : `in ${days} days`}`}
        </Text>
        {ended ? (
          <Pressable
            onPress={dismissGiftEnded}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <AppIcon name="close" size={20} color={t.text} />
          </Pressable>
        ) : null}
      </View>
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
        {ended
          ? 'The Unlimited guides you saved are locked. Get Unlimited to open them again.'
          : 'After that, the Unlimited guides you saved lock. Get Unlimited to keep them open.'}
      </Text>
      <Button label="Get Unlimited" onPress={() => openPaywall('home')} />
    </Card>
  );
}

/**
 * After a free trial (or a free month) ends without paying, the guides it opened lock again.
 * Home says so plainly and offers the way back. Paying members never see this: what they
 * saved stays open.
 */
export function TrialOverBanner() {
  const t = useTheme();
  const plan = usePlan();
  if (!plan.trialOver) return null;
  const locked = guideCount('large') - guideCount(plan.tier === 'medium' ? 'medium' : 'small');
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <AppIcon name="lock" size={24} color={t.accent} />
        <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', flex: 1 }}>
          Your free time with Unlimited ended
        </Text>
      </View>
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
        {locked.toLocaleString()} guides are locked again. Your free guides still work. Get
        Unlimited to open the rest and keep them.
      </Text>
      <Button label="Get them back" onPress={() => openPaywall('trial')} />
    </Card>
  );
}

/** A few real books from the bigger pack, so the value is concrete. */
export function Highlights({ p }: { p: Pick<Pitch, 'highlights'> }) {
  const t = useTheme();
  if (p.highlights.length === 0) return null;
  return (
    <View style={{ gap: 6 }}>
      {p.highlights.map((h) => (
        <View key={h} style={s.hl}>
          <AppIcon name="book-open-variant" size={18} color={t.accent} />
          <Text style={{ color: t.text, fontSize: 16, flex: 1 }} numberOfLines={2}>
            {h}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** The biggest topics in the bigger pack, with how many guides each adds. */
export function Chips({
  p,
  max = 4,
  plus = true,
}: {
  p: Pick<Pitch, 'topics'>;
  max?: number;
  plus?: boolean;
}) {
  const t = useTheme();
  return (
    <View style={s.chips}>
      {p.topics.slice(0, max).map((tp) => (
        <View key={tp.id} style={[s.chip, { backgroundColor: t.bg, borderColor: t.border }]}>
          <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>
            {plus ? '+' : ''}
            {tp.count.toLocaleString()}{' '}
            <Text style={{ color: t.text, fontSize: 15, fontWeight: '400' }}>{tp.title}</Text>
          </Text>
        </View>
      ))}
    </View>
  );
}

/**
 * The short reminder: one slim, bright row near the top of Home and on the guides pages, so
 * the bigger packs are never out of sight. Just a picture and one line (Troy: no small print
 * under it). Always there for people who don't own everything.
 */
export function UpgradeNudge(props: { where: 'home' | 'guides'; from?: PaywallSource }) {
  const t = useTheme();
  const tier = useTier();
  const waiting = useWaiting();
  const p = pitchFor(tier);
  if (waiting > 0) {
    const n = waiting.toLocaleString();
    const line =
      props.where === 'home'
        ? `Save your ${n} guides`
        : `You have Unlimited\nSave up to ${n} more guides`;
    return (
      <Pressable
        onPress={() => router.push('/packs')}
        accessibilityRole="button"
        accessibilityLabel={`${line.replace('\n', '. ')}. Opens My library.`}
        style={({ pressed }) => [
          s.nudge,
          pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
        ]}
      >
        <Gradient hue="green" />
        <Image source={MORE_GUIDES_ART} style={s.nudgeArt} resizeMode="contain" />
        <Text
          style={{
            color: '#FFFFFF',
            // The two-line version is longer, so it runs a touch smaller to stay on two lines.
            fontSize: props.where === 'home' ? 17 : 16,
            fontWeight: '800',
            lineHeight: 22,
            flex: 1,
          }}
        >
          {line}
        </Text>
        <View style={[s.nudgeGo, { backgroundColor: '#FFFFFF' }]}>
          <Ionicons name="arrow-down" size={18} color="#109060" />
        </View>
      </Pressable>
    );
  }
  if (!p || p.extra === 0) return null;
  // Say what it is and that it's free to try: "Want more guides?" alone never named the offer.
  const days = trialDays();
  const offer = days > 0 ? `Try Unlimited free for ${days} days` : 'Get Unlimited';
  const title =
    props.where === 'home'
      ? days > 0
        ? 'Try Unlimited free'
        : offer
      : `Want more guides?\n${offer}`;
  return (
    <Pressable
      onPress={() => openPaywall(props.from ?? (props.where === 'home' ? 'home' : 'topic'))}
      accessibilityRole="button"
      accessibilityLabel={`${title.replace('\n', ' ')} See Unlimited.`}
      style={({ pressed }) => [s.nudge, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}
    >
      {/* Bright green, like the other colored widgets, so it reads as an offer, not an alarm. */}
      <Gradient hue="green" />
      <Image source={MORE_GUIDES_ART} style={s.nudgeArt} resizeMode="contain" />
      <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '800', lineHeight: 22, flex: 1 }}>
        {title}
      </Text>
      <View style={[s.nudgeGo, { backgroundColor: '#FFFFFF' }]}>
        <Ionicons name="chevron-forward" size={18} color="#109060" />
      </View>
    </Pressable>
  );
}

/**
 * Guides this person already has the right to (Unlimited, or a free trial of it) but has not
 * saved to the phone yet. Until they are saved they do nothing offline, and a trial that was
 * never filled up feels the same as the free plan. 0 for everyone else.
 */
function useWaiting(): number {
  const tier = useTier();
  const { state, downloading } = useLibrary();
  if (tier !== 'large' || !state.pack || state.pack === 'large' || downloading) return 0;
  return Math.max(0, guideCount('large') - guideCount(state.pack));
}

/** The guides whose pictures show on that card. All three need Unlimited. */
const HERO_GUIDES = ['flat-tire', 'solar-phone', 'camp-sleep'];

/**
 * The upgrade card at the top of Home for people on the free plan: how many guides they have
 * out of the whole library, and one green button. Calm on purpose: no meter (the plan card
 * right under it has one) and no loud colors.
 */
export function UpgradeHero(props: { from?: PaywallSource; /** Words only. */ plain?: boolean }) {
  const t = useTheme();
  const tier = useTier();
  const waiting = useWaiting();
  const p = pitchFor(tier);
  if (waiting > 0)
    return (
      <Card
        onPress={() => router.push('/packs')}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: t.text, fontWeight: '800', fontSize: 18, lineHeight: 23 }}>
            You have Unlimited
          </Text>
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>
            {waiting.toLocaleString()} guides are waiting.
          </Text>
        </View>
        <View style={[s.heroPill, { backgroundColor: t.accent }]}>
          <Text style={{ color: t.accentText, fontWeight: '800', fontSize: 15 }}>Save them</Text>
        </View>
      </Card>
    );
  if (!p || p.extra === 0) return null;
  const days = trialDays();
  const all = guideCount('large');
  const have = all - p.extra;
  return (
    <Card
      onPress={() => openPaywall(props.from ?? 'home')}
      style={{ padding: 0, overflow: 'hidden' }}
    >
      {/* A look at what is inside, from guides that really are in Unlimited. */}
      {!props.plain && (
        <View style={{ flexDirection: 'row', gap: 2 }}>
          {HERO_GUIDES.map((id) => (
            <Picture key={id} source={guidePicture(id)} style={{ flex: 1, borderRadius: 0 }} />
          ))}
        </View>
      )}
      <View style={s.heroRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: t.text, fontWeight: '800', fontSize: 18, lineHeight: 23 }}>
            {have.toLocaleString()} of {all.toLocaleString()} guides
          </Text>
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>
            Get the other {p.extra.toLocaleString()} too.
          </Text>
        </View>
        <View style={[s.heroPill, { backgroundColor: t.accent }]}>
          <Text style={{ color: t.accentText, fontWeight: '800', fontSize: 16 }}>
            {days > 0 ? 'Try for free' : 'Get it'}
          </Text>
        </View>
      </View>
    </Card>
  );
}

/** A one-line version for the bottom of a topic list: "412 more guides on this topic". */
export function UpgradeRow(props: { count: number; from?: PaywallSource }) {
  const t = useTheme();
  const art = usePicture(UPGRADE_ART.large);
  const tier = useTier();
  const p = pitchFor(tier);
  if (!p || props.count === 0) return null;
  const days = trialDays();
  return (
    <Card onPress={() => openPaywall(props.from ?? 'topic')} style={s.row}>
      <Image source={art} style={s.thumb} resizeMode="cover" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '800', lineHeight: 22 }}>
          {props.count.toLocaleString()} more {props.count === 1 ? 'guide' : 'guides'} on this topic
        </Text>
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>
          {days > 0
            ? `They come with Unlimited. Try it free for ${days} days.`
            : `They come with Unlimited, ${priceOf('yearly')} a year or pay once.`}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={t.accent} />
    </Card>
  );
}

const s = StyleSheet.create({
  card: { padding: 0, overflow: 'hidden', gap: 0 },
  art: { width: '100%', overflow: 'hidden' },
  body: { padding: 16, gap: 10 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  h: { fontSize: 22, fontWeight: '800', lineHeight: 27 },
  hl: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  notNow: { marginTop: -4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 64, height: 48, borderRadius: 10 },
  nudge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#109060',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  nudgeArt: { width: 44, height: 44 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, paddingLeft: 16 },
  heroPill: { paddingVertical: 12, paddingHorizontal: 18, borderRadius: 999 },
  nudgeGo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
