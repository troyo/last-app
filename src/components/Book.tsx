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

// The open book is bound in the app's own green leather (Troy's pick): a slim stitched cover,
// a thin stack of pages down each outer edge, and warm white paper. It is kept slim on
// purpose: what is on the pages matters more than the binding.
type Leather = {
  cover: string;
  coverEdge: string;
  stitch: string;
  paper: string;
  frame: number;
  block: number;
};
const LEATHER: Leather = {
  cover: '#1F5A44',
  coverEdge: '#143D2E',
  stitch: 'rgba(255,255,255,0.38)',
  paper: '#FDFBF6',
  frame: 9,
  block: 5,
};

/** The stack of pages you see at the outer edge of a thick book. */
function PageBlock(props: { side: 'left' | 'right'; width: number; dark: boolean }) {
  const lines = Math.max(2, Math.round(props.width / 2.5));
  return (
    <View
      pointerEvents="none"
      style={{
        width: props.width,
        flexDirection: 'row',
        marginVertical: 5,
        overflow: 'hidden',
        borderTopLeftRadius: props.side === 'left' ? 6 : 0,
        borderBottomLeftRadius: props.side === 'left' ? 6 : 0,
        borderTopRightRadius: props.side === 'right' ? 6 : 0,
        borderBottomRightRadius: props.side === 'right' ? 6 : 0,
      }}
    >
      {Array.from({ length: lines }, (_, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            backgroundColor: props.dark ? '#2A322E' : '#F3EDE0',
            borderRightWidth: 1,
            borderRightColor: props.dark ? 'rgba(0,0,0,0.5)' : 'rgba(120,95,60,0.28)',
          }}
        />
      ))}
    </View>
  );
}

function LeatherBook(props: { look: Leather; dark: boolean; left: ReactNode; right: ReactNode }) {
  const { look: k, dark } = props;
  const paper = dark ? '#161D1A' : k.paper;
  const page = (side: 'left' | 'right', kids: ReactNode) => (
    <View
      style={[
        { flex: 1, overflow: 'hidden', backgroundColor: paper },
        side === 'left'
          ? { paddingRight: SPINE, borderTopLeftRadius: 10, borderBottomLeftRadius: 10 }
          : { paddingLeft: SPINE, borderTopRightRadius: 10, borderBottomRightRadius: 10 },
      ]}
    >
      {kids}
      <SpineShade side={side} dark={dark} />
    </View>
  );
  return (
    <View
      style={{
        flex: 1,
        marginTop: 4,
        marginBottom: 12,
        marginHorizontal: k.frame ? 6 : 8,
        backgroundColor: k.frame ? k.cover : 'transparent',
        borderRadius: 22,
        borderWidth: k.frame ? 1 : 0,
        borderColor: k.coverEdge,
        paddingHorizontal: k.frame,
        paddingTop: k.frame * 0.75,
        paddingBottom: k.frame,
      }}
    >
      {k.frame > 0 && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 3,
            left: 3,
            right: 3,
            bottom: 3,
            borderRadius: 19,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: k.stitch,
          }}
        />
      )}
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <PageBlock side="left" width={k.block} dark={dark} />
        {page('left', props.left)}
        {page('right', props.right)}
        <PageBlock side="right" width={k.block} dark={dark} />
      </View>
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
      <LeatherBook look={LEATHER} dark={dark} left={props.left} right={props.right} />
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
