// The arrow to someone's home, or to the meeting spot. It needs only two points on the globe, so
// it works at any distance with no map and no signal. Until the phone knows where you are, it
// points from your own home and says so.
import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Face, NightPage } from '../../components/circle/parts';
import { mapWithBoth, openStreets } from '../../components/circle/way';
import { ahead, BOX, bearingTo, turnWords, WayArrow } from '../../components/HelpArrow';
import { THERE } from '../../components/MyPlaces';
import { ON, SceneButton } from '../../components/Scene';
import { goBack } from '../../components/ScenePage';
import { AppIcon, Text } from '../../components/ui';
import { firstName, lonLat, meetingSpot, useCircle, WALK_MILES, walkWords } from '../../lib/circle';
import { useHeading } from '../../lib/compass';
import { locationRefused } from '../../lib/locate';
import { directionTo, formatMiles, milesBetween } from '../../lib/places-db';
import { CircleLook } from '../../lib/theme';
import { useMe } from '../../lib/use-me';

/** Past this, a saved map can't hold the whole walk. */
const MAP_MILES = 15;

export default function CircleWay() {
  const { to } = useLocalSearchParams<{ to: string }>();
  const c = useCircle();
  const { heading, missing } = useHeading();
  // A short phone gets a smaller arrow, so the words under it aren't behind the button.
  const small = useWindowDimensions().height < 720 ? 0.72 : 1;
  const { me, state, find } = useMe();
  const person = c.people.find((p) => `circle-${p.id}` === to);
  const at = to === 'circle-meet' ? meetingSpot(c)?.meet.spot : person?.card?.home;
  useEffect(() => {
    if (!at) goBack(); // removed, here or by them
  }, [at]);
  if (!at) return null;

  const name = person ? `${firstName(person.name)}’s home` : 'Our meeting spot';
  const start = me ?? (c.home ? lonLat(c.home) : null);
  const refused = state === 'failed' && locationRefused();
  const findButton = (
    <SceneButton
      label={
        state === 'looking' ? 'Finding you…' : state === 'failed' ? 'Try again' : 'Use where I am'
      }
      disabled={state === 'looking'}
      onPress={find}
    />
  );
  const lost = refused
    ? 'Location is off for this app.\nTurn it on in your phone’s Settings.'
    : state === 'failed'
      ? 'Your phone can’t find you yet.\nTry outside, under open sky.'
      : state === 'looking'
        ? 'Finding where you are.\nWith no signal it can take a minute.'
        : '';
  if (!start)
    return (
      <NightPage
        title={`Point me to\n${name}`}
        lead={lost || 'Your phone finds you by satellite,\nso this works with no signal.'}
        onBack={goBack}
        footer={findButton}
      />
    );

  const end = lonLat(at);
  const miles = milesBetween(start, end);
  const side = directionTo(start, end);
  const there = !!me && miles < THERE;
  const live = heading !== null && !missing;
  // With no compass the arrow still helps: up is north.
  const turn = (bearingTo(start, end) - (live ? heading : 0) + 360) % 360;
  const area = me ? mapWithBoth(me, end) : undefined;
  const same = !me && miles < 0.03;

  const title = there
    ? 'You’re here'
    : same
      ? 'Same place as\nyour home'
      : !me
        ? `From your home,\ngo ${side}`
        : live
          ? turnWords(turn)
          : `Go ${side}`;
  const far = there
    ? 'It should be within sight.'
    : same
      ? ''
      : [
          // The words over it say which side already, when they can't say which way to turn.
          me && live ? `${formatMiles(miles)} ${side}` : formatMiles(miles),
          me && miles <= WALK_MILES && walkWords(miles),
        ]
          .filter(Boolean)
          .join(', ');
  const hold = live
    ? 'Hold your phone flat.\nThe arrow turns with you.'
    : 'This phone has no compass.\nPoint the top of it north.';
  const line = area
    ? ''
    : miles > MAP_MILES
      ? 'It’s too far for walking directions,\nso this is a straight line.'
      : 'This is a straight line. For walking\ndirections, save a map of the area.';

  return (
    <CircleLook.Provider value={true}>
      <NightPage
        title={title}
        onBack={goBack}
        art={
          <View style={{ alignItems: 'center', gap: small < 1 ? 4 : 10 }}>
            <Text style={s.name}>{name}</Text>
            {!same && (
              <View
                style={{
                  height: BOX * small,
                  justifyContent: 'center',
                  transform: [{ scale: small }],
                }}
              >
                <WayArrow
                  turn={turn}
                  heading={live ? heading : 0}
                  facing={there || (!!me && live && ahead(turn))}
                  face={
                    person ? (
                      <Face person={person} size={54} style={s.ring} />
                    ) : (
                      <View style={[s.flag, s.ring]}>
                        <AppIcon name="flag" size={24} color="#FFFFFF" />
                      </View>
                    )
                  }
                />
              </View>
            )}
          </View>
        }
        footer={
          !me ? (
            findButton
          ) : area && !there ? (
            <SceneButton
              label="Get walking directions"
              onPress={() => openStreets(area.id, to, at)}
            />
          ) : null
        }
      >
        {!!far && <Text style={s.far}>{far}</Text>}
        {!there && !same && (
          <Text style={s.say}>{me ? [hold, line].filter(Boolean).join('\n\n') : lost || hold}</Text>
        )}
      </NightPage>
    </CircleLook.Provider>
  );
}

const s = StyleSheet.create({
  name: { color: ON.text, fontSize: 20, fontWeight: '800', lineHeight: 26, textAlign: 'center' },
  far: { color: ON.text, fontSize: 20, fontWeight: '800', lineHeight: 26, textAlign: 'center' },
  say: { color: ON.text, fontSize: 17, lineHeight: 24, textAlign: 'center' },
  ring: { borderWidth: 3, borderColor: '#FFFFFF' },
  flag: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0B6B4F',
  },
});
