// One person: where they are, how to get there or reach them, and how to take them out.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleMap } from '../../components/circle/CircleMap';
import { FarMap, onOutline } from '../../components/circle/FarMap';
import { Face, MapPage, Quiet, Says, Title } from '../../components/circle/parts';
import { goBack } from '../../components/ScenePage';
import { Button } from '../../components/ui';
import {
  changePerson,
  checkingIn,
  checkWords,
  DRIVE_MILES,
  farWords,
  firstName,
  milesTo,
  recent,
  useCircle,
  WALK_MILES,
  walkWords,
  whereIs,
} from '../../lib/circle';
import { useSignal } from '../../lib/circle-share';
import { invitePeople } from '../../lib/circle-text';
import { textPeople } from '../../lib/contacts';
import { getAreas } from '../../lib/offline-maps';
import { formatMiles } from '../../lib/places-db';
import { useCircleTheme } from '../../lib/theme';

export default function CirclePerson() {
  const t = useCircleTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useCircle();
  const signal = useSignal();
  const insets = useSafeAreaInsets();
  const p = c.people.find((x) => x.id === id);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [phone, setPhone] = useState('');
  useEffect(() => {
    if (!p) goBack(); // removed, here or by them
  }, [p]);
  if (!p) return null;

  const name = firstName(p.name);
  const remove = (
    <Quiet
      label="Remove from my circle"
      color={t.bad}
      onPress={() => router.push({ pathname: '/circle/remove', params: { id: p.id } })}
    />
  );

  if (adding)
    return (
      <MapPage
        footer={
          <>
            <Button
              label="Save the number"
              disabled={phone.replace(/\D/g, '').length < 7}
              onPress={() => {
                changePerson(p.id, { phone: phone.trim() });
                setAdding(false);
              }}
            />
            <Quiet label="Never mind" onPress={() => setAdding(false)} />
          </>
        }
      >
        <Title>{`What’s ${name}’s number?`}</Title>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          autoFocus
          maxLength={20}
          keyboardType="phone-pad"
          placeholder="Phone number"
          placeholderTextColor={t.muted}
          accessibilityLabel={`${name}’s phone number`}
          style={[s.field, { color: t.text, borderColor: t.accent, backgroundColor: t.card }]}
        />
      </MapPage>
    );

  if (p.state !== 'in') {
    const again = p.state === 'sent';
    const invite = async () => {
      setBusy(true);
      const { sent, why } = await invitePeople([p.id]);
      setBusy(false);
      if (sent.length) goBack();
      else if (why === 'offline')
        Alert.alert('No internet right now', `${name} is saved. Try again when you’re online.`);
    };
    return (
      <MapPage
        footer={
          <>
            {p.phone ? (
              <Button
                label={
                  busy ? 'Getting it ready…' : again ? 'Send the invite again' : `Invite ${name}`
                }
                disabled={busy}
                onPress={invite}
              />
            ) : (
              <Button label="Add their number" onPress={() => setAdding(true)} />
            )}
            {remove}
          </>
        }
      >
        <View style={{ alignItems: 'center', gap: 12, paddingTop: 40 }}>
          <Face person={p} size={96} />
          <Title>{name}</Title>
          <Says>
            {again
              ? 'Invited, but hasn’t joined yet.'
              : 'Saved on your phone, but not invited yet.'}
          </Says>
        </View>
      </MapPage>
    );
  }

  const at = whereIs(p.card);
  const miles = milesTo(c.home, at);
  const far = miles !== null && miles > DRIVE_MILES;
  const check = recent(p.card?.check);
  const quiet = !check && checkingIn(c);
  const text = () => {
    if (!p.phone) return setAdding(true);
    textPeople([p.phone], '');
  };
  const way = () => {
    if (!at) return;
    const my = `circle-${p.id}`;
    const area = getAreas().find(
      ({ state, bounds: b }) =>
        state === 'done' && at.lon >= b[0] && at.lon <= b[2] && at.lat >= b[1] && at.lat <= b[3],
    );
    if (area)
      router.push({
        pathname: '/map-view',
        params: { area: area.id, my, lon: at.lon, lat: at.lat },
      });
    else router.push({ pathname: '/closest', params: { my } });
  };
  const textLabel = p.phone ? `Text ${name}` : `Add ${name}’s number`;
  const outline = far && c.home && at && onOutline(c.home) && onOutline(at);

  return (
    <MapPage
      map={
        at
          ? (width, height) =>
              outline ? (
                <FarMap
                  you={c.home!}
                  person={p}
                  at={at}
                  width={width}
                  height={height}
                  top={insets.top}
                />
              ) : (
                <CircleMap
                  circle={c}
                  only={[p]}
                  meet={false}
                  width={width}
                  height={height}
                  top={insets.top}
                />
              )
          : undefined
      }
      footer={
        <>
          {at && !far ? (
            <>
              <Button label="Show me the way" onPress={way} />
              <Button label={textLabel} kind="secondary" onPress={text} />
            </>
          ) : (
            <Button label={textLabel} onPress={text} />
          )}
          {remove}
        </>
      }
    >
      <Title>{quiet ? `No word from ${name}` : name}</Title>
      {!!check && (
        <Says strong color={check.kind === 'help' ? t.bad : undefined}>
          {checkWords(check)!}
        </Says>
      )}
      {!!at?.label && !check?.spot && <Says>{at.label}</Says>}
      {at ? (
        <Says>
          {miles === null
            ? at.town || 'Add your home to see how far it is.'
            : miles < 0.03
              ? 'Same place as you'
              : miles <= WALK_MILES
                ? `${formatMiles(miles)}, about ${miles <= 1 && /^(8|11|18)\b/.test(walkWords(miles)) ? 'an' : 'a'} ${walkWords(miles)}`
                : `${farWords(c.home, at)} away`}
        </Says>
      ) : (
        <Says>{`${name} hasn’t shared a home yet.`}</Says>
      )}
      {quiet && (
        <Says>
          {`${name}’s phone may just have no signal.`}
          {miles !== null && miles > WALK_MILES && !far
            ? ` It’s ${formatMiles(miles)} away, so think before you go.`
            : ''}
        </Says>
      )}
      {far && (
        <View style={{ marginTop: 10, gap: 4 }}>
          <Says strong>Good for passing messages.</Says>
          <Says>
            When local lines are jammed, a text to someone far away may still get through.
          </Says>
        </View>
      )}
      {!signal && !far && !quiet && !!at && (
        <Says>No signal needed. The way there is on your phone.</Says>
      )}
    </MapPage>
  );
}

const s = StyleSheet.create({
  field: {
    height: 58,
    borderRadius: 18,
    borderWidth: 2,
    paddingHorizontal: 18,
    marginTop: 8,
    fontSize: 20,
  },
});
