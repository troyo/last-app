// Makes the meeting-place picture for a group text. A screen that sends plan texts mounts
// <PlanPictureHost /> (it draws off to the side, where nobody sees it) and the send code calls
// planPicture() to get an image file. The map comes from MapLibre: live with internet, or
// from a saved offline map. With neither, the picture still goes with a plain panel and the pin.
import { StaticMapImageManager } from '@maplibre/maplibre-react-native';
import { ComponentRef, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { getFamily, hasPin } from '../lib/family';
import { MAP_STYLE } from '../lib/map-areas';
import { PLAN_PICTURE, PlanPictureCard } from './PlanPictureCard';

let maker: (() => Promise<string | undefined>) | null = null;

/** An image file of the meeting place on a map, or nothing when the plan has no pinned place. */
export const planPicture = (): Promise<string | undefined> =>
  maker ? maker().catch(() => undefined) : Promise.resolve(undefined);

const within = <T,>(job: Promise<T>, ms: number, or: T) =>
  Promise.race([job, new Promise<T>((r) => setTimeout(() => r(or), ms))]);

export function PlanPictureHost() {
  const shot = useRef<ComponentRef<typeof View>>(null);
  const [pic, setPic] = useState<{ map: string; place: string; group: string } | null>(null);
  const drawn = useRef<(() => void) | null>(null);

  useEffect(() => {
    const mine = async () => {
      const f = getFamily();
      const first = hasPin(f.nearPin);
      const pin = first ? f.nearPin : hasPin(f.farPin) ? f.farPin : undefined;
      if (!pin) return undefined;
      const place = (first ? f.near : f.far).split(/\s[—-]\s|,/)[0].trim() || 'Our meeting place';
      const map = await within(
        StaticMapImageManager.createImage({
          mapStyle: MAP_STYLE,
          center: [pin.lon, pin.lat],
          zoom: 15,
          width: PLAN_PICTURE.width,
          height: PLAN_PICTURE.map,
          output: 'base64',
          logo: false,
        }).catch(() => ''),
        8000,
        '',
      );
      // Wait for the map to be painted into the hidden card before taking the picture.
      const painted = new Promise<void>((r) => {
        drawn.current = r;
        setTimeout(r, map ? 2500 : 250);
      });
      setPic({ map, place, group: f.name?.trim() ?? '' });
      await painted;
      await new Promise((r) => setTimeout(r, 120));
      if (!shot.current) return undefined;
      return captureRef(shot.current, { format: 'png', quality: 1, result: 'tmpfile' });
    };
    maker = mine;
    return () => {
      if (maker === mine) maker = null;
    };
  }, []);

  return (
    <View
      style={s.offscreen}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View ref={shot} collapsable={false}>
        {pic && <PlanPictureCard {...pic} onMap={() => drawn.current?.()} />}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  offscreen: { position: 'absolute', left: -2000, top: 0 },
});
