import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  guidePicture,
  Heading,
  PhotoRow,
  Picture,
  Row as ListRow,
  Rows,
} from '../../components/blocks';
import { SourcesCard } from '../../components/SourcesCard';
import { Card, IconName, IconTile, Steps, Text, TitleBar } from '../../components/ui';
import type { Art } from '../../lib/art';
import { HAZARD_ART } from '../../lib/art';
import { lineFor } from '../../lib/card-lines';
import { findChecklist } from '../../lib/checklists';
import { DIAGRAMS } from '../../lib/diagrams';
import { HAZARDS } from '../../lib/hazards';
import { findQuickHelp } from '../../lib/quick-help';
import { findSituation, Link } from '../../lib/situations';
import { HUES, useTheme } from '../../lib/theme';
import { Spread } from '../../components/Book';

type Row = { key: string; title: string; sub?: string; href: string } & (
  | { picture?: number }
  | { art: Art }
);

function rowFor(link: Link): Row | null {
  if (link.kind === 'help') {
    const h = findQuickHelp(link.id);
    return h
      ? {
          key: `help-${h.id}`,
          picture: guidePicture(h.id),
          title: h.title,
          sub: lineFor(h.id),
          href: `/help/${h.id}`,
        }
      : null;
  }
  if (link.kind === 'hazard') {
    const h = HAZARDS.find((x) => x.id === link.id);
    return h
      ? {
          key: `hazard-${h.id}`,
          art: HAZARD_ART[h.id],
          title: h.title,
          sub: 'Before, during and after',
          href: `/hazard/${h.id}`,
        }
      : null;
  }
  const c = findChecklist(link.id);
  return c
    ? {
        key: `list-${c.id}`,
        picture: guidePicture('camp-pack'),
        title: `Checklist for ${c.title}`,
        sub: 'What to have at home',
        href: `/checklist/${c.id}`,
      }
    : null;
}

// The same red as the emergency buttons, light and dark, so it always means the same thing.
const RED = '#C22A20';

// The three questions for "Someone's hurt". Each "worst" answer jumps straight to its card.
// The picture shows what the question is about.
const QUESTIONS = [
  {
    ask: 'Are they breathing?',
    hint: 'If they can talk, they’re breathing.',
    picture: guidePicture('cpr', 1),
    bad: 'No, or I can’t tell',
    good: 'Yes',
    go: '/help/cpr',
    goLabel: 'Start CPR',
  },
  {
    ask: 'Are they bleeding a lot?',
    hint: '',
    picture: guidePicture('bleeding', 0),
    bad: 'Yes',
    good: 'No',
    go: '/help/bleeding',
    goLabel: 'Stop the bleeding',
  },
  {
    ask: 'Are they awake?',
    hint: '',
    picture: guidePicture('cpr', 0),
    bad: 'No',
    good: 'Yes',
    go: '',
    goLabel: 'Roll them on their side',
  },
];

// "Won't wake up" on Emergency: they aren't awake, so breathing is the only thing left to ask.
const WAKE = [
  {
    ...QUESTIONS[0],
    ask: 'Are they breathing normally?',
    hint: 'Watch their chest for up to 10 seconds. Gasping now and then doesn’t count.',
  },
];

