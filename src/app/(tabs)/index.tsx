import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect, useScrollToTop } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppIcon,
  Button,
  Card,
  FadeIn,
  Gradient,
  IconTile,
  IconName,
  PageTitle,
  TAB_PAGE,
  Text,
  Tile,
} from '../../components/ui';
import { TabPage } from '../../components/ui';
import {
  GiftBanner,
  TrialBanner,
  TrialOverBanner,
  UpgradeCard,
  UpgradeNudge,
} from '../../components/UpgradeCard';
import { hasAgreed } from '../../lib/agreement';
import {
  familyAsked,
  getFamily,
  joinedCount,
  heldJoin,
  hasPlan,
  saveFamily,
  showFamilyReminder,
} from '../../lib/family';
import { formatBytes, itemsForPack } from '../../lib/catalog';
import { getChecklists, goalChecklist, isGoal, progressOf } from '../../lib/checklists';
import { CLIMATE_TIPS, HAZARDS } from '../../lib/hazards';
import { isDownloaded, remainingBytes } from '../../lib/library';
import { useLibrary, useProgress } from '../../lib/LibraryContext';
import { CLIMATES, getProfile, GOALS, placeAsked, Profile, waterPerDay } from '../../lib/place';
import { setupDone } from '../../lib/first-pack';
import { findQuickHelp, QUICK_HELP, QuickHelp } from '../../lib/quick-help';
import { recentHelp } from '../../lib/recent';
import { logPressure } from '../../lib/pressure';
import { SITUATIONS } from '../../lib/situations';
import { cardTotal } from '../../lib/card-tiers';
import { cardFor, learnedIn, SKILL_PATHS, todaysSkill } from '../../lib/skills';
import { useHues, useTheme } from '../../lib/theme';
import { currentPhase, planProgress } from '../../lib/year-plan';
import { hasSeenWelcome } from '../../lib/welcome';
import { isSnoozed, snooze } from '../../lib/upgrade';

// Short names so six cards fit in two tidy rows.
const SHORT: Record<string, string> = {
  bleeding: 'Bleeding',
  cpr: 'CPR',
  choking: 'Choking',
  burn: 'Burns',
  'broken-bone': 'Broken bone',
  heat: 'Overheating',
};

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

function Section(p: { title: string; action?: string; onAction?: () => void }) {
  const t = useTheme();
  return (
    <View style={s.sectionHead}>
      <Text style={[s.section, { color: t.text }]} numberOfLines={1}>
        {p.title}
      </Text>
      {p.action && (
        <Pressable onPress={p.onAction} hitSlop={12} accessibilityRole="button">
          <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>{p.action}</Text>
        </Pressable>
      )}
    </View>
  );
}

