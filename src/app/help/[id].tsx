import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Picture } from '../../components/blocks';
import { sourceNames, SourcesCard } from '../../components/SourcesCard';
import { tryLabel, UpgradeNudge } from '../../components/UpgradeCard';
import { leadLine, ShareRow } from '../../components/ShareCard';
import { minutesIn, StepTimer } from '../../components/StepTimer';
import {
  AppIcon,
  Bullets,
  Button,
  Card,
  IconName,
  IconTile,
  Steps,
  Text,
  Warning,
  TitleBar,
} from '../../components/ui';
import { cardLocked } from '../../lib/card-tiers';
import { openPaywall } from '../../lib/paywall';
import { useTier } from '../../lib/purchases';
import { DiagramId, DIAGRAMS } from '../../lib/diagrams';
import { findQuickHelp } from '../../lib/quick-help';
import { calmCard, readingForRating } from '../../lib/rate';
import { cardsNamed, readNext } from '../../lib/read-next';
import { usePicture } from '../../lib/pictures';
import { stepPicture } from '../../lib/step-pictures';
import { useLibrary } from '../../lib/LibraryContext';
import { noteOpened } from '../../lib/recent';
import { leftOff, noteStep } from '../../lib/left-off';
import { hasShowMe, SHOW_ME, ShowStep, stepWords } from '../../lib/show-me';
import { HUES, useDark, useHues, useNight, useTheme } from '../../lib/theme';
import { Book, BookPage, useBook } from '../../components/Book';

function Diagram({ id, source }: { id?: DiagramId; source?: number }) {
  const night = useNight();
  const image = usePicture(id ? DIAGRAMS[id].image : source);
  return (
    <View style={s.diagram}>
      <Image
        source={image}
        accessibilityLabel={id ? DIAGRAMS[id].alt : undefined}
        accessibilityIgnoresInvertColors
        style={{ width: '100%', height: '100%', opacity: night ? 0.6 : 1 }}
        resizeMode="contain"
      />
    </View>
  );
}

// One "what do I do right now" card: big type, numbered steps, nothing else.
export default function QuickHelpScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <HelpCard id={id} />;
}

/**
 * The card itself. As a screen it has its own title bar. With `inPage` it is drawn inside
 * another screen's page instead (the right-hand page on a phone that opens like a book), so
 * it brings its own heading and a close button.
 */
