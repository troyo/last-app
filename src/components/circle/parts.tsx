// The pieces every trusted circle page is made of.
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { router, useIsFocused } from 'expo-router';
import { ReactNode, useId, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colorOf, firstName, Person, useCircle } from '../../lib/circle';
import { CircleLook, useCircleTheme } from '../../lib/theme';
import { RoundButton } from '../blocks';
import { Book, BookPage, useBook } from '../Book';
import { ON, SceneSafe, SceneSpread, sceneType } from '../Scene';
import { goBack } from '../ScenePage';
import { AppIcon, IconName, Text } from '../ui';
import { CircleMap } from './CircleMap';

export const YOU = '#1C8361';

/** Someone's color, light enough to read on the night. */
const pale = (hex: string) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.4 + 153).toString(16)).join('')}`;

/**
 * Someone's first letter on their own color. Until they've joined there's only a dashed outline
 * of them, and before they're even invited not that much.
 */
export function Face(props: {
  person?: Person;
  /** In place of a person: the letters and the color. */
  letters?: string;
  color?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { person, size = 46 } = props;
  const color = props.color ?? (person ? colorOf(person) : YOU);
  const invited = person?.state === 'sent';
  const ink = invited ? pale(color) : '#FFFFFF';
  const letters =
    props.letters ??
    firstName(person?.name ?? '?')
      .charAt(0)
      .toUpperCase();
  return (
    <View
      style={[
        s.face,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        props.style,
        invited && {
          backgroundColor: '#0B1A2C',
          borderColor: ink,
          borderStyle: 'dashed',
          borderWidth: size < 40 ? 2 : 3,
        },
        person?.state === 'new' && { backgroundColor: '#33475C', borderWidth: 0 },
      ]}
    >
      <Text
        maxFontSizeMultiplier={1}
        style={{
          color: ink,
          fontSize: size * (letters.length > 1 ? 0.32 : 0.42),
          fontWeight: '800',
        }}
      >
        {letters}
      </Text>
    </View>
  );
}

/** A quiet choice under the main button: words only, with plenty of room to tap. */
export function Quiet(props: {
  label: string;
  onPress: () => void;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useCircleTheme();
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      style={({ pressed }) => [s.quiet, props.style, pressed && { opacity: 0.6 }]}
    >
      <Text
        style={{
          color: props.color ?? t.accent,
          fontSize: 17,
          fontWeight: '800',
          textAlign: 'center',
        }}
      >
        {props.label}
      </Text>
    </Pressable>
  );
}

/** The one button that takes something away, solid red so nobody taps it by accident. */
export function RedButton(props: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      style={({ pressed }) => [s.red, pressed && { opacity: 0.8 }]}
    >
      <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '800', textAlign: 'center' }}>
        {props.label}
      </Text>
    </Pressable>
  );
}

/** The night sky behind the explainer and every setup question. */
export function NightSky() {
  const id = useId();
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0B1A2C' }]} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset={0} stopColor="#0E2747" />
            <Stop offset={0.55} stopColor="#0B1A2C" />
            <Stop offset={1} stopColor="#0B1A2C" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Open like a book, a question is the right page. Everyone's map, or some streets, is the left. */
function LeftMap(props: { width: number; height: number }) {
  const c = useCircle();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{ position: 'absolute', left: 0, top: 0, ...props, overflow: 'hidden' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {c.home ? (
        <CircleMap circle={c} {...props} top={insets.top} />
      ) : (
        <>
          <Image
            source={require('../../../assets/circle/map.jpg')}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
          />
          {/* Streets at night, like everyone's map once there is one. */}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0B2346', opacity: 0.8 }]} />
        </>
      )}
    </View>
  );
}

/** One question on the night sky: what it asks up top, the answer in the buttons at the bottom. */
export function NightPage(props: {
  title: string;
  lead?: string;
  onBack?: () => void;
  /** A picture over the title. */
  art?: ReactNode;
  children?: ReactNode;
  footer: ReactNode;
  /** For a long list, which scrolls by itself under the title. */
  list?: boolean;
}) {
  const focused = useIsFocused();
  const { width, height } = useWindowDimensions();
  const short = height < 700;
  // On a phone on its side the picture goes beside the words, or they'd be off the screen.
  const book = useBook();
  const beside = !book && !!props.art && width > height;
  const art = !!props.art && (
    <View style={{ alignItems: 'center', marginBottom: beside ? 0 : 22 }}>{props.art}</View>
  );
  const head = (
    <>
      {!beside && art}
      <Text accessibilityRole="header" style={[sceneType.title, !props.list && s.middle]}>
        {props.title}
      </Text>
      {!!props.lead && (
        <Text style={[sceneType.lead, !props.list && s.middle, { fontSize: 18, lineHeight: 26 }]}>
          {props.lead}
        </Text>
      )}
    </>
  );
  return (
    <View style={{ flex: 1 }}>
      {focused && <StatusBar style="light" />}
      <NightSky />
      {book && <LeftMap width={width / 2} height={height} />}
      <SceneSpread bare>
        <SceneSafe>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={s.top}>
              {props.onBack && (
                <RoundButton solid icon="chevron-back" label="Back" onPress={props.onBack} />
              )}
            </View>
            {props.list ? (
              <View style={{ flex: 1, paddingHorizontal: 22, gap: 12, paddingTop: 12 }}>
                {head}
                {props.children}
              </View>
            ) : (
              <ScrollView
                bounces={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={[s.page, { paddingTop: short ? 8 : 34 }]}
              >
                {beside ? (
                  <View style={s.beside}>
                    {art}
                    <View style={{ flex: 1, gap: 12 }}>
                      {head}
                      {props.children}
                    </View>
                  </View>
                ) : (
                  <>
                    {head}
                    {props.children}
                  </>
                )}
              </ScrollView>
            )}
            <View style={s.foot}>{props.footer}</View>
          </KeyboardAvoidingView>
        </SceneSafe>
      </SceneSpread>
    </View>
  );
}

/** The round window onto a map over a setup question. */
export function MapWindow(props: { children?: ReactNode }) {
  const { height } = useWindowDimensions();
  const size = height < 700 ? 150 : 210;
  return (
    <View
      style={[s.window, { width: size, height: size, borderRadius: size / 2 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image
        source={require('../../../assets/circle/map.jpg')}
        style={{ width: 408, height: 360, position: 'absolute', left: -80, top: -60 }}
      />
      {props.children}
    </View>
  );
}
/** "You?": a spot that isn't filled in yet. */
export const Guess = (props: { letters: string; color?: string }) => (
  <View style={[s.guess, { borderColor: props.color ?? YOU }]}>
    <Text
      maxFontSizeMultiplier={1}
      style={{ color: props.color ?? YOU, fontSize: 17, fontWeight: '800' }}
    >
      {props.letters}
    </Text>
  </View>
);

/** Under the pins, the streets fade into the page the way the invite pages' picture does. */
export function MapFade() {
  const t = useCircleTheme();
  const id = useId();
  return (
    <View pointerEvents="none" style={s.fade}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset={0} stopColor={t.solid} stopOpacity={0} />
            <Stop offset={1} stopColor={t.solid} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export const goHome = () => router.dismissTo('/');

/** A dark button in words, over the top of the map. */
function MapButton(props: { label: string; back?: boolean; onPress: () => void }) {
  const t = useCircleTheme();
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      hitSlop={10}
      style={({ pressed }) => [
        s.home,
        { backgroundColor: 'rgba(11,26,44,0.78)' },
        !props.back && { paddingLeft: 18 },
        pressed && { opacity: 0.7 },
      ]}
    >
      {props.back && <Ionicons name="chevron-back" size={24} color={t.text} />}
      <Text maxFontSizeMultiplier={1.4} style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>
        {props.label}
      </Text>
    </Pressable>
  );
}
/** The way out of the circle. */
const HomeButton = () => <MapButton back label="Home" onPress={goHome} />;

/** A page about people: the map up top, what it says under it, and the buttons always in sight. */
export function MapPage(props: Parameters<typeof Page>[0]) {
  return (
    <CircleLook.Provider value={true}>
      <Page {...props} />
    </CircleLook.Provider>
  );
}
function Page(props: {
  /** The map, told how much room it has. Leave out for a page with no map. */
  map?: (width: number, height: number) => ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** The back button goes Home and says so. */
  home?: boolean;
  /** Opens what isn't needed every day, from the top right. */
  onOptions?: () => void;
  /** A lower map, for a page with rows of faces to fit under it. */
  snug?: boolean;
  /** For a page about one thing: the map takes all the room the words leave. */
  fill?: boolean;
  /** For a short page with no map: the words sit in the middle, not up against the top. */
  middle?: boolean;
}) {
  const t = useCircleTheme();
  const insets = useSafeAreaInsets();
  const book = useBook();
  const c = useCircle();
  const { width, height } = useWindowDimensions();
  const focused = useIsFocused();
  const tall = Math.round(Math.min(430, height * (props.snug ? 0.37 : 0.43))) + insets.top * 0.4;
  // Turned sideways there is no height for a map on top, so it goes beside the words, clear of
  // the clock and camera of a folding phone.
  const beside = !book && !!props.map && width > height;
  const [filled, setFilled] = useState(tall);
  const button = props.home ? (
    <HomeButton />
  ) : (
    <RoundButton solid icon="chevron-back" label="Back" onPress={goBack} />
  );
  const options = !!props.onOptions && <MapButton label="Options" onPress={props.onOptions} />;
  const back = (
    <View
      pointerEvents="box-none"
      style={[
        s.back,
        {
          top: insets.top + 8,
          // Beside the words, the map has already moved clear of the side.
          left: 16 + (beside ? 0 : insets.left),
          right: 16 + (book || beside ? 0 : insets.right),
        },
      ]}
    >
      {button}
      {options}
    </View>
  );
  const footer = !!props.footer && (
    <View
      style={[
        s.pageFoot,
        { paddingBottom: book ? 6 : Math.max(insets.bottom, 12) },
        // Under the words, not under the clock of a folding phone.
        !book && !beside && { paddingLeft: 18 + insets.left, paddingRight: 18 + insets.right },
      ]}
    >
      {props.footer}
    </View>
  );
  // Open like a book there are two pages to fill, so everyone's map takes the left one.
  const map =
    props.map ??
    (book && c.home
      ? (w: number, h: number) => (
          <CircleMap circle={c} width={w} height={h} top={insets.top} meet={false} />
        )
      : undefined);
  if (map && (book || beside)) {
    const edge = beside ? insets.left : 0;
    // The words get the bigger half when there's little height, so more faces fit.
    const w = Math.round((width - edge) * (beside ? 0.46 : 0.5));
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: t.solid }}>
        {beside && focused && <StatusBar style="light" />}
        <View style={{ width: w, marginLeft: edge }}>
          {map(w, height)}
          {back}
        </View>
        <View style={{ flex: 1, paddingRight: insets.right }}>
          <ScrollView
            bounces={false}
            contentContainerStyle={[
              s.words,
              { paddingTop: Math.max(insets.top, 24) },
              props.fill && s.center,
            ]}
          >
            {props.children}
          </ScrollView>
          {footer}
        </View>
      </View>
    );
  }
  if (book)
    return (
      <Book
        left={
          <BookPage>
            {props.home ? (
              <HomeButton />
            ) : (
              <RoundButton icon="chevron-back" label="Back" onPress={goBack} />
            )}
            {options}
          </BookPage>
        }
        right={
          <View style={{ flex: 1 }}>
            <ScrollView bounces={false} contentContainerStyle={[s.words, { paddingTop: 24 }]}>
              {props.children}
            </ScrollView>
            {footer}
          </View>
        }
      />
    );
  return (
    <View style={{ flex: 1, backgroundColor: t.solid }}>
      {focused && <StatusBar style="light" />}
      <ScrollView
        bounces={false}
        contentInsetAdjustmentBehavior="never"
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        {props.map && props.fill ? (
          <View
            style={{ flexGrow: 1, minHeight: insets.top + 230 }}
            onLayout={(e) => setFilled(Math.round(e.nativeEvent.layout.height))}
          >
            <View style={StyleSheet.absoluteFill}>{props.map(width, filled)}</View>
          </View>
        ) : props.map ? (
          <View style={{ height: tall }}>{props.map(width, tall)}</View>
        ) : (
          <View style={{ height: insets.top + 60 }} />
        )}
        <View
          style={[
            s.words,
            { paddingLeft: 18 + insets.left, paddingRight: 18 + insets.right },
            props.middle && s.center,
          ]}
        >
          {props.children}
        </View>
      </ScrollView>
      {footer}
      {back}
    </View>
  );
}

export function Title(props: { children: string }) {
  const t = useCircleTheme();
  return (
    <Text accessibilityRole="header" style={[s.title, { color: t.text }]}>
      {props.children}
    </Text>
  );
}
export function Says(props: { children: ReactNode; strong?: boolean; color?: string }) {
  const t = useCircleTheme();
  return (
    <Text
      style={{
        color: props.color ?? t.text,
        fontSize: 18,
        lineHeight: 26,
        fontWeight: props.strong ? '800' : '400',
        textAlign: 'center',
      }}
    >
      {props.children}
    </Text>
  );
}
/** One big choice on a page of them: a solid button all the way across. */
export function Big(props: {
  icon: IconName;
  title: string;
  sub?: string;
  /** Leave out for one that opens another page: those are all the same quiet blue. */
  color?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.big,
        props.color ? { backgroundColor: props.color } : s.bigPlain,
        pressed && { opacity: 0.8 },
      ]}
    >
      <AppIcon name={props.icon} size={props.color ? 32 : 26} color="#FFFFFF" />
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '800', lineHeight: 26 }}>
          {props.title}
        </Text>
        {!!props.sub && (
          <Text style={{ color: '#FFFFFF', fontSize: 16, lineHeight: 22 }}>{props.sub}</Text>
        )}
      </View>
      {!props.color && <Go />}
    </Pressable>
  );
}

export const Go = () => {
  const t = useCircleTheme();
  return <Ionicons name="chevron-forward" size={22} color={t.accent} />;
};

/** One person, or one place, in a list. No lines between: the faces keep them apart. */
export function PersonRow(props: {
  lead: ReactNode;
  title: string;
  sub?: string;
  subColor?: string;
  end?: ReactNode;
  onPress: () => void;
}) {
  const t = useCircleTheme();
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      style={({ pressed }) => [s.person, pressed && { opacity: 0.6 }]}
    >
      {props.lead}
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', lineHeight: 24 }}>
          {props.title}
        </Text>
        {!!props.sub && (
          <Text style={{ color: props.subColor ?? t.muted, fontSize: 16, lineHeight: 22 }}>
            {props.sub}
          </Text>
        )}
      </View>
      {props.end ?? <Go />}
    </Pressable>
  );
}

const s = StyleSheet.create({
  face: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  red: {
    minHeight: 52,
    borderRadius: 26,
    paddingHorizontal: 20,
    justifyContent: 'center',
    backgroundColor: '#B3311F',
  },
  quiet: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
  top: { minHeight: 52, paddingHorizontal: 16, paddingTop: 8 },
  page: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 20, gap: 12 },
  middle: { textAlign: 'center' },
  beside: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  foot: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 12, gap: 8 },
  window: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: ON.edge,
  },
  guess: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 3,
    borderStyle: 'dashed',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: { position: 'absolute', flexDirection: 'row', justifyContent: 'space-between' },
  home: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
    minHeight: 46,
    borderRadius: 23,
    paddingLeft: 10,
    paddingRight: 18,
  },
  fade: { position: 'absolute', left: 0, right: 0, bottom: -1, height: 84 },
  words: { paddingHorizontal: 18, paddingBottom: 26, gap: 10 },
  center: { flexGrow: 1, justifyContent: 'center' },
  big: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 88,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  bigPlain: { minHeight: 68, borderRadius: 22, backgroundColor: '#24405F' },
  pageFoot: {
    paddingHorizontal: 18,
    paddingTop: 12,
    gap: 10,
  },
  title: {
    textAlign: 'center',
    fontSize: 31,
    fontWeight: '800',
    lineHeight: 37,
    letterSpacing: -0.6,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 64,
    paddingVertical: 6,
  },
});
