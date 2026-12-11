// The occasional pop-up that points people to the packs. When and how often it shows is
// decided in src/lib/pack-popup.ts; this file only draws it. Three looks take turns:
//
// - nudge:  a small glass card above the tab bar. No dimming, fades away by itself.
// - sheet:  a glass sheet from the bottom with four tiles of what Large has.
// - levels: a card with Small / Medium / Large side by side, Large marked "Biggest".
//
// No prices here (Troy): the button goes to the packs page, where prices are shown.
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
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
import { GRADIENTS, Hue, TOPIC_LOOK, useDark, useTheme } from '../lib/theme';
import { AppIcon, Button, IconTile, IconName, Text } from './ui';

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
// A sheet from the bottom with four tiles of what Large has.

const SHEET_TILES: { topic: string; label: string }[] = [
  { topic: 'grow', label: 'Grow food' },
  { topic: 'water', label: 'Clean water' },
  { topic: 'manuals', label: 'Field manuals' },
  { topic: 'power', label: 'Power' },
];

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
        <View style={[s.grab, { backgroundColor: t.border }]} />
        <CloseButton onPress={props.onClose} />
        <IconTile name="bookshelf" hue="sun" size={68} />
        <Text style={[s.h, { color: t.text }]}>{'Be ready\nfor anything'}</Text>
        <Text style={[s.body, { color: t.text }]}>
          You have the basics. Unlimited adds{' '}
          <Text style={{ fontWeight: '800', color: t.text }}>
            {props.story.extra.toLocaleString()} more guides
          </Text>{' '}
          for the long haul. All offline.
        </Text>
        <View style={s.grid}>
          {SHEET_TILES.map((tile) => {
            const look = TOPIC_LOOK[tile.topic];
            return <MiniTile key={tile.topic} icon={look.icon} hue={look.hue} label={tile.label} />;
          })}
        </View>
        <Button label={tryLabel()} onPress={props.onGo} style={s.wide} />
        <Button label="Not now" kind="quiet" onPress={props.onClose} style={s.wide} />
      </View>
    </View>
  );
}

function MiniTile(props: { icon: IconName; hue: Hue; label: string }) {
  const t = useTheme();
  return (
    <View style={[s.mini, { backgroundColor: t.solid, borderColor: t.border }]}>
      <IconTile name={props.icon} hue={props.hue} size={44} />
      <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }} numberOfLines={1}>
        {props.label}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// What you have now (Free, or the old Medium pack) next to Unlimited. Two tiles only:
// Troy found a third "Medium" tile confusing now that Medium is not sold.

function Levels(props: {
  story: LargeStory;
  tier: 'free' | 'medium' | 'large';
  onGo: () => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const panel = usePanel();
  const { width } = useWindowDimensions();
  const { counts, times } = props.story;
  const mine = props.tier === 'medium' ? 'medium' : 'small';
  return (
    <View
      pointerEvents="box-none"
      style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center' }]}
    >
      <View style={[panel, s.levels, { width: Math.min(width - 28, 480) }]}>
        <CloseButton onPress={props.onClose} />
        <Text style={[s.h, { color: t.text, marginTop: 18 }]}>
          {mine === 'small' ? 'You have the basics' : 'You have a big library'}
        </Text>
        <Text style={[s.body, { color: t.text }]}>
          {times > 1
            ? `${mine === 'small' ? 'Enough for the first few days. ' : ''}Unlimited is the whole library, ${times} times more, for the long haul.`
            : 'Unlimited is the whole library, for the long haul.'}
        </Text>
        <View style={s.lvls}>
          <Level
            icon={mine === 'small' ? 'bag-personal' : 'book-open-variant'}
            hue={mine === 'small' ? 'green' : 'blue'}
            n={mine === 'small' ? counts.small : counts.medium}
            name={mine === 'small' ? 'Free' : 'Medium pack'}
            note=""
            mine
          />
          <Level
            icon="bookshelf"
            hue="sun"
            n={counts.large}
            name="Unlimited"
            note="Every guide"
            biggest
          />
        </View>
        <Button label={tryLabel()} onPress={props.onGo} style={s.wide} />
        <Button label="Maybe later" kind="quiet" onPress={props.onClose} style={s.wide} />
      </View>
    </View>
  );
}

function Level(props: {
  icon: IconName;
  hue: Hue;
  n: number;
  name: string;
  note: string;
  mine?: boolean;
  biggest?: boolean;
}) {
  const t = useTheme();
  const ring = props.biggest ? GRADIENTS.sun[1] : props.mine ? GRADIENTS.green[1] : t.cardEdge;
  return (
    <View
      style={[
        s.lvl,
        { backgroundColor: t.solid, borderColor: ring === t.cardEdge ? t.border : ring },
        (props.biggest || props.mine) && { borderWidth: 2 },
        props.biggest && { transform: [{ scale: 1.05 }] },
      ]}
    >
      {props.biggest && (
        <View style={[s.badge, { backgroundColor: GRADIENTS.sun[1] }]}>
          <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>Whole library</Text>
        </View>
      )}
      <IconTile name={props.icon} hue={props.hue} size={44} />
      <Text style={{ color: t.text, fontSize: 21, fontWeight: '800', marginTop: 6 }}>
        {props.n.toLocaleString()}
      </Text>
      <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>{props.name}</Text>
      {props.mine ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
          <AppIcon name="check-circle" size={15} color={t.accent} />
          <Text style={{ color: t.accent, fontSize: 15, fontWeight: '700' }}>Yours</Text>
        </View>
      ) : (
        <Text style={{ color: t.muted, fontSize: 15 }} numberOfLines={1}>
          {props.note}
        </Text>
      )}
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
  sheet: {
    alignItems: 'center',
    borderRadius: 40,
    paddingTop: 10,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  grab: { width: 40, height: 5, borderRadius: 3, marginBottom: 14 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignSelf: 'stretch',
    marginBottom: 16,
  },
  mini: {
    flexBasis: '47%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 22,
    borderWidth: 1,
  },
  // levels
  levels: {
    alignItems: 'center',
    borderRadius: 36,
    paddingTop: 24,
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  lvls: { flexDirection: 'row', gap: 9, alignSelf: 'stretch', marginTop: 6, marginBottom: 18 },
  lvl: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 14,
    paddingBottom: 12,
    borderRadius: 22,
    borderWidth: 1,
  },
  badge: {
    position: 'absolute',
    top: -11,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 10,
  },
});
