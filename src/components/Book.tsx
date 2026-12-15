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

/** Two pages side by side with the fold between them. */
export function Book(props: {
  left: ReactNode;
  right: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** For pages that are always dark, like the night-sky setup screens. */
  night?: boolean;
}) {
  const dark = useDark() || !!props.night;
  // Open, the camera and the phone's own tab rail sit down one side. Both pages stay clear
  // of them, so nothing to read or tap ends up underneath.
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        { flex: 1, flexDirection: 'row', paddingLeft: insets.left, paddingRight: insets.right },
        props.style,
      ]}
    >
      <View style={{ flex: 1, paddingRight: SPINE }}>{props.left}</View>
      {/* A whisper of a line where the pages meet, like the gutter of a book. */}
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
          paddingTop: (safe ? insets.top : 0) + top,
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
