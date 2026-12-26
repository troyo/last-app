// "If it all goes down": what to do and when, from the first hour to the first year. Five stops
// along the top; the last one, Year 1, opens into seasons. It starts at the first stop with
// something left to do, and the checks are saved on the phone.
//
// The React Compiler skips this file: it reads the checks straight from storage while drawing,
// and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { ComponentRef, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Heading, Picture, RoundButton } from '../components/blocks';
import { Book, BOOK_EDGE, BookPage, SPINE, useBook, useBookPages } from '../components/Book';
import { goBack } from '../components/ScenePage';
import { Bullets, Card, Text } from '../components/ui';
import { jobPicture, PATH_PICTURE } from '../lib/path-picture';
import { PICTURE_DARK, usePicture } from '../lib/pictures';
import { useTextScale } from '../lib/text-scale';
import { useDark, useNight, useTheme } from '../lib/theme';
import { useHop } from '../lib/way-back';
import { currentPhase, doneIn, isDone, PlanJob, toggleDone, YEAR_PLAN } from '../lib/year-plan';

const STOPS = [
  { name: 'Hour 1', icon: 'flashlight', color: '#8FB4E8' },
  { name: 'Day 1', icon: 'water', color: '#A9BFE0' },
  { name: 'Week 1', icon: 'people', color: '#CFC6C8' },
  { name: 'Month 1', icon: 'flame', color: '#F0BE93' },
  { name: 'Year 1', icon: 'leaf', color: '#FFB35C' },
] as const;
/** The last stop holds everything from here on: the four seasons and year two. */
const YEAR = STOPS.length - 1;
const SEASONS = YEAR_PLAN.slice(YEAR);

/** What each part is called on the Next button. */
const NAMES = [
  ...STOPS.slice(0, YEAR).map((s) => s.name),
  'Spring',
  'Summer',
  'Fall',
  'Winter',
  'Year 2',
];
const DO_THIS = [
  'Do this in the first hour',
  'Do this on day 1',
  'Do this in the first week',
  'Do this in the first month',
  'Do this in spring',
  'Do this in summer',
  'Do this in fall',
  'Do this in winter',
  'Do this from year 2 on',
];

// Splits "Do this. Here is how." into the job and the detail.
const split = (text: string) => {
  const m = text.match(/^(.{8,90}?[.?!])\s+(.+)$/);
  return m ? [m[1], m[2]] : [text, ''];
};

