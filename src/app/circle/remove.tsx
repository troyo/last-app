// Taking someone out: pick who, then make sure. From someone's own page it goes straight to
// "Remove Marcus?".
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import {
  Face,
  MapPage,
  PersonRow,
  Quiet,
  RedButton,
  Says,
  Title,
} from '../../components/circle/parts';
import { goBack } from '../../components/ScenePage';
import { byDistance, firstName, Person, removePerson, useCircle } from '../../lib/circle';
import { syncCircle } from '../../lib/circle-share';

export default function RemoveSomeone() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const c = useCircle();
  // Kept here, so the page doesn't change under them while it slides away.
  const [who, setWho] = useState<Person | undefined>(() => c.people.find((p) => p.id === id));

  if (!who)
    return (
      <MapPage footer={<Quiet label="Never mind" onPress={goBack} />}>
        <Title>{'Who do you\nwant to remove?'}</Title>
        {byDistance(c.people, c.home).map((p) => (
          <PersonRow
            key={p.id}
            lead={<Face person={p} />}
            title={firstName(p.name)}
            onPress={() => setWho(p)}
          />
        ))}
      </MapPage>
    );
  const name = firstName(who.name);
  return (
    <MapPage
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
      <View style={{ alignItems: 'center', gap: 14, paddingTop: 40 }}>
        <Face person={who} size={96} />
        <Title>{`Remove ${name}?`}</Title>
        <Says middle>
          {who.state === 'in'
            ? 'You won’t see each\nother’s homes anymore.'
            : 'The invite you sent stops working.'}
        </Says>
        <Says middle>{`You can invite ${name} again anytime.`}</Says>
      </View>
    </MapPage>
  );
}
