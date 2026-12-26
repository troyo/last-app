// The React Compiler skips this file: it reads the offer, the plan and prices straight from
// storage while drawing, and the compiler would keep showing the first answer. See
// docs/react-compiler.md.
'use no memo';

// Buy Lifetime, gift Lifetime: how it looks. The rules are in lib/gift.ts and the page that
// buys and sends is src/app/gift.tsx.
//
//   GiftHost   opens the page by itself, at most twice, over Home or after a guide
//   GiftCard   the card on Home while the offer runs, or while a gift waits to be sent
//   GiftPage   the campfire on top, words in the middle, one button at the bottom
//   GiftWords  the three versions being tested: deal, ticket, list
import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { guideCount } from '../lib/card-tiers';
import {
  checkGift,
  GIFT_LAST_DAY,
  giftDue,
  giftForSale,
  GiftFrom,
  giftWaiting,
  onGiftAsk,
  useGift,
} from '../lib/gift';
import { useLibrary } from '../lib/LibraryContext';
import { usePlan } from '../lib/purchases';
import { useNight, useTheme } from '../lib/theme';
import { SPINE, useBook } from './Book';
import { AppIcon, Card, ColorIcon, Text } from './ui';

const open = (from: GiftFrom) => router.push({ pathname: '/gift', params: { from } });

// Long enough for Home to settle first.
const WAIT_MS = 2500;
// Never on top of an emergency, a guide's steps or setup.
const QUIET =
  /^\/(emergency|help|show|hazard|situation|power-out|agree|welcome|place|ready|paywall|gift)\b/;

/** Put once in the root layout. */
export function GiftHost() {
  const path = usePathname();
  const { kind } = usePlan();
  const { state } = useLibrary();
  const ready = path === '/' && !!state.pack && state.complete;
  const at = useRef(path);
  useEffect(() => {
    at.current = path;
  }, [path]);

  useEffect(() => {
    if (!ready || !giftDue()) return;
    // Asked again: they may have bought or seen another offer in the meantime.
    const timer = setTimeout(() => giftDue() && open('popup'), WAIT_MS);
    return () => clearTimeout(timer);
  }, [ready]);

  useEffect(
    () =>
      onGiftAsk(() => {
        // The guide is still sliding away.
        setTimeout(() => {
          if (!QUIET.test(at.current) && giftDue()) open('popup');
        }, 600);
      }),
    [],
  );

  useEffect(() => {
    if (kind === 'lifetime') checkGift();
  }, [kind]);
  return null;
}

/** On Home: the offer, or the gift they still have to send. Nothing the rest of the time. */
export function GiftCard() {
  const t = useTheme();
  usePlan();
  useGift();
  const waiting = giftWaiting();
  if (!waiting && !giftForSale()) return null;
  return (
    <Card onPress={() => open('home')} style={s.card}>
      <ColorIcon name="gift" size={58} />
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: t.text,
            fontSize: 18,
            lineHeight: 23,
            fontWeight: '800',
          }}
        >
          {waiting ? 'You have a gift to send' : 'Buy one, gift one'}
        </Text>
        <Text style={{ color: t.text, fontSize: 16, lineHeight: 21 }}>
          {waiting
            ? 'Free Lifetime for one friend.'
            : `Lifetime for you and a friend. Until ${GIFT_LAST_DAY}.`}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={t.text} />
    </Card>
  );
}

// ---------------------------------------------------------------------------
// The page. Always the night scene, in light mode too.

const HILL = '#04100F';
const WHITE = '#F1F5F3';
const MINT = '#63D6A8';
const INK = '#08201A';
const PAPER = '#FBF3E2';

// The picture (made by tools/film/export-paywall.js), and where the family sits in it.
const CAMP = require('../../assets/illustrations/paywall-camp.jpg');
const PIC = { w: 1800, h: 1640, middle: 867, hat: 905, ground: 1300 };

