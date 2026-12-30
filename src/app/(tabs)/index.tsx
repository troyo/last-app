// The React Compiler skips this file: it reads ticks, the clock and what is saved straight from
// storage while drawing, and the compiler would keep showing the first answer. See
// docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useScrollToTop } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  guidePicture,
  Heading,
  HelpButton,
  PhotoRow,
  PhotoTile,
  RoundButton,
  Tiles,
} from '../../components/blocks';
import {
  Book,
  BOOK_EDGE,
  BookPage,
  SPINE,
  useBook,
  useBookPages,
  useKeepPlace,
} from '../../components/Book';
import { CircleCard } from '../../components/circle/HomeCard';
import { HomeScene, sceneNow } from '../../components/HomeScene';
import { ItemPicture, needTitle, nextNeeds, useNeedSheet } from '../../components/NextUp';
import { Needs, PathRow, ToolRow } from '../../components/HomeNeeds';
import { PickUp } from '../../components/PickUp';
import { sinceWords, usePowerOut } from '../../components/PowerOut';
import { SendTo } from '../../components/SendTo';
import {
  AppIcon,
  Button,
  Card,
  ColorIcon,
  IconTile,
  TAB_PAGE,
  TabPage,
  Text,
  Tile,
} from '../../components/ui';
import {
  GiftBanner,
  TrialBanner,
  TrialOverBanner,
  UpgradeHero,
} from '../../components/UpgradeCard';
import { hasAgreed } from '../../lib/agreement';
import { HAZARD_ART } from '../../lib/art';
import { inviteWaiting, maybeInvited } from '../../lib/circle-join';
import { cardTotal } from '../../lib/card-tiers';
import { formatBytes, itemsForPack } from '../../lib/catalog';
import { progressOf } from '../../lib/checklists';
import { currentStep } from '../../lib/plan';
import { setupDone } from '../../lib/first-pack';
import { HAZARDS } from '../../lib/hazards';
import { useSettledLeftOff } from '../../lib/left-off';
import { isDownloaded, remainingBytes } from '../../lib/library';
import { useLibrary, useProgress } from '../../lib/LibraryContext';
import { getProfile, placeAsked } from '../../lib/place';
import { outageTasks, useMinute, useOutage } from '../../lib/power-out';
import { logPressure } from '../../lib/pressure';
import { needsUnlock } from '../../lib/purchases';
import { cardFor, todaysSkill } from '../../lib/skills';
import { useTheme } from '../../lib/theme';
import { usePicture } from '../../lib/pictures';
import { topicName, topicPicture } from '../../lib/topic-pictures';
import { useHop } from '../../lib/way-back';
import { hasSeenWelcome } from '../../lib/welcome';

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Hi there' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/** "42% · 12 MB of 21 MB". On its own so a download only redraws this line. */
function SavedSoFar() {
  const progress = useProgress();
  if (!progress) return 'Getting started';
  const got = progress.doneBytes + progress.currentBytes;
  const pct = Math.round(
    (Math.min(got, progress.totalBytes) / Math.max(progress.totalBytes, 1)) * 100,
  );
  return `${pct}% · ${formatBytes(got)} of ${formatBytes(progress.totalBytes)}`;
}

const WHAT_IF: { title: string; guide: string; href: string }[] = [
  { title: 'You had to leave tonight?', guide: 'find-way', href: '/situation/leave' },
  { title: 'The taps ran dry?', guide: 'find-water', href: '/situation/water' },
  { title: 'Someone stopped breathing?', guide: 'cpr', href: '/help/cpr' },
  { title: 'You got lost on a hike?', guide: 'signal', href: '/help/lost' },
];
const SKILL_TOPICS = ['first-aid', 'water', 'food', 'shelter', 'power', 'grow'];