// One situation ("Power's out", "Someone's hurt"): what to do first, then the cards to open.
export default function SituationScreen() {
  const t = useTheme();
  const { id, only } = useLocalSearchParams<{ id: string; only?: string }>();
  const wake = only === 'wake';
  const questions = wake ? WAKE : QUESTIONS;
  const sit = findSituation(id);
  // Which question we're on. 3 = all answered fine; 'side' = breathing but not awake.
  const [at, setAt] = useState<number | 'side'>(0);
  if (!sit) return null;

  const rows = sit.links.map(rowFor).filter((r): r is Row => !!r);
  const asking = sit.triage && typeof at === 'number' && at < questions.length;
  const q = asking ? questions[at as number] : null;

  const answer = (bad: boolean) => {
    if (!q) return;
    if (bad && q.go) router.push(q.go as never);
    else if (bad || wake) setAt('side');
    else setAt((at as number) + 1);
  };

  return (
    <>
      <Stack.Screen
        options={{
          header: () => (
            <TitleBar
              title={
                wake
                  ? 'Won’t wake up'
                  : q
                    ? `Question ${(at as number) + 1} of ${QUESTIONS.length}`
                    : sit.title
              }
              icon={<IconTile name={sit.icon as IconName} {...HUES[sit.hue]} size={44} />}
            />
          ),
        }}
      />
      <Spread
        // Open like a book: the question (or the first thing to do) has the left page to itself.
        split={sit.triage ? 1 : 2}
        style={{ backgroundColor: t.bg }}
        contentContainerStyle={s.wrap}
      >
        {!sit.triage && <Text style={[s.blurb, { color: t.text }]}>{sit.blurb}</Text>}

        {q && (
          <View style={{ gap: 12 }}>
            <Picture source={q.picture} style={{ borderRadius: 24 }} />
            <Text accessibilityRole="header" style={[s.ask, { color: t.text }]}>
              {q.ask}
            </Text>
            {!!q.hint && (
              <Text style={{ color: t.text, fontSize: 18, lineHeight: 24, textAlign: 'center' }}>
                {q.hint}
              </Text>
            )}
            <Pressable
              onPress={() => answer(true)}
              accessibilityRole="button"
              style={({ pressed }) => [
                s.answer,
                { backgroundColor: RED, borderColor: RED },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text style={[s.answerWord, { color: '#FFFFFF' }]}>{q.bad}</Text>
              <Text style={{ color: '#FFFFFF', fontSize: 17, textAlign: 'center' }}>
                {q.goLabel}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => answer(false)}
              accessibilityRole="button"
              style={({ pressed }) => [
                s.answer,
                { backgroundColor: t.card, borderColor: t.accent },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text style={[s.answerWord, { color: t.text }]}>{q.good}</Text>
            </Pressable>
            {at === 0 && !wake && (
              <Pressable
                onPress={() => router.push('/help/choking')}
                accessibilityRole="button"
                style={s.link}
              >
                <Text
                  style={{
                    color: t.accent,
                    fontSize: 17,
                    fontWeight: '700',
                    textAlign: 'center',
                  }}
                >
                  Choking on something? Open Choking
                </Text>
              </Pressable>
            )}
          </View>
        )}

        {at === 'side' && (
          <Card style={{ gap: 12 }}>
            <Text style={{ color: t.text, fontSize: 22, fontWeight: '800' }}>
              Breathing, but not awake
            </Text>
            <Steps
              bare
              steps={[
                'Roll them onto their side. Bend the top knee forward so they can’t roll back.',
                'Tilt the head back a little so the airway stays open.',
                'Keep them warm and stay with them. Check their breathing every minute.',
                'If the breathing stops, roll them onto their back and start CPR.',
              ]}
            />
            <Picture source={DIAGRAMS.recovery.image} label={DIAGRAMS.recovery.alt} />
          </Card>
        )}

        {sit.first && (
          <>
            <Heading>Do these first</Heading>
            <Steps steps={sit.first} />
          </>
        )}

        {(!sit.triage || !asking) && (
          <>
            <Heading>
              {sit.triage
                ? at === 'side'
                  ? 'Then check for'
                  : 'What’s wrong?'
                : sit.first
                  ? 'Then open'
                  : 'Open what you need'}
            </Heading>
            {(at === 'side' ? [rowFor({ kind: 'help', id: 'cpr' })!, ...rows] : rows).map((r) =>
              'art' in r ? (
                <Rows key={r.key}>
                  <ListRow
                    art={r.art}
                    title={r.title}
                    sub={r.sub}
                    onPress={() => router.push(r.href as never)}
                  />
                </Rows>
              ) : (
                <PhotoRow
                  key={r.key}
                  picture={r.picture}
                  title={r.title}
                  sub={r.sub}
                  onPress={() => router.push(r.href as never)}
                />
              ),
            )}
          </>
        )}

        {sit.triage && at !== 0 && (
          <Pressable
            onPress={() => setAt(q ? (at as number) - 1 : 0)}
            accessibilityRole="button"
            style={s.link}
          >
            <Text style={{ color: t.accent, fontSize: 17, fontWeight: '700' }}>
              {q
                ? 'Back to the last question'
                : wake
                  ? 'Ask about breathing again'
                  : 'Start the questions again'}
            </Text>
          </Pressable>
        )}

        <SourcesCard id={`situation:${sit.id}`} />
      </Spread>
    </>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 18, paddingTop: 4, gap: 10, paddingBottom: 40 },
  blurb: { fontSize: 17, lineHeight: 24 },
  ask: {
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 35,
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  answerWord: { fontSize: 26, fontWeight: '800', lineHeight: 32, textAlign: 'center' },
  link: { alignSelf: 'center', minHeight: 44, justifyContent: 'center' },
  answer: {
    minHeight: 88,
    borderRadius: 20,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    gap: 2,
  },
});
