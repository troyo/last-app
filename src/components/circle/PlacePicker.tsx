// Picking a place: where you'll be, or where to meet. The closest good answers are ready to tap, so
// it works with no signal. With signal, any address or place can be searched too.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';
import { milesTo, Spot, farWords, useCircle } from '../../lib/circle';
import { JUST_NOW, locate } from '../../lib/locate';
import { addressAt } from '../../lib/place-search';
import { useCircleTheme } from '../../lib/theme';
import { AppIcon } from '../ui';
import { spotFrom, useFound } from './HomeSteps';
import { Face, MapPage, PersonRow, Quiet, Says, Title } from './parts';

export type Idea = { spot: Spot; title: string; lead?: React.ReactNode };

export const PlaceDot = (props: { icon?: 'map-marker' | 'flag' | 'shelter' }) => {
  const t = useCircleTheme();
  return (
    <View style={[s.dot, { backgroundColor: t.soft }]}>
      <AppIcon name={props.icon ?? 'map-marker'} size={24} color={t.accent} />
    </View>
  );
};

export function PlacePicker(props: {
  title: string;
  lead?: string;
  ideas: Idea[];
  /** Offer "Right where I am". */
  here?: boolean;
  onPick: (at: Spot) => void;
  skip?: string;
  onSkip?: () => void;
}) {
  const t = useCircleTheme();
  const c = useCircle();
  const [q, setQ] = useState('');
  const { found, busy } = useFound(q);
  const [here, setHere] = useState<'' | 'looking' | 'failed'>('');
  const typing = q.trim().length >= 3;
  const ideas = [...props.ideas].sort(
    (a, b) => (milesTo(c.home, a.spot) ?? 0) - (milesTo(c.home, b.spot) ?? 0),
  );
  const useHere = async () => {
    setHere('looking');
    const fix = await locate(15000, JUST_NOW);
    if (!fix) return setHere('failed');
    const words = await addressAt(fix.lat, fix.lon);
    props.onPick({ lat: fix.lat, lon: fix.lon, label: '', ...words });
  };
  return (
    <MapPage footer={props.skip && <Quiet label={props.skip} onPress={() => props.onSkip?.()} />}>
      <Title>{props.title}</Title>
      {!!props.lead && <Says>{props.lead}</Says>}
      <View style={[s.box, { backgroundColor: t.card, borderColor: t.accent }]}>
        <Ionicons name="search" size={22} color={t.accent} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search a place or address"
          placeholderTextColor={t.muted}
          autoCorrect={false}
          clearButtonMode="while-editing"
          accessibilityLabel="Search a place or address"
          style={[s.input, { color: t.text }]}
        />
        {busy && <ActivityIndicator color={t.accent} />}
      </View>
      {typing ? (
        <>
          {found?.map((f) => (
            <PersonRow
              key={`${f.lat},${f.lon},${f.title}`}
              lead={<PlaceDot />}
              title={f.title}
              sub={f.sub}
              onPress={() => props.onPick(spotFrom(f))}
            />
          ))}
          {found?.length === 0 && <Says>Nothing found. Searching needs internet.</Says>}
        </>
      ) : (
        <>
          {props.here && (
            <PersonRow
              lead={<Face letters="You" size={46} />}
              title={here === 'looking' ? 'Finding you…' : 'Right where I am'}
              sub={
                here === 'failed' ? 'Your phone can’t find you. Pick a place instead.' : undefined
              }
              onPress={useHere}
            />
          )}
          {ideas.map((i) => (
            <PersonRow
              key={`${i.title}${i.spot.lat}`}
              lead={i.lead ?? <PlaceDot />}
              title={i.title}
              sub={c.home ? farWords(c.home, i.spot) : i.spot.town}
              onPress={() => props.onPick(i.spot)}
            />
          ))}
        </>
      )}
    </MapPage>
  );
}

const s = StyleSheet.create({
  dot: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 56,
    borderRadius: 18,
    borderWidth: 2,
    paddingHorizontal: 16,
    marginVertical: 4,
  },
  input: { flex: 1, minWidth: 0, height: 52, fontSize: 18 },
});