/** The family by the fire, always whole and just above the words, however tall the room. */
function Camp(p: { w: number; h: number; top: number; middle: number }) {
  const { w, h, middle } = p;
  const under = Math.min(70, h * 0.18); // grass between them and the words
  const k = Math.max(
    middle / PIC.middle,
    (w - middle) / (PIC.w - PIC.middle),
    (h - under) / PIC.ground,
    // Close up, but never wider than the page or up into the clock.
    Math.min(0.45, (h - under - p.top - 14) / (PIC.ground - PIC.hat), w / 840),
  );
  return (
    <View style={{ width: w, height: h, overflow: 'hidden' }} pointerEvents="none">
      <Image
        source={CAMP}
        accessible
        accessibilityLabel="A family and their dog by a campfire, reading the guide on a phone."
        style={{
          position: 'absolute',
          width: PIC.w * k,
          height: PIC.h * k,
          left: middle - PIC.middle * k,
          top: h - under - PIC.ground * k,
        }}
      />
      <Svg width={w} height={110} style={{ position: 'absolute', left: 0, bottom: 0 }}>
        <Defs>
          <LinearGradient id="gift-floor" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={HILL} stopOpacity={0} />
            <Stop offset="1" stopColor={HILL} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width={w} height={110} fill="url(#gift-floor)" />
      </Svg>
    </View>
  );
}

