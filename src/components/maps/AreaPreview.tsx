import { Camera, GeoJSONSource, Layer, Map } from '@maplibre/maplibre-react-native';
import { View } from 'react-native';
import { Bounds, MAP_STYLE, outlineOf } from '../../lib/map-areas';

// A still picture of one downloaded map, for the Maps page. It draws from what is already
// saved on the phone, can't be moved, and a tap on it opens the full map.
export function AreaPreview(props: { bounds: Bounds; height: number }) {
  return (
    <View pointerEvents="none" style={{ height: props.height }}>
      <Map
        style={{ flex: 1 }}
        mapStyle={MAP_STYLE}
        logo={false}
        attribution={false}
        compass={false}
        dragPan={false}
        touchZoom={false}
        doubleTapZoom={false}
        doubleTapHoldZoom={false}
        touchRotate={false}
        touchPitch={false}
      >
        <Camera
          initialViewState={{
            bounds: props.bounds,
            padding: { top: 12, right: 12, bottom: 12, left: 12 },
          }}
        />
        <GeoJSONSource id="preview-edge" data={outlineOf(props.bounds)}>
          <Layer
            id="preview-edge-line"
            type="line"
            paint={{ 'line-color': '#1F7A55', 'line-width': 3 }}
          />
        </GeoJSONSource>
      </Map>
    </View>
  );
}
