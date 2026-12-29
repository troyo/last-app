// The streets under the circle's pins. Online, or inside a map saved on this phone, it's the real
// map. With neither it's a plain background, never a pretend map.
import { Camera, Map } from '@maplibre/maplibre-react-native';
import { StyleSheet, Text as RNText, View } from 'react-native';
import { useSignal } from '../../lib/circle-share';
import type { View as MapView } from '../../lib/circle-map';
import { BLANK_STYLE, MAP_STYLE } from '../../lib/map-areas';
import { useAreas } from '../../lib/offline-maps';

/** Laid over the map, so a map saved for no signal gets it too. */
const DUSK = 'rgba(8,30,66,0.8)';

export function Streets(props: {
  view: MapView;
  /** Under the circle's pins: the same streets after dark. */
  dusk?: boolean;
  /** Lets them move it, and says where its middle is when they stop. */
  onMove?: (middle: [number, number]) => void;
}) {
  const { view, onMove } = props;
  const [lon, lat] = view.center;
  const { areas } = useAreas();
  const signal = useSignal();
  const saved = areas.some(
    ({ state, bounds: b }) =>
      state === 'done' && lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3],
  );
  const real = signal || saved;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={onMove ? 'auto' : 'none'}>
      <Map
        style={{ flex: 1 }}
        mapStyle={real ? MAP_STYLE : BLANK_STYLE}
        logo={false}
        attribution={false}
        compass={false}
        touchRotate={false}
        touchPitch={false}
        dragPan={!!onMove}
        touchZoom={!!onMove}
        doubleTapZoom={!!onMove}
        onRegionDidChange={(e) => {
          const { center, userInteraction } = e.nativeEvent;
          if (userInteraction) onMove?.([center[0], center[1]]);
        }}
      >
        {/* Free to move, it only starts here. Held still, it goes wherever the pins need it. */}
        {onMove ? (
          <Camera initialViewState={view} maxZoom={18} />
        ) : (
          <Camera center={view.center} zoom={view.zoom} duration={0} />
        )}
      </Map>
      {props.dusk && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: DUSK }]} />
      )}
      {real && (
        <RNText allowFontScaling={false} style={[s.credit, props.dusk && { color: '#FFFFFF' }]}>
          © OpenStreetMap
        </RNText>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  // Small print the map's makers ask for.
  credit: { position: 'absolute', left: 8, bottom: 4, fontSize: 10, color: '#14231D' },
});