/** The picture gets whatever room the words and the button leave. */
export function GiftPage(p: { children: ReactNode; foot: ReactNode; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const book = useBook();
  // An open Duo, or any phone held sideways: the picture left, the words and button right.
  const wide = book || (width >= 640 && width > height);
  const [page, setPage] = useState({ w: 0, h: 0 });
  const [body, setBody] = useState(0);
  const [foot, setFoot] = useState(0);
  const room = wide ? page.h : page.h - body - foot;
  const picture = page.h > 0 && (wide || (body > 0 && foot > 0 && room > insets.top + 90));
  const picW = wide ? page.w / 2 : page.w;
  const sides = {
    paddingLeft: (wide ? SPINE + 14 : insets.left) + 22,
    paddingRight: insets.right + 22,
  };
  return (
    <View
      style={[s.page, wide && { flexDirection: 'row' }]}
      onLayout={(e) =>
        setPage({
          w: e.nativeEvent.layout.width,
          h: e.nativeEvent.layout.height,
        })
      }
    >
      {picture && (
        <View style={wide ? null : StyleSheet.absoluteFill}>
          <Camp
            w={picW}
            h={room}
            top={insets.top}
            middle={(insets.left + picW - (wide ? 0 : insets.right)) / 2}
          />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: wide ? 'center' : 'flex-end',
            // With no picture, the words start below the X.
            paddingTop: wide || !picture ? insets.top + 60 : 0,
          }}
        >
          <View
            onLayout={(e) => setBody(e.nativeEvent.layout.height)}
            style={[s.column, sides, { paddingBottom: 26 }]}
          >
            {p.children}
          </View>
        </ScrollView>
        <View
          onLayout={(e) => setFoot(e.nativeEvent.layout.height)}
          style={[s.column, s.foot, sides, { paddingBottom: insets.bottom + 10 }]}
        >
          {p.foot}
        </View>
      </View>
      <Pressable
        onPress={p.onClose}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Close"
        style={[s.x, { top: insets.top + 8, right: insets.right + 14 }]}
      >
        <Ionicons name="close" size={26} color={INK} />
      </Pressable>
    </View>
  );
}

export function GiftTitle(p: { children: ReactNode; big?: boolean; left?: boolean }) {
  return (
    <Text
      accessibilityRole="header"
      style={[s.title, p.big && s.titleBig, p.left && { textAlign: 'left' }]}
    >
      {p.children}
    </Text>
  );
}
export const GiftLine = (p: { children: ReactNode }) => <Text style={s.line}>{p.children}</Text>;

export function GiftButton(p: { label: string; onPress: () => void; disabled?: boolean }) {
  const night = useNight();
  const t = useTheme();
  return (
    <Pressable
      onPress={p.onPress}
      disabled={p.disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.cta,
        { backgroundColor: night ? t.accent : '#FFFFFF' },
        (pressed || p.disabled) && { opacity: p.disabled ? 0.45 : 0.85 },
      ]}
    >
      <Text style={s.ctaText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
        {p.label}
      </Text>
    </Pressable>
  );
}
export const GiftNote = (p: { children: ReactNode }) => <Text style={s.note}>{p.children}</Text>;

/** One row of small links under the button. */
export function GiftLinks(p: { links: [string, () => void][] }) {
  return (
    <View style={s.links}>
      {p.links.map(([label, onPress]) => (
        <Pressable key={label} onPress={onPress} hitSlop={12} accessibilityRole="button">
          <Text style={{ color: MINT, fontSize: 15, fontWeight: '800' }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** The words of each version. The ticket shows the price itself, so its button doesn't. */
export function GiftWords(p: { version: 'deal' | 'ticket' | 'list'; price: string }) {
  if (p.version === 'ticket')
    return (
      <>
        <GiftTitle>Bring a friend</GiftTitle>
        <View
          style={s.ticket}
          accessible
          accessibilityLabel={`Lifetime for two, you and a friend, ${p.price} once`}
        >
          <View style={s.ticketTop}>
            <Text style={s.ticketName}>Lifetime{'\n'}for two</Text>
            <Image source={GIFT_ART} style={{ width: 92, height: 92 }} resizeMode="contain" />
          </View>
          <View style={s.tear}>
            <View style={[s.notch, { left: -13 }]} />
            <View style={s.dash} />
            <View style={[s.notch, { right: -13 }]} />
          </View>
          <View style={s.ticketFoot}>
            <Text style={{ color: INK, fontSize: 17, fontWeight: '700' }}>You + a friend</Text>
            <Text
              style={s.ticketPrice}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
            >
              {p.price} once
            </Text>
          </View>
        </View>
      </>
    );
  if (p.version === 'list')
    return (
      <>
        <GiftTitle left>Buy Lifetime,{'\n'}gift Lifetime</GiftTitle>
        <View style={{ gap: 11, marginTop: 18 }}>
          {[
            'One for you, one for a friend',
            `All ${guideCount('large').toLocaleString()} guides, for good`,
            'Unlimited maps with no signal',
          ].map((line) => (
            <View key={line} style={s.check}>
              <AppIcon name="check-circle" size={25} color={MINT} />
              <Text style={s.checkText}>{line}</Text>
            </View>
          ))}
        </View>
      </>
    );
  return (
    <>
      <GiftTitle big>Buy one.{'\n'}Gift one.</GiftTitle>
      <GiftLine>Lifetime for you and a friend.</GiftLine>
    </>
  );
}
// The page is always dark, but the ticket is paper: it wants the light-mode drawing.
const GIFT_ART = require('../../assets/icons/gift.webp');

const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  page: { flex: 1, backgroundColor: HILL },
  // Never wider than is easy to read, on a big screen held upright.
  column: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  foot: { gap: 11 },
  x: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: WHITE,
    fontSize: 33,
    lineHeight: 39,
    fontWeight: '800',
    letterSpacing: -0.8,
    textAlign: 'center',
  },
  titleBig: { fontSize: 46, lineHeight: 50, letterSpacing: -1.3 },
  line: {
    color: WHITE,
    fontSize: 18,
    lineHeight: 25,
    textAlign: 'center',
    marginTop: 12,
  },
  cta: {
    minHeight: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  ctaText: { color: INK, fontSize: 19, fontWeight: '800' },
  note: { color: WHITE, fontSize: 16, lineHeight: 21, textAlign: 'center' },
  links: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 34,
    paddingVertical: 4,
  },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  checkText: {
    color: WHITE,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
    flex: 1,
  },
  ticket: {
    marginTop: 20,
    backgroundColor: PAPER,
    borderRadius: 24,
    overflow: 'hidden',
    transform: [{ rotate: '-1.5deg' }],
  },
  ticketTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 24,
    paddingRight: 20,
    paddingTop: 14,
    paddingBottom: 6,
  },
  ticketName: {
    color: INK,
    fontSize: 30,
    lineHeight: 35,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  tear: { height: 26, justifyContent: 'center' },
  notch: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: HILL,
  },
  dash: {
    marginHorizontal: 22,
    height: 0,
    borderTopWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#C9B68F',
  },
  ticketFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 24,
    paddingTop: 6,
    paddingBottom: 18,
  },
  ticketPrice: {
    color: INK,
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.5,
    flexShrink: 1,
  },
});
