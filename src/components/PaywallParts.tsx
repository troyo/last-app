// The pieces of the paywall that belong to one moment: the free next to Unlimited table at the
// end of setup, the second map, the locked guide, the sheet after backing out of the payment
// sheet, and the page right after starting. The screen itself is src/app/paywall.tsx and the
// rules for when each one shows are in src/lib/paywall.ts.
import { ReactNode, useState } from 'react';
import {
  Image,
  ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { guideCount } from '../lib/card-tiers';
import { findItem, itemsForPack, PackId } from '../lib/catalog';
import type { Bounds } from '../lib/map-areas';
import { findQuickHelp } from '../lib/quick-help';
import { SHOW_ME } from '../lib/show-me';
import { useTextScale } from '../lib/text-scale';
import { useTheme } from '../lib/theme';
import { AreaPreview } from './maps/AreaPreview';
import { AppIcon, IconName, Text } from './ui';

export type PlanPick = 'yearly' | 'lifetime';

export const CABIN = require('../../assets/illustrations/paywall-cabin.png');

/** Yearly and Lifetime next to each other, so both prices are seen without another tap. */
export function PlanCards(p: {
  picked: PlanPick;
  onPick: (plan: PlanPick) => void;
  yearly: string;
  lifetime: string;
  /** Days of free trial on offer, or 0. */
  days: number;
}) {
  return (
    <View style={s.plans} accessibilityRole="radiogroup">
      <PlanCard
        on={p.picked === 'yearly'}
        onPress={() => p.onPick('yearly')}
        badge={p.days > 0 ? `${p.days} days free` : 'Cancel anytime'}
        name="Yearly"
        price={p.yearly}
        note="a year"
      />
      <PlanCard
        on={p.picked === 'lifetime'}
        onPress={() => p.onPick('lifetime')}
        badge="Pay once"
        name="Lifetime"
        price={p.lifetime}
        note="no subscription"
      />
    </View>
  );
}

/** How much larger than normal text is drawn: the app's own size times the iPhone's (capped). */
function useBig() {
  return useTextScale() * Math.min(useWindowDimensions().fontScale, 1.25);
}

function PlanCard(p: {
  on: boolean;
  onPress: () => void;
  badge: string;
  name: string;
  price: string;
  note: string;
}) {
  const t = useTheme();
  const big = useBig();
  return (
    <Pressable
      onPress={p.onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: p.on }}
      accessibilityLabel={`${p.name}, ${p.price} ${p.note}. ${p.badge}`}
      style={[
        s.plan,
        // A taller badge hangs lower, so the name moves down with it.
        { paddingTop: 15 + (big - 1) * 22 },
        { backgroundColor: t.card, borderColor: p.on ? t.accent : t.border },
      ]}
    >
      <View style={s.badgeHold}>
        {/* The soft fill is see-through, so a solid one under it hides the card's border. */}
        <View style={[s.badgeBack, { backgroundColor: t.sheet }]}>
          <View style={[s.badge, { backgroundColor: p.on ? t.accent : t.soft }]}>
            <Text
              style={{ color: p.on ? t.accentText : t.accent, fontSize: 15, fontWeight: '800' }}
              numberOfLines={1}
            >
              {p.badge}
            </Text>
          </View>
        </View>
      </View>
      <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>{p.name}</Text>
      {/* The amount charged is the biggest price on the card (an Apple rule, and fair). */}
      <Text
        style={{ color: t.text, fontSize: 24, lineHeight: 29, fontWeight: '800' }}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {p.price}
      </Text>
      <Text style={{ color: t.text, fontSize: 15, lineHeight: 20, textAlign: 'center' }}>
        {p.note}
      </Text>
    </Pressable>
  );
}

/** Guides on some topics in one size, counted from the real catalog. */
const count = (pack: PackId, topics: string[]) =>
  itemsForPack(pack)
    .filter((i) => topics.includes(i.topic))
    .length.toLocaleString();

const GAPS: [string, string[]][] = [
  ['First aid', ['first-aid']],
  ['Safe water', ['water']],
  ['Food & growing', ['food', 'grow']],
];

