// The larger building blocks the redesigned pages share: section headings, lists of rows in
// one glass card, picture cards, the red help button and the sheet that slides up.
import { Children, ReactNode, useState } from 'react';
import {
  Image,
  ImageSourcePropType,
  Modal,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  ALARM,
  AppIcon,
  Button,
  Card,
  ColorIcon,
  Gradient,
  IconName,
  IconTile,
  PageTitle,
  Text,
} from './ui';
import { Book, BookPage, useBook } from './Book';
import type { Art } from '../lib/art';
import { SHOW_ME } from '../lib/show-me';
import { useTextScale } from '../lib/text-scale';
import { PICTURE_DARK, usePicture } from '../lib/pictures';
import { useDark, useNight, useTheme } from '../lib/theme';
import { useWayBack } from '../lib/way-back';

// Guides whose first step is a "don't" or says little on its own get a clearer step as their
// picture. The rest use the first.
const COVER: Record<string, number> = {
  'jump-start': 7,
  'car-stuck': 4,
  overheat: 3,
  siphon: 2,
  birth: 3,
  latrine: 2,
  'camp-ticks': 1,
  fire: 5,
  shelter: 5,
};

/** The picture for a step of a guide, or the one that shows best what the guide is about. */
export function guidePicture(id: string, step = COVER[id] ?? 0): number | undefined {
  const pics = SHOW_ME[id]?.[step]?.pics;
  // Two pictures in one step swap back and forth: the later one shows the action, except
  // where it is a "don't".
  return id === 'power' ? pics?.[0] : pics?.[pics.length - 1];
}

/** The round button at the top of a page: back, or settings. */
export function RoundButton(props: {
  icon: 'chevron-back' | 'settings-sharp';
  label: string;
  onPress: () => void;
  /** On a picture: solid white, whatever the theme. */
  solid?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      hitSlop={10}
      style={({ pressed }) => [
        s.round,
        props.solid
          ? { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' }
          : { backgroundColor: t.card, borderColor: t.cardEdge },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Ionicons
        name={props.icon}
        size={props.icon === 'chevron-back' ? 24 : 22}
        color={props.solid ? '#0B1A15' : t.text}
      />
    </Pressable>
  );
}

/** The title of a tab page. Opened from a button instead of the tab bar, it has a way back. */
export function TabHead(props: { path: string; title: string; right?: ReactNode }) {
  const back = useWayBack(props.path);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {back && <RoundButton icon="chevron-back" label="Back" onPress={back} />}
      <PageTitle style={[{ flex: 1 }, !!back && { fontSize: 31, lineHeight: 37 }]}>
        {props.title}
      </PageTitle>
      {props.right}
    </View>
  );
}

/** A box with a real guide picture on top and its name under it. */
export function PhotoTile(props: {
  picture?: ImageSourcePropType;
  /** Drawn in place of a picture. */
  art?: ReactNode;
  title: string;
  onPress: () => void;
  label?: string;
}) {
  const t = useTheme();
  return (
    <Card onPress={props.onPress} label={props.label} style={s.photoTile}>
      {props.art ?? <Picture source={props.picture} style={{ borderRadius: 0 }} />}
      <View style={s.photoTileName}>
        <Text
          style={{
            color: t.text,
            fontSize: 15,
            fontWeight: '700',
            lineHeight: 19,
            textAlign: 'center',
          }}
          numberOfLines={4}
        >
          {props.title}
        </Text>
      </View>
    </Card>
  );
}

/** Drawn in place of a picture, for the topics that are whole books. */
export function BookSpines() {
  const books = [
    ['#6B4A2F', 40],
    ['#1F4E6B', 50],
    ['#0B6B4F', 56],
    ['#8E3B2E', 46],
    ['#5B6B2F', 52],
  ] as const;
  return (
    <Picture style={{ borderRadius: 0 }}>
      <View style={s.shelf}>
        {books.map(([color, height]) => (
          <View key={color} style={[s.spine, { backgroundColor: color, height }]}>
            <View style={s.band} />
          </View>
        ))}
      </View>
    </Picture>
  );
}

/** A section heading, with an optional link on the right. */
export function Heading(props: { children: ReactNode; action?: string; onAction?: () => void }) {
  const t = useTheme();
  return (
    <View style={s.head}>
      <Text accessibilityRole="header" style={[s.h2, { color: t.text }]}>
        {props.children}
      </Text>
      {!!props.action && (
        <Pressable onPress={props.onAction} hitSlop={12} accessibilityRole="button">
          <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>{props.action}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Rows in one glass card, with a thin line between them. */
export function Rows(props: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <Card style={[{ paddingVertical: 2 }, props.style]}>
      {Children.toArray(props.children).map((child, i) => (
        <View
          key={i}
          style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border }}
        >
          {child}
        </View>
      ))}
    </Card>
  );
}

export function Row(props: {
  icon?: IconName;
  /** A color picture in place of the icon. */
  art?: Art;
  /** Anything else in its place. */
  lead?: ReactNode;
  title: string;
  sub?: string;
  red?: boolean;
  /** Shown instead of the arrow. */
  end?: ReactNode;
  onPress?: () => void;
  label?: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={props.onPress}
      disabled={!props.onPress}
      accessibilityRole={props.onPress ? 'button' : undefined}
      accessibilityLabel={props.label}
      style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]}
    >
      {props.lead ? (
        props.lead
      ) : props.art ? (
        <ColorIcon name={props.art} size={46} />
      ) : (
        <IconTile name={props.icon ?? 'help'} hue={props.red ? 'red' : 'green'} size={42} />
      )}
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', lineHeight: 22 }}>
          {props.title}
        </Text>
        {!!props.sub && (
          <Text style={{ color: t.muted, fontSize: 15, lineHeight: 20 }}>{props.sub}</Text>
        )}
      </View>
      {props.end ?? <Ionicons name="chevron-forward" size={20} color={t.muted} />}
    </Pressable>
  );
}

/** An answer to tap in a list: a round mark when only one can be picked, a square one for many. */
export function Choice(props: {
  art?: Art;
  title: string;
  sub?: string;
  on: boolean;
  many?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole={props.many ? 'checkbox' : 'radio'}
      accessibilityState={props.many ? { checked: props.on } : { selected: props.on }}
      accessibilityLabel={props.title}
      style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]}
    >
      {props.art && <ColorIcon name={props.art} size={46} />}
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', lineHeight: 22 }}>
          {props.title}
        </Text>
        {!!props.sub && (
          <Text style={{ color: t.muted, fontSize: 15, lineHeight: 20 }}>{props.sub}</Text>
        )}
      </View>
      <Mark on={props.on} many={props.many} />
    </Pressable>
  );
}

