// The occasional pop-up that points people to the packs. When and how often it shows is
// decided in src/lib/pack-popup.ts; this file only draws it. Three looks take turns:
//
// - nudge:  a small glass card above the tab bar. No dimming, fades away by itself.
// - sheet:  a sheet from the bottom with the cabin picture: "Save it before you need it".
// - levels: a card with "You have 74 of 3,494 guides" and a bar.
//
// No prices here (Troy): the button goes to the packs page, where prices are shown.
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  largeStory,
  LargeStory,
  noteBought,
  noteClosed,
  noteFaded,
  noteTapped,
  onPopup,
  PopupLook,
  refreshPopupConfig,
} from '../lib/pack-popup';
import { openPaywall } from '../lib/paywall';
import { tryLabel } from './UpgradeCard';
import { useTier } from '../lib/purchases';
import { useDark, useTheme } from '../lib/theme';
import { AppIcon, Button, IconTile, Text } from './ui';

const NUDGE_SECONDS = 8;

/** Put once in the root layout. Shows a pop-up when the rules in pack-popup.ts say so. */
export function PackPopupHost() {
  const tier = useTier();
  const [look, setLook] = useState<PopupLook | null>(null);
  const [story, setStory] = useState<LargeStory | null>(null);

  useEffect(
    () =>
      onPopup((next) => {
        const st = largeStory(tier);
        if (!st) return;
        setStory(st);
        setLook(next);
      }),
    [tier],
  );

  // Pick up the latest odds for the experiment when there's internet.
  useEffect(() => {
    refreshPopupConfig();
  }, []);

  // A pack bought soon after tapping a pop-up is that pop-up's sale.
  const before = useRef(tier);
  useEffect(() => {
    if (before.current !== tier && tier !== 'free') noteBought(before.current);
    before.current = tier;
  }, [tier]);

  if (!look || !story) return null;
  const close = (counts: boolean) => {
    if (counts) noteClosed(tier, look);
    else noteFaded(tier, look);
    setLook(null);
  };
  const go = () => {
    noteTapped(tier, look);
    setLook(null);
    openPaywall('popup');
  };
  if (look === 'nudge') return <Nudge story={story} onGo={go} onClose={close} />;
  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => close(true)}>
      <Pressable
        style={[StyleSheet.absoluteFill, s.dim]}
        onPress={() => close(true)}
        accessibilityLabel="Close"
      />
      {look === 'sheet' ? (
        <Sheet story={story} onGo={go} onClose={() => close(true)} />
      ) : (
        <Levels story={story} tier={tier} onGo={go} onClose={() => close(true)} />
      )}
    </Modal>
  );
}

function CloseButton({ onPress }: { onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel="Close"
      style={[s.x, { backgroundColor: t.soft }]}
    >
      <AppIcon name="close" size={20} color={t.text} />
    </Pressable>
  );
}

/** The see-through white panel every look sits on. */
function usePanel() {
  const t = useTheme();
  const dark = useDark();
  return [s.panel, { backgroundColor: t.sheet, borderColor: t.cardEdge }, dark && s.flat];
}

// ---------------------------------------------------------------------------
// A small card above the tab bar.