/** What they have for free next to what Unlimited adds, on the topics that matter most. */
export function GapTable({ tight }: { tight?: boolean }) {
  const t = useTheme();
  const rows = [
    ...GAPS.map(([name, topics]) => [name, count('small', topics), count('large', topics)]),
    ['Offline maps', '1', 'No limit'],
  ];
  const row = [s.row, tight && { paddingVertical: 5 }];
  // The columns grow with the text, so "Unlimited" never breaks in two.
  const big = useBig();
  const freeCol = [s.free, { width: (tight ? 44 : 52) * big }];
  const fullCol = [s.full, { width: (tight ? 84 : 92) * big }];
  const line = { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border };
  const cell = { color: t.text, fontSize: 16, lineHeight: 21 };
  return (
    <Panel>
      <View style={row}>
        <Text style={[cell, s.name, s.bold]}>What you get</Text>
        <Text style={[cell, freeCol, s.bold]}>Free</Text>
        <Text style={[cell, fullCol, { color: t.accent }]}>Unlimited</Text>
      </View>
      {rows.map(([name, free, full]) => (
        <View
          key={name}
          style={[row, line]}
          accessible
          accessibilityLabel={`${name}: ${free} free, ${full} with Unlimited`}
        >
          <Text style={[cell, s.name]}>{name}</Text>
          <Text style={[cell, freeCol]}>{free}</Text>
          <Text style={[cell, fullCol, { color: t.accent }]}>{full}</Text>
        </View>
      ))}
    </Panel>
  );
}

function Panel({ children }: { children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[s.panel, { backgroundColor: t.card, borderColor: t.border }]}>{children}</View>
  );
}

function Line(p: {
  icon: IconName;
  color?: string;
  text: string;
  first?: boolean;
  /** Cut the text at one line. */
  cut?: boolean;
  tight?: boolean;
}) {
  const t = useTheme();
  return (
    <View
      style={[
        s.row,
        { gap: 10 },
        p.tight && { paddingVertical: 5 },
        !p.first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
      ]}
    >
      <AppIcon name={p.icon} size={22} color={p.color ?? t.accent} />
      <Text
        style={{ color: t.text, fontSize: 16, lineHeight: 21, fontWeight: '600', flex: 1 }}
        numberOfLines={p.cut ? 1 : 2}
      >
        {p.text}
      </Text>
    </View>
  );
}

// ---------- the locked guide ----------

export type LockedGuide = {
  title: string;
  /** Its own picture, when it has one. */
  picture?: ImageSourcePropType;
  /** What each step says, shortened. Empty for library guides, which have no steps to show. */
  steps: string[];
};

const firstSentence = (step: string) => step.split(/(?<=[.?!])\s+/)[0].replace(/\.$/, '');

/** The guide someone tried to open: a built-in card, or a guide from the library. */
export function lockedGuide(id?: string): LockedGuide | null {
  if (!id) return null;
  const card = findQuickHelp(id);
  if (card)
    return {
      title: card.title,
      picture: SHOW_ME[id]?.[0]?.pics[0],
      steps: card.steps.map(firstSentence),
    };
  const item = findItem(id);
  return item ? { title: item.title, steps: [] } : null;
}

/** Step 1 is theirs. The next two show with a lock, and the last line counts the rest. */
export function GuideSteps({
  guide,
  extra,
  tight,
}: {
  guide: LockedGuide;
  extra: number;
  /** A small screen: the locked steps keep to one line. */
  tight?: boolean;
}) {
  const t = useTheme();
  const others = `${Math.max(extra - 1, 0).toLocaleString()} more guides`;
  if (guide.steps.length < 2)
    return (
      <Panel>
        <Line icon="lock-open-variant" text="This guide, saved on your phone" first />
        <Line icon="plus-circle" text={others} />
        <Line icon="map-marker-multiple" text="Unlimited offline maps" />
      </Panel>
    );
  const left = guide.steps.length - 3;
  return (
    <Panel>
      <Line icon="check-circle" text={guide.steps[0]} first />
      {guide.steps.slice(1, 3).map((step) => (
        <Line key={step} icon="lock" color={t.text} text={step} cut={tight} />
      ))}
      <Line
        icon="plus-circle"
        text={left > 0 ? `${left} more ${left === 1 ? 'step' : 'steps'}, and ${others}` : others}
      />
    </Panel>
  );
}

