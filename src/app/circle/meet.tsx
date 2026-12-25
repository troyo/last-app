// A place for the whole circle to meet if phones go down. One person picks it, and everyone who
// has joined is asked, now or when they join. The place suggested is the fairest one on foot, over
// real streets and bridges (circle-middle.ts).
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBook } from '../../components/Book';
import { CircleMap } from '../../components/circle/CircleMap';
import { Faces } from '../../components/circle/Faces';
import { MapPage, Quiet, Says, Title } from '../../components/circle/parts';
import { PlacePicker } from '../../components/circle/PlacePicker';
import { showWay } from '../../components/circle/way';
import { goBack } from '../../components/ScenePage';
import { Button } from '../../components/ui';
import {
  answerMeet,
  byDistance,
  firstName,
  meetingSpot,
  milesTo,
  minuteWords,
  namesOf,
  offerMeet,
  saveCircle,
  Spot,
  useCircle,
} from '../../lib/circle';
import { useMiddle, withHomes, YOU_ID } from '../../lib/circle-middle';
import { syncCircle } from '../../lib/circle-share';
import { formatMiles } from '../../lib/places-db';
import { useCircleTheme } from '../../lib/theme';

/** Longer than this isn't a walk to plan on, so the miles say more than the hours. */
const LONGEST_WALK = 10 * 60;