// Home. Help first, then "What do you need?" with a search box and six quick buttons, and one
// small next step to be more ready. While the power is out it turns into a short list for right now.
export default function Home() {
  const t = useTheme();
  const firstGuidesArt = usePicture(require('../../../assets/illustrations/welcome.png'));
  const insets = useSafeAreaInsets();
  const book = useBook();
  const pages = useBookPages();
  const keep = useKeepPlace(book);
  const hop = useHop();
  const powerOut = usePowerOut();
  const outage = useOutage();
  const now = useMinute(true); // the picture and the greeting follow the clock
  const { left, onScroll } = useSettledLeftOff(book);
  // Once the picture has scrolled away, a white clock would vanish on the light page.
  const [below, setBelow] = useState(false);
  // Tapping the Home tab again jumps back to the top.
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // The top is above zero here: iPhone rests the page a clock's height higher (see the list below).
  const rest0 = Platform.OS === 'ios' && !book ? -insets.top : 0;
  const top = useRef({ scrollToTop: () => {} });
  useEffect(() => {
    top.current.scrollToTop = () => scroller.current?.scrollTo({ y: rest0, animated: true });
  }, [rest0]);
  useScrollToTop(top);
  const { state, downloading, version, start } = useLibrary();
  // White clock and battery on the picture; back to normal on other screens. Coming back also
  // redraws Home, since checklist progress may have changed.
  const [focused, setFocused] = useState(false);
  const [, bump] = useState(0);
  const redraw = () => bump((n) => n + 1);
  const { sheet, show } = useNeedSheet(redraw);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      // Storm watch needs a reading now and then; opening the app is when it can take one.
      logPressure();
      // A moment after setup is over. The plans page opens on top of Home right then, and leaving
      // Home stops this, so it waits until that page is closed.
      const ask = setTimeout(() => {
        if (setupDone() && maybeInvited()) router.replace('/circle/join?first=1');
      }, 1200);
      return () => {
        clearTimeout(ask);
        setFocused(false);
      };
    }, []),
  );

  // Only count what's actually on the phone, since that's what works offline.
  const onPhone = useMemo(
    () => (state.pack ? itemsForPack(state.pack).filter(isDownloaded) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.pack, version],
  );

  if (!hasSeenWelcome()) return <SendTo href="/welcome" />;
  if (!hasAgreed()) return <SendTo href="/agree" />;
  // Invited by a friend: join them, then carry on with setup.
  const invited = placeAsked() ? null : inviteWaiting();
  if (invited) return <SendTo href={invited} />;
  if (!placeAsked()) return <SendTo href="/place" />;
  // The last pages of setup: "you're all set", a rating, and a look at the bigger packs.
  if (!setupDone()) return <SendTo href="/ready" />;

  const profile = getProfile();
  const hazards = profile ? HAZARDS.filter((h) => profile.hazards.includes(h.id)) : [];
  const list = currentStep();
  const packed = progressOf(list);
  const need = nextNeeds(1, list)[0];
  const today = todaysSkill();
  const todayCard = today ? cardFor(today.step) : undefined;
  const bytesLeft = state.pack ? remainingBytes(state.pack) : 0;
  const ready = !!state.pack && state.complete && bytesLeft === 0;
  const missing = state.pack ? itemsForPack(state.pack).length - onPhone.length : 0;
  // Saved library guides plus the built-in cards that size opens, the same way guideCount()
  // counts everywhere else, so Home never disagrees with the other screens.
  const savedCount = onPhone.length + (state.pack ? cardTotal(state.pack) : 0);

  // The picture runs up behind the clock. Open like a book it sits on the left page instead.
  const clear = book ? 0 : insets.top;
  const scene = (
    <HomeScene
      name={sceneNow(new Date(now).getHours())}
      height={188 + clear}
      width={book ? pages.left - BOOK_EDGE - SPINE : undefined}
      light={focused && !book && !below}
    >
      <View
        style={{
          paddingLeft: 18 + (book ? 0 : insets.left),
          paddingRight: 18 + (book ? 0 : insets.right),
          paddingTop: clear + 14,
        }}
      >
        <View style={s.head}>
          <Text accessibilityRole="header" style={s.hello}>
            {greeting()}
          </Text>
          <RoundButton
            solid
            icon="settings-sharp"
            label="Settings"
            onPress={() => router.push('/settings')}
          />
        </View>
      </View>
    </HomeScene>
  );

  const helpNow = (
    <HelpButton
      icon="emergency"
      title="I need help now"
      sub="First aid, power out, storms"
      onPress={() => hop('/emergency')}
    />
  );
  const pickUp = <PickUp left={left} onPress={(id) => router.push(`/help/${id}`)} />;
  // What's on the phone, when it needs something from them; otherwise the rest of the library.
  const library = !state.pack ? (
    <Card style={{ gap: 14 }}>
      <View style={s.row}>
        <Image
          source={firstGuidesArt}
          style={{ width: 60, height: 60, borderRadius: 18 }}
          resizeMode="cover"
        />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontWeight: '800', fontSize: 19 }}>
            Save your first guides
          </Text>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
            Free, and they work with no signal.
          </Text>
        </View>
      </View>
      <Button label="Get the free pack" onPress={() => router.push('/packs')} />
    </Card>
  ) : downloading ? (
    <Card onPress={() => router.push('/packs')} style={s.row}>
      <IconTile name="cloud-download" hue="green" size={46} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 18 }}>Saving your guides…</Text>
        <Text style={{ color: t.text, fontSize: 16 }} numberOfLines={1}>
          <SavedSoFar />
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={t.text} />
    </Card>
  ) : !ready ? (
    // Guides that aren't on the phone can't help offline, so this one gets a real button.
    <Card style={{ gap: 14 }}>
      <View style={s.row}>
        <IconTile name="download" hue="green" size={46} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontWeight: '800', fontSize: 18, lineHeight: 23 }}>
            {!state.complete
              ? 'Your guides aren’t all saved'
              : missing > 0
                ? `${missing.toLocaleString()} new ${missing === 1 ? 'guide is' : 'guides are'} ready`
                : 'New guides are ready'}
          </Text>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
            {state.complete
              ? 'Get them while you have internet.'
              : 'Finish while you have internet.'}
          </Text>
        </View>
      </View>
      <Button
        label={`${state.complete ? 'Get them' : 'Finish saving'} (${formatBytes(bytesLeft)})`}
        onPress={() =>
          state.pack && !needsUnlock(state.pack) ? start(state.pack) : router.push('/packs')
        }
      />
    </Card>
  ) : (
    <UpgradeHero plain />
  );

  const ask = (
    <Pressable
      onPress={() => router.push('/ask?type=1')}
      accessibilityRole="button"
      accessibilityLabel="Ask or search anything. Works offline"
      style={({ pressed }) => [
        s.ask,
        { backgroundColor: t.card, borderColor: t.accent, shadowColor: t.accent },
        pressed && { opacity: 0.8 },
      ]}
    >
      <AppIcon name="search" size={26} color={t.accent} />
      <Text
        style={{ color: t.text, fontSize: 18, fontWeight: '700', flex: 1 }}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.65}
      >
        Ask or search anything
      </Text>
      <View style={[s.askGo, { backgroundColor: t.accent }]}>
        <Ionicons name="arrow-up" size={22} color={t.accentText} />
      </View>
    </Pressable>
  );

  const nextUp = (
    <View style={s.group}>
      <Heading action={`${packed.done} of ${packed.total}`} onAction={() => hop('/my-plan')}>
        {`Get ready for ${list.title}`}
      </Heading>
      {need ? (
        <PhotoRow
          art={(style) => <ItemPicture id={need.item.id} size={66} style={style} />}
          title={needTitle(need.item)}
          sub="Next on your list"
          onPress={() => show(need)}
        />
      ) : (
        <Card onPress={() => hop('/my-plan')} style={s.row}>
          <Ionicons name="checkmark-circle" size={30} color={t.good} />
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', flex: 1 }}>
            Everything is packed. Nice work.
          </Text>
        </Card>
      )}
    </View>
  );

  const more = (
    <>
      {today && todayCard && (
        <View style={s.group}>
          <Heading>Learn one thing today</Heading>
          <PhotoRow
            picture={guidePicture(todayCard.id)}
            title={todayCard.title}
            sub={today.step.why}
            whole
            onPress={() => router.push(`/help/${todayCard.id}`)}
          />
        </View>
      )}
      <View style={s.group}>
        <Heading
          action={profile ? 'Change' : undefined}
          onAction={() => router.push('/home-edit?what=place')}
        >
          {profile ? `Likely in ${profile.place}` : 'Likely where you live'}
        </Heading>
        {hazards.length > 0 ? (
          <Tiles across={hazards.length % 3 === 0 ? 3 : 2}>
            {hazards.map((h) => (
              <Tile
                key={h.id}
                small
                icon={h.icon}
                art={HAZARD_ART[h.id]}
                title={h.title.replace(' and deep cold', '')}
                onPress={() => router.push(`/hazard/${h.id}`)}
              />
            ))}
          </Tiles>
        ) : (
          <PhotoRow
            picture={topicPicture('disasters')}
            title="Make this fit where you live"
            sub="Takes about a minute"
            onPress={() => router.push('/place')}
          />
        )}
      </View>
      <View style={s.group}>
        <Heading>What would you do if…</Heading>
        {WHAT_IF.map((w) => (
          <PhotoRow
            key={w.title}
            picture={guidePicture(w.guide)}
            title={w.title}
            onPress={() => router.push(w.href as never)}
          />
        ))}
      </View>
      <View style={s.group}>
        <Heading>Build your skills</Heading>
        <Tiles>
          {SKILL_TOPICS.map((id) => (
            <PhotoTile
              key={id}
              picture={topicPicture(id)}
              title={topicName(id)!}
              onPress={() => router.push(`/topic/${id}`)}
            />
          ))}
        </Tiles>
        <Button label="See all guides" kind="secondary" onPress={() => hop('/search')} />
      </View>
      {/* Health and safety advice must show where it comes from, right where it is offered. */}
      <Pressable
        onPress={() => router.push('/sources')}
        accessibilityRole="link"
        hitSlop={6}
        style={({ pressed }) => [{ marginTop: 6 }, pressed && { opacity: 0.7 }]}
      >
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 21, textAlign: 'center' }}>
          First aid steps follow Red Cross, CDC and FEMA guidance.{' '}
          <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>See sources</Text>
        </Text>
      </Pressable>
      {ready && (
        <View style={[s.row, { gap: 8, justifyContent: 'center' }]}>
          <Ionicons name="checkmark-circle" size={20} color={t.good} />
          <Text style={{ color: t.text, fontSize: 15 }}>
            {savedCount.toLocaleString()} guides saved. They all work offline.
          </Text>
        </View>
      )}
    </>
  );

  const banners = !!state.pack && !downloading && (
    <>
      <TrialBanner />
      <GiftBanner />
      <TrialOverBanner />
    </>
  );
  const outageNext = outage && outageTasks().find((k) => !outage.done.includes(k.id));
  // While the power is out, a way back to that list. Home itself stays the same.
  const lightsOut = !!outage && (
    <Card
      onPress={powerOut.ask}
      label={`Power’s out. ${sinceWords(outage, now)}. Open your list`}
      style={s.row}
    >
      <ColorIcon name="bulb" size={46} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 18 }}>Power’s out</Text>
        <Text style={{ color: t.text, fontSize: 16 }}>
          {outageNext
            ? `Next: ${outageNext.title.charAt(0).toLowerCase()}${outageNext.title.slice(1)}`
            : sinceWords(outage, now)}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={t.text} />
    </Card>
  );
  const first = (
    <>
      {helpNow}
      {lightsOut}
      {pickUp}
      <Needs ask={ask} />
      <CircleCard />
      <PathRow />
      <ToolRow />
      {library}
      {banners}
      {nextUp}
    </>
  );

  if (book)
    return (
      <TabPage tab="index">
        <Book
          left={
            <BookPage
              {...keep('left')}
              pad={0}
              safe={false}
              contentContainerStyle={{ paddingTop: 0 }}
            >
              {scene}
              <View style={s.page}>{first}</View>
            </BookPage>
          }
          right={
            <BookPage
              {...keep('right', {}, scroller)}
              top={TAB_PAGE.top}
              contentContainerStyle={{ gap: 14 }}
            >
              {more}
            </BookPage>
          }
        />
        {sheet}
      </TabPage>
    );

  return (
    <TabPage tab="index" wide>
      <ScrollView
        bounces={false}
        style={{ flex: 1 }}
        // iPhone adds the room for the clock and the tab bar itself. It has to be asked for because
        // the page's backdrop sits ahead of this list, and iOS only does it on its own for a
        // screen's first scroll view. Up and down only: at the sides (a closed folding phone's
        // camera column) the picture runs through and the words keep clear by themselves.
        contentInsetAdjustmentBehavior="scrollableAxes"
        // Lets the Home tab's jump to the top reach the room above zero.
        scrollToOverflowEnabled
        {...keep(
          'one',
          {
            onScroll: (e) => {
              onScroll(e);
              setBelow(e.nativeEvent.contentOffset.y - rest0 > 188 - 20);
            },
          },
          scroller,
        )}
      >
        {/* The room iPhone adds for the clock is taken back, so the picture reaches the top. */}
        <View style={{ marginTop: Platform.OS === 'ios' ? -insets.top : 0 }}>{scene}</View>
        <View
          style={[
            s.sheet,
            {
              backgroundColor: t.solid,
              borderColor: t.cardEdge,
              paddingBottom: (Platform.OS === 'ios' ? 0 : insets.bottom) + TAB_PAGE.bottom,
            },
          ]}
        >
          <View
            style={[s.page, { paddingLeft: 18 + insets.left, paddingRight: 18 + insets.right }]}
          >
            {first}
            {more}
          </View>
        </View>
        {/* The page's color carries on behind the tab bar, where iPhone adds its own room. */}
        {Platform.OS === 'ios' && (
          <View pointerEvents="none">
            <View style={[s.under, { backgroundColor: t.solid }]} />
          </View>
        )}
      </ScrollView>
      {sheet}
    </TabPage>
  );
}

// Everything on Home sits on one grid: 18pt side margins, 10pt gutters.
const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hello: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 33,
    fontWeight: '800',
    lineHeight: 42,
    letterSpacing: -0.9,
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
  under: { position: 'absolute', top: 0, left: 0, right: 0, height: 800 },
  page: { paddingHorizontal: 18, paddingTop: 18, gap: 14 },
  group: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  ask: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 62,
    borderRadius: 31,
    borderWidth: 2,
    paddingLeft: 20,
    paddingRight: 8,
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  askGo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
