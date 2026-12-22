// A link to a page this version doesn't have, most likely because the app needs an update.
import { router } from 'expo-router';
import { Linking } from 'react-native';
import { SceneButton } from '../components/Scene';
import { NightPage } from '../components/circle/parts';
import { APP_LINK } from '../lib/share';

const home = () => router.replace('/');

export default function NotFound() {
  return (
    <NightPage
      title={'This link needs\na newer version'}
      lead={'Update Last App, then\ntap the link again.'}
      onBack={home}
      footer={
        <>
          <SceneButton
            label="Update the app"
            onPress={() => Linking.openURL(APP_LINK).catch(() => {})}
          />
          <SceneButton label="Go to Home" kind="quiet" onPress={home} />
        </>
      }
    />
  );
}
