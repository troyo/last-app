// "Save a place": home, the car, a campsite. What it is, where it is, done. The arrow on Closest
// help takes you back to it with no signal and no map.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ComponentRef, useEffect, useRef, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { Choice, FLOAT_BAR, FloatBar, Heading, Rows, Tiles } from '../components/blocks';
import { Book, BookPage, useBook } from '../components/Book';
import { KeyboardPage, useBoxInView } from '../components/KeyboardPage';
import { Button, ColorIcon, Text, Tile } from '../components/ui';
import { closestFirst } from '../lib/area-names';
import { pinDown, Sharp } from '../lib/locate';
import {
  artOf,
  getMyPlaces,
  MY_KINDS,
  MyKind,
  removePlace,
  sameAs,
  savePlace,
  setPickedSpot,
  usePickedSpot,
} from '../lib/my-places';
import { useAreas } from '../lib/offline-maps';
import { useTheme } from '../lib/theme';
import { TypeBox } from '../components/TypeBox';

type LonLat = [number, number];
type Where = 'here' | 'map' | 'same';

/** A spot rougher than this (in meters) could send someone to the wrong block. */
const SHARP = 60;
const feet = (m: number) => Math.max(20, Math.round((m * 3.28) / 10) * 10);

export default function SavePlace() {
  const t = useTheme();
  const book = useBook();
  // `id` changes one that's saved. `lon` and `lat` come from a pin put on a map.
  const params = useLocalSearchParams<{ id?: string; lon?: string; lat?: string }>();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const boxes = useBoxInView(scroller, FLOAT_BAR);
  const [old] = useState(() => getMyPlaces().find((p) => p.id === params.id));
  const [kind, setKind] = useState<MyKind | null>(old?.kind ?? null);
  const [name, setName] = useState(old?.kind === 'other' ? old.name : '');

  const fromMap: LonLat | null =
    params.lon && params.lat ? [Number(params.lon), Number(params.lat)] : null;
  const picked = usePickedSpot() ?? fromMap;
  const [where, setWhere] = useState<Where | null>(old ? 'same' : fromMap ? 'map' : null);
  // A pin left over from last time must not come back.
  useEffect(() => () => setPickedSpot(null), []);

  // Looks for them only while "Where I am now" is the answer, sharper and sharper.
  const [fix, setFix] = useState<Sharp | null>(null);
  const [off, setOff] = useState(false);
  const [slow, setSlow] = useState(false);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    if (where !== 'here') return;
    setFix(null);
    setOff(false);
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), 20000);
    const stop = pinDown(setFix, () => setOff(true));
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [where, again]);
  const sharp = !!fix && fix.off <= SHARP;

  const maps = useAreas().areas.filter((a) => a.state === 'done');
  const pickOnMap = () => {
    setWhere('map');
    const area = closestFirst(maps, fix ? [fix.lon, fix.lat] : null)[0];
    router.push({
      pathname: '/map-view',
      params: { area: area.id, pick: '1', ...(fix && { fromLon: fix.lon, fromLat: fix.lat }) },
    });
  };

  const title =
    kind === 'other' ? name.trim() : (MY_KINDS.find((k) => k.kind === kind)?.name ?? '');
  const at: LonLat | null =
    where === 'same' && old
      ? [old.lon, old.lat]
      : where === 'map'
        ? picked
        : sharp
          ? [fix.lon, fix.lat]
          : null;
  const moves = !old && !!kind && !!title && !!sameAs(kind, title);
  const note = !kind
    ? 'Pick what it is'
    : !title
      ? 'Give it a name'
      : !where
        ? 'Pick where it is'
        : !at
          ? where === 'map'
            ? 'Put the pin on the map'
            : off
              ? 'Location is off'
              : 'Finding your exact spot'
          : moves
            ? `This moves ${title} to the new spot`
            : undefined;

  // Read here, not inside the taps below: with nothing saved yet there is no `old` to read from.
  const oldId = old?.id;
  const oldName = old?.name ?? '';
  const save = () => {
    if (!kind || !title || !at) return;
    if (!savePlace({ id: oldId, kind, name: title, at }))
      return Alert.alert(
        'It didn’t save',
        'Your phone may be full. Free up some space and try again.',
      );
    router.back();
  };
  const remove = () =>
    Alert.alert(`Delete ${oldName}?`, 'The arrow won’t take you there anymore.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (oldId) removePlace(oldId);
          router.back();
        },
      },
    ]);

  const hereWords = off
    ? 'Location is off for Last App'
    : sharp
      ? fix.off
        ? `Found you, to within about ${feet(fix.off)} feet`
        : 'Found you'
      : slow
        ? 'Only a rough spot so far. Go outside, where you can see the sky'
        : 'Finding your exact spot. Stand still';

  const what = (
    <>
      {!old && (
        <>
          <Heading>What is it?</Heading>
          <Tiles>
            {MY_KINDS.map((k) => (
              <Tile
                key={k.kind}
                small
                art={k.art}
                title={k.name}
                label={`${k.name}${kind === k.kind ? ', picked' : ''}`}
                onPress={() => {
                  setKind(k.kind);
                  // You save a car or a camp when you leave it. Home could be miles away, so ask.
                  if (!where && (k.kind === 'car' || k.kind === 'camp')) setWhere('here');
                }}
                style={{
                  borderWidth: 3,
                  borderColor: kind === k.kind ? t.accent : 'transparent',
                }}
              />
            ))}
          </Tiles>
        </>
      )}
      {kind === 'other' && (
        <>
          <Heading>What do you call it?</Heading>
          <TypeBox
            value={name}
            onChangeText={setName}
            maxLength={28}
            placeholder="Such as boat ramp or hotel"
            placeholderTextColor={t.muted}
            returnKeyType="done"
            clearButtonMode="while-editing"
            accessibilityLabel="Name of the place"
            style={[s.name, { color: t.text, backgroundColor: t.card, borderColor: t.cardEdge }]}
          />
        </>
      )}
    </>
  );
  const whereIs = (
    <>
      <Heading>Where is it?</Heading>
      <Rows>
        {[
          ...(old
            ? [
                <Choice
                  key="same"
                  title="Where it is now"
                  sub="Keep the same spot"
                  on={where === 'same'}
                  onPress={() => setWhere('same')}
                />,
              ]
            : []),
          <Choice
            key="here"
            title="Right where I’m standing"
            sub={where === 'here' ? hereWords : 'Your phone finds you with no signal'}
            on={where === 'here'}
            onPress={() => (where === 'here' && !sharp ? setAgain(again + 1) : setWhere('here'))}
          />,
          ...(maps.length || where === 'map'
            ? [
                <Choice
                  key="map"
                  title="Somewhere on my map"
                  sub={
                    where === 'map' && picked
                      ? 'Pin placed. Tap to move it'
                      : 'Put a pin on a map you saved'
                  }
                  on={where === 'map'}
                  onPress={maps.length ? pickOnMap : () => setWhere('map')}
                />,
              ]
            : []),
        ]}
      </Rows>
      {where === 'here' && (off || (slow && !sharp)) && (
        <>
          {!off && (
            <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
              Still rough outside? Turn on Precise Location for Last App in Settings.
            </Text>
          )}
          <Button label="Open Settings" kind="secondary" onPress={() => Linking.openSettings()} />
        </>
      )}
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>Kept on this phone only.</Text>
      {old && <Button label="Delete this place" kind="danger" onPress={remove} />}
    </>
  );
  const head = <Stack.Screen options={{ title: old ? `Change ${old.name}` : 'Save a place' }} />;
  const label = title ? `Save ${title}` : 'Save';
  const cant = !kind || !title || !at;

  // Open like a book: what it is on the left page, where it is and Save on the right.
  if (book)
    return (
      <>
        {head}
        <Book
          left={
            <BookPage
              safe={false}
              automaticallyAdjustKeyboardInsets
              contentContainerStyle={{ gap: 12 }}
            >
              {what}
              {old && (
                <View style={{ alignItems: 'center', gap: 10, paddingTop: 30 }}>
                  <ColorIcon name={artOf(old)} size={150} />
                  <Heading>{old.name}</Heading>
                </View>
              )}
            </BookPage>
          }
          right={
            <BookPage safe={false} contentContainerStyle={{ gap: 12 }}>
              {whereIs}
              {!!note && <Text style={[s.note, { color: t.text }]}>{note}</Text>}
              <Button label={label} disabled={cant} onPress={save} />
            </BookPage>
          }
        />
      </>
    );

  return (
    <KeyboardPage>
      {head}
      <View ref={boxes.frame} collapsable={false} style={{ flex: 1 }} onFocus={boxes.onFocus}>
        <ScrollView
          bounces={false}
          contentContainerStyle={s.wrap}
          ref={scroller}
          onScroll={boxes.onScroll}
          scrollEventThrottle={32}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          {what}
          {whereIs}
        </ScrollView>
        <FloatBar label={label} note={note} disabled={cant} onPress={save} />
      </View>
    </KeyboardPage>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 18, paddingTop: 6, gap: 12, paddingBottom: FLOAT_BAR + 30 },
  note: { fontSize: 17, fontWeight: '800', lineHeight: 23 },
  name: { height: 56, borderRadius: 18, borderWidth: 1, paddingHorizontal: 16, fontSize: 18 },
});
