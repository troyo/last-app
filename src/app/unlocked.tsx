// The welcome on its own, opened by the link lastapp://unlocked. The real one plays inside the
// paywall after buying, where it can't be seen twice; this is how we check it on a phone.
import { Stack, useRouter } from 'expo-router';
import { Welcome } from '../components/Welcome';
import { usePlan } from '../lib/purchases';

export default function UnlockedPage() {
  const router = useRouter();
  const plan = usePlan();
  return (
    <>
      <Stack.Screen options={{ headerShown: false, animation: 'fade' }} />
      <Welcome
        plan={plan.kind === 'lifetime' ? 'Lifetime' : 'Unlimited'}
        line={
          plan.kind === 'free' || plan.kind === 'medium'
            ? 'This plays when you start Unlimited.'
            : 'Everything is unlocked.'
        }
        button="Close"
        onDone={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
    </>
  );
}
