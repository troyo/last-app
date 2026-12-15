// The open-like-a-book layout for folding phones (iPhone Duo and friends).
//
// When the phone is open, the screen is wide and the fold runs down the middle. Instead of
// stretching one phone page across it, a screen becomes two pages: one each side of the
// fold, with nothing to read or tap on the fold itself.
import { Children, ComponentRef, ReactNode, Ref } from 'react';
import {
  ScrollView,
  ScrollViewProps,
  StyleProp,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDark } from '../lib/theme';

/** Room kept clear each side of the fold, so no words or buttons sit on the crease. */
export const SPINE = 14;

/**
 * True when the screen is wide enough, and wider than it is tall, to show two pages.
 * It goes by the room the app really has, so half of a split screen is one page again.
 */
export function useBook(): boolean {
  const { width, height } = useWindowDimensions();
  // The height check keeps an ordinary phone turned on its side (wide but very short) on
  // the one-page layout: two pages there would each be a thin strip.
  return width >= 700 && width > height && height >= 560;
}

/** Open, the camera sits on the side, so the phone gives no room at the top. Keep our own. */
export const BOOK_TOP = 18;

const RIBBON = '#E4572E';

/** The soft shadow a real book has where its pages dip into the spine. */
function SpineShade(props: { side: 'left' | 'right'; dark: boolean }) {
  const strips = [0.11, 0.075, 0.05, 0.032, 0.018, 0.008];
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        [props.side === 'left' ? 'right' : 'left']: 0,
        flexDirection: props.side === 'left' ? 'row-reverse' : 'row',
      }}
    >
      {strips.map((o, i) => (
        <View
          key={i}
          style={{
            width: 4,
            backgroundColor: props.dark ? `rgba(0,0,0,${o * 3})` : `rgba(40,60,50,${o})`,
          }}
        />
      ))}
    </View>
  );
}

/** One paper page, with the edges of the pages under it peeking out at the outer side. */
function Sheet(props: { side: 'left' | 'right'; dark: boolean; children: ReactNode }) {
  const { side, dark } = props;
  const left = side === 'left';
  const round = left
    ? { borderTopLeftRadius: 24, borderBottomLeftRadius: 24 }
    : { borderTopRightRadius: 24, borderBottomRightRadius: 24 };
  const paper = dark ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.5)';
  const edge = dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.9)';
  const under = (n: number) => (
    <View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          top: 3 * n,
          bottom: -3 * n,
          left: left ? -3 * n : 0,
          right: left ? 0 : -3 * n,
          backgroundColor: dark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.32)',
          borderWidth: 1,
          borderColor: dark ? 'rgba(255,255,255,0.06)' : 'rgba(20,40,30,0.06)',
        },
        round,
      ]}
    />
  );
  return (
    <View style={{ flex: 1, [left ? 'marginLeft' : 'marginRight']: 12 }}>
      {under(2)}
      {under(1)}
      <View
        style={[
          {
            flex: 1,
            overflow: 'hidden',
            backgroundColor: paper,
            borderWidth: 1,
            borderColor: edge,
          },
          left
            ? { borderRightWidth: 0, paddingRight: SPINE }
            : { borderLeftWidth: 0, paddingLeft: SPINE },
          round,
        ]}
      >
        {props.children}
        <SpineShade side={side} dark={dark} />
      </View>
    </View>
  );
}

/** A ribbon bookmark hanging over the spine, the way a field guide has one. */
function Ribbon() {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: '50%', marginLeft: -9 }}
    >
      <View style={{ width: 18, height: 40, backgroundColor: RIBBON }} />
      <View
        style={{
          width: 0,
          height: 0,
          borderLeftWidth: 9,
          borderRightWidth: 9,
          borderBottomWidth: 9,
          borderLeftColor: RIBBON,
          borderRightColor: RIBBON,
          borderBottomColor: 'transparent',
        }}
      />
    </View>
  );
}

/** Two pages side by side with the fold between them, drawn as an open book. */
export function Book(props: {
  left: ReactNode;
  right: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** For pages that are always dark, like the night-sky setup screens. */
  night?: boolean;
  /** No paper, shadow or ribbon: for full-picture screens like the paywall and setup. */
  plain?: boolean;
}) {
  const dark = useDark() || !!props.night;
  // Open, the camera and the phone's own tab rail sit down one side. Both pages stay clear
  // of them, so nothing to read or tap ends up underneath.
  const insets = useSafeAreaInsets();
  const side = { paddingLeft: insets.left, paddingRight: insets.right };
  if (props.plain)
    return (
      <View style={[{ flex: 1, flexDirection: 'row' }, side, props.style]}>
        <View style={{ flex: 1, paddingRight: SPINE }}>{props.left}</View>
        <View
          pointerEvents="none"
          style={{
            width: 1,
            marginVertical: 18,
            backgroundColor: dark ? 'rgba(255,255,255,0.10)' : 'rgba(20,40,30,0.08)',
          }}
        />
        <View style={{ flex: 1, paddingLeft: SPINE }}>{props.right}</View>
      </View>
    );
  return (
    <View style={[{ flex: 1 }, side, props.style]}>
      <View style={{ flex: 1, flexDirection: 'row', marginTop: 6, marginBottom: 14 }}>
        <Sheet side="left" dark={dark}>
          {props.left}
        </Sheet>
        <Sheet side="right" dark={dark}>
          {props.right}
        </Sheet>
        <Ribbon />
      </View>
    </View>
  );
}

/** One page of the book: it scrolls on its own, so the other page stays put. */
export function BookPage({
  children,
  pad = 20,
  top = 0,
  bottom = 28,
  safe = true,
  contentContainerStyle,
  ...rest
}: ScrollViewProps & {
  children: ReactNode;
  ref?: Ref<ComponentRef<typeof ScrollView>>;
  pad?: number;
  top?: number;
  bottom?: number;
  /** Keep clear of the clock and the home bar. Off when a title bar already does. */
  safe?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      {...rest}
      contentContainerStyle={[
        {
          paddingHorizontal: pad,
          paddingTop: (safe ? Math.max(insets.top, BOOK_TOP) : 12) + top,
          paddingBottom: insets.bottom + bottom,
        },
        contentContainerStyle,
      ]}
    >
      {children}
    </ScrollView>
  );
}

/**
 * A scrolling page that becomes two pages when the phone is open like a book. On a phone it
 * is a plain scrolling list. Open, the things in it are dealt onto the left and right pages:
 * the first half on the left unless `split` says how many go there.
 */
export function Spread({
  children,
  split,
  style,
  ref,
  ...rest
}: ScrollViewProps & {
  children: ReactNode;
  split?: number;
  /** Open like a book, this is the right page (where a form's last box and button are). */
  ref?: Ref<ComponentRef<typeof ScrollView>>;
}) {
  const book = useBook();
  if (!book)
    return (
      <ScrollView ref={ref} style={style} {...rest}>
        {children}
      </ScrollView>
    );
  const all = Children.toArray(children);
  const cut = split ?? Math.ceil(all.length / 2);
  return (
    <Book
      style={style}
      left={
        <ScrollView showsVerticalScrollIndicator={false} {...rest}>
          {all.slice(0, cut)}
        </ScrollView>
      }
      right={
        <ScrollView ref={ref} showsVerticalScrollIndicator={false} {...rest}>
          {all.slice(cut)}
        </ScrollView>
      }
    />
  );
}
