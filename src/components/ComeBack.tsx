'use no memo';
// The come-back sheet. Someone closed the paywall without buying; when they open the app on a
// later day they get ONE small sheet: "Good to see you back", how much is saved and how much
// isn't, and a button to the paywall. No price on it. It only shows over Home, never over a
// guide, first aid or an emergency page, and never again after that, whatever they do. The
// rules are in lib/paywall.ts and the words can be changed from GitHub (config/paywall.json,
// "text" > "again").
import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { guideCount } from '../lib/card-tiers';
import { giftForSale } from '../lib/gift';
import { useLibrary } from '../lib/LibraryContext';
import {
  comeBackDue,
  noteComeBackClosed,
  noteComeBackShown,
  noteComeBackTapped,
  openPaywall,
  paywallText,
  PaywallText,
} from '../lib/paywall';
import { lifetimeKey, priceOf, trialDays, useTier } from '../lib/purchases';
import { useTheme } from '../lib/theme';
import { whatPackAdds } from '../lib/upgrade';
import { Text } from './ui';

// Long enough for Home to settle, so the sheet doesn't land on a half-drawn screen.
const WAIT_MS = 2500;

/** Put once in the root layout. */
export function ComeBackHost() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const tier = useTier();
  const onHome = usePathname() === '/';
  const short = useWindowDimensions().height < 560;
  const { state } = useLibrary();
  // The sheet says how many guides are saved, so the free ones have to be on the phone.
  const ready = onHome && state.pack === 'small' && state.complete;
  const [text, setText] = useState<PaywallText | null>(null);

  useEffect(() => {
    // The holiday offer has the floor while it runs (lib/gift.ts).
    if (!ready || giftForSale() || !comeBackDue()) return;
    const timer = setTimeout(() => {
      // Asked again: they may have bought in the meantime.
      if (giftForSale() || !comeBackDue()) return;
      setText(
        paywallText('comeback', {
          total: guideCount('large'),
          extra: whatPackAdds('large', 'small').extra,
          days: trialDays(),
          yearly: priceOf('yearly'),
          lifetime: priceOf(lifetimeKey()),
        }),
      );
      noteComeBackShown();
    }, WAIT_MS);
    return () => clearTimeout(timer);
  }, [ready]);

  // Bought somewhere else while it was open.
  useEffect(() => {
    if (tier !== 'free') setText(null);
  }, [tier]);

  if (!text) return null;
  const close = () => {
    noteComeBackClosed();
    setText(null);
  };
  const go = () => {
    noteComeBackTapped();
    setText(null);
    // iOS can't open one sheet while another is still closing.
    setTimeout(() => openPaywall('comeback'), 350);
  };

  return (
    <Modal transparent animationType="fade" visible onRequestClose={close}>
      <Pressable
        style={[StyleSheet.absoluteFill, s.dim]}
        onPress={close}
        accessibilityLabel="Close"
      />
      <View
        pointerEvents="box-none"
        // Clear of the clock and camera column down the side of a closed Duo.
        style={[s.hold, { paddingLeft: insets.left + 8, paddingRight: insets.right + 8 }]}
      >
        <View
          style={[
            s.sheet,
            {
              backgroundColor: t.sheet,
              borderColor: t.cardEdge,
              marginBottom: Math.max(insets.bottom, 8),
            },
          ]}
        >
          <Image
            source={require('../../assets/illustrations/paywall-cabin.png')}
            style={[s.art, { height: short ? 70 : 150 }]}
            resizeMode="cover"
          />
          <Text style={[s.h, { color: t.text }]}>{text.again.title}</Text>
          <Text style={{ color: t.text, fontSize: 16.5, lineHeight: 23, textAlign: 'center' }}>
            {text.again.lead}
          </Text>
          <Pressable
            onPress={go}
            accessibilityRole="button"
            style={({ pressed }) => [
              s.cta,
              { backgroundColor: t.accent },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={{ color: t.accentText, fontSize: 18, fontWeight: '800' }}>
              {text.again.cta}
            </Text>
          </Pressable>
          <Pressable onPress={close} hitSlop={10} accessibilityRole="button" style={s.later}>
            <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>Not now</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  dim: { backgroundColor: 'rgba(11,26,21,0.38)' },
  hold: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%',
    maxWidth: 520,
    borderRadius: 34,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  art: { width: '100%', borderRadius: 22 },
  h: { fontSize: 24, fontWeight: '800', lineHeight: 29, textAlign: 'center' },
  cta: {
    minHeight: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  later: { alignItems: 'center', paddingVertical: 6 },
});
