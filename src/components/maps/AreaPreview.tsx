import { StaticMapImageManager } from '@maplibre/maplibre-react-native';
import { useEffect, useState } from 'react';
import { Image, Text as RNText, useWindowDimensions, View } from 'react-native';
import { Directory, File, Paths } from '../../lib/fs';
import { Bounds, MAP_STYLE } from '../../lib/map-areas';
import { useTheme } from '../../lib/theme';
import { AppIcon } from '../ui';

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

// The map engine prints a long credit along the bottom of every picture, too wide for a card. So
// the picture is made taller, that part is cut off, and a short credit gets a strip of its own
// under the green edge.
const EXTRA = 74;
const STRIP = 18;

/** The area with a little room round it, so its green edge sits inside the part that shows. */
function padded(b: Bounds, height: number): Bounds {
  const dx = (b[2] - b[0]) * 0.08;
  const dy = (b[3] - b[1]) * ((1.16 * (height + EXTRA)) / (height - STRIP) / 2 - 0.5);
  return [b[0] - dx, b[1] - dy, b[2] + dx, b[3] + dy];
}

/** Small print the map's makers ask for. It is written out in full lower on the page. */
const CREDIT = {
  position: 'absolute',
  right: 6,
  bottom: 3,
  fontSize: 10,
  lineHeight: 13,
  color: '#14231D',
} as const;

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
  /** Not on the phone yet, so the picture isn't kept. */
  unsaved?: boolean;
}) {
  const t = useTheme();
  const { width: screen } = useWindowDimensions();
  // Exactly as wide as the card it sits in, which is half a page or less on an open Duo. The
  // guess only holds the space until the card has been measured.
  const [room, setRoom] = useState(props.width);
  const width = Math.round(room ?? Math.min(screen - 40, 560));
  const size = `_${width}x${props.height}d`;
  const key = props.bounds.join(',') + size;
  const [uri, setUri] = useState<string | undefined>(() => made.get(key));

  useEffect(() => {
    if (!room) return;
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
          bounds: padded(props.bounds, props.height),
          mapStyle: MAP_STYLE,
          width,
          height: props.height + EXTRA,
          output: 'file',
        });
        if (props.unsaved) {
          if (live) setUri(tmp);
          return;
        }
        if (!FOLDER.exists) FOLDER.create({ intermediates: true, idempotent: true });
        // Wait for it: shown too soon, the picture is blank until the app restarts.
        await new File(tmp).copy(file);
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
  }, [key, !room]);

  const tall = props.height + EXTRA;
  const edge = edgeIn(props.bounds, padded(props.bounds, props.height), width, tall);
  return (
    <View
      pointerEvents="none"
      onLayout={(e) => props.width ?? setRoom(Math.round(e.nativeEvent.layout.width))}
      style={{ height: props.height, backgroundColor: t.soft }}
    >
      {uri ? (
        <View style={{ width, height: props.height, alignSelf: 'center', overflow: 'hidden' }}>
          <View style={{ height: tall, marginTop: -(STRIP + EXTRA) / 2 }}>
            <Image source={{ uri }} style={{ width, height: tall }} />
            {/* The green edge: everything inside it is saved. */}
            <View
              style={{ position: 'absolute', ...edge, borderWidth: 3, borderColor: '#1F7A55' }}
            />
          </View>
          <RNText allowFontScaling={false} style={CREDIT}>
            © OpenStreetMap
          </RNText>
        </View>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <AppIcon name="map" size={56} color={t.good} />
        </View>
      )}
    </View>
  );
}
