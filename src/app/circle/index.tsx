// Your trusted circle: everyone on one map, with their faces under it, closest first. All of it is
// saved on this phone, so it reads the same with no signal.
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBook } from '../../components/Book';
import { CircleMap } from '../../components/circle/CircleMap';
import { Faces } from '../../components/circle/Faces';
import { goHome, MapPage, Quiet, Says, Title } from '../../components/circle/parts';
import { Button } from '../../components/ui';
import {
  byDistance,
  firstName,
  meetingSpot,
  milesTo,
  MOST_PEOPLE,
  Person,
  useCircle,
  walkable,
} from '../../lib/circle';
import { syncCircle, useSignal } from '../../lib/circle-share';
import { invitePeople } from '../../lib/circle-text';
import { formatMiles } from '../../lib/places-db';

const open = (p: Person) => router.push(`/circle/${p.id}`);

export default function CirclePage() {
  const c = useCircle();
  const signal = useSignal();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // The faces need the room more than the choices under the button do.
  const short = height < 740;
  const book = useBook();
  const [busy, setBusy] = useState(false);
  useFocusEffect(useCallback(() => void syncCircle(), []));
  if (!c.seen || !c.name) return <Redirect href="/circle/start" />;

  const { home } = c;
  // Everyone who joined, closest first, then who hasn't yet.
  const here = byDistance(
    c.people.filter((p) => p.state === 'in'),
    home,
  );
  const sent = c.people.filter((p) => p.state === 'sent');
  const fresh = c.people.filter((p) => p.state === 'new');
  const meet = meetingSpot(c);
  const offer = meet && !meet.mine ? meet.from : undefined;

  const under = (p: Person) => {
    if (p.state === 'new') return 'Not invited';
    if (p.state === 'sent') return here.length || fresh.length ? 'Waiting' : '';
    const miles = milesTo(home, p.card?.home ?? null);
    return miles === null ? '' : miles < 0.03 ? 'Your home' : formatMiles(miles);
  };

  const inviteAll = async () => {
    setBusy(true);
    const { sent: went, why } = await invitePeople(fresh.map((p) => p.id));
    setBusy(false);
    if (!went.length && why === 'offline')
      Alert.alert('No internet right now', 'They’re saved. Try again when you’re online.');
  };
  const addMore = () => router.push('/circle/start?at=people');
  // The button is whatever comes next: people first, then a place to meet the ones close by. With
  // nothing left to do it goes Home, so nobody has to find the small button up top to get out.
  const done = { label: 'Go to Home', go: goHome };
  const spot = () => router.push('/circle/meet');
  const main = here.length
    ? offer
      ? { label: `See where ${firstName(offer.name)} wants to meet`, go: spot }
      : meet
        ? { label: 'See our meeting spot', go: spot }
        : walkable(c).length
          ? { label: 'Pick a meeting spot', go: spot }
          : done
    : fresh.length
      ? {
          label: busy
            ? 'Getting it ready…'
            : `Invite ${fresh.length === 1 ? firstName(fresh[0].name) : `${fresh.length} people`}`,
          go: inviteAll,
        }
      : c.people.length && !home
        ? { label: 'Add my home', go: () => router.push('/circle/start?at=home') }
        : c.people.length
          ? done
          : { label: 'Add someone', go: addMore };
  // One line, about whatever matters most right now.
  const line = !c.people.length
    ? 'Add friends and family,\nso you can find each other.'
    : here.length
      ? !signal
        ? 'No signal, but everyone’s home\nis saved on this phone.'
        : 'Tap anyone to see where they\u00a0live.'
      : fresh.length
        ? fresh.length === 1
          ? `${firstName(fresh[0].name)} still needs an invite.`
          : `${fresh.length} people still need an invite.`
        : home
          ? `Waiting for ${sent.length === 1 ? firstName(sent[0].name) : `${sent.length} people`} to join.\nYou’ll see ${sent.length === 1 ? 'their home' : 'their homes'} here.`
          : 'Add your home, so they can find you.';
  // Four across, and a little closer to the edges than the words.
  const room =
    Math.min(book ? width / 2 - insets.right : width - insets.left - insets.right, 560) - 28;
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
          <View style={short ? s.sideBySide : undefined}>
            {here.length > 0 || (!c.people.length && home) ? (
              <Quiet label="More options" onPress={() => router.push('/circle/more')} />
            ) : (
              main === done && (
                <Quiet label="Remove someone" onPress={() => router.push('/circle/remove')} />
              )
            )}
            {main !== done && <Quiet label="Go to Home" onPress={goHome} />}
          </View>
        </>
      }
    >
      <Title>My trusted circle</Title>
      <Says>{line}</Says>
      {c.people.length > 0 && (
        <View style={s.faces}>
          <Faces
            tap
            people={[...fresh, ...here, ...sent]}
            tile={Math.floor(Math.min(112, room / 4))}
            size={64}
            sub={under}
            onPerson={open}
            onAdd={main.go === addMore || c.people.length >= MOST_PEOPLE ? undefined : addMore}
          />
        </View>
      )}
    </MapPage>
  );
}

const s = StyleSheet.create({
  sideBySide: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-evenly' },
  faces: { marginTop: 14, marginHorizontal: -8 },
});