export function HelpCard({
  id,
  inPage,
  onClose,
}: {
  id: string;
  inPage?: boolean;
  onClose?: () => void;
}) {
  const t = useTheme();
  const wide = useBook();
  const book = wide && !inPage;
  const h = findQuickHelp(id);
  const hues = useHues();
  useTier(); // redraw when they unlock
  // So this card is one tap away from Home next time.
  useEffect(() => {
    if (id && findQuickHelp(id)) noteOpened(id);
  }, [id]);
  // Reading a card counts toward the star rating question (see lib/rate.ts). A locked one doesn't.
  const readable = !!h && !cardLocked(h.id);
  useEffect(() => {
    if (h && readable) return readingForRating(calmCard(h));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, readable]);
  const dark = useDark();
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const aside = useRef<React.ComponentRef<typeof ScrollView>>(null); // the right page, open like a book
  const { version } = useLibrary();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const after = useMemo(() => readNext(id ?? ''), [id, version]);
  if (!h) return null;
  const hue = hues[h.hue];
  const heading = (
    <View style={s.inPageHead}>
      <IconTile name={h.icon as IconName} {...HUES[h.hue]} size={44} />
      <Text style={[s.title, { color: t.text }]}>{h.title}</Text>
      <Pressable
        onPress={onClose}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Close this card"
        style={[s.inPageClose, { backgroundColor: t.card, borderColor: t.cardEdge }]}
      >
        <Ionicons name="close" size={24} color={t.text} />
      </Pressable>
    </View>
  );

  // Part of Unlimited: show what the card is for and a taste of it, then the way in.
  if (cardLocked(h.id)) {
    return (
      <>
        {!inPage && (
          <Stack.Screen
            options={{
              header: () => (
                <TitleBar
                  title={h.title}
                  icon={<IconTile name={h.icon as IconName} {...HUES[h.hue]} size={44} />}
                />
              ),
            }}
          />
        )}
        {inPage && heading}
        <ScrollView
          bounces={false}
          style={{ backgroundColor: t.bg }}
          contentContainerStyle={s.wrap}
        >
          <Card style={{ gap: 10 }}>
            <Text style={[s.when, { color: t.text }]}>{h.when}</Text>
            <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
              <Text style={{ fontSize: 17, fontWeight: '800' }}>Step 1. </Text>
              {h.steps[0]}
            </Text>
          </Card>
          <Card style={{ gap: 12 }}>
            <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', lineHeight: 27 }}>
              The other {h.steps.length - 1} steps are part of Unlimited
            </Text>
            <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
              Unlimited opens this guide and the whole library, saved on your phone for when there
              is no signal.
            </Text>
            <Button label={tryLabel()} onPress={() => openPaywall('guide', { guide: h.id })} />
          </Card>
        </ScrollView>
      </>
    );
  }
  const show = hasShowMe(h.id) ? SHOW_ME[h.id] : null;
  const facts = (h.know ?? '').split(/(?<=[.?!])\s+/).filter(Boolean);
  const rebuild = h.group === 'rebuild';
  // First aid and disasters get worse or better over days. A flat tire or a radio doesn't.
  const lasting = !h.group || ['crisis', 'outage', 'family'].includes(h.group);
  // First aid and disasters: the screen must not go dark while someone's hands are busy.
  const urgent = !h.group || h.group === 'crisis' || h.id === 'gas-smell' || h.id === 'tree-line';

  // On many cards the picture steps already say everything, so the written list would only
  // repeat them. The labelled drawings are only in the written list.
  const covered =
    !!show &&
    !h.pictures &&
    show.length === h.steps.length &&
    show.every((step, i) => stepWords(step) === h.steps[i]);
  // Nobody should meet an upgrade offer in the middle of an emergency.
  const links = (...text: string[]) => (
    <CardLinks text={text.join(' ')} self={h.id} free={urgent} />
  );

  // Where the advice comes from, easy to find: one line here, the full list with links below.
  const sources = (
    <Pressable
      onPress={() => (book ? aside : scroller).current?.scrollToEnd({ animated: true })}
      accessibilityRole="button"
      accessibilityLabel={`Sources: ${sourceNames(h.id)}. Show the full list with links.`}
      hitSlop={6}
      style={({ pressed }) => [s.sourceLine, pressed && { opacity: 0.7 }]}
    >
      <Text style={{ color: t.text, fontSize: 15, lineHeight: 20, flex: 1 }} numberOfLines={2}>
        <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>Sources: </Text>
        {sourceNames(h.id)}
      </Text>
      <Ionicons name="chevron-down" size={18} color={t.accent} />
    </Pressable>
  );

  const top = (
    <>
      <Text style={[s.when, { color: t.text }]}>{h.when}</Text>
      {show && (
        <Pressable
          onPress={() => router.push(`/show/${h.id}?hands=1`)}
          accessibilityRole="button"
          style={({ pressed }) => [
            s.hands,
            { backgroundColor: t.card, borderColor: t.accent },
            pressed && { opacity: 0.8 },
          ]}
        >
          <AppIcon name="ear-hearing" size={30} color={t.accent} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 19, fontWeight: '800', lineHeight: 24 }}>
              Hands busy?
            </Text>
            <Text style={{ color: t.text, fontSize: 16, lineHeight: 21 }}>
              I’ll read each step. Say “next” to go on.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={t.accent} />
        </Pressable>
      )}
      {sources}
      {h.level === 'advanced' && (
        <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
          This one takes practice, tools or a helper.
        </Text>
      )}
      {h.risky && <Warning {...h.risky} />}
    </>
  );

  // Every step in the card's full words. The short picture steps leave out amounts and
  // exceptions, so both are on the page.
  const full = (
    <Steps
      steps={h.steps}
      extra={(i) =>
        show ? (
          h.pictures?.[i] ? (
            <Diagram id={h.pictures[i]} />
          ) : null
        ) : (
          <>
            {minutesIn(h.steps[i]) !== null && (
              <StepTimer id={h.id} minutes={minutesIn(h.steps[i])!} />
            )}
            {h.pictures?.[i] ? (
              <Diagram id={h.pictures[i]} />
            ) : stepPicture(h.id, i) ? (
              <Diagram source={stepPicture(h.id, i)} />
            ) : null}
          </>
        )
      }
    />
  );

  const NEXT = h.next ? (
    <Card style={{ paddingBottom: 6 }}>
      {/* The section itself is already called "After that" for the skills. */}
      {!rebuild && (
        <Text style={[s.cardTitle, { color: t.text }]}>
          {lasting ? 'Over the next hours and days' : 'Good habits and tips'}
        </Text>
      )}
      {h.nextPicture && (
        <View style={{ marginTop: 8 }}>
          <Diagram id={h.nextPicture} />
        </View>
      )}
      <Bullets items={h.next} kind={lasting ? 'do' : 'tip'} />
      {links(...h.next)}
    </Card>
  ) : null;

  const DONT = (
    <>
      {h.dont && (
        <Card style={{ paddingBottom: 6 }}>
          <Text style={[s.cardTitle, { color: t.bad }]}>Don’t</Text>
          <Bullets items={h.dont} kind="dont" />
        </Card>
      )}
    </>
  );

  const afterwards = (
    <>
      {NEXT}
      {h.danger && (
        <Card style={{ paddingBottom: 6 }}>
          <Text style={[s.cardTitle, { color: t.bad }]}>Get trained help if you see</Text>
          <Bullets items={h.danger} kind="warn" />
          {links(...h.danger)}
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 23, marginVertical: 8 }}>
            {h.id === 'tree-line' || h.id === 'gas-smell'
              ? 'The fire department, or the power or gas company. Can’t reach them? Stay far away and warn your neighbors.'
              : 'A neighbor with medical training, a clinic, a radio, or travel to find signal. Do everything you can to reach one.'}
          </Text>
        </Card>
      )}

      {h.know && (
        <Card style={{ gap: 6 }}>
          <Text style={[s.cardTitle, { color: t.text }]}>Good to know</Text>
          {/* Several facts read better as a list than as one block. */}
          {facts.length > 2 ? (
            <Bullets items={facts} kind="note" />
          ) : (
            <Text style={{ color: t.text, fontSize: 17, lineHeight: 25 }}>{h.know}</Text>
          )}
          {links(h.know)}
        </Card>
      )}

      <ShareRow
        content={{
          title: h.title,
          kind: h.group === 'rebuild' ? 'How to' : h.group ? 'Be ready' : 'First aid',
          lines: h.steps.map(leadLine),
          numbered: true,
        }}
      />

      {after.cards.length + after.guides.length > 0 && (
        <Card style={{ paddingBottom: 4 }}>
          <Text style={[s.label, { color: t.accent }]}>Read next</Text>
          {after.cards.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => router.push(`/help/${c.id}`)}
              accessibilityRole="button"
              style={({ pressed }) => [s.nextRow, pressed && { opacity: 0.7 }]}
            >
              <IconTile name={c.icon as IconName} {...HUES[c.hue]} size={40} />
              <Text style={[s.nextTitle, { color: t.text }]}>{c.title}</Text>
              <Ionicons name="chevron-forward" size={20} color={t.text} />
            </Pressable>
          ))}
          {after.guides.map((g) => (
            <Pressable
              key={g.id}
              onPress={() => router.push(`/item/${g.id}`)}
              accessibilityRole="button"
              style={({ pressed }) => [s.nextRow, pressed && { opacity: 0.7 }]}
            >
              <IconTile name="book-open-variant" {...HUES.teal} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={[s.nextTitle, { color: t.text, flex: 0 }]} numberOfLines={2}>
                  {g.title}
                </Text>
                <Text style={{ color: t.text, fontSize: 15 }}>Full guide</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={t.text} />
            </Pressable>
          ))}
        </Card>
      )}

      {/* Thousands more guides like this come with the bigger packs. Hidden once you have Large. */}
      <UpgradeNudge where="guides" />

      <SourcesCard id={h.id} />

      <Text
        style={{
          color: t.muted,
          fontSize: 15,
          lineHeight: 21,
          textAlign: 'center',
        }}
      >
        {h.group === 'rebuild'
          ? 'General information, not expert training. Start small, and practice before you depend on it.'
          : 'Steps for when you’re on your own. If phones work or help is nearby, get help first. General information, not medical advice.'}
      </Text>
    </>
  );

  const titleBar = !inPage && (
    <Stack.Screen options={{ header: () => <TitleBar title={h.title} /> }} />
  );

  // Open like a book: the picture steps on the left page, the rest beside them on the right.
  if (book)
    return (
      <>
        {titleBar}
        <Book
          style={{ backgroundColor: t.bg }}
          left={
            <BookPage ref={scroller} safe={false} pad={18} top={4} contentContainerStyle={s.page}>
              {top}
              {show
                ? show.map((step, i) => (
                    <ShowStepView
                      key={i}
                      id={id}
                      step={step}
                      n={i}
                      links={links(stepWords(step))}
                    />
                  ))
                : full}
            </BookPage>
          }
          right={
            <BookPage ref={aside} safe={false} pad={18} top={4} contentContainerStyle={s.page}>
              {show && !covered && <SectionTitle>Every step in full</SectionTitle>}
              {show && !covered && full}
              {show && !covered && links(...h.steps)}
              {DONT}
              <SectionTitle>{rebuild ? 'After that' : 'What to do after'}</SectionTitle>
              {afterwards}
            </BookPage>
          }
        />
      </>
    );

  return (
    <>
      {titleBar}
      {inPage && heading}
      {urgent && <StayAwake />}
      <Walk
        id={h.id}
        scroller={scroller}
        top={top}
        parts={[
          ...(show
            ? show.map((step, i) => (
                <ShowStepView key={i} id={id} step={step} n={i} links={links(stepWords(step))} />
              ))
            : []),
          <View key="full" style={{ gap: 12 }}>
            {/* With no pictures to walk through, the written steps are the guide. */}
            {show && !covered && <SectionTitle>Every step in full</SectionTitle>}
            {!covered && full}
            {!covered && links(...h.steps)}
            {DONT}
          </View>,
          <View key="after" style={{ gap: 12 }}>
            <SectionTitle>{rebuild ? 'After that' : 'What to do after'}</SectionTitle>
            {afterwards}
          </View>,
        ]}
        steps={show?.length ?? 0}
        detail={covered ? 'What not to do' : 'More detail'}
      />
    </>
  );
}

