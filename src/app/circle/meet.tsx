// A place to meet if phones go down. Only for people close enough to walk there. One person
// picks it, and it counts for everyone who says yes.
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBook } from '../../components/Book';
import { CircleMap } from '../../components/circle/CircleMap';
import { Faces } from '../../components/circle/Faces';
import { MapPage, Quiet, Says, Title } from '../../components/circle/parts';
import { PlacePicker } from '../../components/circle/PlacePicker';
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
  saveCircle,
  Spot,
  spotIdeas,
  useCircle,
  walkable,
  walkMinutes,
} from '../../lib/circle';
import { syncCircle } from '../../lib/circle-share';
import { useCircleTheme } from '../../lib/theme';

export default function MeetPage() {
  const t = useCircleTheme();
  const c = useCircle();
  const insets = useSafeAreaInsets();
  const { pick } = useLocalSearchParams<{ pick?: string }>();
  const { width } = useWindowDimensions();
  const book = useBook();
  const tile = Math.floor(Math.min(112, ((book ? width / 2 : width) - 28) / 4));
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
    <CircleMap circle={c} only={near} meet={spot} width={width} height={height} top={insets.top} />
  );
  const walk = (from: Spot | null | undefined, spot: Spot) => {
    const miles = milesTo(from ?? null, spot);
    return miles === null ? '' : `${walkMinutes(miles)} min`;
  };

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
        map={map(meet.spot)}
        footer={
          mine ? (
            <Quiet label="I can’t meet there anymore" color={t.bad} onPress={() => say(false)} />
          ) : (
            <>
              <Button label="Yes, I’ll meet there" onPress={() => say(true)} />
              {near.length > 0 && (
                <Quiet label="Pick another place" onPress={() => setPicking(true)} />
              )}
              <Quiet label="No, not for me" onPress={() => say(false)} />
            </>
          )
        }
      >
        <Title>{mine ? 'Our meeting spot' : `Meet ${name} here if phones go down?`}</Title>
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
        map={map(meet.spot)}
        footer={
          <>
            <Button label="Pick another place" kind="secondary" onPress={() => setPicking(true)} />
            <Quiet
              label="Remove this meeting spot"
              color={t.bad}
              onPress={() => {
                saveCircle({ meet: null });
                syncCircle();
                goBack();
              }}
            />
          </>
        }
      >
        <Title>Our meeting spot</Title>
        {!!meet.spot.label && <Says strong>{meet.spot.label}</Says>}
        <View style={{ marginTop: 14, marginHorizontal: -8 }}>
          <Faces
            people={[...yes, ...waiting]}
            tile={tile}
            size={60}
            ok={(p) => yes.includes(p)}
            sub={(p) => (yes.includes(p) ? 'Said yes' : 'No answer')}
          />
        </View>
      </MapPage>
    );
  }

  // Offering one.
  const spot = chosen ?? ideas[0];
  return (
    <MapPage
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
      <Says>Walking time from each home:</Says>
      <View style={{ marginTop: 14, marginHorizontal: -8 }}>
        <Faces
          people={near}
          tile={tile}
          size={60}
          you={walk(c.home, spot)}
          sub={(p) => walk(p.card?.home, spot)}
        />
      </View>
    </MapPage>
  );
}
