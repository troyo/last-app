// The open-like-a-book layout for folding phones (iPhone Duo and friends).
//
// When the phone is open, the screen is wide and the fold runs down the middle. Instead of
// stretching one phone page across it, a screen becomes two pages: one each side of the
// fold, with nothing to read or tap on the fold itself.
import {
  Children,
  ComponentRef,
  createContext,
  ReactNode,
  Ref,
  useContext,
  useLayoutEffect,
  useRef,
} from 'react';
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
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

type Scroller = ComponentRef<typeof ScrollView>;
type Side = 'one' | 'left' | 'right';

/**
 * Keeps someone's place when the phone is opened or closed. One long page turns into two and
 * back, so the lists are new ones and would start at the top. The left page is the start of the
 * long page and the right page is the rest of it, so a place on one can be found on the other.
 *
 * Spread the result onto each list: `keep('one')` closed, `keep('left')` and `keep('right')` open.
 */
export function useKeepPlace(book: boolean) {
  const views = useRef<{ [k in Side]?: Scroller | null }>({}).current;
  // How tall each list is, and how much of it shows at once.
  const sizes = useRef<{ [k in Side]?: number }>({}).current;
  const rooms = useRef<{ [k in Side]?: number }>({}).current;
  const at = useRef<{ side: Side; y: number }>({ side: 'one', y: 0 });
  // The place they came with and the spot it was put at. Two pages may be too short to scroll at
  // all, so someone who only opened the phone and closed it again goes back to where they were.
  const from = useRef<{ side: Side; y: number; spot: number } | null>(null);
  // Where to go once the new pages are drawn, counted down the one long page.
  const want = useRef<number | null>(null);
  // A page can be drawn in a few steps, each one longer. For a moment it is put right each time.
  const until = useRef(0);
  const was = useRef(book);

  useLayoutEffect(() => {
    if (was.current === book) return;
    was.current = book;
    const { side, y } = at.current;
    const kept = from.current;
    want.current =
      kept?.side === side ? kept.y + y - kept.spot : side === 'right' ? (sizes.left ?? 0) + y : y;
    until.current = 0;
    delete sizes.one;
    delete sizes.left;
    delete sizes.right;
    delete rooms.one;
    delete rooms.left;
    delete rooms.right;
  }, [book, sizes, rooms]);

  const settle = () => {
    const y = want.current;
    if (y === null) return;
    if (until.current && Date.now() > until.current) {
      want.current = null;
      return;
    }
    const go = (side: Side, to: number) => {
      const end = Math.max(0, (sizes[side] ?? 0) - (rooms[side] ?? 0));
      const spot = Math.min(Math.max(0, to), end);
      at.current = { side, y: spot };
      from.current = { side, y, spot };
      until.current ||= Date.now() + 700;
      if (spot > 0) views[side]?.scrollTo({ y: spot, animated: false });
    };
    if (!book) {
      if (sizes.one && rooms.one) go('one', y);
    } else if (sizes.left && sizes.right && rooms.left && rooms.right) {
      // Near the end of the left page they were really reading what now starts the right one.
      if (y < sizes.left - 200) go('left', y);
      else go('right', y - sizes.left);
    }
  };

  return (side: Side, more: ScrollViewProps = {}, ref?: Ref<Scroller>) => ({
    ref: (v: Scroller | null) => {
      views[side] = v;
      if (typeof ref === 'function') ref(v);
      else if (ref) ref.current = v;
    },
    scrollEventThrottle: more.scrollEventThrottle ?? 64,
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (until.current && Date.now() > until.current) want.current = null;
      if (want.current === null) at.current = { side, y: e.nativeEvent.contentOffset.y };
      more.onScroll?.(e);
    },
    onLayout: (e: LayoutChangeEvent) => {
      rooms[side] = e.nativeEvent.layout.height;
      settle();
      more.onLayout?.(e);
    },
    onContentSizeChange: (w: number, h: number) => {
      sizes[side] = h;
      settle();
      more.onContentSizeChange?.(w, h);
    },
  });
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

/** Room the cover and the stack of pages take at each outer edge of the open book. */
export const BOOK_EDGE = 6 + LEATHER.frame + LEATHER.block;

