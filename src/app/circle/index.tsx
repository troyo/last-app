// Your trusted circle: everyone on one map and in one list, closest first. All of it is saved on
// this phone, so it reads the same with no signal.
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Heading } from '../../components/blocks';
import { CircleMap } from '../../components/circle/CircleMap';
import {
  Face,
  goHome,
  MapPage,
  PersonRow,
  Quiet,
  Says,
  Title,
} from '../../components/circle/parts';
import { PlaceDot } from '../../components/circle/PlacePicker';
import { AppIcon, Button } from '../../components/ui';
import {
  byDistance,
  checkingIn,
  checkWords,
  farWords,
  firstName,
  meetingSpot,
  Person,
  recent,
  timeWords,
  useCircle,
  walkable,
  whereIs,
} from '../../lib/circle';
import { syncCircle, useSignal } from '../../lib/circle-share';
import { invitePeople } from '../../lib/circle-text';
import { useAreas } from '../../lib/offline-maps';
import { useTheme } from '../../lib/theme';

const open = (p: Person) => router.push(`/circle/${p.id}`);

export default function CirclePage() {
  const t = useTheme();
  const c = useCircle();
  const signal = useSignal();
  const insets = useSafeAreaInsets();
  const short = useWindowDimensions().height < 700;
  const { areas, loaded } = useAreas();
  const [busy, setBusy] = useState(false);
  useFocusEffect(useCallback(() => void syncCircle(), []));
  if (!c.seen || !c.name) return <Redirect href="/circle/start" />;

  const { home } = c;
  // Closest first, with anyone who needs help above everyone else.
  const help = (p: Person) => (recent(p.card?.check)?.kind === 'help' ? 0 : 1);
  const here = byDistance(
    c.people.filter((p) => p.state === 'in'),
    home,
  ).sort((a, b) => help(a) - help(b));
  const sent = c.people.filter((p) => p.state === 'sent');
  const fresh = c.people.filter((p) => p.state === 'new');
  const checking = here.length > 0 && checkingIn(c);
  const checked = here.filter((p) => recent(p.card?.check)).length;
  const said = recent(c.check);
  const mine = said
    ? said.kind === 'help'
      ? `You asked for help, ${timeWords(said.at)}`
      : `You said: ${checkWords(said)}`
    : null;
  const meet = meetingSpot(c);
  const mapped =
    !!home &&
    areas.some(
      ({ bounds: b }) =>
        home.lon >= b[0] && home.lon <= b[2] && home.lat >= b[1] && home.lat <= b[3],
    );

  const line = (p: Person) => {
    const at = whereIs(p.card);
    const words = checkWords(p.card?.check);
    return {
      sub: words ?? (at ? farWords(home, at) : 'Hasn’t shared a home'),
      subColor: !help(p) ? t.bad : undefined,
    };
  };
  const icon = (name: 'home' | 'map' | 'printer') => (
    <View style={[s.dot, { backgroundColor: t.soft }]}>
      <AppIcon name={name} size={24} color={t.accent} />
    </View>
  );

  // A short phone gives the list the room, with these two under it.
  const pair = (
    <View style={s.pair}>
      {c.people.length > 0 && (
        <Quiet label="Add someone" onPress={() => router.push('/circle/start?at=people')} />
      )}
      {c.people.length > 0 && (
        <Quiet label="Remove someone" onPress={() => router.push('/circle/remove')} />
      )}
    </View>
  );

  // Until someone joins, there is nothing to do but wait, so the page says so and the button leaves.
  // Only a missing invite or a missing home comes first. Saving the map can wait for "Get ready".
  const alone = here.length === 0 && c.people.length > 0;
  const saveMap = () =>
    home && router.push({ pathname: '/map-download', params: { lon: home.lon, lat: home.lat } });
  const needMap = !!home && loaded && !mapped;
  const inviteAll = async () => {
    setBusy(true);
    const { sent: went, why } = await invitePeople(fresh.map((p) => p.id));
    setBusy(false);
    if (!went.length && why === 'offline')
      Alert.alert('No internet right now', 'They’re saved. Try again when you’re online.');
  };
  const next = fresh.length
    ? {
        label: busy
          ? 'Getting it ready…'
          : `Invite ${fresh.length === 1 ? firstName(fresh[0]?.name ?? '') : 'them now'}`,
        go: inviteAll,
      }
    : !home
      ? { label: 'Add my home', go: () => router.push('/circle/start?at=home') }
      : null;
  const one = sent.length === 1 ? firstName(sent[0].name) : '';
  const wait = fresh.length
    ? `${fresh.length === 1 ? `${firstName(fresh[0].name)} still needs` : `${fresh.length} people still need`} an invite.`
    : home
      ? `You’re done for now. When ${one ? `${one} joins, their home shows` : 'they join, their homes show'} up on this map.`
      : `Add your home so ${one || 'they'} can find you.`;

  return (
    <MapPage
      home
      map={
        home || here.length
          ? (width, height) => (
              <CircleMap
                circle={c}
                width={width}
                height={height}
                top={insets.top}
                meet={meet?.mine ? undefined : false}
                onPerson={open}
              />
            )
          : undefined
      }
      footer={
        <>
          {here.length > 0 ? (
            <Button
              label={mine ? 'Change my check-in' : 'Check in'}
              onPress={() => router.push('/circle/check-in')}
            />
          ) : !alone ? (
            <Button label="Add someone" onPress={() => router.push('/circle/start?at=people')} />
          ) : next ? (
            <>
              <Button label={next.label} disabled={busy} onPress={next.go} />
              <Quiet label="Go to Home" onPress={goHome} />
            </>
          ) : (
            <Button label="Done" onPress={goHome} />
          )}
          {!short && here.length > 0 && pair}
        </>
      }
    >
      <Title>
        {checking && checked
          ? `${checked} of ${here.length} checked in`
          : alone && sent.length
            ? sent.length === 1
              ? 'Invite sent'
              : 'Invites sent'
            : 'My trusted circle'}
      </Title>
      {!signal && here.length > 0 && (
        <Says>No signal. These are the last updates your phone got.</Says>
      )}
      {!!mine && here.length > 0 && (
        <Says>{signal ? mine : `${mine}. It goes out when your phone is back online.`}</Says>
      )}
      {alone && sent.length > 0 && <Says>{wait}</Says>}
      {!c.people.length && <Says>Add friends and family, so you can find each other.</Says>}

      {!!meet && !meet.mine && meet.from && (
        <PersonRow
          lead={<PlaceDot icon="flag" />}
          title={`${firstName(meet.from.name)} picked a place to meet`}
          sub={meet.meet.spot.label || 'See where'}
          onPress={() => router.push('/circle/meet')}
        />
      )}
      {here.map((p) => (
        <PersonRow
          key={p.id}
          lead={<Face person={p} />}
          title={firstName(p.name)}
          {...line(p)}
          onPress={() => open(p)}
        />
      ))}

      {sent.length > 0 && (
        <View style={s.group}>
          {!alone && <Heading>Invited, not here yet</Heading>}
          {sent.map((p) => (
            <PersonRow
              key={p.id}
              lead={<Face person={p} />}
              title={firstName(p.name)}
              onPress={() => open(p)}
            />
          ))}
          {alone && !next && (
            <View style={s.again}>
              <Says>No answer? Tap a name to send it again.</Says>
            </View>
          )}
        </View>
      )}
      {fresh.length > 0 && (
        <View style={s.group}>
          <Heading>Not invited yet</Heading>
          {fresh.map((p) => (
            <PersonRow
              key={p.id}
              lead={<Face person={p} />}
              title={firstName(p.name)}
              onPress={() => open(p)}
            />
          ))}
        </View>
      )}

      {(short || alone) && pair}
      <View style={s.group}>
        {!alone && <Heading>Get ready</Heading>}
        {!home && !(alone && sent.length) && (
          <PersonRow
            lead={icon('home')}
            title="Add your home"
            sub="So they can find you"
            onPress={() => router.push('/circle/start?at=home')}
          />
        )}
        {meet?.mine ? (
          <PersonRow
            lead={<PlaceDot icon="flag" />}
            title="Our meeting spot"
            sub={meet.meet.spot.label || 'See where'}
            onPress={() => router.push('/circle/meet')}
          />
        ) : (
          !meet &&
          walkable(c).length > 0 && (
            <PersonRow
              lead={<PlaceDot icon="flag" />}
              title="Pick a place to meet"
              sub="For people close enough to walk"
              onPress={() => router.push('/circle/meet')}
            />
          )
        )}
        {needMap && !(alone && sent.length) && (
          <PersonRow
            lead={icon('map')}
            title="Keep this map on your phone"
            sub="So it still opens with no signal"
            onPress={saveMap}
          />
        )}
        {here.length > 0 && (
          <PersonRow
            lead={icon('printer')}
            title="Take it on paper"
            sub="For when a battery dies"
            onPress={() => router.push('/circle/paper')}
          />
        )}
        {!!home && (
          <PersonRow
            lead={icon('home')}
            title="Change my home"
            sub={home.label || home.town}
            onPress={() => router.push('/circle/start?at=home')}
          />
        )}
      </View>
    </MapPage>
  );
}

const s = StyleSheet.create({
  pair: { flexDirection: 'row', justifyContent: 'space-evenly', flexWrap: 'wrap' },
  again: { marginTop: 8 },
  group: { gap: 4, marginTop: 14 },
  dot: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
