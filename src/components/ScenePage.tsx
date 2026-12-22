// A page under the cabin picture: a title in the sky, and the page sliding up over the lake.
// Power's out, Settings and the other calm pages share it, so they feel like one place.
import { router, useFocusEffect } from 'expo-router';
import { ReactNode, Ref, useCallback, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../lib/theme';
import { RoundButton } from './blocks';
import { Book, BOOK_EDGE, BookPage, SPINE, useBook, useBookPages } from './Book';
import { HomeScene, SceneName } from './HomeScene';
import { TAB_PAGE, Text } from './ui';

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function ScenePage(props: {
  scene: SceneName;
  title: string;
  /** Under the title, in the picture. */
  under?: ReactNode;
  /** The top of the page, or the left page when a Duo is open. */
  first: ReactNode;
  /** What follows it, or the right page. */
  rest?: ReactNode;
  /** One of the pages in the tab bar: no way back, and room for the bar at the bottom. */
  tab?: { right?: ReactNode; scroller: Ref<React.ComponentRef<typeof ScrollView>> };
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const book = useBook();
  const pages = useBookPages();
  // White clock and battery on the picture; back to normal on other screens.
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const clear = book ? 0 : insets.top;
  const scene = (
    <HomeScene
      name={props.scene}
      height={176 + clear}
      width={book ? pages.left - BOOK_EDGE - SPINE : undefined}
      light={focused && !book}
    >
      <View
        style={{
          paddingLeft: 18 + (book ? 0 : insets.left),
          paddingRight: 18 + (book ? 0 : insets.right),
          paddingTop: clear + 8,
          gap: 8,
        }}
      >
        <View style={s.head}>
          {!props.tab && <RoundButton solid icon="chevron-back" label="Back" onPress={goBack} />}
          <Text accessibilityRole="header" style={s.title}>
            {props.title}
          </Text>
          {props.tab?.right}
        </View>
        {props.under}
      </View>
    </HomeScene>
  );

  if (book)
    return (
      <Book
        left={
          <BookPage pad={0} safe={false} contentContainerStyle={{ paddingTop: 0 }}>
            {scene}
            <View style={s.page}>{props.first}</View>
          </BookPage>
        }
        right={
          <BookPage
            ref={props.tab?.scroller}
            top={props.tab && TAB_PAGE.top}
            contentContainerStyle={{ gap: 14 }}
          >
            {props.rest}
          </BookPage>
        }
      />
    );

  // In a tab, iPhone adds the room for the clock and the tab bar itself, as on Home. The clock's
  // room is taken back so the picture reaches the top.
  const auto = !!props.tab && Platform.OS === 'ios';
  return (
    <ScrollView
      ref={props.tab?.scroller}
      style={{ flex: 1, backgroundColor: t.solid }}
      contentInsetAdjustmentBehavior={props.tab ? 'always' : 'never'}
      scrollToOverflowEnabled={auto}
    >
      <View style={{ marginTop: auto ? -insets.top : 0 }}>{scene}</View>
      <View style={[s.sheet, { backgroundColor: t.solid, borderColor: t.cardEdge }]}>
        <View
          style={[
            s.page,
            {
              paddingLeft: 18 + insets.left,
              paddingRight: 18 + insets.right,
              paddingBottom: (auto ? 0 : insets.bottom) + (props.tab ? TAB_PAGE.bottom : 40),
            },
          ]}
        >
          {props.first}
          {props.rest}
        </View>
      </View>
    </ScrollView>
  );
}

/** Words that sit straight on the picture. */
export const onScene = {
  color: '#FFFFFF',
  fontSize: 18,
  fontWeight: '700',
  textShadowColor: 'rgba(0,0,0,0.5)',
  textShadowRadius: 8,
  textShadowOffset: { width: 0, height: 1 },
} as const;

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 31,
    fontWeight: '800',
    lineHeight: 40,
    letterSpacing: -0.8,
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 1 },
  },
  // The page slides up over the bottom of the picture.
  sheet: {
    marginTop: -26,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  page: { paddingHorizontal: 18, paddingTop: 18, gap: 14 },
});
