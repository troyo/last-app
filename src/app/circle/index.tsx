// Your trusted circle: everyone on one map and in one list, closest first. All of it is saved on
// this phone, so it reads the same with no signal.
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Heading } from '../../components/blocks';
import { useBook } from '../../components/Book';
import { CircleMap } from '../../components/circle/CircleMap';
import { Faces } from '../../components/circle/Faces';
import { Face, MapPage, PersonRow, Quiet, Says, Title } from '../../components/circle/parts';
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
  const { width, height } = useWindowDimensions();
  const short = height < 700;
  const book = useBook();
  const [busy, setBusy] = useState(false);
  const { areas, loaded } = useAreas();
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
  const pair = (adding: boolean) =>
    c.people.length > 0 && (
      <View style={s.pair}>
        {!adding && (
          <Quiet label="Add someone" onPress={() => router.push('/circle/start?at=people')} />
        )}
        <Quiet label="Remove someone" onPress={() => router.push('/circle/remove')} />
      </View>
    );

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
  // Before anyone joins there is nobody to check in with, so the button is whatever is missing.
  const main = here.length
    ? {
        label: mine ? 'Change my check-in' : 'Check in',
        go: () => router.push('/circle/check-in'),
      }
    : fresh.length
      ? {
          label: busy
            ? 'Getting it ready…'
            : `Invite ${fresh.length === 1 ? firstName(fresh[0].name) : `${fresh.length} people`}`,
          go: inviteAll,
        }
      : c.people.length && !home
        ? { label: 'Add my home', go: () => router.push('/circle/start?at=home') }
        : { label: 'Add someone', go: () => router.push('/circle/start?at=people') };
  const status = here.length
    ? here.length < c.people.length
      ? `${here.length} of ${c.people.length} people have joined.`
      : ''
    : fresh.length
      ? fresh.length === 1
        ? `${firstName(fresh[0].name)} still needs an invite.`
        : `${fresh.length} people still need an invite.`
      : sent.length
        ? home
          ? `Waiting for ${sent.length === 1 ? firstName(sent[0].name) : `${sent.length} people`} to join. ${sent.length === 1 ? 'Their home' : 'Their homes'} will show up on this map.`
          : 'Add your home, so they can find you.'
        : '';
  const adding = main.label === 'Add someone';
  // Five faces across, or as many as fit once the words are bigger.
  const room = Math.min(book ? width / 2 : width, 560) - 36;
  const tile = Math.floor(room / Math.max(4, Math.floor(room / 70)));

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
          <Button label={main.label} disabled={busy} onPress={main.go} />
          {!short && pair(adding)}
        </>
      }
    >
      <Title>
        {checking && checked ? `${checked} of ${here.length} checked in` : 'My trusted circle'}
      </Title>
      {!signal && here.length > 0 && (
        <Says>No signal. These are the last updates your phone got.</Says>
      )}
      {!!mine && here.length > 0 && (
        <Says>{signal ? mine : `${mine}. It goes out when your phone is back online.`}</Says>
      )}
      {!!status && <Says>{status}</Says>}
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

      {fresh.length > 0 && (
        <View style={s.faces}>
          <Heading>Not invited yet</Heading>
          <Faces people={fresh} tile={tile} size={54} ink={t.text} onPerson={open} />
        </View>
      )}
      {sent.length > 0 && (
        <View style={s.faces}>
          {(here.length > 0 || fresh.length > 0) && <Heading>Waiting to join</Heading>}
          <Faces people={sent} tile={tile} size={54} ink={t.text} onPerson={open} />
        </View>
      )}

      {short && pair(adding)}
      <View style={s.group}>
        {(!!here.length || needMap) && <Heading>Get ready</Heading>}
        {!home && main.label !== 'Add my home' && (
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
        {needMap && (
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
  faces: { gap: 12, marginTop: 14 },
  group: { gap: 4, marginTop: 14 },
  dot: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