function Nudge(props: { story: LargeStory; onGo: () => void; onClose: (counts: boolean) => void }) {
  const t = useTheme();
  const panel = usePanel();
  const insets = useSafeAreaInsets();
  const fade = useRef(new Animated.Value(0)).current;
  const { onClose } = props;
  // The newest onClose, without restarting the timer below each time the host redraws.
  const done = useRef(onClose);
  done.current = onClose;

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 260, useNativeDriver: true }).start();
    // Fades away by itself. That doesn't count as a close.
    const timer = setTimeout(() => {
      Animated.timing(fade, { toValue: 0, duration: 260, useNativeDriver: true }).start(() =>
        done.current(false),
      );
    }, NUDGE_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [fade]);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        s.nudgeWrap,
        {
          bottom: insets.bottom + 78,
          opacity: fade,
          transform: [
            { translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
          ],
        },
      ]}
    >
      <View style={[panel, s.nudge]}>
        <IconTile name="bookshelf" hue="sun" size={46} />
        <Pressable
          onPress={props.onGo}
          style={{ flex: 1 }}
          accessibilityRole="button"
          accessibilityLabel={`Liking these? ${props.story.extra.toLocaleString()} more guides in Unlimited.`}
        >
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>Liking these?</Text>
          <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={1}>
            {props.story.extra.toLocaleString()} more guides
          </Text>
        </Pressable>
        <Pressable
          onPress={props.onGo}
          style={({ pressed }) => [
            s.see,
            { backgroundColor: t.accent },
            pressed && { opacity: 0.8 },
          ]}
          accessibilityRole="button"
        >
          <Text style={{ color: t.accentText, fontSize: 16, fontWeight: '700' }}>See</Text>
        </Pressable>
        <Pressable
          onPress={() => onClose(true)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={s.xSmall}
        >
          <AppIcon name="close" size={18} color={t.muted} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// The honest urgency both big looks lean on (Troy asked for some): downloads only work while
// there is still internet, so the time to save the library is before it is needed. No timers,
// no fake "offer ends": that would be untrue and Apple rejects it.

/** "7 days free. Cancel anytime." under the button, only when the button offers the trial. */
function TrialLine() {
  const t = useTheme();
  if (!/free/i.test(tryLabel())) return null;
  return (
    <Text style={{ color: t.text, fontSize: 15, textAlign: 'center', marginTop: 8 }}>
      Nothing to pay today. Cancel anytime.
    </Text>
  );
}

// ---------------------------------------------------------------------------
// A sheet from the bottom with the cabin picture on top.

function Sheet(props: { story: LargeStory; onGo: () => void; onClose: () => void }) {
  const t = useTheme();
  const panel = usePanel();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return (
    <View
      pointerEvents="box-none"
      style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end', alignItems: 'center' }]}
    >
      <View
        style={[
          panel,
          s.sheet,
          { marginBottom: Math.max(insets.bottom, 8), width: Math.min(width - 16, 520) },
        ]}
      >
        <Image
          source={require('../../assets/illustrations/paywall-cabin.png')}
          style={s.pic}
          resizeMode="cover"
        />
        <CloseButton onPress={props.onClose} />
        <View style={s.sheetBody}>
          <Text style={[s.h, { color: t.text }]}>{'Save it before\nyou need it'}</Text>
          <Text style={[s.body, { color: t.text }]}>
            When the power or internet goes out, you can’t download more. Put all{' '}
            <Text style={{ fontWeight: '800', color: t.text }}>
              {props.story.counts.large.toLocaleString()} guides
            </Text>{' '}
            on your phone today.
          </Text>
          <Button label={tryLabel()} onPress={props.onGo} style={s.wide} />
          <TrialLine />
          <Button label="Not now" kind="quiet" onPress={props.onClose} style={s.wide} />
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// "You have 74 of 3,494 guides" with a bar, the same picture My library uses. The small
// filled part of the bar does the talking.

function Levels(props: {
  story: LargeStory;
  tier: 'free' | 'medium' | 'large';
  onGo: () => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const panel = usePanel();
  const { width } = useWindowDimensions();
  const { counts } = props.story;
  const have = props.tier === 'medium' ? counts.medium : counts.small;
  const all = counts.large;
  const missing = all - have;
  return (
    <View
      pointerEvents="box-none"
      style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center' }]}
    >
      <View style={[panel, s.levels, { width: Math.min(width - 28, 480) }]}>
        <CloseButton onPress={props.onClose} />
        <IconTile name="bookshelf" hue="sun" size={56} />
        <Text style={[s.h, { color: t.text }]}>
          {`You have ${have.toLocaleString()} of\n${all.toLocaleString()} guides`}
        </Text>
        <View style={[s.track, { backgroundColor: t.soft }]}>
          <View
            style={[
              s.fill,
              { backgroundColor: t.accent, width: `${Math.max(4, (have / all) * 100)}%` },
            ]}
          />
        </View>
        <Text style={[s.body, { color: t.text }]}>
          {props.tier === 'medium'
            ? 'That covers a few weeks. '
            : 'That covers the first few days. '}
          Save the other{' '}
          <Text style={{ fontWeight: '800', color: t.text }}>{missing.toLocaleString()}</Text> while
          you still have internet.
        </Text>
        <Button label={tryLabel()} onPress={props.onGo} style={s.wide} />
        <TrialLine />
        <Button label="Maybe later" kind="quiet" onPress={props.onClose} style={s.wide} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  dim: { backgroundColor: 'rgba(11,26,21,0.38)' },
  panel: {
    borderWidth: 1,
    shadowColor: '#0B1A15',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  flat: { shadowOpacity: 0 },
  x: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  xSmall: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  h: {
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 29,
    textAlign: 'center',
    marginTop: 12,
    paddingHorizontal: 34,
  },
  body: { fontSize: 16.5, lineHeight: 23, textAlign: 'center', marginTop: 8, marginBottom: 16 },
  wide: { alignSelf: 'stretch' },
  // nudge
  nudgeWrap: { position: 'absolute', left: 14, right: 14, alignItems: 'center' },
  nudge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 30,
    width: '100%',
    maxWidth: 520,
  },
  see: { height: 42, paddingHorizontal: 18, borderRadius: 21, justifyContent: 'center' },
  // sheet
  sheet: { borderRadius: 40, overflow: 'hidden' },
  pic: { width: '100%', height: 168 },
  sheetBody: { alignItems: 'center', paddingTop: 18, paddingHorizontal: 20, paddingBottom: 12 },
  // levels
  levels: {
    alignItems: 'center',
    borderRadius: 36,
    paddingTop: 26,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  track: { alignSelf: 'stretch', height: 14, borderRadius: 7, marginTop: 16, overflow: 'hidden' },
  fill: { height: 14, borderRadius: 7 },
});
