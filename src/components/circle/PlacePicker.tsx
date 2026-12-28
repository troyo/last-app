// Picking a place to meet. The closest good answers are ready to tap, so
// it works with no signal. With signal, any address or place can be searched too.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Spot, farWords, useCircle } from '../../lib/circle';
import { useCircleTheme } from '../../lib/theme';
import { AppIcon } from '../ui';
import { spotFrom, useFound } from './HomeSteps';
import { MapPage, PersonRow, Says, Title } from './parts';
import { TypeBox } from '../TypeBox';

export type Idea = { spot: Spot; title: string; sub?: string };

const PlaceDot = () => {
  const t = useCircleTheme();
  return (
    <View style={[s.dot, { backgroundColor: t.soft }]}>
      <AppIcon name="map-marker" size={24} color={t.accent} />
    </View>
  );
};

export function PlacePicker(props: {
  title: string;
  lead?: string;
  /** The best one first. */
  ideas: Idea[];
  onPick: (at: Spot) => void;
}) {
  const t = useCircleTheme();
  const c = useCircle();
  const [q, setQ] = useState('');
  const { found, busy } = useFound(q);
  const typing = q.trim().length >= 3;
  return (
    <MapPage>
      <Title>{props.title}</Title>
      {!!props.lead && <Says>{props.lead}</Says>}
      <View style={[s.box, { backgroundColor: t.card, borderColor: t.accent }]}>
        <Ionicons name="search" size={22} color={t.accent} />
        <TypeBox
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
          {props.ideas.map((i) => (
            <PersonRow
              key={`${i.title}${i.spot.lat}`}
              lead={<PlaceDot />}
              title={i.title}
              sub={i.sub ?? (c.home ? farWords(c.home, i.spot) : i.spot.town)}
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
