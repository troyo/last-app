// "Are you OK?": one tap tells everyone in the circle. It's saved here first and goes out as soon
// as there is signal.
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { Face, MapPage, Quiet, Says, Title } from '../../components/circle/parts';
import { Idea, PlaceDot, PlacePicker } from '../../components/circle/PlacePicker';
import { AppIcon, IconName, Text } from '../../components/ui';
import { CheckIn, firstName, meetingSpot, saveCircle, Spot, useCircle } from '../../lib/circle';
import { syncCircle } from '../../lib/circle-share';
import { locate } from '../../lib/locate';
import { useMyPlaces } from '../../lib/my-places';
import { addressAt } from '../../lib/place-search';

export default function CheckInPage() {
  const c = useCircle();
  const places = useMyPlaces();
  const [where, setWhere] = useState(false);
  const [finding, setFinding] = useState(false);

  const save = (kind: CheckIn['kind'], spot?: Spot) => {
    if (!saveCircle({ check: { kind, at: Date.now(), ...(spot && { spot }) } }))
      return Alert.alert('It didn’t save', 'Your phone may be full. Free up some space.');
    syncCircle();
    router.dismissTo('/circle');
  };
  const help = async () => {
    if (finding) return;
    setFinding(true);
    // Where they are matters most here, but never hold up the call for help for long.
    const fix = await locate(8000, 60 * 1000);
    const words = fix && (await addressAt(fix.lat, fix.lon));
    save('help', fix ? { lat: fix.lat, lon: fix.lon, label: '', ...words } : undefined);
  };

  if (where) {
    const meet = meetingSpot(c);
    const ideas: Idea[] = [
      ...(meet?.mine
        ? [{ spot: meet.meet.spot, title: 'Our meeting spot', lead: <PlaceDot icon="flag" /> }]
        : []),
      ...c.people
        .filter((p) => p.state === 'in' && p.card?.home)
        .map((p) => ({
          // Said the way everyone else will read it: "OK at Marcus's home".
          spot: { ...p.card!.home!, label: `${firstName(p.name)}’s home` },
          title: `${firstName(p.name)}’s home`,
          lead: <Face person={p} />,
        })),
      ...places
        .filter((p) => p.kind !== 'home')
        .map((p) => ({ spot: { lat: p.lat, lon: p.lon, label: p.name }, title: p.name })),
    ];
    return (
      <PlacePicker
        title="Where will you be?"
        here
        ideas={ideas}
        onPick={(spot) => save('out', spot)}
        skip="I don’t know yet"
        onSkip={() => save('out')}
      />
    );
  }
  return (
    <MapPage
      footer={
        <Says strong middle>
          This doesn’t call 911.
        </Says>
      }
    >
      <Title>Are you OK?</Title>
      <Says>Tap one to tell your trusted circle.</Says>
      <View style={{ gap: 14, marginTop: 10 }}>
        <Big color="#0B6B4F" icon="home" title="I’m OK, at home" onPress={() => save('home')} />
        <Big
          color="#1D56A8"
          icon="walk"
          title="I’m OK, but not at home"
          sub="Say where you’ll be"
          onPress={() => setWhere(true)}
        />
        <Big
          color="#B3311F"
          icon="alert"
          title={finding ? 'Finding you…' : 'I need help'}
          sub="Shows them where you are"
          onPress={help}
        />
      </View>
      {!!c.check && (
        <Quiet
          label="Clear my last check-in"
          onPress={() => {
            saveCircle({ check: null });
            syncCircle();
            router.dismissTo('/circle');
          }}
        />
      )}
    </MapPage>
  );
}

function Big(props: {
  color: string;
  icon: IconName;
  title: string;
  sub?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.big,
        { backgroundColor: props.color },
        pressed && { opacity: 0.85 },
      ]}
    >
      <AppIcon name={props.icon} size={32} color="#FFFFFF" />
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '800', lineHeight: 26 }}>
          {props.title}
        </Text>
        {!!props.sub && (
          <Text style={{ color: '#FFFFFF', fontSize: 16, lineHeight: 22 }}>{props.sub}</Text>
        )}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  big: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 88,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
});
