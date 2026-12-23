// Building a trusted circle: what it is, where home is, your first name, and who's in it. One
// question a page. `at` opens one of them by itself: 'people' to add someone, 'home' to move.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { Explainer } from '../../components/circle/Explainer';
import { HomeSteps } from '../../components/circle/HomeSteps';
import { Invited } from '../../components/circle/Invited';
import { NameStep } from '../../components/circle/NameStep';
import { PickPeople } from '../../components/circle/PickPeople';
import { goBack } from '../../components/ScenePage';
import { addPeople, getCircle, saveCircle, useCircle } from '../../lib/circle';
import { syncCircle } from '../../lib/circle-share';
import { invitePeople } from '../../lib/circle-text';

type Step = 'intro' | 'home' | 'name' | 'people' | 'sent';

export default function StartCircle() {
  const { at } = useLocalSearchParams<{ at?: Step }>();
  const [step, setStep] = useState<Step>(() => at ?? (getCircle().seen ? 'home' : 'intro'));
  const [busy, setBusy] = useState(false);
  const [ids, setIds] = useState<string[]>([]);
  const circle = useCircle();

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
          const { why } = await invitePeople(added.map((p) => p.id));
          setBusy(false);
          if (why === 'offline')
            Alert.alert('No internet right now', 'They’re saved. Invite them when you’re online.');
          setIds((was) => [...was, ...added.map((p) => p.id)]);
          setStep('sent');
        }}
      />
    );
  return <Invited circle={circle} ids={ids} onDone={toCircle} onMore={() => setStep('people')} />;
}
