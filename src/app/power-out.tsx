// "Power's out": a page of its own, so Home never changes under anyone. It opens from Home or
// Emergency, has a way back at the top left, and picks up where it was until the lights are on.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RoundButton, Tiles } from '../components/blocks';
import { Book, BOOK_EDGE, BookPage, SPINE, useBook, useBookPages } from '../components/Book';
import { say } from '../components/Floats';
import { HomeScene } from '../components/HomeScene';
import { OutageList, OutageMore, sinceWords, usePowerOut } from '../components/PowerOut';
import { Button, Text, Tile } from '../components/ui';
import { endOutage, resumeOutage, useMinute, useOutage } from '../lib/power-out';
import { useTheme } from '../lib/theme';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function PowerOut() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const book = useBook();
  const pages = useBookPages();
  const powerOut = usePowerOut();
  const outage = useOutage();
  const now = useMinute(true);
  // White clock and battery on the picture; back to normal on other screens.
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  const backOn = () => {
    const was = endOutage();
    goBack();
    say('Good to hear. We’ll stop counting.', () => was && resumeOutage(was));
  };

  const clear = book ? 0 : insets.top;
  const scene = (
    <HomeScene
      name="out"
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
          <RoundButton solid icon="chevron-back" label="Back" onPress={goBack} />
          <Text accessibilityRole="header" style={s.title}>
            Power’s out
          </Text>
        </View>
        {!!outage && (
          <Pressable
            onPress={powerOut.change}
            accessibilityRole="button"
            accessibilityLabel={`${sinceWords(outage, now)}. Change the time`}
            hitSlop={8}
            style={{ minHeight: 40, justifyContent: 'center' }}
          >
            <Text style={s.since}>
              {sinceWords(outage, now)}
              {'  '}
              <Text style={[s.since, { textDecorationLine: 'underline' }]}>Change</Text>
            </Text>
          </Pressable>
        )}
      </View>
    </HomeScene>
  );

  const first = outage ? (
    <>
      <OutageList outage={outage} />
      <Button label="The power is back on" kind="secondary" onPress={backOn} />
    </>
  ) : (
    // Opened from an old link, or the undo ran out: ask instead of showing an empty page.
    <Button label="Tell us when it went out" onPress={powerOut.change} />
  );
  const rest = !!outage && (
    <>
      <OutageMore outage={outage} />
      <Tiles>
        <Tile small art="torch" title="Light" onPress={() => router.push('/tools/light')} />
        <Tile small art="sos" title="SOS" onPress={() => router.push('/tools/sos')} />
        <Tile small art="hospital" title="Closest help" onPress={() => router.push('/closest')} />
      </Tiles>
    </>
  );

  if (book)
    return (
      <Book
        left={
          <BookPage pad={0} safe={false} contentContainerStyle={{ paddingTop: 0 }}>
            {scene}
            <View style={s.page}>{first}</View>
          </BookPage>
        }
        right={<BookPage contentContainerStyle={{ gap: 14 }}>{rest}</BookPage>}
      />
    );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: t.solid }}
      contentInsetAdjustmentBehavior="never"
    >
      {scene}
      <View style={[s.sheet, { backgroundColor: t.solid, borderColor: t.cardEdge }]}>
        <View
          style={[
            s.page,
            {
              paddingLeft: 18 + insets.left,
              paddingRight: 18 + insets.right,
              paddingBottom: insets.bottom + 40,
            },
          ]}
        >
          {first}
          {rest}
        </View>
      </View>
    </ScrollView>
  );
}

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
  since: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowRadius: 8,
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