/** The mark at the end of a Choice. */
export function Mark(props: { on: boolean; many?: boolean }) {
  const t = useTheme();
  return (
    <View
      style={[
        s.mark,
        { borderRadius: props.many ? 9 : 15, borderColor: props.on ? t.accent : t.text },
        props.on && { backgroundColor: t.accent },
      ]}
    >
      {props.on && <Ionicons name="checkmark" size={20} color={t.accentText} />}
    </View>
  );
}

/** A line and a plus and minus, for counting something. */
export function Counter(props: {
  art?: Art;
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
}) {
  const t = useTheme();
  // On a small phone, or with big text, the words need the picture's room.
  const tight = useWindowDimensions().width < 350 || useTextScale() > 1.3;
  const step = (by: number, icon: 'add' | 'remove', words: string, off: boolean) => (
    <Pressable
      onPress={() => props.onChange(props.value + by)}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={`${words} ${props.label}`}
      hitSlop={6}
      style={({ pressed }) => [
        s.count,
        { backgroundColor: t.soft },
        (pressed || off) && { opacity: 0.4 },
      ]}
    >
      <Ionicons name={icon} size={24} color={t.accent} />
    </Pressable>
  );
  return (
    <View style={s.row}>
      {props.art && !tight && <ColorIcon name={props.art} size={46} />}
      <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', lineHeight: 22, flex: 1 }}>
        {props.label}
      </Text>
      {step(-1, 'remove', 'Fewer', props.value <= (props.min ?? 0))}
      <Text style={[s.counted, { color: t.text }]}>{props.value}</Text>
      {step(1, 'add', 'More', props.value >= (props.max ?? 20))}
    </View>
  );
}

/** Equal boxes side by side, `across` to a row. With bigger text three become two. */
export function Tiles(props: { across?: 2 | 3; children: ReactNode }) {
  const big = useTextScale() > 1.2;
  const across = big ? 2 : (props.across ?? 3);
  return (
    <View style={s.tiles}>
      {Children.toArray(props.children).map((child, i) => (
        <View key={i} style={{ width: across === 2 ? '50%' : '33.333%', padding: 5 }}>
          {child}
        </View>
      ))}
    </View>
  );
}

/**
 * A guide's own picture beside its name. Every one is the same height, whatever it says: the
 * words get the picture's height and no more, so a list of them always lines up.
 */
