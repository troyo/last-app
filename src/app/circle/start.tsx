// Building a trusted circle: what it is, where home is, your first name, and who's in it. One
// question a page. `at` opens one of them by itself: 'people' to add someone, 'home' to move.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { Explainer } from '../../components/circle/Explainer';
import { HomeSteps } from '../../components/circle/HomeSteps';
import { NameStep } from '../../components/circle/NameStep';
import { Face, MapWindow, NightPage } from '../../components/circle/parts';
import { PickPeople } from '../../components/circle/PickPeople';
import { SceneButton } from '../../components/Scene';
import { goBack } from '../../components/ScenePage';
import { addPeople, getCircle, namesOf, Person, saveCircle } from '../../lib/circle';
import { syncCircle } from '../../lib/circle-share';
import { invitePeople, Sent } from '../../lib/circle-text';

type Step = 'intro' | 'home' | 'name' | 'people' | 'sent';

export default function StartCircle() {
  const { at } = useLocalSearchParams<{ at?: Step }>();
  const [step, setStep] = useState<Step>(() => at ?? (getCircle().seen ? 'home' : 'intro'));
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<Sent | null>(null);

  const keep = (change: Parameters<typeof saveCircle>[0]) => {
    if (saveCircle(change)) return true;
    Alert.alert('It didn’t save', 'Your phone may be full. Free up some space and try again.');
    return false;
  };
  const toCircle = () => (at && router.canGoBack() ? router.back() : router.replace('/circle'));

  if (step === 'intro')
    return (
      <Explainer
        onDone={() => keep({ seen: true }) && setStep('home')}
        onSkip={() => {
          keep({ seen: true });
          goBack();
        }}
      />
    );
  if (step === 'home')
    return (
      <HomeSteps
        title="Where’s your home?"
        lead={'This is the pin your\ntrusted circle will see.'}
        skip="Not now"
        old={getCircle().home}
        onBack={goBack}
        onDone={(home) => {
          if (home && !keep({ home })) return;
          if (at) {
            syncCircle();
            return goBack();
          }
          setStep('name');
        }}
      />
    );
  if (step === 'name')
    return (
      <NameStep
        lead={'It goes on your invites.\nNext, tap Continue to pick your people.'}
        onBack={() => setStep('home')}
        onDone={(name) => keep({ name }) && setStep('people')}
      />
    );
  if (step === 'people')
    return (
      <PickPeople
        busy={busy}
        onBack={() => (at ? goBack() : setStep('name'))}
        onLater={(people) => {
          if (people.length) addPeople(people);
          toCircle();
        }}
        onInvite={async (people) => {
          setBusy(true);
          const added = addPeople(people);
          const res = await invitePeople(added.map((p) => p.id));
          setBusy(false);
          setSent(res);
          setStep('sent');
        }}
      />
    );
  return <InvitesSent sent={sent!} onCircle={toCircle} onMore={() => setStep('people')} />;
}

function InvitesSent(props: { sent: Sent; onCircle: () => void; onMore: () => void }) {
  const { sent, left, why } = props.sent;
  const faces = [...sent, ...left].slice(0, 3);
  const one = sent.length === 1;
  const them = (p: Person[]) => namesOf(p, 3);
  const title = sent.length
    ? one
      ? 'Your invite is sent'
      : 'Your invites\nare sent'
    : 'They’re saved';
  const lead = !sent.length
    ? why === 'offline'
      ? 'There’s no internet right now. Your circle is on your phone, ready to invite when it’s back.'
      : 'No invites went out yet. Send them anytime from your circle.'
    : left.length
      ? `${them(left)} ${left.length === 1 ? 'isn’t' : 'aren’t'} invited yet. You can do that from your circle.`
      : one
        ? `${them(sent)} shows up on your map after joining.`
        : 'Each person shows up\non your map after joining.';
  return (
    <NightPage
      title={title}
      lead={lead}
      art={
        <MapWindow>
          {faces.map((p, i) => (
            <Face
              key={p.id}
              person={p}
              size={52}
              style={{
                position: 'absolute',
                left: [80, 26, 124][i],
                top: [74, 40, 118][i],
                borderWidth: 3,
                borderColor: '#FFFFFF',
              }}
            />
          ))}
        </MapWindow>
      }
      footer={
        <>
          <SceneButton label="See my circle" onPress={props.onCircle} />
          <SceneButton label="Invite more people" kind="quiet" onPress={props.onMore} />
        </>
      }
    />
  );
}