function StayAwake() {
  useKeepAwake();
  return null;
}

function SectionTitle({ children }: { children: string }) {
  const t = useTheme();
  return (
    <Text accessibilityRole="header" style={[s.sectionTitle, { color: t.text }]}>
      {children}
    </Text>
  );
}

/** A step that says "Open the X card" gets the card itself to tap, right under it. */
function CardLinks({ text, self, free }: { text: string; self: string; free: boolean }) {
  const t = useTheme();
  const cards = cardsNamed(text).filter((c) => c.id !== self && !(free && cardLocked(c.id)));
  return cards.map((c) => (
    <Pressable
      key={c.id}
      onPress={() => router.push(`/help/${c.id}`)}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.cardLink,
        { backgroundColor: t.soft },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800', lineHeight: 22, flex: 1 }}>
        {c.title}
      </Text>
      <Ionicons name="chevron-forward" size={20} color={t.accent} />
    </Pressable>
  ));
}

/** One picture step: a big picture, a few big words, and its timer or beat. */
function ShowStepView(props: {
  id: string;
  step: ShowStep;
  n: number;
  /** The cards this step tells them to open. */
  links: React.ReactNode;
}) {
  const { id, step, n } = props;
  const t = useTheme();
  return (
    <View style={{ gap: 12 }}>
      <Picture source={step.pics[step.pics.length - 1]} />
      <View
        style={{ flexDirection: 'row', gap: 12 }}
        accessible
        accessibilityLabel={`Step ${n + 1}. ${stepWords(step)}`}
      >
        <Text style={[s.stepNum, { color: t.accent }]}>{n + 1}</Text>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[s.stepSay, { color: t.text }]}>{step.say}</Text>
          {step.more ? <Text style={[s.stepMore, { color: t.text }]}>{step.more}</Text> : null}
        </View>
      </View>
      {props.links}
      {step.beat ? (
        <Beat perMinute={step.beat} count={step.count ?? 30} />
      ) : step.minutes ? (
        <StepTimer id={id} minutes={step.minutes} />
      ) : null}
    </View>
  );
}

