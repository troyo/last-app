// Taking someone out: pick who, then make sure. From someone's own page it goes straight to
// "Remove Marcus?".
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBook } from '../../components/Book';
import { Faces } from '../../components/circle/Faces';
import { Face, MapPage, Quiet, RedButton, Says, Title } from '../../components/circle/parts';
import { goBack } from '../../components/ScenePage';
import { byDistance, firstName, Person, removePerson, useCircle } from '../../lib/circle';
import { syncCircle } from '../../lib/circle-share';

export default function RemoveSomeone() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const c = useCircle();
  const { width } = useWindowDimensions();
  const book = useBook();
  const insets = useSafeAreaInsets();
  // Kept here, so the page doesn't change under them while it slides away.
  const [who, setWho] = useState<Person | undefined>(() => c.people.find((p) => p.id === id));

  if (!who)
    return (
      <MapPage footer={<Quiet label="Never mind" onPress={goBack} />}>
        <Title>{'Who do you\nwant to remove?'}</Title>
        <View style={{ marginTop: 18, marginHorizontal: -8 }}>
          <Faces
            tap
            minus
            people={byDistance(c.people, c.home)}
            tile={Math.floor(
              Math.min(112, ((book ? width / 2 : width - insets.left) - insets.right - 28) / 4),
            )}
            size={60}
            onPerson={setWho}
          />
        </View>
      </MapPage>
    );
  const name = firstName(who.name);
  return (
    <MapPage
      middle
      footer={
        <>
          <RedButton
            label={`Remove ${name}`}
            onPress={() => {
              removePerson(who.id);
              syncCircle();
              router.dismissTo('/circle');
            }}
          />
          <Quiet label={`Keep ${name}`} onPress={() => (id ? goBack() : setWho(undefined))} />
        </>
      }
    >
      <View style={{ alignItems: 'center', gap: 14 }}>
        <Face person={who} size={112} style={{ borderWidth: 4, borderColor: '#FFFFFF' }} />
        <Title>{`Remove ${name}?`}</Title>
        <Says>
          {who.state === 'in'
            ? 'You won’t see each\nother’s homes anymore.'
            : 'The invite you sent stops working.'}
        </Says>
        <Says>{`You can invite ${name} again anytime.`}</Says>
      </View>
    </MapPage>
  );
}
