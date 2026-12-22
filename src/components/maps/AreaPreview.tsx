import { StaticMapImageManager } from '@maplibre/maplibre-react-native';
import { useEffect, useState } from 'react';
import { Image, useWindowDimensions, View } from 'react-native';
import { Directory, File, Paths } from '../../lib/fs';
import { Bounds, MAP_STYLE } from '../../lib/map-areas';
import { useTheme } from '../../lib/theme';
import { AppIcon, Text } from '../ui';

// A still picture of one downloaded map, for the Maps page. It used to be a live map,
// which made the Maps tab slow to open. Now the picture is made once from what is saved on
// the phone, kept as a file, and shown instantly after that. A tap on it opens the full map.

const FOLDER = new Directory(Paths.document, 'map-pictures');
const fileFor = (b: Bounds, size = '') =>
  new File(
    FOLDER,
    `${b
      .map((n) => n.toFixed(4))
      .join('_')
      .replace(/[^0-9_-]/g, 'p')}${size}.png`,
  );

// Pictures already made this session, so switching maps never waits.
const made = new Map<string, string>();

/** The area with a little room round it, so its green edge sits inside the picture. */
function padded(b: Bounds): Bounds {
  const dx = (b[2] - b[0]) * 0.08;
  const dy = (b[3] - b[1]) * 0.08;
  return [b[0] - dx, b[1] - dy, b[2] + dx, b[3] + dy];
}

const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

/** Where the area lands inside a picture of `view` that is w x h: the green edge. */
function edgeIn(area: Bounds, view: Bounds, w: number, h: number) {
  const spanX = ((view[2] - view[0]) * Math.PI) / 180;
  const spanY = mercY(view[3]) - mercY(view[1]);
  const scale = Math.min(w / spanX, h / spanY);
  const cx = ((view[0] + view[2]) / 2) * (Math.PI / 180);
  const cy = (mercY(view[1]) + mercY(view[3])) / 2;
  const x = (lon: number) => w / 2 + ((lon * Math.PI) / 180 - cx) * scale;
  const y = (lat: number) => h / 2 - (mercY(lat) - cy) * scale;
  return {
    left: x(area[0]),
    top: y(area[3]),
    width: x(area[2]) - x(area[0]),
    height: y(area[1]) - y(area[3]),
  };
}

export function AreaPreview(props: {
  bounds: Bounds;
  height: number;
  /** For a small tile: its exact width. Left out, it fills the page. */
  width?: number;
  /** Not on the phone yet: no "Works offline" badge, and the picture isn't kept. */
  unsaved?: boolean;
}) {
  const t = useTheme();
  const { width: screen } = useWindowDimensions();
  // The card is about as wide as the page; Duo's book layout uses half of a wide screen.
  const width = Math.round(props.width ?? Math.min(screen - 40, 560));
  const size = props.width ? `_${width}x${props.height}` : '';
  const key = props.bounds.join(',') + size;
  const [uri, setUri] = useState<string | undefined>(() => made.get(key));

  useEffect(() => {
    if (made.has(key)) return setUri(made.get(key));
    let live = true;
    (async () => {
      const file = fileFor(props.bounds, size);
      if (file.exists) {
        made.set(key, file.uri);
        if (live) setUri(file.uri);
        return;
      }
      try {
        const tmp = await StaticMapImageManager.createImage({
          bounds: padded(props.bounds),
          mapStyle: MAP_STYLE,
          width,
          height: props.height,
          output: 'file',
        });
        if (props.unsaved) {
          if (live) setUri(tmp);
          return;
        }
        if (!FOLDER.exists) FOLDER.create({ intermediates: true, idempotent: true });
        new File(tmp).copy(file);
        made.set(key, file.uri);
        if (live) setUri(file.uri);
      } catch {
        // No picture this time (say, the map engine is busy): the plain panel stays.
      }
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const edge = edgeIn(props.bounds, padded(props.bounds), width, props.height);
  return (
    <View pointerEvents="none" style={{ height: props.height, backgroundColor: t.soft }}>
      {uri ? (
        <View style={{ width, height: props.height, alignSelf: 'center' }}>
          <Image source={{ uri }} style={{ width, height: props.height }} />
          {/* The green edge: everything inside it is saved. */}
          <View style={{ position: 'absolute', ...edge, borderWidth: 3, borderColor: '#1F7A55' }} />
        </View>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <AppIcon name="map" size={56} color={t.good} />
        </View>
      )}
      {/* Says plainly that this one is on the phone. A small tile says it underneath. */}
      {!props.width && (
        <View style={{ position: 'absolute', left: 12, top: 12 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              backgroundColor: '#FFFFFF',
              borderRadius: 12,
              paddingHorizontal: 10,
              paddingVertical: 5,
            }}
          >
            <AppIcon name="offline-pin" size={17} color="#0B6B4F" />
            <Text style={{ color: '#0B6B4F', fontSize: 15, fontWeight: '800' }}>Works offline</Text>
          </View>
        </View>
      )}
    </View>
  );
}
