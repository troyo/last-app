// Your trusted circle: everyone on one map, with their faces under it, closest first. All of it is saved on
// this phone, so it reads the same with no signal.
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBook } from '../../components/Book';
import { CircleMap } from '../../components/circle/CircleMap';
import { Faces } from '../../components/circle/Faces';
import { MapPage, Quiet, Says, Title } from '../../components/circle/parts';
import { PersonPage } from '../../components/circle/PersonPage';
import { Button } from '../../components/ui';
import {
  byDistance,
  checkingIn,
  checkWords,
  firstName,
  meetingSpot,
  milesTo,
  MOST_PEOPLE,
  Person,
  recent,
  timeWords,
  useCircle,
  whereIs,
} from '../../lib/circle';
import { syncCircle, useSignal } from '../../lib/circle-share';
import { invitePeople } from '../../lib/circle-text';
import { formatMiles } from '../../lib/places-db';

const open = (p: Person) => router.push(`/circle/${p.id}`);

export default function CirclePage() {
  const c = useCircle();
  const signal = useSignal();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const book = useBook();
  const [busy, setBusy] = useState(false);
  const [everyone, setEveryone] = useState(false);
  useFocusEffect(useCallback(() => void syncCircle(), []));
  if (!c.seen || !c.name) return <Redirect href="/circle/start" />;

  const { home } = c;
  // Whoever needs help, then everyone who joined, closest first, then who hasn't yet.
  const asking = (p: Person) => recent(p.card?.check)?.kind === 'help';
  const here = byDistance(
    c.people.filter((p) => p.state === 'in'),
    home,
  ).sort((a, b) => Number(asking(b)) - Number(asking(a)));
  const sent = c.people.filter((p) => p.state === 'sent');
  const fresh = c.people.filter((p) => p.state === 'new');
  const checking = here.length > 0 && checkingIn(c);
  const checked = here.filter((p) => recent(p.card?.check)).length;
  const said = recent(c.check);
  const meet = meetingSpot(c);
  const offer = meet && !meet.mine ? meet.from : undefined;

  // One person asking for help is all this page is about, until you ask for everyone.
  const calling = here.filter(asking);
  if (calling.length && !everyone)
    return <PersonPage id={calling[0].id} onEveryone={() => setEveryone(true)} />;

  const under = (p: Person) => {
    if (p.state === 'new') return 'Not invited';
    if (p.state === 'sent') return here.length ? 'Invited' : '';
    if (asking(p)) return 'Needs help';
    if (checking && checked) return recent(p.card?.check) ? 'OK' : 'No word';
    const miles = milesTo(home, whereIs(p.card));
    return miles === null ? '' : miles < 0.03 ? 'With you' : formatMiles(miles);
  };

  const inviteAll = async () => {
    setBusy(true);
    const { sent: went, why } = await invitePeople(fresh.map((p) => p.id));
    setBusy(false);
    if (!went.length && why === 'offline')
      Alert.alert('No internet right now', 'They’re saved. Try again when you’re online.');
  };
  const addMore = () => router.push('/circle/start?at=people');
  // Before anyone joins there is nobody to check in with, so the button is whatever is missing.
  const main = here.length
    ? offer
      ? {
          label: `See where ${firstName(offer.name)} wants to meet`,
          go: () => router.push('/circle/meet'),
        }
      : {
          label: said ? 'Change my check-in' : 'Check in',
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
        : { label: 'Add someone', go: addMore };
  // One line, about whatever matters most right now.
  const line = !c.people.length
    ? 'Add friends and family,\nso you can find each other.'
    : here.length
      ? !signal
        ? 'No signal. Anything new goes out\nwhen you’re back online.'
        : said
          ? said.kind === 'help'
            ? `You asked for help, ${timeWords(said.at)}`
            : `You said: ${checkWords(said)}`
          : 'Tap anyone to see where they\u00a0live.'
      : fresh.length
        ? fresh.length === 1
          ? `${firstName(fresh[0].name)} still needs an invite.`
          : `${fresh.length} people still need an invite.`
        : home
          ? `Waiting for ${sent.length === 1 ? firstName(sent[0].name) : `${sent.length} people`} to join.\nYou’ll see ${sent.length === 1 ? 'their home' : 'their homes'} here.`
          : 'Add your home, so they can find you.';
  // Four across, and a little closer to the edges than the words.
  const room = Math.min(book ? width / 2 : width, 560) - 28;
  return (
    <MapPage
      home
      snug={here.length > 0}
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
          <View style={s.pair}>
            {here.length > 0 && offer && (
              <Quiet label="Check in" onPress={() => router.push('/circle/check-in')} />
            )}
            {here.length > 0 || (!c.people.length && home) ? (
              <Quiet label="More options" onPress={() => router.push('/circle/more')} />
            ) : (
              c.people.length > 0 && (
                <Quiet label="Remove someone" onPress={() => router.push('/circle/remove')} />
              )
            )}
          </View>
        </>
      }
    >
      <Title>
        {checking && checked ? `${checked} of ${here.length} checked in` : 'My trusted circle'}
      </Title>
      <Says>{line}</Says>
      {c.people.length > 0 && (
        <View style={s.faces}>
          <Faces
            tap
            people={[...fresh, ...here, ...sent]}
            tile={Math.floor(Math.min(112, room / 4))}
            size={64}
            sub={under}
            ok={(p) => !!recent(p.card?.check) && !asking(p)}
            alert={asking}
            onPerson={open}
            onAdd={main.go === addMore || c.people.length >= MOST_PEOPLE ? undefined : addMore}
          />
        </View>
      )}
    </MapPage>
  );
}

const s = StyleSheet.create({
  pair: { flexDirection: 'row', justifyContent: 'space-evenly', flexWrap: 'wrap' },
  faces: { marginTop: 14, marginHorizontal: -8 },
});
