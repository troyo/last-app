// A place to meet if phones go down. Only for people close enough to walk there. One person
// picks it, and it counts for everyone who says yes.
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleMap } from '../../components/circle/CircleMap';
import { MapPage, Quiet, Says, Title } from '../../components/circle/parts';
import { PlacePicker } from '../../components/circle/PlacePicker';
import { showWay } from '../../components/circle/way';
import { goBack } from '../../components/ScenePage';
import { Button } from '../../components/ui';
import {
  answerMeet,
  farWords,
  firstName,
  meetingSpot,
  milesTo,
  namesOf,
  offerMeet,
  Person,
  saveCircle,
  Spot,
  spotIdeas,
  useCircle,
  walkable,
  walkMinutes,
} from '../../lib/circle';
import { syncCircle } from '../../lib/circle-share';

export default function MeetPage() {
  const c = useCircle();
  const insets = useSafeAreaInsets();
  const { pick } = useLocalSearchParams<{ pick?: string }>();
  const now = meetingSpot(c);
  const near = walkable(c);
  const ideas = useMemo(
    () => (c.home ? spotIdeas([c.home, ...near.map((p) => p.card!.home!)]) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [c],
  );
  const [picking, setPicking] = useState(!!pick);
  const [chosen, setChosen] = useState<Spot | null>(null);

  const map = (spot: Spot) => (width: number, height: number) => (
    <CircleMap
      circle={c}
      only={near}
      lines
      meet={spot}
      width={width}
      height={height}
      top={insets.top}
    />
  );
  // The longest walk anyone would have.
  const longest = (spot: Spot, people: Person[]) =>
    Math.max(
      ...[c.home, ...people.map((p) => p.card?.home ?? null)].map((h) =>
        walkMinutes(milesTo(h, spot) ?? 0),
      ),
    );

  if (picking || (!now && !chosen && !ideas.length))
    return (
      <PlacePicker
        title={'Where should\nyou meet?'}
        lead="Pick a place everyone can find."
        ideas={ideas.map((spot) => ({ spot, title: spot.label }))}
        onPick={(spot) => {
          setChosen(spot);
          setPicking(false);
        }}
      />
    );

  // Someone else picked one.
  if (now && !chosen && now.from) {
    const { from, meet, mine } = now;
    const name = firstName(from.name);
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
                {near.length > 0 && (
                  <Quiet label="Pick another place" onPress={() => setPicking(true)} />
                )}
                <Quiet label="No, not for me" onPress={() => say(false)} />
              </View>
            </>
          )
        }
      >
        <Title>{mine ? 'Our meeting spot' : `Meet ${name} here\nif phones go down?`}</Title>
        {!!meet.spot.label && <Says strong>{meet.spot.label}</Says>}
        <Says>
          {c.home ? `${farWords(c.home, meet.spot)} from your home` : (meet.spot.town ?? '')}
        </Says>
      </MapPage>
    );
  }

  // Yours, already sent.
  if (now && !chosen) {
    const { meet, yes, waiting } = now;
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
        <Says>
          {[
            yes.length > 0 && `${namesOf(yes)} said yes.`,
            waiting.length > 0 && `Waiting for ${namesOf(waiting)} to say yes.`,
          ]
            .filter(Boolean)
            .join('\n')}
        </Says>
      </MapPage>
    );
  }

  // Offering one.
  const spot = chosen ?? ideas[0];
  return (
    <MapPage
      fill
      map={map(spot)}
      footer={
        <>
          <Button
            label={near.length > 2 ? 'Ask everyone nearby' : `Ask ${namesOf(near)}`}
            disabled={!near.length}
            onPress={() => {
              offerMeet(
                spot,
                near.map((p) => p.id),
              );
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
      <Says>{`No one walks more than ${longest(spot, near)}\u00a0minutes.`}</Says>
    </MapPage>
  );
}