/**
 * How tall the title bar above this screen is. An open book slides up underneath it, so the
 * title sits on the left page like a chapter heading instead of floating above the book.
 */
export const BookHead = createContext(0);

/** The paper color of the open book's pages. */
export function usePaper(night?: boolean): string {
  // At night the paper turns a warm dark, so it still reads as a page and not a grey panel.
  return useDark() || night ? '#221F19' : LEATHER.paper;
}

/** How wide the two pages are when open: the spine has to land on the phone's real fold. */
export function useBookPages() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // The fold is in the middle of the screen, not the middle of the room left over once the
  // camera and tab rail are taken off one side. So the page next to them is the narrower one.
  return {
    left: Math.max(1, width / 2 - insets.left - BOOK_EDGE),
    right: Math.max(1, width / 2 - insets.right - BOOK_EDGE),
  };
}

/**
 * The bound book itself: green leather cover, stitching, and the stack of pages down each
 * outer edge. Whatever goes inside is the paper. It fills the screen, title bar included.
 */
export function BookCover(props: {
  children: ReactNode;
  night?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const k = LEATHER;
  const dark = useDark() || !!props.night;
  const insets = useSafeAreaInsets();
  const head = useContext(BookHead);
  return (
    <View
      style={[
        { flex: 1, marginTop: -head, paddingLeft: insets.left, paddingRight: insets.right },
        props.style,
      ]}
    >
      <View
        style={{
          flex: 1,
          marginTop: 4,
          marginBottom: Math.max(4, insets.bottom > 0 ? 2 : 6),
          marginHorizontal: 6,
          backgroundColor: k.cover,
          borderRadius: 22,
          borderWidth: 1,
          borderColor: k.coverEdge,
          paddingHorizontal: k.frame,
          paddingTop: k.frame * 0.75,
          paddingBottom: k.frame,
        }}
      >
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
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <PageBlock side="left" width={k.block} dark={dark} />
          {props.children}
          <PageBlock side="right" width={k.block} dark={dark} />
        </View>
      </View>
    </View>
  );
}

/** Where the paper starts below the top of the screen, so pages can leave room for a title. */
const PAPER_TOP = 4 + 1 + LEATHER.frame * 0.75;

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
  const pages = useBookPages();
  const head = useContext(BookHead);
  const paper = usePaper(props.night);
  if (props.plain) {
    // No cover: the two pages only keep clear of the camera side and of the fold.
    const { width } = useWindowDimensions();
    return (
      <View
        style={[
          { flex: 1, flexDirection: 'row', paddingLeft: insets.left, paddingRight: insets.right },
          props.style,
        ]}
      >
        <View style={{ flex: width / 2 - insets.left, paddingRight: SPINE }}>{props.left}</View>
        <View
          pointerEvents="none"
          style={{
            width: 1,
            marginVertical: 18,
            backgroundColor: dark ? 'rgba(255,255,255,0.10)' : 'rgba(20,40,30,0.08)',
          }}
        />
        <View style={{ flex: width / 2 - insets.right, paddingLeft: SPINE }}>{props.right}</View>
      </View>
    );
  }
  const page = (side: 'left' | 'right', kids: ReactNode) => (
    <View
      style={[
        {
          flex: pages[side],
          overflow: 'hidden',
          backgroundColor: paper,
          // Under a title bar, the page starts below it: the title is this page's heading.
          paddingTop: Math.max(0, head - PAPER_TOP),
        },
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
    <BookCover night={props.night} style={props.style}>
      {page('left', props.left)}
      {page('right', props.right)}
    </BookCover>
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
      bounces={false}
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
  const keep = useKeepPlace(book);
  if (!book)
    return (
      <ScrollView bounces={false} style={style} {...rest} {...keep('one', rest, ref)}>
        {children}
      </ScrollView>
    );
  const all = Children.toArray(children);
  const cut = split ?? Math.ceil(all.length / 2);
  return (
    <Book
      style={style}
      left={
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          {...rest}
          {...keep('left', rest)}
        >
          {all.slice(0, cut)}
        </ScrollView>
      }
      right={
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          {...rest}
          {...keep('right', rest, ref)}
        >
          {all.slice(cut)}
        </ScrollView>
      }
    />
  );
}