export function PhotoRow(props: {
  picture?: ImageSourcePropType;
  /** Drawn in place of a picture, handed the size it should be. */
  art?: (style: StyleProp<ViewStyle>) => ReactNode;
  title: string;
  sub?: string;
  onPress: () => void;
  /** For a row on its own: the words are never cut, and it may be a little taller. */
  whole?: boolean;
  /** Green outline, for something waiting for you. */
  strong?: boolean;
  /** Puts an X where the arrow was, for a row someone can clear away. */
  onClear?: () => void;
}) {
  const t = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const scale = useTextScale() * Math.min(Math.max(fontScale, 1), 1.25);
  // Little room for words: the name in full, and no half of a line under it.
  const tight = scale > 1.2 || width < 350;
  // A name that needs a third line takes it from the words under it.
  const [long, setLong] = useState(false);
  const row = (
    <Card
      onPress={props.onPress}
      style={[
        s.photoRow,
        { minHeight: 18 + 86 * scale },
        props.strong && { borderColor: t.accent, borderWidth: 2 },
      ]}
    >
      {props.art ? props.art(s.photo) : <Picture source={props.picture} style={s.photo} />}
      <View style={{ flex: 1 }}>
        <Text
          numberOfLines={3}
          onTextLayout={(e) => setLong(e.nativeEvent.lines.length > 2)}
          style={{ color: t.text, fontSize: 17, fontWeight: '800', lineHeight: 22 }}
        >
          {props.title}
        </Text>
        {!!props.sub && !tight && (
          <Text
            numberOfLines={props.whole ? undefined : long ? 1 : 2}
            style={{ color: t.muted, fontSize: 15, lineHeight: 20 }}
          >
            {props.sub}
          </Text>
        )}
      </View>
      {props.onClear ? (
        <View style={s.clearRoom} />
      ) : (
        <Ionicons name="chevron-forward" size={20} color={t.muted} />
      )}
    </Card>
  );
  if (!props.onClear) return row;
  // Beside the row, not inside it, so a screen reader finds it as its own button.
  return (
    <View>
      {row}
      <Pressable
        onPress={props.onClear}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Clear ${props.title}`}
        style={({ pressed }) => [
          s.clear,
          { backgroundColor: t.border },
          pressed && { opacity: 0.6 },
        ]}
      >
        <Ionicons name="close" size={22} color={t.text} />
      </Pressable>
    </View>
  );
}

/** A guide drawing on its light panel, or its dark copy on a dark one. */
export function Picture(props: {
  source?: ImageSourcePropType;
  style?: StyleProp<ViewStyle>;
  label?: string;
  children?: ReactNode;
}) {
  const dark = useDark();
  const night = useNight();
  const source = usePicture(props.source);
  return (
    <View
      style={[
        s.picture,
        dark && { backgroundColor: night ? '#000000' : PICTURE_DARK },
        props.style,
      ]}
    >
      {!!source && (
        <Image
          source={source}
          accessibilityLabel={props.label}
          accessibilityIgnoresInvertColors
          style={{ width: '100%', height: '100%', opacity: night ? 0.6 : 1 }}
          resizeMode="cover"
        />
      )}
      {props.children}
    </View>
  );
}

/** The one red button on Home. */
export function HelpButton(props: {
  title: string;
  sub: string;
  icon: IconName;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      style={({ pressed }) => [s.help, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}
    >
      <Gradient colors={ALARM} radius={24} />
      <View>
        <AppIcon name={props.icon} size={36} color="#FFFFFF" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.helpTitle}>{props.title}</Text>
        <Text style={s.helpSub}>{props.sub}</Text>
      </View>
      <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
    </Pressable>
  );
}

/** Room to leave under a page's last line when it has a FloatBar. */
export const FLOAT_BAR = 130;

/** The one thing to do on this page, floating over it so nobody has to scroll to find it. */
/**
 * A page of questions with its button always in sight. Open like a book, the first `split`
 * things sit on the left page, and the rest on the right with the button under them.
 */
export function FormPage(props: {
  children: ReactNode;
  split: number;
  label: string;
  note?: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const book = useBook();
  const { children, split, label, note, disabled, onPress } = props;
  if (!book)
    return (
      <View style={{ flex: 1 }}>
        <ScrollView bounces={false} contentContainerStyle={s.form}>
          {children}
        </ScrollView>
        <FloatBar label={label} note={note} disabled={disabled} onPress={onPress} />
      </View>
    );
  const all = Children.toArray(children);
  return (
    <Book
      left={
        <BookPage safe={false} contentContainerStyle={{ gap: 12 }}>
          {all.slice(0, split)}
        </BookPage>
      }
      right={
        <BookPage
          safe={false}
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{ gap: 12 }}
        >
          {all.slice(split)}
          {!!note && (
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '800', lineHeight: 23 }}>
              {note}
            </Text>
          )}
          <Button label={label} disabled={disabled} onPress={onPress} />
        </BookPage>
      }
    />
  );
}

export function FloatBar(props: {
  label: string;
  onPress: () => void;
  onBack?: () => void;
  /** Softer, for skipping. */
  quiet?: boolean;
  /** What the button is about to keep, said in a line above it. */
  note?: string;
  disabled?: boolean;
}) {
  const t = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[s.floatWrap, { paddingBottom: Math.max(bottom, 12) }]}>
      <View
        style={[
          s.float,
          { backgroundColor: t.sheet, borderColor: t.cardEdge },
          !!props.note && { borderRadius: 30, paddingTop: 12 },
        ]}
      >
        {!!props.note && (
          <Text
            accessibilityLiveRegion="polite"
            style={{
              color: t.text,
              fontSize: 17,
              fontWeight: '800',
              lineHeight: 23,
              textAlign: 'center',
            }}
          >
            {props.note}
          </Text>
        )}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {props.onBack && (
            <Pressable
              onPress={props.onBack}
              accessibilityRole="button"
              accessibilityLabel="Go back one question"
              style={({ pressed }) => [
                s.floatBack,
                { backgroundColor: t.soft },
                pressed && { opacity: 0.6 },
              ]}
            >
              <Ionicons name="arrow-back" size={24} color={t.accent} />
            </Pressable>
          )}
          <Button
            label={props.label}
            kind={props.quiet ? 'secondary' : 'primary'}
            onPress={props.onPress}
            disabled={props.disabled}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    </View>
  );
}

/** A panel that slides up over the page. Tap outside it, or swipe back, to put it away. */
export function Sheet(props: { open: boolean; onClose: () => void; children: ReactNode }) {
  const t = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal
      visible={props.open}
      transparent
      animationType="slide"
      onRequestClose={props.onClose}
      statusBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          onPress={props.onClose}
          accessibilityLabel="Close"
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(5,15,12,0.45)' }]}
        />
        <View
          accessibilityViewIsModal
          style={[s.sheet, { backgroundColor: t.sheet, borderColor: t.cardEdge }]}
        >
          <ScrollView
            bounces={false}
            contentContainerStyle={{
              padding: 20,
              gap: 12,
              paddingBottom: Math.max(bottom, 14) + 8,
            }}
          >
            {props.children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  form: { paddingHorizontal: 18, paddingTop: 10, gap: 12, paddingBottom: FLOAT_BAR + 20 },
  floatWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12 },
  float: {
    borderRadius: 36,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 8,
    gap: 10,
    shadowColor: '#06281C',
    shadowOpacity: 0.22,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  floatBack: {
    width: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shelf: {
    ...(StyleSheet.absoluteFill as object),
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 3,
    paddingBottom: 12,
  },
  spine: { width: 14, borderRadius: 3, paddingTop: 7 },
  band: { height: 3, backgroundColor: 'rgba(255,255,255,0.45)' },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  photoTile: { padding: 0, overflow: 'hidden', borderRadius: 20, flexGrow: 1 },
  photoTileName: {
    flexGrow: 1,
    minHeight: 52,
    paddingHorizontal: 6,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 14,
  },
  h2: { fontSize: 21, fontWeight: '800', lineHeight: 27, letterSpacing: -0.4, flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    minHeight: 60,
    paddingVertical: 9,
  },
  mark: {
    width: 30,
    height: 30,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counted: { fontSize: 22, fontWeight: '800', minWidth: 28, textAlign: 'center' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', margin: -5 },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 8,
    paddingRight: 14,
  },
  photo: { width: 116, borderRadius: 14 },
  clearRoom: { width: 34 },
  clear: {
    position: 'absolute',
    right: 12,
    top: '50%',
    marginTop: -18,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  picture: {
    width: '100%',
    aspectRatio: 720 / 520,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#EAF3EC',
  },
  help: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 80,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: '#B8231A',
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  helpTitle: { color: '#FFFFFF', fontSize: 23, fontWeight: '800', lineHeight: 28 },
  helpSub: { color: '#FFFFFF', fontSize: 16, lineHeight: 21 },
  sheet: {
    maxHeight: '88%',
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});