// ---------- the second map ----------

type MapTile = { title: string; bounds: Bounds };

/** The map they have and the one they just picked, side by side. */
export function MapPair({
  have,
  want,
  small,
}: {
  have?: MapTile;
  want: MapTile;
  /** Shorter pictures, for the smallest screens. */
  small?: boolean;
}) {
  const [width, setWidth] = useState(0);
  const tile = Math.floor((width - 10) / 2);
  return (
    <View
      style={{ flexDirection: 'row', gap: 10, minHeight: small ? 126 : 160 }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {tile > 0 && (
        <>
          {have && <Tile map={have} width={tile} height={small ? 70 : 104} />}
          <Tile map={want} width={have ? tile : width} height={small ? 70 : 104} picked />
        </>
      )}
    </View>
  );
}

function Tile({
  map,
  width,
  height,
  picked,
}: {
  map: MapTile;
  width: number;
  height: number;
  picked?: boolean;
}) {
  const t = useTheme();
  const edge = 2.5;
  return (
    <View
      style={[
        s.tile,
        { width, borderWidth: edge, backgroundColor: t.card },
        { borderColor: picked ? t.accent : t.border },
      ]}
    >
      <AreaPreview bounds={map.bounds} height={height} width={width - edge * 2} unsaved={picked} />
      <View style={{ paddingHorizontal: 11, paddingVertical: 8, gap: 1 }}>
        <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }} numberOfLines={1}>
          {map.title}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <AppIcon
            name={picked ? 'download-circle-outline' : 'check-circle'}
            size={17}
            color={t.accent}
          />
          <Text style={{ color: t.text, fontSize: 15 }}>{picked ? 'Ready to save' : 'Saved'}</Text>
        </View>
      </View>
    </View>
  );
}

export function MapGets({ total, tight }: { total: number; tight?: boolean }) {
  return (
    <Panel>
      <Line tight={tight} icon="walk" text="Walking directions with no signal" first />
      <Line tight={tight} icon="hospital-box" text="Hospitals and shelters marked" />
      <Line
        tight={tight}
        icon="book-open-page-variant"
        text={`All ${total.toLocaleString()} guides too`}
      />
    </Panel>
  );
}

// ---------- after backing out of the payment sheet ----------

