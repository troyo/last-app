// Browser preview version: the pictures by address.
import { Asset } from 'expo-asset';
import type { WelcomeArt } from './welcome-page';

const at = (mod: number) => new URL(Asset.fromModule(mod).uri, location.href).href;

export async function loadWelcomeArt(): Promise<WelcomeArt> {
  return {
    night: at(require('../../assets/open/night.jpg')),
    sunrise: at(require('../../assets/open/dawn.jpg')),
    card: at(require('../../assets/home/late.jpg')),
    flame: at(require('../../assets/open/flame.png')),
    guides: at(require('../../assets/welcome/guides.jpg')),
    step: at(require('../../assets/welcome/step.jpg')),
    maps: [
      at(require('../../assets/welcome/map-school.jpg')),
      at(require('../../assets/welcome/map-work.jpg')),
      at(require('../../assets/welcome/map-home.jpg')),
    ],
  };
}
