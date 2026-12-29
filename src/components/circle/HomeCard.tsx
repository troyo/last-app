// The trusted circle on Home. Before setup it says what it's for; after, who is in it. It turns
// green when someone needs an answer.
import { router } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';
import { byDistance, colorOf, firstName, meetingSpot, namesOf, useCircle } from '../../lib/circle';
import { PhotoRow } from '../blocks';
import { Face, YOU } from './parts';

/** Nobody in it yet, so Prep still has something to suggest. */
export const useCircleEmpty = () => !useCircle().people.length;

export function CircleCard(props: { title?: string; sub?: string }) {
  const c = useCircle();
  const { people } = c;
  const here = byDistance(
    people.filter((p) => p.state === 'in'),
    c.home,
  );
  const meet = meetingSpot(c);
  const asked = meet && !meet.mine ? meet.from : undefined;
  const sub = asked
    ? `${firstName(asked.name)} picked a place to meet`
    : people.length
      ? namesOf(here.length ? here : people)
      : 'Find your people, even with no signal';
  const faces = (here.length ? here : people).slice(0, 2);
  return (
    <PhotoRow
      title={props.title ?? 'Your trusted circle'}
      sub={props.sub ?? sub}
      strong={!!asked}
      onPress={() => router.push(c.seen && c.name ? '/circle' : '/circle/start')}
      art={(style) => (
        <View style={[style, s.picture]}>
          <Image source={require('../../../assets/circle/map.jpg')} style={s.map} />
          <View style={s.pins}>
            {[0, 1].map((i) =>
              faces[i] ? (
                <Face
                  key={i}
                  // Too small here for the dashed outline of someone who hasn't joined.
                  letters={firstName(faces[i].name).charAt(0).toUpperCase()}
                  color={colorOf(faces[i])}
                  size={26}
                  style={[
                    s.pin,
                    i ? { right: '14%', bottom: '14%' } : { right: '18%', top: '12%' },
                  ]}
                />
              ) : (
                !people.length && (
                  <Face
                    key={i}
                    letters={i ? 'S' : 'M'}
                    color={i ? '#2F62C8' : '#C94F12'}
                    size={26}
                    style={[
                      s.pin,
                      i ? { right: '14%', bottom: '14%' } : { right: '18%', top: '12%' },
                    ]}
                  />
                )
              ),
            )}
            <Face letters=" " color={YOU} size={26} style={[s.pin, { left: '12%', top: '36%' }]} />
          </View>
        </View>
      )}
    />
  );
}

const s = StyleSheet.create({
  picture: { overflow: 'hidden', aspectRatio: 720 / 520 },
  map: { position: 'absolute', width: 272, height: 240, left: -60, top: -70 },
  pins: { ...(StyleSheet.absoluteFill as object) },
  pin: { position: 'absolute', borderWidth: 2, borderColor: '#FFFFFF' },
});