/** "You weren't charged": the plan they didn't try comes first. Shown over the paywall. */
export function CancelSheet(p: {
  tried: PlanPick;
  yearly: string;
  lifetime: string;
  days: number;
  /** The button and small print for Yearly, the same words as on the paywall. */
  yearlyCta: string;
  yearlyUnder: string;
  busy: boolean;
  onBuy: (plan: PlanPick) => void;
  /** Back to the paywall. */
  onClose: () => void;
  /** Done with it all: close the paywall too. */
  onKeepFree: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const other: PlanPick = p.tried === 'yearly' ? 'lifetime' : 'yearly';
  const [picked, setPicked] = useState<PlanPick>(other);
  const options: Record<PlanPick, { icon: IconName; title: string; body: string }> = {
    lifetime: {
      icon: 'infinity',
      title: 'Pay once, no subscription',
      body: `Lifetime, ${p.lifetime}`,
    },
    yearly: {
      icon: 'calendar-check',
      title: p.days > 0 ? 'Try it free first' : 'Pay by the year',
      body:
        p.days > 0 ? `${p.days} days free, then ${p.yearly} a year` : `${p.yearly}, cancel anytime`,
    },
  };
  return (
    <View style={[StyleSheet.absoluteFill, s.over]} accessibilityViewIsModal>
      <Pressable
        style={[StyleSheet.absoluteFill, s.dim]}
        onPress={p.onClose}
        accessibilityLabel="Close"
      />
      <View
        style={[
          s.sheet,
          {
            backgroundColor: t.solid,
            maxWidth: 560 + insets.left + insets.right,
          },
        ]}
      >
        {/* Only scrolls when the text is set very large or the phone is held sideways. */}
        <ScrollView
          alwaysBounceVertical={false}
          contentContainerStyle={[
            s.sheetIn,
            {
              paddingBottom: insets.bottom + 12,
              // Clear of the clock and camera column down the side of a closed Duo.
              paddingLeft: insets.left + 20,
              paddingRight: insets.right + 20,
            },
          ]}
        >
          <Text style={[s.h, { color: t.text }]}>You weren’t charged</Text>
          <Text style={[s.lead, { color: t.text }]}>Would one of these suit you better?</Text>
          {[other, p.tried].map((plan) => (
            <Choice
              key={plan}
              {...options[plan]}
              on={picked === plan}
              role="radio"
              onPress={() => setPicked(plan)}
            />
          ))}
          <Pressable
            onPress={() => p.onBuy(picked)}
            disabled={p.busy}
            accessibilityRole="button"
            style={({ pressed }) => [
              s.cta,
              { backgroundColor: t.accent },
              (pressed || p.busy) && { opacity: p.busy ? 0.45 : 0.85 },
            ]}
          >
            <Text style={{ color: t.accentText, fontSize: 18, fontWeight: '800' }}>
              {picked === 'lifetime' ? `Get Lifetime · ${p.lifetime}` : p.yearlyCta}
            </Text>
          </Pressable>
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 20, textAlign: 'center' }}>
            {picked === 'lifetime' ? 'One payment. No subscription.' : p.yearlyUnder}
          </Text>
          <Quiet label="Keep the free guides" onPress={p.onKeepFree} />
        </ScrollView>
      </View>
    </View>
  );
}