/** Taps out the speed to push at, and counts along, so no one has to guess it. */
function Beat({ perMinute, count }: { perMinute: number; count: number }) {
  const t = useTheme();
  const [n, setN] = useState(0);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => {
      setN((k) => (k % count) + 1);
      if (Platform.OS !== 'web')
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    }, 60000 / perMinute);
    return () => clearInterval(timer);
  }, [on, perMinute, count]);
  return (
    <Pressable
      onPress={() => {
        setN(0);
        setOn((v) => !v);
      }}
      accessibilityRole="button"
      style={[s.beat, { backgroundColor: on ? t.accent : t.soft }]}
    >
      {on ? (
        <Text style={[s.beatNum, { color: t.accentText }]}>{n || 1}</Text>
      ) : (
        <AppIcon name="heart-pulse" size={30} color={t.accent} />
      )}
      <Text
        style={{
          color: on ? t.accentText : t.text,
          fontSize: 18,
          fontWeight: '800',
          lineHeight: 23,
          flex: 1,
        }}
      >
        {on ? 'Push on every count. Tap to stop.' : 'Feel the beat to push to'}
      </Text>
    </Pressable>
  );
}

/**
 * The guide as one long page you can scroll, or walk through a step at a time with the big
 * buttons at the bottom. The bar on top shows how far along you are; tap it to jump.
 */
