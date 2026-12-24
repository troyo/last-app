// "Mark a spot": one tap saves where you're standing, one tap points you back to it.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Linking } from 'react-native';
import { pinDown, Sharp } from '../../lib/locate';
import { MyKind, savePlace, useMyPlaces } from '../../lib/my-places';
import { Tiles } from '../blocks';
import { MyPlaces } from '../MyPlaces';
import { BigAnswer, Say, ToolPage, Tips } from '../ToolPage';
import { Button, Tile } from '../ui';
import type { Art } from '../../lib/art';

const SPOTS: { kind: MyKind; name: string; title: string; art: Art }[] = [
  { kind: 'other', name: 'My spot', title: 'This spot', art: 'starpin' },
  { kind: 'car', name: 'Car', title: 'My car', art: 'car' },
  { kind: 'camp', name: 'Camp', title: 'My camp', art: 'tent' },
];
/** Rougher than this, in meters, and the arrow could lead to the wrong side of a hill. */
const SHARP = 30;
const OK = 60;

export function Mark() {
  const places = useMyPlaces();
  const [saving, setSaving] = useState<(typeof SPOTS)[number] | null>(null);
  const [fix, setFix] = useState<Sharp | null>(null);
  const [slow, setSlow] = useState(false);
  const [off, setOff] = useState(false);
  const [saved, setSaved] = useState('');

  useEffect(() => {
    if (!saving) return;
    setFix(null);
    setSlow(false);
    setOff(false);
    const timer = setTimeout(() => setSlow(true), 15000);
    const stop = pinDown(setFix, () => setOff(true));
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [saving]);

  // Saves by itself once the phone is sure. After a while, good enough will do.
  const good = !!fix && fix.off <= (slow ? OK : SHARP);
  useEffect(() => {
    if (!saving || !good || !fix) return;
    const ok = savePlace({ kind: saving.kind, name: saving.name, at: [fix.lon, fix.lat] });
    setSaving(null);
    if (ok) setSaved(saving.name);
    else Alert.alert('It didn’t save', 'Your phone may be full. Free up some space and try again.');
  }, [saving, good, fix]);

  const mark = (spot: (typeof SPOTS)[number]) => {
    const start = () => {
      setSaved('');
      setSaving(spot);
    };
    const old = places.some(
      (p) => p.kind === spot.kind && (spot.kind !== 'other' || p.name === spot.name),
    );
    // One tap must never wipe out the way back to where they really parked.
    if (!old) return start();
    Alert.alert(`Move ${spot.name} here?`, 'The arrow will lead here, not to the old spot.', [
      { text: 'Keep the old one', style: 'cancel' },
      { text: 'Move it here', onPress: start },
    ]);
  };
  const back = places.find((p) => p.name === saved);

  return (
    <ToolPage
      tips={
        <Tips
          tips={[
            'Mark it before you walk away, while you can still see it.',
            'The arrow points in a straight line. Go around water, cliffs and fences.',
            'Works with no signal. Your spots stay on this phone.',
          ]}
        />
      }
    >
      {saving ? (
        <>
          <BigAnswer
            big={off ? 'Location is off' : 'Stand still'}
            under={
              off
                ? 'Turn on Location for Last App in Settings, then try again.'
                : slow
                  ? 'Only a rough spot so far. Go outside, under open sky, with Precise Location on in Settings.'
                  : 'Finding your exact spot. It can take a minute.'
            }
          />
          {(off || slow) && (
            <Button label="Open Settings" onPress={() => Linking.openSettings().catch(() => {})} />
          )}
          <Button label="Cancel" kind="secondary" onPress={() => setSaving(null)} />
        </>
      ) : back ? (
        <>
          <BigAnswer
            big={`${back.name} is saved`}
            under="You can walk away. The arrow will bring you back."
          />
          <Button
            label="Show me the arrow"
            onPress={() => router.push({ pathname: '/closest', params: { my: back.id } })}
          />
          <Button label="Mark another" kind="secondary" onPress={() => setSaved('')} />
        </>
      ) : (
        <>
          <Say>Tap what you’re standing at. An arrow brings you back to it later.</Say>
          <Tiles>
            {SPOTS.map((spot) => (
              <Tile
                key={spot.title}
                small
                art={spot.art}
                title={spot.title}
                label={`Mark ${spot.title.toLowerCase()}`}
                onPress={() => mark(spot)}
              />
            ))}
          </Tiles>
        </>
      )}
      {!saving && places.length > 0 && <MyPlaces me={null} />}
    </ToolPage>
  );
}