/** A big tappable row: an icon, a bold title and a line under it. */
function Choice(p: {
  icon: IconName;
  title: string;
  body: string;
  on?: boolean;
  role?: 'radio' | 'button';
  onPress?: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={p.onPress}
      disabled={!p.onPress}
      accessibilityRole={p.onPress ? p.role : undefined}
      accessibilityState={p.role === 'radio' ? { selected: !!p.on } : undefined}
      style={({ pressed }) => [
        s.choice,
        { backgroundColor: t.card, borderColor: p.on ? t.accent : t.border },
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={[s.choiceIcon, { backgroundColor: t.soft }]}>
        <AppIcon name={p.icon} size={26} color={t.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 22, fontWeight: '800' }}>
          {p.title}
        </Text>
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>{p.body}</Text>
      </View>
      {p.role === 'button' && <AppIcon name="chevron-right" size={22} color={t.accent} />}
    </Pressable>
  );
}

function Quiet({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" style={s.quiet}>
      <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>{label}</Text>
    </Pressable>
  );
}

// ---------- right after starting ----------

/** "You're in": what to do first, so it all works when there is no internet. */
export function Started(p: {
  /** The whole library is already on this phone. */
  saved: boolean;
  /** The map they picked just before, when it is saving now. */
  mapTitle?: string;
  onLibrary: () => void;
  onMaps: () => void;
  onLater: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const more = guideCount('large') - guideCount('small');
  const { width, height } = useWindowDimensions();
  // Open Duo, or a closed one held sideways: the picture on the left, what to do on the right.
  const wide = width >= 640 && width > height;
  const short = height < 560;
  const sides = {
    paddingLeft: (wide ? 0 : insets.left) + 18,
    paddingRight: insets.right + 18,
    ...(short && { paddingTop: 6, gap: 7 }),
  };
  return (
    <View style={{ flex: 1, backgroundColor: t.solid, flexDirection: wide ? 'row' : 'column' }}>
      <Image
        source={CABIN}
        style={
          wide
            ? { width: short ? '26%' : '50%', height: '100%' }
            : [s.hero, s.startedHero, width < 350 && { minHeight: 0 }]
        }
        resizeMode="cover"
      />
      <View style={wide ? { flex: 1, paddingTop: insets.top } : s.startedPage}>
        <ScrollView
          alwaysBounceVertical={false}
          showsVerticalScrollIndicator={false}
          style={wide ? { flex: 1 } : { flexGrow: 1, flexShrink: 1 }}
          contentContainerStyle={[s.started, sides, wide && s.startedWide]}
        >
          <Text style={[s.h, { color: t.text }]}>You’re in.{'\n'}Now make it work offline.</Text>
          <Choice
            icon={p.saved ? 'check-circle' : 'download'}
            title={p.saved ? 'Your library is saved' : 'Save the whole library'}
            body={
              p.saved
                ? `All ${guideCount('large').toLocaleString()} guides are on this phone.`
                : `${more.toLocaleString()} more, best on Wi‑Fi`
            }
            on={!p.saved}
            role="button"
            onPress={p.saved ? undefined : p.onLibrary}
          />
          {p.mapTitle ? (
            <Choice
              icon="check-circle"
              title={`Saving ${p.mapTitle}`}
              body="Your map is on its way."
            />
          ) : (
            <Choice
              icon="map-marker-plus"
              title="Save the places you go"
              body="Work, school and family"
              role="button"
              onPress={p.onMaps}
            />
          )}
          <Choice
            icon="airplane"
            title="Test it in Airplane Mode"
            body="Open any guide and see it work"
          />
        </ScrollView>
        <View style={[s.startedFoot, sides, { paddingBottom: insets.bottom + 12 }]}>
          <Pressable
            onPress={p.saved ? p.onLater : p.onLibrary}
            accessibilityRole="button"
            style={({ pressed }) => [
              s.cta,
              { backgroundColor: t.accent },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={{ color: t.accentText, fontSize: 18, fontWeight: '800' }}>
              {p.saved ? 'Done' : 'Save my library'}
            </Text>
          </Pressable>
          {!p.saved && <Quiet label="Do this later" onPress={p.onLater} />}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  // Room above for the badges, which sit on the top edge of the cards.
  plans: { flexDirection: 'row', gap: 10, paddingTop: 10 },
  plan: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 2.5,
    paddingBottom: 9,
    paddingHorizontal: 4,
  },
  badgeHold: { position: 'absolute', top: -14, left: 0, right: 0, alignItems: 'center' },
  badgeBack: { borderRadius: 999 },
  badge: { paddingHorizontal: 11, paddingVertical: 2, borderRadius: 999 },
  panel: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 3 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  name: { flex: 1, fontWeight: '600' },
  free: { textAlign: 'center' },
  full: { textAlign: 'center', fontWeight: '800' },
  bold: { fontWeight: '800' },
  tile: { borderRadius: 20, overflow: 'hidden' },
  over: { justifyContent: 'flex-end', zIndex: 5 },
  dim: { backgroundColor: 'rgba(6,20,16,0.55)' },
  sheet: {
    width: '100%',
    maxHeight: '96%',
    alignSelf: 'center',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    overflow: 'hidden',
  },
  sheetIn: { paddingTop: 24, paddingHorizontal: 20, gap: 12 },
  h: { fontSize: 26, lineHeight: 31, fontWeight: '800', textAlign: 'center' },
  lead: { fontSize: 16, lineHeight: 22, textAlign: 'center' },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2.5,
    borderRadius: 20,
    padding: 12,
  },
  choiceIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cta: {
    minHeight: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  quiet: { alignItems: 'center', paddingVertical: 8 },
  hero: { width: '100%', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  // The picture gives up its room first on a small phone.
  startedHero: { height: 260, minHeight: 90, flexShrink: 1000 },
  startedPage: { flexGrow: 1, flexShrink: 1 },
  startedWide: { flexGrow: 1, justifyContent: 'center' },
  started: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingTop: 18,
    paddingBottom: 12,
    gap: 12,
  },
  startedFoot: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingTop: 6,
    gap: 4,
  },
});
