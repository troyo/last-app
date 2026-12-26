// The campfire paywall: the family by the fire from the opening film, what you get with
// pictures, and both plans. It is the third page in the paywall test ("camp", lib/paywall.ts).
// Only the look lives here. Buying, closing and measuring are in src/app/paywall.tsx.
import { ReactNode, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { Art } from '../lib/art';
import { useNight, useTheme } from '../lib/theme';
import { SPINE, useBook } from './Book';
import { PlanCards, PlanPick } from './PaywallParts';
import { ColorIcon, Text } from './ui';

// The dark hill the picture fades into.
const HILL = '#04100F';

// The picture (made by tools/film/export-paywall.js), and where the family sits in it.
const CAMP = require('../../assets/illustrations/paywall-camp.jpg');
const PIC = { w: 1800, h: 1640, middle: 867, hat: 905, ground: 1300 };

const ICONS: Art[] = ['books', 'map', 'trail'];

/** The family, always whole and standing just above the words, however tall the room. */
function Camp(p: { w: number; h: number; top: number; middle: number; fold?: boolean }) {
  const { w, h, middle } = p;
  const under = Math.min(44, h * 0.16); // grass between them and the words
  // As big as fits under the clock, but never so small that the picture runs out at an edge.
  const k = Math.max(
    middle / PIC.middle,
    (w - middle) / (PIC.w - PIC.middle),
    (h - under) / PIC.ground,
    Math.min(0.36, (h - under - p.top - 14) / (PIC.ground - PIC.hat)),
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
      <Svg width={w} height={70} style={{ position: 'absolute', left: 0, bottom: 0 }}>
        <Defs>
          <LinearGradient id="camp-floor" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={HILL} stopOpacity={0} />
            <Stop offset="1" stopColor={HILL} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width={w} height={70} fill="url(#camp-floor)" />
      </Svg>
      {/* On an open Duo it melts into the page across the fold. */}
      {p.fold && (
        <Svg width={90} height={h} style={{ position: 'absolute', right: 0, top: 0 }}>
          <Defs>
            <LinearGradient id="camp-fold" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={HILL} stopOpacity={0} />
              <Stop offset="1" stopColor={HILL} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect width={90} height={h} fill="url(#camp-fold)" />
        </Svg>
      )}
    </View>
  );
}

export function CampPaywall(p: {
  title: string;
  lines: [string, string][];
  picked: PlanPick;
  onPick: (plan: PlanPick) => void;
  yearly: string;
  lifetime: string;
  days: number;
  cta: string;
  under: string;
  busy: boolean;
  onBuy: () => void;
  close: ReactNode;
  /** Restore, Terms and Privacy. */
  links: ReactNode;
}) {
  const t = useTheme();
  const night = useNight();
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const [page, setPage] = useState({ w: 0, h: 0 });
  const [body, setBody] = useState(0);
  const [foot, setFoot] = useState(0);
  const open = useBook();
  // A closed Duo held sideways: two halves as well, with no room for the picture.
  const short = !open && screenW >= 640 && screenW > screenH;
  const hill = night ? '#000000' : HILL;

  const title = (
    <Text accessibilityRole="header" style={[s.title, { color: t.text }]}>
      {p.title}
    </Text>
  );
  const lines = (
    <View style={s.lines}>
      {p.lines.map(([name, about], i) => (
        <View key={name} style={s.line}>
          <ColorIcon name={ICONS[i]} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 17, lineHeight: 22, fontWeight: '800' }}>
              {name}
            </Text>
            <Text style={{ color: t.muted, fontSize: 15, lineHeight: 20 }}>{about}</Text>
          </View>
        </View>
      ))}
    </View>
  );
  const plans = (
    <PlanCards
      picked={p.picked}
      onPick={p.onPick}
      yearly={p.yearly}
      lifetime={p.lifetime}
      days={p.days}
    />
  );
  const buy = (
    <>
      <Pressable
        onPress={p.onBuy}
        disabled={p.busy}
        accessibilityRole="button"
        style={({ pressed }) => [
          s.cta,
          { backgroundColor: night ? t.accent : '#FFFFFF' },
          (pressed || p.busy) && { opacity: p.busy ? 0.45 : 0.85 },
        ]}
      >
        <Text style={{ color: '#08201A', fontSize: 18, fontWeight: '800' }}>{p.cta}</Text>
      </Pressable>
      <Text style={{ color: t.text, fontSize: 15, lineHeight: 20, textAlign: 'center' }}>
        {p.under}
      </Text>
      {p.links}
    </>
  );
  const x = (
    <View style={{ position: 'absolute', top: insets.top + 8, right: insets.right + 14 }}>
      {p.close}
    </View>
  );
  const measure = (e: { nativeEvent: { layout: { width: number; height: number } } }) =>
    setPage({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });

  // Two pages: the left one makes the case, the right one is the whole decision.
  if (open || short) {
    const half = page.w / 2;
    const room = page.h - body;
    return (
      <View style={[s.page, s.halves, { backgroundColor: hill }]} onLayout={measure}>
        <View style={{ flex: 1 }}>
          {open && page.h > 0 && body > 0 && room > 130 && (
            <Camp w={half} h={room} top={insets.top} middle={(insets.left + half) / 2} fold />
          )}
          <ScrollView bounces={false} contentContainerStyle={s.leftIn}>
            <View
              onLayout={(e) => setBody(e.nativeEvent.layout.height)}
              style={{
                gap: 14,
                paddingLeft: insets.left + 24,
                paddingRight: SPINE + 14,
                paddingTop: short ? insets.top + 10 : 4,
                paddingBottom: insets.bottom + (short ? 10 : 30),
              }}
            >
              {title}
              {lines}
            </View>
          </ScrollView>
        </View>
        <ScrollView
          bounces={false}
          style={{ flex: 1 }}
          contentContainerStyle={[
            s.rightIn,
            {
              paddingLeft: SPINE + 14,
              paddingRight: insets.right + 24,
              // Below the X, which sits in this page's corner.
              paddingTop: insets.top + 60,
              paddingBottom: insets.bottom + (short ? 10 : 60),
            },
          ]}
        >
          {plans}
          {buy}
        </ScrollView>
        {x}
      </View>
    );
  }

  // One page: the words, plans and button take what they need, and the picture gets the rest.
  const room = page.h - body - foot;
  const ready = page.h > 0 && body > 0 && foot > 0;
  const picture = !ready || room >= insets.top + 100;
  // Very large text: the plans move up next to the headline, and the details scroll.
  const full = ready && room < insets.top + 20;
  const sides = { paddingLeft: insets.left + 18, paddingRight: insets.right + 18 };
  return (
    <View style={[s.page, { backgroundColor: hill }]} onLayout={measure}>
      {ready && picture && (
        <View style={StyleSheet.absoluteFill}>
          <Camp
            w={page.w}
            h={room}
            top={insets.top}
            // Centered over the words, clear of the camera column on a closed Duo.
            middle={(insets.left + page.w - insets.right) / 2}
          />
        </View>
      )}
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.bodyIn, !picture && { paddingTop: insets.top + 14 }]}
      >
        <View
          onLayout={(e) => setBody(e.nativeEvent.layout.height)}
          style={[s.body, s.column, sides]}
        >
          {/* With no picture above it, the headline shares its row with the X. */}
          {picture ? title : <View style={{ paddingHorizontal: 46 }}>{title}</View>}
          {full ? plans : lines}
          {full ? lines : plans}
        </View>
      </ScrollView>
      <View
        onLayout={(e) => setFoot(e.nativeEvent.layout.height)}
        style={[s.foot, s.column, sides, { paddingBottom: insets.bottom + 10 }]}
      >
        {buy}
      </View>
      {x}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  halves: { flexDirection: 'row' },
  leftIn: { flexGrow: 1, justifyContent: 'flex-end' },
  rightIn: { flexGrow: 1, justifyContent: 'center', gap: 12 },
  bodyIn: { flexGrow: 1, justifyContent: 'flex-end' },
  // Never wider than is easy to read, on a big screen held upright.
  column: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  body: { gap: 14, paddingBottom: 6 },
  foot: { gap: 8, paddingTop: 10 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '800', textAlign: 'center' },
  lines: { gap: 10 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cta: {
    minHeight: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
});
