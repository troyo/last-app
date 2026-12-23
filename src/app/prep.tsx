import { Redirect } from 'expo-router';

// The old "Get ready" page. Everything on it is on the Prep tab now.
export default function OldPrep() {
  return <Redirect href="/my-plan" />;
}