// Home, laid out the way a prepper thinks:
//   Right now  -> emergency steps
//   Your area  -> what can happen where you live, and how to get through it
//   Get ready  -> checklists for 3 days, 2 weeks, 1 year
//   Learn      -> every topic in the library
export default function Home() {
  const t = useTheme();
  const hues = useHues();
  const insets = useSafeAreaInsets();
  // Tapping the Home tab again jumps back to the top.
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useScrollToTop(scroller);
  const { state, downloading, version } = useLibrary();
  // White clock and battery on the green header; back to normal on other screens.
  // Rendered (not set imperatively) so the root layout's <StatusBar> can't
  // override it; it unmounts when another tab is focused.
  // Coming back also redraws Home, since checklist progress may have changed.
  const [focused, setFocused] = useState(false);
  // "Not now" on the upgrade card puts it away for two weeks.
  const [upgradeAway, setUpgradeAway] = useState(isSnoozed);
  const [question, setQuestion] = useState('');
  // How tall the typed question is, so the Ask box can grow to show all of it.
  const [askTall, setAskTall] = useState(40);
  // Closing the family plan reminder redraws Home without it.
  const [, redraw] = useState(0);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      // Storm watch needs a reading now and then; opening the app is when it can take one.
      logPressure();
      return () => setFocused(false);
    }, []),
  );

  // Only count what's actually on the phone, since that's what works offline.
  const onPhone = useMemo(
    () => (state.pack ? itemsForPack(state.pack).filter(isDownloaded) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.pack, version],
  );
  // The number shown: saved library guides plus the built-in cards that size opens, the same
  // way guideCount() counts everywhere else, so Home never disagrees with the other screens.
  const savedCount = onPhone.length + (state.pack ? cardTotal(state.pack) : 0);

  if (!hasSeenWelcome()) return <Redirect href="/welcome" />;
  if (!hasAgreed()) return <Redirect href="/agree" />;
  if (!placeAsked()) return <Redirect href="/place" />;
  // New in setup: the family plan ("how will you find each other?"). It can be skipped, and
  // people who set the app up before it existed are not sent back; Home reminds them instead.
  // A plan link opened before setup was finished: show that plan now.
  const held = heldJoin();
  if (held)
    return (
      <Redirect
        href={{
          pathname: '/family',
          params: { join: held.data, code: held.code, me: held.me, k: held.k, s: held.s },
        }}
      />
    );
  if (!setupDone() && !familyAsked()) return <Redirect href="/family?setup=1" />;
  // The last pages of setup: "you're all set", a rating, and a look at the bigger packs.
  if (!setupDone()) return <Redirect href="/ready" />;

  const profile = getProfile();
  const plan = planProgress();
  const recent = recentHelp()
    .map(findQuickHelp)
    .filter((h): h is QuickHelp => !!h);
  const myHazards = profile ? HAZARDS.filter((h) => profile.hazards.includes(h.id)) : [];

  const today = todaysSkill();
  const todayCard = today ? cardFor(today.step) : undefined;
  const left = state.pack ? remainingBytes(state.pack) : 0;
  const ready = !!state.pack && state.complete && left === 0;
  const missing = state.pack ? itemsForPack(state.pack).length - onPhone.length : 0;

  // The kit they said they're prepping for (3 days if they haven't said).
  const goalList = goalChecklist();
  const goalPct = goalList ? progressOf(goalList) : { done: 0, total: 0 };
  const pct = (a: number, b: number) => `${b ? Math.round((a / b) * 100) : 0}%`;
  // Home shows the lists up to the length they're prepping for (each builds on the one
  // before). The longer ones are a tap away under "See all".
  const allLists = getChecklists();
  const goalAt = profile?.goal ? allLists.findIndex((l) => l.id === profile.goal) : -1;
  const myLists = goalAt >= 0 ? allLists.slice(0, goalAt + 1) : allLists;
  const longHaul = profile?.goal === '1-year' || profile?.goal === '3-months';
  const hurt = SITUATIONS[0];
  const peopleWords = profile
    ? `${profile.people} ${profile.people === 1 ? 'person' : 'people'}${profile.pets ? ` · ${profile.pets} ${profile.pets === 1 ? 'pet' : 'pets'}` : ''}`
    : '';
  // The question box sends whatever was typed straight to Ask (or just opens it when empty).
  const askIt = () => {
    const q = question.trim();
    setQuestion('');
    router.push(q ? { pathname: '/ask', params: { q } } : '/ask');
  };
  const others = SITUATIONS.slice(1);

  return (
    <TabPage>
      <ScrollView
        ref={scroller}
        style={{ flex: 1 }}
        // iPhone adds the room for the clock and the tab bar itself. "always" is needed because
        // the page's backdrop sits ahead of this list, and iOS only does it on its own for a
        // screen's first scroll view.
        contentInsetAdjustmentBehavior="always"
        // So the send arrow on the question box works on the first tap, keyboard up or not.
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: (Platform.OS === 'ios' ? 0 : insets.top) + TAB_PAGE.top,
          paddingBottom: (Platform.OS === 'ios' ? 0 : insets.bottom) + TAB_PAGE.bottom,
        }}
      >
        <View style={s.body}>
          <View style={s.row}>
            <PageTitle style={{ flex: 1 }}>{greeting()}</PageTitle>
            <Pressable
              onPress={() => router.push('/settings')}
              accessibilityRole="button"
              accessibilityLabel="Settings"
              hitSlop={10}
              style={[s.gear, { backgroundColor: t.card, borderColor: t.cardEdge }]}
            >
              <Ionicons name="settings-sharp" size={22} color={t.text} />
            </Pressable>
          </View>

          {/* What's on the phone right now. Everything here works with no signal. */}
          <FadeIn style={{ marginTop: 14 }}>
            {!state.pack ? (
              <Card style={{ gap: 12 }}>
                <View style={s.row}>
                  <Image
                    source={require('../../../assets/illustrations/welcome.png')}
                    style={{ width: 60, height: 60, borderRadius: 18 }}
                    resizeMode="cover"
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text, fontWeight: '800', fontSize: 19 }}>
                      Save your first guides
                    </Text>
                    <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
                      Free, and they work with no signal.
                    </Text>
                  </View>
                </View>
                <Button label="Get the free pack" onPress={() => router.push('/packs')} />
              </Card>
            ) : downloading ? (
              <Card onPress={() => router.push('/packs')} style={s.row}>
                <IconTile name="cloud-download" hue="sun" size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>
                    Saving your guides…
                  </Text>
                  <Text style={{ color: t.text, marginTop: 2, fontSize: 15 }} numberOfLines={1}>
                    <SavedSoFar />
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={t.text} />
              </Card>
            ) : !ready ? (
              // An alert, not a quiet row: guides that aren't on the phone can't help offline.
              <Pressable
                onPress={() => router.push('/packs')}
                accessibilityRole="button"
                style={({ pressed }) => [s.widget, s.row, pressed && s.pressed]}
              >
                <Gradient hue="green" />
                <View style={s.alertIcon}>
                  <Ionicons name="arrow-down" size={22} color="#109060" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 18 }}>
                    {missing > 0
                      ? `${missing.toLocaleString()} new ${missing === 1 ? 'guide is' : 'guides are'} ready`
                      : state.complete
                        ? 'New guides are ready'
                        : 'Your guides aren’t all saved yet'}
                  </Text>
                  <Text style={{ color: '#FFFFFF', marginTop: 2, fontSize: 15, lineHeight: 20 }}>
                    Tap to get them ({formatBytes(left)}). Do it while you have internet.
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
              </Pressable>
            ) : profile ? null : (
              <Card onPress={() => router.push('/packs')} style={{ gap: 14 }}>
                <View style={s.row}>
                  <Ionicons name="checkmark-circle" size={26} color={t.good} />
                  <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', flex: 1 }}>
                    You’re ready offline
                  </Text>
                </View>
                <View style={s.stats}>
                  <Stat big={savedCount.toLocaleString()} small="guides" />
                  <Stat big={pct(goalPct.done, goalPct.total)} small="3-day kit" line />
                  <Stat big={pct(plan.done, plan.total)} small="year plan" line />
                </View>
              </Card>
            )}
          </FadeIn>

          {/* The hero, kept small: who and how long, the two amounts to store, and a thin
              bar for how far along the kit is. */}
          {!!profile && (
            <Card
              onPress={() => router.push(`/checklist/${goalList.id}`)}
              style={{ gap: 10, marginTop: 10, paddingVertical: 14 }}
            >
              <View style={s.row}>
                <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', flex: 1 }}>
                  Your plan for {goalList.title}
                </Text>
                <Text style={{ color: t.muted, fontSize: 16 }}>{peopleWords}</Text>
                <Ionicons name="chevron-forward" size={18} color={t.muted} />
              </View>
              <View style={[s.row, { gap: 16 }]}>
                {heroStats(profile, goalList.id).map((st) => (
                  <View key={st.label} style={[s.row, { gap: 6, flex: 1 }]}>
                    <AppIcon name={st.icon} size={20} color={t.accent} />
                    <Text style={{ color: t.text, fontSize: 16, flex: 1 }} numberOfLines={1}>
                      <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>
                        {st.value}
                      </Text>{' '}
                      {st.label}
                    </Text>
                  </View>
                ))}
              </View>
              {/* The count sits inside the bar, centered, so it takes no extra row. */}
              <View style={[s.planBar, { backgroundColor: t.soft }]}>
                <View
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    backgroundColor: t.accent,
                    opacity: 0.35,
                    width: `${goalPct.total ? Math.round((goalPct.done / goalPct.total) * 100) : 0}%`,
                  }}
                />
                <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>
                  {goalPct.done} of {goalPct.total} packed
                </Text>
              </View>
            </Card>
          )}

          {/* The emergency button stands alone: red is the only strong color up here. */}
          <View style={{ marginTop: 12 }}>
            <Pressable
              onPress={() => router.push(`/situation/${hurt.id}`)}
              accessibilityRole="button"
              style={({ pressed }) => [s.hurt, pressed && s.pressed]}
            >
              <Gradient hue="red" radius={24} />
              {/* In its own box so it draws above the color behind it. */}
              <View>
                <AppIcon name={hurt.icon} size={34} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.hurtTitle}>{hurt.title}</Text>
                <Text style={s.bigSub2}>First aid steps, right now</Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Its own thing: a field to ask anything, answered offline. Glass, with a green outline. */}
          <View style={{ marginTop: 12 }}>
            <View
              style={[
                s.askBox,
                { backgroundColor: t.card, borderColor: t.accent, shadowColor: t.accent },
              ]}
            >
              <View style={s.askIcon}>
                <AppIcon name="forum" size={22} color={t.accent} />
              </View>
              <TextInput
                value={question}
                onChangeText={setQuestion}
                placeholder="Ask any question…"
                placeholderTextColor={t.muted}
                returnKeyType="send"
                onSubmitEditing={askIt}
                // A long question wraps onto more lines and the box grows with it, so the
                // whole thing stays readable. Return still sends.
                multiline
                submitBehavior="submit"
                onContentSizeChange={(e) => setAskTall(e.nativeEvent.contentSize.height)}
                accessibilityLabel="Ask a question. Works offline"
                style={[
                  s.askInput,
                  { color: t.text, height: question ? Math.min(132, Math.max(40, askTall)) : 40 },
                  // The browser preview draws its own focus box; phones don't.
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                ]}
              />
              <Pressable
                onPress={askIt}
                accessibilityRole="button"
                accessibilityLabel="Ask"
                hitSlop={8}
                style={({ pressed }) => [
                  s.askGo,
                  { backgroundColor: t.accent },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Ionicons name="arrow-up" size={20} color={t.accentText} />
              </Pressable>
            </View>
          </View>

          <Section title="What’s happening?" />
          {/* Start from the situation, not the topic. Each one opens a short plan. Six of them
              fill two rows; the Emergency tab holds everything else. */}
          <View style={s.grid}>
            {others.map((sit) => (
              <View key={sit.id} style={s.third}>
                <Tile
                  small
                  icon={sit.icon}
                  hue={sit.hue}
                  title={sit.title}
                  onPress={() => router.push(`/situation/${sit.id}`)}
                />
              </View>
            ))}
          </View>

          {/* Things the phone itself can do, and the facts about you a helper would need. */}
          <View style={[s.grid, { marginTop: 0 }]}>
            {(
              [
                { icon: 'compass', hue: 'blue', title: 'Tools', href: '/tools' },
                { icon: 'medical-bag', hue: 'red', title: 'My card', href: '/me' },
                { icon: 'meditation', hue: 'violet', title: 'Feeling stressed?', href: '/calm' },
              ] as const
            ).map((x) => (
              <View key={x.href} style={s.third}>
                <Tile
                  small
                  icon={x.icon}
                  hue={x.hue}
                  title={x.title}
                  onPress={() => router.push(x.href)}
                />
              </View>
            ))}
          </View>

          {/* The family plan: a reminder until it is made or closed, then a quiet way back in. */}
          {showFamilyReminder() ? (
            <Card style={{ marginTop: 12, gap: 10 }}>
              <View style={s.row}>
                <IconTile name="account-group" hue="violet" size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>
                    Start your emergency group
                  </Text>
                  <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
                    Pick where you’ll all meet if phones go down.
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    saveFamily({ hidden: true });
                    redraw((n) => n + 1);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Close this reminder"
                  hitSlop={12}
                >
                  <Ionicons name="close" size={22} color={t.text} />
                </Pressable>
              </View>
              <Button label="Set it up" onPress={() => router.push('/family')} />
            </Card>
          ) : hasPlan() ? (
            <Card onPress={() => router.push('/family')} style={[s.row, { marginTop: 12 }]}>
              <IconTile name="account-group" hue="violet" size={44} />
              <Text
                style={{ color: t.text, fontSize: 17, fontWeight: '800', flex: 1 }}
                numberOfLines={1}
              >
                {getFamily().name?.trim() || 'My group'}
              </Text>
              <Text style={{ color: t.text, fontSize: 17 }}>
                {joinedCount().all} {joinedCount().all === 1 ? 'person' : 'people'}
              </Text>
              <Ionicons name="chevron-forward" size={20} color={t.text} />
            </Card>
          ) : null}

          {/* Unlimited, always in sight but small: emergencies stay on the first screen. In the
              last days of a free trial, the reminder we promised takes its place. */}
          {!!state.pack && !downloading && (
            <View style={{ marginTop: 12, gap: 12 }}>
              <TrialBanner />
              <GiftBanner />
              <TrialOverBanner />
              <UpgradeNudge where="home" />
            </View>
          )}

          <Section title="Right now" action="See all" onAction={() => router.push('/emergency')} />
          {/* Six most urgent cards in two short rows; the rest are one tap away. */}
          <View style={s.grid}>
            {QUICK_HELP.slice(0, 6).map((h) => (
              <View key={h.id} style={s.third}>
                <Tile
                  small
                  icon={h.icon}
                  hue={h.hue}
                  title={SHORT[h.id] ?? h.title}
                  onPress={() => router.push(`/help/${h.id}`)}
                />
              </View>
            ))}
          </View>
          {/* Health and safety advice must show where it comes from, right where it is offered. */}
          <Pressable
            onPress={() => router.push('/sources')}
            accessibilityRole="link"
            hitSlop={6}
            style={({ pressed }) => [s.sourcesLink, pressed && { opacity: 0.7 }]}
          >
            <Text style={{ color: t.text, fontSize: 15, lineHeight: 21, textAlign: 'center' }}>
              First aid steps follow Red Cross, CDC and FEMA guidance.{' '}
              <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>See sources</Text>
            </Text>
          </Pressable>

          {recent.length > 0 && (
            <>
              <Section title="Opened lately" />
              <Card style={{ paddingVertical: 4 }}>
                {recent.map((h, i) => (
                  <Pressable
                    key={h.id}
                    onPress={() => router.push(`/help/${h.id}`)}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      s.listRow,
                      i > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: t.border,
                      },
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <IconTile name={h.icon} hue={h.hue} size={38} />
                    <Text style={{ color: t.text, fontSize: 17, fontWeight: '600', flex: 1 }}>
                      {h.title}
                    </Text>
                    <Ionicons name="chevron-forward" size={20} color={t.muted} />
                  </Pressable>
                ))}
              </Card>
            </>
          )}

          {/* The long view, and the people you look after. */}
          <View style={[s.grid, { marginTop: 18 }]}>
            <View style={s.half}>
              <Tile
                icon="map-marker-path"
                hue="green"
                title="One-year plan"
                sub={
                  plan.done > 0
                    ? `${plan.done} of ${plan.total} done`
                    : // Someone prepping for a few days isn't told to start a year plan.
                      longHaul || !profile?.goal
                      ? 'Start here'
                      : 'For the long haul'
                }
                onPress={() => router.push('/plan')}
              />
            </View>
            <View style={s.half}>
              <Tile
                icon="account-group"
                hue="violet"
                title="Your group"
                sub="People, food, jobs"
                onPress={() => router.push('/group')}
              />
            </View>
          </View>

          <Section
            title={profile ? `For ${profile.place}` : 'For your area'}
            action={profile ? 'Change' : undefined}
            onAction={() => router.push('/place')}
          />
          {!profile ? (
            <Card onPress={() => router.push('/place')} style={s.row}>
              <IconTile name="map-marker-radius" hue="green" size={44} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>
                  Make this fit where you live
                </Text>
                <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
                  Takes about a minute.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={t.muted} />
            </Card>
          ) : (
            <>
              <View style={[s.grid, { justifyContent: 'center' }]}>
                {myHazards.map((h) => (
                  <View key={h.id} style={myHazards.length % 3 === 0 ? s.third : s.half}>
                    <Tile
                      small={myHazards.length % 3 === 0}
                      icon={h.icon}
                      hue={h.hue}
                      title={h.title.replace(' and deep cold', '')}
                      onPress={() => router.push(`/hazard/${h.id}`)}
                    />
                  </View>
                ))}
              </View>
              <Card style={[s.row, { marginTop: 10, alignItems: 'flex-start' }]}>
                <IconTile name={CLIMATES[profile.climate].icon} hue="sun" size={40} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>
                    {CLIMATES[profile.climate].title}
                  </Text>
                  <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
                    {CLIMATE_TIPS[profile.climate][0]}
                  </Text>
                </View>
              </Card>
            </>
          )}

          <Section
            title="Get ready checklists"
            action="See all"
            onAction={() => router.push('/prep')}
          />
          {/* One row per list, so it is plain these open: a tick box, how far along, an arrow. */}
          <Card style={{ paddingVertical: 4 }}>
            {myLists.map((list, i) => {
              const p = progressOf(list);
              const share = p.total ? p.done / p.total : 0;
              const all = p.total > 0 && p.done === p.total;
              return (
                <Pressable
                  key={list.id}
                  onPress={() => router.push(`/checklist/${list.id}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`Checklist: ready for ${list.title}${isGoal(list.id) ? ', your goal' : ''}. ${p.done} of ${p.total} done`}
                  style={({ pressed }) => [
                    s.listRow,
                    i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <IconTile
                    name={all ? 'checkbox-marked' : 'clipboard-list-outline'}
                    hue={list.hue}
                    size={42}
                  />
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>
                      Ready for {list.title}
                    </Text>
                    <View style={[s.listTrack, { backgroundColor: t.border }]}>
                      <View
                        style={[
                          s.listFill,
                          { width: `${share * 100}%`, backgroundColor: hues[list.hue].color },
                        ]}
                      />
                    </View>
                    <Text style={{ color: t.text, fontSize: 15 }}>
                      {isGoal(list.id) && (
                        <Text style={{ color: t.accent, fontSize: 15, fontWeight: '700' }}>
                          Your goal ·{' '}
                        </Text>
                      )}
                      {p.done === 0
                        ? `${p.total} ${isGoal(list.id) ? 'things' : 'things to tick off'}`
                        : `${p.done} of ${p.total} ${isGoal(list.id) ? 'done' : 'ticked off'}`}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={t.muted} />
                </Pressable>
              );
            })}
          </Card>
          <Text style={[s.center, { color: t.text, marginTop: 10 }]}>
            {profile
              ? `Lists written for ${profile.people === 1 ? 'you' : `your ${profile.people} people`} in ${profile.place}.${profile.goal ? ` You’re prepping for ${GOALS[profile.goal].title.toLowerCase()}.` : ''}`
              : 'How long could your home last with no power or shops?'}
          </Text>

          <Section title="Learn" />
          {/* One small thing a day, so skills build up before they are needed. */}
          {today && todayCard && (
            <Card onPress={() => router.push(`/help/${todayCard.id}`)} style={s.row}>
              <IconTile name={todayCard.icon} hue={today.path.hue} size={48} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>
                  Learn one thing today
                </Text>
                <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', lineHeight: 23 }}>
                  {todayCard.title}
                </Text>
                <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>
                  {today.step.why}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color={t.muted} />
            </Card>
          )}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -20, marginTop: 10, marginBottom: 10 }}
            contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 6, gap: 10 }}
          >
            {SKILL_PATHS.map((p) => {
              const got = learnedIn(p);
              return (
                <Card key={p.id} onPress={() => router.push(`/skills/${p.id}`)} style={s.path}>
                  <IconTile name={p.icon} hue={p.hue} size={44} />
                  <Text
                    style={{ color: t.text, fontSize: 16, fontWeight: '800', textAlign: 'center' }}
                    numberOfLines={1}
                  >
                    {p.title}
                  </Text>
                  <View style={[s.listTrack, { backgroundColor: t.border, alignSelf: 'stretch' }]}>
                    <View
                      style={[
                        s.listFill,
                        {
                          width: `${(got / p.steps.length) * 100}%`,
                          backgroundColor: hues[p.hue].color,
                        },
                      ]}
                    />
                  </View>
                  <Text style={{ color: t.text, fontSize: 15 }}>
                    {got} of {p.steps.length}
                  </Text>
                </Card>
              );
            })}
          </ScrollView>
          <Card onPress={() => router.push('/search')} style={s.row}>
            <IconTile name="bookshelf" hue="teal" size={44} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>
                Browse all guides
              </Text>
              <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
                Every guide on this phone, sorted by topic.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={t.muted} />
          </Card>

          {/* More guides in a bigger pack, and easy to put away. */}
          {ready && !downloading && !upgradeAway && (
            <View style={{ marginTop: 30 }}>
              <UpgradeCard
                onNotNow={() => {
                  snooze();
                  setUpgradeAway(true);
                }}
              />
            </View>
          )}

          {ready && !downloading && (
            <View style={[s.row, { gap: 8, marginTop: 26, justifyContent: 'center' }]}>
              <Ionicons name="checkmark-circle" size={20} color={t.good} />
              <Text style={{ color: t.text, fontSize: 15 }}>
                {savedCount.toLocaleString()} guides saved. All of it works offline.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </TabPage>
  );
}

/** What to store for this household and this length of time, as "42 gal" + "water". */
function heroStats(p: Profile, goal: string): { icon: IconName; label: string; value: string }[] {
  const perDay = waterPerDay(p) * p.people;
  const gal = (days: number) => `${Math.ceil(perDay * days).toLocaleString()} gal`;
  const water = (label: string, days: number) => ({
    icon: 'water' as IconName,
    label,
    value: gal(days),
  });
  const food = (value: string) => ({ icon: 'pot' as IconName, label: 'of food', value });
  if (goal === '1-year') return [water('water a day', 1), food('1 year')];
  if (goal === '3-months') return [water('of water', 30), food('3 months')];
  const days = goal === '2-weeks' ? 14 : 3;
  return [water('of water', days), food(`${days} days`)];
}

/** One number in the "ready offline" widget. */
function Stat(p: { big: string; small: string; line?: boolean }) {
  const t = useTheme();
  return (
    <View
      style={[
        { flex: 1 },
        p.line && { borderLeftWidth: 1, borderLeftColor: t.border, paddingLeft: 12 },
      ]}
    >
      <Text style={{ color: t.text, fontSize: 24, fontWeight: '800', letterSpacing: -0.6 }}>
        {p.big}
      </Text>
      <Text style={{ color: t.text, fontSize: 15 }}>{p.small}</Text>
    </View>
  );
}

// Everything on Home sits on one grid: 20pt side margins, 10pt gutters.
const s = StyleSheet.create({
  sourcesLink: { marginTop: 12, paddingHorizontal: 8 },
  widget: { borderRadius: 26, overflow: 'hidden', padding: 16 },
  hurt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 76,
    paddingHorizontal: 18,
    borderRadius: 24,
    overflow: 'hidden',
  },
  hurtTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', lineHeight: 25 },
  bigSub2: { color: 'rgba(255,255,255,0.94)', fontSize: 16 },
  // The send button is a circle that sits evenly inside the rounded field: same gap
  // above, below and to its right.
  askBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 56,
    borderRadius: 28,
    // A thin green outline and a soft green glow, so the field catches the eye.
    borderWidth: 1.5,
    shadowOpacity: 0.24,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    paddingLeft: 18,
    paddingRight: 8,
    paddingVertical: 6.5,
  },
  askIcon: { height: 40, justifyContent: 'center' },
  askInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 40,
    maxHeight: 132,
    fontSize: 17,
    lineHeight: 22,
    paddingTop: 9,
    paddingBottom: 9,
  },
  askGo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  big: { minHeight: 150, alignItems: 'center', justifyContent: 'center', gap: 6 },
  redGlow: {
    shadowColor: '#E03A40',
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  bigTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 4,
  },
  bigSub: { color: 'rgba(255,255,255,0.92)', fontSize: 15, textAlign: 'center' },
  pressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  stats: { flexDirection: 'row', gap: 12 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 22,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  hello: { fontSize: 32, fontWeight: '800', color: '#FFFFFF', lineHeight: 38 },
  sub: { fontSize: 17, marginTop: 2, color: '#FFFFFF' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 18,
    paddingRight: 8,
    borderRadius: 999,
    marginTop: 18,
    height: 56,
  },
  searchGo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { paddingHorizontal: 20 },
  heroImage: { width: 120, height: 120, borderRadius: 28 },
  cardTitle: { fontSize: 22, fontWeight: '800', lineHeight: 27, textAlign: 'center' },
  center: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 12,
  },
  section: { fontSize: 22, fontWeight: '800', lineHeight: 28, flex: 1, letterSpacing: -0.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -5 },
  third: { width: '33.333%', padding: 5 },
  half: { width: '50%', padding: 5 },
  duo: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 22 },
  alertIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  listIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  listTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  listFill: { height: 6, borderRadius: 3 },
  sit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 64,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    marginTop: 10,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  today: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20 },
  path: { width: 148, padding: 14, gap: 8, alignItems: 'center' },
  planLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    marginTop: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  gear: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  planBar: {
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  planTrack: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 2 },
  halfGrow: { flexBasis: '50%', flexGrow: 1, padding: 5 },
  helpChip: {
    height: 78,
    borderRadius: 20,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chipTitle: { fontSize: 14, fontWeight: '800', textAlign: 'center' },
  hazard: {
    height: 70,
    borderRadius: 20,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hazardTitle: { flex: 1, fontSize: 17, fontWeight: '800', lineHeight: 21 },
  tip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    borderRadius: 20,
    marginTop: 10,
  },
  prep: { flexDirection: 'row', paddingVertical: 20, paddingHorizontal: 8 },
  prepCol: { flex: 1, alignItems: 'center', gap: 10 },
  jar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  jarFill: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  topic: { gap: 6, height: 150, alignItems: 'center', justifyContent: 'center' },
  topicTitle: { fontSize: 16, fontWeight: '800', lineHeight: 20, textAlign: 'center' },
});
