// The places you saved yourself, each one tap from an arrow that takes you back.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { artOf, useMyPlaces } from '../lib/my-places';
import { directionTo, formatMiles, milesBetween } from '../lib/places-db';
import { useTheme } from '../lib/theme';
import { Heading, Row, Rows } from './blocks';
import { Arrow, bearingTo } from './HelpArrow';

type LonLat = [number, number];

/** Closer than this (60 feet, in miles), you're there: a phone can't place you any better. */
export const THERE = 60 / 5280;

export function MyPlaces(props: {
  me: LonLat | null;
  /** Leave this one out: the page is already about it. */
  not?: string;
  /** Where the arrow for a bearing points on screen. Without it the rows have no arrow. */
  turn?: (bearing: number) => number;
}) {
  const t = useTheme();
  const { me, turn } = props;
  const all = useMyPlaces();
  const list = all.filter((p) => p.id !== props.not);
  return (
    <>
      <Heading>{props.not ? 'Your other places' : 'Your places'}</Heading>
      <Rows>
        {list.map((p) => {
          const at: LonLat = [p.lon, p.lat];
          const miles = me ? milesBetween(me, at) : 0;
          const here = !!me && miles < THERE;
          const far = me && (here ? 'You’re here' : `${formatMiles(miles)} ${directionTo(me, at)}`);
          return (
            <Row
              key={p.id}
              art={artOf(p)}
              title={p.name}
              sub={far ?? 'Follow the arrow back'}
              label={`${p.name}${far ? `, ${far}` : ''}. Follow the arrow there`}
              end={
                me && turn && !here ? (
                  <Arrow turn={turn(bearingTo(me, at))} size={36} color={t.accent} />
                ) : undefined
              }
              onPress={() => router.push({ pathname: '/closest', params: { my: p.id } })}
            />
          );
        })}
        <Row
          title="Save a place"
          sub={
            all.length ? 'Add one, or move one' : 'Home, your car or camp. An arrow takes you back'
          }
          lead={
            <View style={[s.plus, { backgroundColor: t.soft }]}>
              <Ionicons name="add" size={30} color={t.accent} />
            </View>
          }
          onPress={() => router.push('/save-place')}
        />
      </Rows>
    </>
  );
}

const s = StyleSheet.create({
  plus: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