function Walk(props: {
  id: string;
  scroller: React.RefObject<React.ComponentRef<typeof ScrollView> | null>;
  top: React.ReactNode;
  parts: React.ReactElement[];
  /** How many of the parts are picture steps. The bar on top is only for those. */
  steps: number;
  /** What the button on the last step says: what comes right after the steps. */
  detail: string;
}) {
  const t = useTheme();
  const { bottom } = useSafeAreaInsets();
  const { id, scroller, parts, steps } = props;
  const [at, setAt] = useState(0);
  const now = useRef(0);
  const tops = useRef<number[]>([]);
  const ends = useRef<number[]>([]);
  const page = useRef(0);
  const y = useRef(0);
  /** Until when the page is moving by itself, so scrolling past steps doesn't count them. */
  const moving = useRef(0);
  const [resume, setResume] = useState(() => {
    const left = leftOff();
    return left?.id === id && left.step < steps ? left.step : 0;
  });

  const mark = (i: number) => {
    now.current = i;
    setAt(i);
  };
  const jump = (i: number) => {
    if (i > 0) setResume(0);
    moving.current = Date.now() + 700;
    mark(i);
    scroller.current?.scrollTo({ y: i === 0 ? 0 : (tops.current[i] ?? 0) - 10, animated: true });
  };
  /** The next step, but never past words that are still below the buttons (big text, small phone). */
  const next = () => {
    const end = (ends.current[at] ?? 0) - page.current;
    if (at < steps && end > y.current + 12) {
      const start = (tops.current[at] ?? 0) - 10;
      moving.current = Date.now() + 700;
      const to =
        start > y.current + 12 ? start : Math.min(end + 12, y.current + page.current * 0.8);
      scroller.current?.scrollTo({ y: to, animated: true });
    } else jump(at + 1);
  };
  useEffect(() => () => noteStep(id, now.current, steps), [id, steps]);

  const last = at === parts.length - 1;
  return (
    <View style={{ flex: 1 }}>
      {steps > 0 && (
        <View style={s.segs}>
          {parts.slice(0, steps).map((_, i) => (
            <Pressable
              key={i}
              onPress={() => jump(i)}
              hitSlop={{ top: 10, bottom: 10 }}
              accessibilityRole="button"
              accessibilityLabel={`Step ${i + 1} of ${steps}`}
              style={{ flex: 1, paddingVertical: 6 }}
            >
              <View style={[s.seg, { backgroundColor: i <= at ? t.accent : t.border }]} />
            </Pressable>
          ))}
        </View>
      )}
      <ScrollView
        bounces={false}
        ref={scroller}
        style={{ flex: 1 }}
        contentContainerStyle={s.walk}
        onLayout={(e) => (page.current = e.nativeEvent.layout.height)}
        scrollEventThrottle={64}
        onScroll={(e) => {
          const { contentOffset, contentSize } = e.nativeEvent;
          y.current = contentOffset.y;
          if (Date.now() < moving.current) return;
          const line = contentOffset.y + page.current * 0.4;
          const end = contentOffset.y + page.current >= contentSize.height - 4;
          let i = 0;
          while (i < parts.length - 1 && (tops.current[i + 1] ?? Infinity) <= line) i++;
          if (end) i = parts.length - 1;
          if (i !== now.current) mark(i);
        }}
      >
        {props.top}
        {resume > 0 && (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Text style={{ color: t.text, fontSize: 18, fontWeight: '700', flex: 1 }}>
              You stopped at step {resume + 1}
            </Text>
            <Button
              label="Go there"
              onPress={() => jump(resume)}
              style={{ paddingVertical: 11, paddingHorizontal: 18 }}
            />
          </Card>
        )}
        {parts.map((part, i) => (
          <View
            key={i}
            onLayout={({ nativeEvent: { layout } }) => {
              tops.current[i] = layout.y;
              ends.current[i] = layout.y + layout.height;
            }}
            style={{ marginTop: i > 0 ? 18 : 4 }}
          >
            {part}
          </View>
        ))}
      </ScrollView>
      {steps > 0 && (
        <View style={[s.foot, { paddingBottom: Math.max(bottom, 14) }]}>
          <Button
            label="Back"
            kind="secondary"
            onPress={() => (at === 0 ? router.back() : jump(at - 1))}
            style={{ flex: 1, paddingHorizontal: 8 }}
          />
          <Button
            label={
              last
                ? 'Done'
                : at < steps - 1
                  ? 'Next step'
                  : at === steps - 1
                    ? props.detail
                    : 'What’s next'
            }
            onPress={() => (last ? router.back() : next())}
            style={{ flex: 1.7, paddingHorizontal: 8 }}
          />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  inPageHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 8,
  },
  inPageClose: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  page: { gap: 14 },
  wrap: { paddingHorizontal: 18, paddingTop: 4, gap: 12, paddingBottom: 40 },
  walk: { paddingHorizontal: 18, paddingTop: 6, gap: 12, paddingBottom: 28 },
  segs: { flexDirection: 'row', gap: 5, paddingHorizontal: 18, paddingBottom: 2 },
  seg: { height: 7, borderRadius: 4 },
  foot: { flexDirection: 'row', gap: 10, paddingHorizontal: 18, paddingTop: 10 },
  hands: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 68,
    paddingVertical: 9,
    paddingLeft: 18,
    paddingRight: 14,
    borderRadius: 34,
    borderWidth: 2,
  },
  sourceLine: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 2 },
  title: { fontSize: 26, fontWeight: '800', lineHeight: 31, flex: 1 },
  when: { fontSize: 17, lineHeight: 24 },
  cardTitle: { fontSize: 20, fontWeight: '800', lineHeight: 26 },
  sectionTitle: { fontSize: 26, fontWeight: '800', lineHeight: 32 },
  stepNum: { fontSize: 32, fontWeight: '800', lineHeight: 36, minWidth: 24 },
  stepSay: { fontSize: 24, fontWeight: '700', lineHeight: 31, paddingTop: 2 },
  stepMore: { fontSize: 19, lineHeight: 27 },
  beat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 64,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
  },
  beatNum: { fontSize: 30, fontWeight: '800', lineHeight: 36, minWidth: 40 },
  diagram: {
    marginTop: 10,
    width: '100%',
    aspectRatio: 720 / 520,
    borderRadius: 16,
    overflow: 'hidden',
  },
  label: { fontSize: 18, fontWeight: '800', lineHeight: 24 },
  cardLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginVertical: 4,
    borderRadius: 14,
  },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  nextTitle: { flex: 1, fontSize: 17, fontWeight: '700', lineHeight: 22 },
});
