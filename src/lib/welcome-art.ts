// The welcome's pictures as text, so its page can be drawn with no internet and no file access.
import { Asset } from 'expo-asset';
import { File } from './fs';
import type { WelcomeArt } from './welcome-page';

const ART = {
  night: require('../../assets/open/night.jpg'),
  sunrise: require('../../assets/open/dawn.jpg'),
  card: require('../../assets/home/late.jpg'),
  flame: require('../../assets/open/flame.png'),
  guides: require('../../assets/welcome/guides.jpg'),
  step: require('../../assets/welcome/step.jpg'),
  school: require('../../assets/welcome/map-school.jpg'),
  work: require('../../assets/welcome/map-work.jpg'),
  home: require('../../assets/welcome/map-home.jpg'),
};

async function read(mod: number, kind = 'jpeg') {
  const asset = await Asset.fromModule(mod).downloadAsync();
  if (!asset.localUri) throw new Error('missing picture');
  return `data:image/${kind};base64,${await new File(asset.localUri).base64()}`;
}

let loading: Promise<WelcomeArt> | null = null;

/** Read them once. Called as someone taps Buy too, so they're ready when the store says yes. */
export function loadWelcomeArt(): Promise<WelcomeArt> {
  loading ??= readAll().catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
}

async function readAll(): Promise<WelcomeArt> {
  const a = ART;
  const [night, sunrise, card, flame, guides, step, school, work, home] = await Promise.all([
    read(a.night),
    read(a.sunrise),
    read(a.card),
    read(a.flame, 'png'),
    read(a.guides),
    read(a.step),
    read(a.school),
    read(a.work),
    read(a.home),
  ]);
  return { night, sunrise, card, flame, guides, step, maps: [school, work, home] };
}
