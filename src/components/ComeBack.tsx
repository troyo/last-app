'use no memo';
// The come-back offer. Someone closed the paywall without buying; the next time they open the
// app they get ONE small sheet: "Still want to try it free?" One button starts the free trial.
// It never shows again after that, whatever they do. The rules are in lib/paywall.ts and the
// words can be changed from GitHub (config/paywall.json, "text" > "back").
import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { guideCount } from '../lib/card-tiers';
import {
  comeBackDue,
  noteComeBackClosed,
  noteComeBackShown,
  noteComeBackTapped,
  paywallText,
  PaywallText,
} from '../lib/paywall';
import { buy, initPurchases, lifetimeKey, priceOf, trialDays, useTier } from '../lib/purchases';
import { useTheme } from '../lib/theme';
import { whatPackAdds } from '../lib/upgrade';
import { AppIcon, Text } from './ui';

// Long enough for Home to settle, so the sheet doesn't land on a half-drawn screen.
const WAIT_MS = 2500;

/** Put once in the root layout. */
export function ComeBackHost() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const tier = useTier();
  const [text, setText] = useState<PaywallText | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!comeBackDue()) return;
    const timer = setTimeout(() => {
      // Asked again: they may have bought in the meantime, and a free trial must be on offer.
      if (!comeBackDue() || trialDays() <= 0) return;
      initPurchases();
      const total = guideCount('large');
      setText(
        paywallText('comeback', {
          total,
          extra: whatPackAdds('large', 'small').extra,
          days: trialDays(),
          yearly: priceOf('yearly'),
          lifetime: priceOf(lifetimeKey()),
        }),
      );
      noteComeBackShown();
    }, WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  // Bought somewhere else while it was open.
  useEffect(() => {
    if (tier !== 'free') setText(null);
  }, [tier]);

  if (!text) return null;
  const close = () => {
    noteComeBackClosed();
    setText(null);
  };
  const start = async () => {
    if (busy) return;
    noteComeBackTapped();
    setBusy(true);
    const r = await buy('yearly');
    setBusy(false);
    if (r === 'bought') {
      setText(null);
      Alert.alert(
        'Your free trial has started',
        'Open My library to save everything to your phone, so it’s there when you need it.',
      );
    } else if (r === 'offline')
      Alert.alert(
        'No connection to the App Store',
        'Starting the trial needs internet for a moment. After that, everything works offline.',
      );
    else if (r === 'failed')
      Alert.alert('That didn’t go through', 'You were not charged. Please try again in a moment.');
  };

  return (
    <Modal transparent animationType="fade" visible onRequestClose={close}>
      <Pressable
        style={[StyleSheet.absoluteFill, s.dim]}
        onPress={close}
        accessibilityLabel="Close"
      />
      <View pointerEvents="box-none" style={s.hold}>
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
          <Pressable
            onPress={close}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={[s.x, { backgroundColor: t.soft }]}
          >
            <AppIcon name="close" size={18} color={t.text} />
          </Pressable>
          <Text style={[s.h, { color: t.text }]}>{text.back.title}</Text>
          <Text style={{ color: t.text, fontSize: 16.5, lineHeight: 23 }}>{text.back.lead}</Text>
          <View style={s.line}>
            <AppIcon name="check-circle" size={22} color={t.accent} />
            <Text style={{ color: t.text, fontSize: 16, lineHeight: 21, flex: 1 }}>
              <Text style={{ color: t.text, fontWeight: '800' }}>{text.back.line[0]}</Text>{' '}
              {text.back.line[1]}
            </Text>
          </View>
          <Pressable
            onPress={start}
            disabled={busy}
            accessibilityRole="button"
            style={({ pressed }) => [
              s.cta,
              { backgroundColor: t.accent },
              (pressed || busy) && { opacity: busy ? 0.45 : 0.85 },
            ]}
          >
            <Text style={{ color: t.accentText, fontSize: 18, fontWeight: '800' }}>{text.cta}</Text>
          </Pressable>
          {/* The price after the trial, right under the button that starts it. */}
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 20, textAlign: 'center' }}>
            {text.under}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  dim: { backgroundColor: 'rgba(11,26,21,0.38)' },
  hold: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 8 },
  sheet: {
    width: '100%',
    maxWidth: 520,
    borderRadius: 34,
    borderWidth: 1,
    paddingTop: 24,
    paddingHorizontal: 20,
    paddingBottom: 18,
    gap: 12,
  },
  x: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  h: { fontSize: 24, fontWeight: '800', lineHeight: 29, paddingRight: 40 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cta: {
    minHeight: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    marginTop: 2,
  },
});