export default function PlanScreen() {
  const t = useTheme();
  const dark = useDark();
  const night = useNight();
  const book = useBook();
  const pages = useBookPages();
  const insets = useSafeAreaInsets();
  const hop = useHop();
  const big = useTextScale() > 1.2;
  const picture = usePicture(PATH_PICTURE);
  const [at, setAt] = useState(() => YEAR_PLAN.indexOf(currentPhase()));
  const [, bump] = useState(0);
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const phase = YEAR_PLAN[at];
  const done = doneIn(phase);
  const all = done === phase.jobs.length;

  const go = (i: number) => {
    setAt(i);
    Haptics.selectionAsync().catch(() => {});
    page.current?.scrollTo({ y: 0, animated: false });
  };
  const check = (job: PlanJob) => {
    toggleDone(phase.id, job.id);
    Haptics.selectionAsync().catch(() => {});
    bump((n) => n + 1);
  };
  const open = (job: PlanJob) => {
    if (job.open?.href) router.push(job.open.href as never);
    else if (job.open?.search)
      hop({ pathname: '/search', params: { q: job.open.search } } as never);
    else check(job);
  };

  const win = useWindowDimensions();
  // Turned sideways there is little height, so only the sky shows, clear of the title.
  const low = !book && win.width > win.height;
  const clear = book ? 0 : insets.top;
  const paper = night ? '#000000' : dark ? PICTURE_DARK : PAPER;
  // On a wide screen the picture grows tall enough to reach the title, so its sky fades out there.
  const veil = !book && !low && win.width > 500 ? clear + 130 : 0;
  const head = (
    <View
      style={[
        s.head,
        {
          height: (low ? 100 : 178) + clear,
          width: book ? pages.left - BOOK_EDGE - SPINE : undefined,
          backgroundColor: paper,
        },
      ]}
    >
      <View style={[s.art, low && { top: 0, bottom: undefined }]}>
        <Image
          source={picture}
          style={{ width: '100%', height: '100%', opacity: night ? 0.6 : 1 }}
          accessibilityIgnoresInvertColors
        />
      </View>
      {veil > 0 && (
        <View style={[s.veil, { height: veil }]} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="plan-veil" x1="0" y1="0" x2="0" y2="1">
                <Stop offset={0} stopColor={paper} stopOpacity={1} />
                <Stop offset={(clear + 56) / veil} stopColor={paper} stopOpacity={0.94} />
                <Stop offset={1} stopColor={paper} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#plan-veil)" />
          </Svg>
        </View>
      )}
      <View
        style={[
          s.title,
          {
            paddingTop: clear + 8,
            paddingLeft: 18 + (book ? 0 : insets.left),
            paddingRight: 18 + (book ? 0 : insets.right),
          },
        ]}
      >
        <RoundButton solid icon="chevron-back" label="Back" onPress={goBack} />
        <Text accessibilityRole="header" style={[s.titleWords, { color: t.text }]}>
          If it all goes down
        </Text>
      </View>
    </View>
  );

  const stops = (
    <Card
      style={[
        s.stops,
        { backgroundColor: dark ? 'rgba(27,33,31,0.86)' : 'rgba(255,255,255,0.86)' },
      ]}
    >
      <View style={[s.rail, { backgroundColor: t.border }]} />
      {STOPS.map((stop, i) => {
        const on = i === Math.min(at, YEAR);
        const parts = i === YEAR ? SEASONS : [YEAR_PLAN[i]];
        const finished = parts.every((p) => doneIn(p) === p.jobs.length);
        return (
          <Pressable
            key={stop.name}
            onPress={() => go(i)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={finished ? `${stop.name}, all done` : stop.name}
            style={({ pressed }) => [s.stop, pressed && { opacity: 0.6 }]}
          >
            {on && <View style={[s.lens, { backgroundColor: t.solid, borderColor: t.accent }]} />}
            <View style={[s.dot, { backgroundColor: stop.color }]}>
              <Ionicons name={finished ? 'checkmark' : stop.icon} size={21} color="#0B1A2C" />
            </View>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={[s.stopName, { color: t.text }]}
            >
              {stop.name}
            </Text>
          </Pressable>
        );
      })}
    </Card>
  );

  const seasons = at >= YEAR && (
    <View style={[s.seasons, big && { flexWrap: 'wrap' }]}>
      {SEASONS.map((p, i) => {
        const on = p.id === phase.id;
        return (
          <Pressable
            key={p.id}
            onPress={() => go(YEAR + i)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[
              s.season,
              on
                ? { backgroundColor: t.accent, borderColor: t.accent }
                : { backgroundColor: t.card, borderColor: t.cardEdge },
            ]}
          >
            <Text style={{ color: on ? t.accentText : t.text, fontSize: 15, fontWeight: '700' }}>
              {NAMES[YEAR + i]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  const jobs = (
    <View style={{ gap: 10 }}>
      <Heading action={all ? 'All done' : `${done} of ${phase.jobs.length} done`}>
        {DO_THIS[at]}
      </Heading>
      {phase.jobs.map((job) => {
        const [lead, rest] = split(job.text);
        // A guide says the how by itself. Without one, the how has to be here.
        const how = !job.open?.href?.startsWith('/help/') && rest;
        const checked = isDone(phase.id, job.id);
        return (
          <View key={job.id}>
            <Card
              onPress={() => open(job)}
              label={`${lead} ${rest}${job.open ? ` Opens: ${job.open.label}` : ''}`}
              style={s.job}
            >
              {!big && <Picture source={jobPicture(phase.id, job)} style={s.jobArt} />}
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[s.jobName, { color: t.text }]}>{lead.replace(/\.$/, '')}</Text>
                {!!how && (
                  <Text style={{ color: t.muted, fontSize: 15, lineHeight: 20 }}>{how}</Text>
                )}
              </View>
              <View style={s.checkRoom} />
            </Card>
            {/* Beside the card, not inside it, so a screen reader finds it as its own button. */}
            <Pressable
              onPress={() => check(job)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              accessibilityLabel={`Done: ${lead}`}
              style={s.checkHit}
            >
              <View
                style={[
                  s.check,
                  checked
                    ? { backgroundColor: t.accent, borderColor: t.accent }
                    : { borderColor: t.text },
                ]}
              >
                {checked && <Ionicons name="checkmark" size={20} color={t.accentText} />}
              </View>
            </Pressable>
          </View>
        );
      })}
      {at < YEAR_PLAN.length - 1 && (
        <Pressable
          onPress={() => go(at + 1)}
          accessibilityRole="button"
          style={({ pressed }) => [
            s.next,
            { backgroundColor: t.accent },
            pressed && { opacity: 0.85 },
          ]}
        >
          <Text style={{ color: t.accentText, fontSize: 18, fontWeight: '800' }}>
            {`Next: ${NAMES[at + 1]}`}
          </Text>
          <Ionicons name="arrow-forward" size={22} color={t.accentText} />
        </Pressable>
      )}
    </View>
  );

  const notes = !!phase.notes && (
    <View style={{ gap: 10 }}>
      <Heading>{phase.notesTitle}</Heading>
      <Bullets items={phase.notes} kind="note" />
    </View>
  );

  if (book)
    // Open like a book: when and why on the left page, the things to do on the right.
    return (
      <Book
        left={
          <BookPage pad={0} safe={false} contentContainerStyle={{ paddingTop: 0 }}>
            {head}
            <View style={s.stopsWrap}>{stops}</View>
            <View style={s.page}>
              {seasons}
              <Text style={{ color: t.text, fontSize: 18, lineHeight: 26 }}>{phase.goal}</Text>
              {notes}
            </View>
          </BookPage>
        }
        right={<BookPage ref={page}>{jobs}</BookPage>}
      />
    );

  return (
    <ScrollView
      ref={page}
      bounces={false}
      style={{ flex: 1, backgroundColor: t.solid }}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
    >
      {head}
      <View style={[s.stopsWrap, { marginLeft: 14 + insets.left, marginRight: 14 + insets.right }]}>
        {stops}
      </View>
      <View style={[s.page, { paddingLeft: 18 + insets.left, paddingRight: 18 + insets.right }]}>
        {seasons}
        {jobs}
        {notes}
      </View>
    </ScrollView>
  );
}

/** The color of the picture's paper, carried on above it behind the clock. */
const PAPER = '#ECE7E1';

const s = StyleSheet.create({
  head: { overflow: 'hidden' },
  art: { position: 'absolute', left: 0, bottom: 0, width: '100%', aspectRatio: 1400 / 600 },
  veil: { position: 'absolute', top: 0, left: 0, right: 0 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titleWords: {
    flex: 1,
    fontSize: 25,
    fontWeight: '800',
    lineHeight: 31,
    letterSpacing: -0.5,
  },
  stopsWrap: { marginHorizontal: 14, marginTop: -24 },
  stops: { flexDirection: 'row', paddingVertical: 14, paddingHorizontal: 4 },
  rail: { position: 'absolute', left: '12%', right: '12%', top: 32, height: 3 },
  stop: { flex: 1, alignItems: 'center', gap: 5, paddingHorizontal: 1 },
  // A ring around the stop you are on.
  lens: {
    position: 'absolute',
    top: -8,
    bottom: -7,
    left: 0,
    right: 0,
    borderRadius: 18,
    borderWidth: 2,
  },
  dot: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  stopName: { fontSize: 15, lineHeight: 19, fontWeight: '700', letterSpacing: -0.3 },
  page: { paddingHorizontal: 18, paddingTop: 18, gap: 16 },
  seasons: { flexDirection: 'row', gap: 5 },
  season: {
    flexGrow: 1,
    minHeight: 44,
    paddingHorizontal: 7,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  job: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 9, minHeight: 86 },
  jobArt: { width: 92, borderRadius: 14 },
  jobName: { fontSize: 17, lineHeight: 22, fontWeight: '800' },
  checkRoom: { width: 36 },
  checkHit: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 56,
    borderRadius: 28,
    marginTop: 4,
  },
});