export default function MeetPage() {
  const c = useCircle();
  const t = useCircleTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const book = useBook();
  const { pick } = useLocalSearchParams<{ pick?: string }>();
  const now = meetingSpot(c);
  const middle = useMiddle(c);
  const people = byDistance(withHomes(c), c.home);
  const joined = c.people.filter((p) => p.state === 'in');
  const later = c.people.filter((p) => p.state === 'sent');
  const [picking, setPicking] = useState(!!pick);
  const [chosen, setChosen] = useState<Spot | null>(null);

  const everyone = [
    ...(c.home ? [{ id: YOU_ID, home: c.home }] : []),
    ...people.map((p) => ({ id: p.id, home: p.card!.home! })),
  ];
  const map = (spot?: Spot) => {
    const ways = new Map(
      everyone.flatMap(({ id }) => {
        const way = spot && middle?.line(id, spot);
        return way ? [[id, way] as const] : [];
      }),
    );
    return (w: number, h: number) => (
      <CircleMap
        circle={c}
        lines
        ways={ways}
        meet={spot ?? false}
        width={w}
        height={h}
        top={insets.top}
      />
    );
  };
  const walkOf = (id: string, home: Spot, to: Spot) => {
    const min = middle?.walk(id, home, to);
    const miles = milesTo(home, to)!;
    if (min === undefined) return '';
    // Too far to walk, or nobody knows a way there on foot.
    return min === null || min > LONGEST_WALK ? formatMiles(miles) : minuteWords(min);
  };
  /** Everyone's own walk, so it's plain to see that the place is fair. */
  const walks = (spot: Spot) => {
    const room = Math.min(
      book ? width / 2 - insets.right : width - insets.left - insets.right,
      560,
    );
    const sub = new Map(everyone.map((p) => [p.id, walkOf(p.id, p.home, spot)]));
    const cut = people.filter((p) => middle?.walk(p.id, p.card!.home!, spot) === null);
    return (
      <>
        <View style={s.faces}>
          <Faces
            you={sub.get(YOU_ID)}
            people={people}
            tile={Math.floor(Math.min(96, (room - 28) / 4))}
            size={48}
            sub={(p) => sub.get(p.id) ?? ''}
          />
        </View>
        {cut.length > 0 && <Says>{`We found no way to walk there for ${namesOf(cut)}.`}</Says>}
        {!!middle && !middle.real && (
          <Says>We couldn’t get the streets,{'\n'}so these walks are a guess.</Says>
        )}
      </>
    );
  };
  const longest = (spot: Spot) => {
    const all = everyone.map((p) => middle?.walk(p.id, p.home, spot) ?? 0);
    const most = Math.max(0, ...all.filter((m) => m <= LONGEST_WALK));
    return most ? `Longest walk: ${minuteWords(most)}` : undefined;
  };

  // Nothing to show until the streets have been looked at: a place that jumps is worse than a wait.
  if (!middle && (picking || (!now && !chosen)))
    return (
      <MapPage fill map={map()}>
        <Title>{'Finding the middle\nfor everyone'}</Title>
        <Says>Checking streets, paths and bridges.</Says>
        <ActivityIndicator color={t.accent} size="large" style={{ marginVertical: 16 }} />
      </MapPage>
    );

  if (picking || (!now && !chosen && !middle?.ideas.length))
    return (
      <PlacePicker
        title={'Where should\neveryone meet?'}
        lead={'Our pick is first: a fair walk,\nand easy to find.'}
        ideas={(middle?.ideas ?? []).map((spot) => ({
          spot,
          title: spot.label,
          sub: longest(spot),
        }))}
        onPick={(spot) => {
          setChosen(spot);
          setPicking(false);
        }}
      />
    );

  // Someone else picked one.
  if (now && !chosen && now.from) {
    const { from, meet, mine } = now;
    const say = (yes: boolean) => {
      answerMeet(from, meet, yes);
      syncCircle();
      goBack();
    };
    return (
      <MapPage
        fill
        map={map(meet.spot)}
        footer={
          mine ? (
            <>
              <Button label="Show me the way" onPress={() => showWay('circle-meet', meet.spot)} />
              <Quiet label="I can’t meet there anymore" onPress={() => say(false)} />
            </>
          ) : (
            <>
              <Button label="Yes, I’ll meet there" onPress={() => say(true)} />
              <View
                style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-evenly' }}
              >
                {people.length > 0 && (
                  <Quiet label="Pick another place" onPress={() => setPicking(true)} />
                )}
                <Quiet label="No, not for me" onPress={() => say(false)} />
              </View>
            </>
          )
        }
      >
        <Title>
          {mine ? 'Our meeting spot' : `Meet ${firstName(from.name)} here\nif phones go down?`}
        </Title>
        {!!meet.spot.label && <Says strong>{meet.spot.label}</Says>}
        {walks(meet.spot)}
      </MapPage>
    );
  }

  // Yours, already sent.
  if (now && !chosen) {
    const { meet, yes, no, waiting } = now;
    return (
      <MapPage
        fill
        map={map(meet.spot)}
        footer={
          <>
            <Button label="Show me the way" onPress={() => showWay('circle-meet', meet.spot)} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-evenly' }}>
              <Quiet label="Change it" onPress={() => setPicking(true)} />
              <Quiet
                label="Remove it"
                onPress={() => {
                  saveCircle({ meet: null });
                  syncCircle();
                  goBack();
                }}
              />
            </View>
          </>
        }
      >
        <Title>Our meeting spot</Title>
        {!!meet.spot.label && <Says strong>{meet.spot.label}</Says>}
        {walks(meet.spot)}
        <Says>
          {[
            yes.length > 0 &&
              (yes.length === joined.length && yes.length > 1
                ? 'Everyone said yes.'
                : `${namesOf(yes)} said yes.`),
            no.length > 0 && `${namesOf(no)} can’t meet there.`,
            waiting.length > 0 && `Waiting for ${namesOf(waiting)} to say yes.`,
            later.length > 0 &&
              `${later.length > 1 ? `${later.length} more` : namesOf(later)} will see it when they join.`,
          ]
            .filter(Boolean)
            .join('\n')}
        </Says>
      </MapPage>
    );
  }

  // Picking one for everyone.
  const spot = chosen ?? middle!.ideas[0];
  return (
    <MapPage
      fill
      map={map(spot)}
      footer={
        <>
          <Button
            label={joined.length > 1 ? 'Ask everyone' : `Ask ${namesOf(joined)}`}
            disabled={!joined.length}
            onPress={() => {
              offerMeet(spot);
              syncCircle();
              goBack();
            }}
          />
          <Quiet label="Pick another place" onPress={() => setPicking(true)} />
        </>
      }
    >
      <Title>{'Meet here if\nphones go down?'}</Title>
      {!!spot.label && <Says strong>{spot.label}</Says>}
      {walks(spot)}
    </MapPage>
  );
}

const s = StyleSheet.create({ faces: { marginTop: 4, marginHorizontal: -8 } });
