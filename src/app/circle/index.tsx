// Your trusted circle: everyone on one map and in one list, closest first. All of it is saved on
// this phone, so it reads the same with no signal.
import { Redirect, router, useFocusEffect } from 'expo-router';
import { ReactNode, useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBook } from '../../components/Book';
import { CircleMap } from '../../components/circle/CircleMap';
import { Faces } from '../../components/circle/Faces';
import { Face, Go, MapPage, Quiet, Says, Title } from '../../components/circle/parts';
import { AppIcon, Button, IconName, Text } from '../../components/ui';
import {
  byDistance,
  checkingIn,
  checkWords,
  DRIVE_MILES,
  farWords,
  firstName,
  meetingSpot,
  milesTo,
  Person,
  recent,
  timeWords,
  useCircle,
  WALK_MILES,
  walkable,
  walkWords,
  whereIs,
} from '../../lib/circle';
import { syncCircle, useSignal } from '../../lib/circle-share';
import { invitePeople } from '../../lib/circle-text';
import { useAreas } from '../../lib/offline-maps';
import { formatMiles } from '../../lib/places-db';
import { useCircleTheme } from '../../lib/theme';

const open = (p: Person) => router.push(`/circle/${p.id}`);

export default function CirclePage() {
  const t = useCircleTheme();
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

  // Everyone who has joined, by what it would take to reach them.
  const miles = (p: Person) => milesTo(home, whereIs(p.card));
  const calling = here.filter((p) => !help(p));
  const rest = here.filter((p) => help(p));
  const by = (from: number, to: number) =>
    rest.filter((p) => {
      const m = miles(p);
      return m !== null && m > from && m <= to;
    });
  const drive = { title: 'A drive away', people: by(WALK_MILES, DRIVE_MILES) };
  const away = { title: 'Far away', people: by(DRIVE_MILES, Infinity) };
  // One or two people each: those two groups share a line instead of taking one apiece.
  const share = [drive, away].every((g) => g.people.length === 1 || g.people.length === 2);
  const groups = (
    home
      ? [
          [{ title: 'Close enough to walk', people: by(-1, WALK_MILES) }],
          ...(share ? [[drive, away]] : [[drive], [away]]),
          [{ title: 'No home shared yet', people: rest.filter((p) => miles(p) === null) }],
        ]
      : [[{ title: 'In your circle', people: rest }]]
  ).filter((line) => line.some((g) => g.people.length));
  const far = (p: Person) => {
    const m = miles(p);
    if (m === null) return '';
    return m < 0.03
      ? 'With you'
      : m <= WALK_MILES
        ? walkWords(m).replace(' walk', '')
        : formatMiles(m);
  };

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
    ? here.length < c.people.length && !(checking && checked)
      ? `${here.length} of ${c.people.length} people have joined.`
      : ''
    : fresh.length
      ? fresh.length === 1
        ? `${firstName(fresh[0].name)} still needs an invite.`
        : `${fresh.length} people still need an invite.`
      : sent.length
        ? home
          ? `Waiting for ${sent.length === 1 ? firstName(sent[0].name) : `${sent.length} people`} to join.\nYou’ll see ${sent.length === 1 ? 'their home' : 'their homes'} here.`
          : 'Add your home, so they can find you.'
        : '';
  const adding = main.label === 'Add someone';
  // Four across leaves room for "35 min walk" under a name.
  const room = Math.min(book ? width / 2 : width, 560) - 28;
  const tile = Math.floor(Math.min(112, room / 4));
  const ready: { icon: IconName; label: string; go: () => void }[] = [
    ...(meet || walkable(c).length
      ? [{ icon: 'flag' as const, label: 'Meeting spot', go: () => router.push('/circle/meet') }]
      : []),
    ...(needMap ? [{ icon: 'map' as const, label: 'Save this map', go: saveMap }] : []),
    ...(here.length
      ? [
          {
            icon: 'printer' as const,
            label: 'Print a copy',
            go: () => router.push('/circle/paper'),
          },
        ]
      : []),
    ...(c.people.length && !home && main.label === 'Add my home'
      ? []
      : [
          {
            icon: 'home' as const,
            label: home ? 'Change my home' : 'Add my home',
            go: () => router.push('/circle/start?at=home'),
          },
        ]),
  ];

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
      {!c.people.length && <Says>{'Add friends and family,\nso you can find each other.'}</Says>}

      {calling.map((p) => (
        <Pressable
          key={p.id}
          onPress={() => open(p)}
          accessibilityRole="button"
          style={({ pressed }) => [s.help, pressed && { opacity: 0.85 }]}
        >
          <Face person={p} size={48} style={s.ring} />
          <View style={{ flex: 1 }}>
            <Text style={s.helpTitle}>{`${firstName(p.name)} needs help`}</Text>
            <Text style={s.helpWhen}>
              {[
                `Asked ${timeWords(p.card!.check!.at)}`,
                miles(p) !== null && farWords(home, whereIs(p.card)!).replace(/ /g, '\u00A0'),
              ]
                .filter(Boolean)
                .join(', ')}
            </Text>
          </View>
          <Go />
        </Pressable>
      ))}
      {!!meet && !meet.mine && meet.from && (
        <Button
          kind="secondary"
          label={`See where ${firstName(meet.from.name)} wants to meet`}
          style={{ marginTop: 10 }}
          onPress={() => router.push('/circle/meet')}
        />
      )}

      {fresh.length > 0 && (
        <Group title="Not invited yet">
          <Faces tap people={fresh} tile={tile} size={60} onPerson={open} />
        </Group>
      )}
      {groups.map((line) => (
        <View key={line[0].title} style={s.line}>
          {line.map((g) => (
            <View key={g.title} style={{ flex: 1 }}>
              <Group title={g.title}>
                <Faces
                  tap
                  people={g.people}
                  tile={tile}
                  size={60}
                  sub={far}
                  ok={(p) => !!recent(p.card?.check)}
                  onPerson={open}
                />
              </Group>
            </View>
          ))}
        </View>
      ))}
      {sent.length > 0 && (
        <Group title={here.length > 0 || fresh.length > 0 ? 'Waiting to join' : undefined}>
          <Faces tap people={sent} tile={tile} size={60} onPerson={open} />
        </Group>
      )}

      {short && pair(adding)}
      {ready.length > 0 && (
        <Group title={ready.length > 1 ? 'Get ready' : undefined}>
          <View style={s.ready}>
            {ready.map((r) => (
              <Pressable
                key={r.label}
                onPress={r.go}
                accessibilityRole="button"
                style={({ pressed }) => [
                  s.tool,
                  { width: Math.min(112, room / Math.max(3, ready.length)) },
                  pressed && { opacity: 0.6 },
                ]}
              >
                <View style={s.dot}>
                  <AppIcon name={r.icon} size={27} color={t.text} />
                </View>
                <Text maxFontSizeMultiplier={1.2} style={s.toolText}>
                  {r.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </Group>
      )}
    </MapPage>
  );
}

function Group(props: { title?: string; children: ReactNode }) {
  return (
    <View style={s.group}>
      {!!props.title && (
        <Text accessibilityRole="header" style={s.heading}>
          {props.title}
        </Text>
      )}
      {props.children}
    </View>
  );
}

const s = StyleSheet.create({
  pair: { flexDirection: 'row', justifyContent: 'space-evenly', flexWrap: 'wrap' },
  line: { flexDirection: 'row' },
  // Faces run closer to the edges than the words do, so four fit across.
  group: { gap: 14, marginTop: 16, marginHorizontal: -8 },
  heading: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', textAlign: 'center' },
  ready: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 16 },
  tool: { alignItems: 'center', gap: 6, paddingHorizontal: 8 },
  toolText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
    lineHeight: 19,
    textAlign: 'center',
  },
  dot: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  ring: { borderWidth: 3, borderColor: '#FFFFFF' },
  help: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 76,
    marginTop: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: '#B3311F',
  },
  helpTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', lineHeight: 26 },
  helpWhen: { color: '#FFFFFF', fontSize: 16, lineHeight: 22 },
});
