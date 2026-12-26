// Browser stand-in for the map, used ONLY for previewing the app during development. The map
// engine needs a phone. A test page can hand over a real map picture with the box it covers.
import { Image, StyleSheet, View } from 'react-native';
import { placeOn, View as MapView } from '../../lib/circle-map';
import { useState } from 'react';

const DUSK = 'rgba(8,30,66,0.8)';

type Shot = { uri: string; box: [number, number, number, number] };

export function Streets(props: {
  view: MapView;
  dusk?: boolean;
  onMove?: (middle: [number, number]) => void;
}) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const shot = (globalThis as { __map?: Shot }).__map;
  const { width, height } = size;
  const a = shot && placeOn([shot.box[0], shot.box[3]], props.view, width, height);
  const b = shot && placeOn([shot.box[2], shot.box[1]], props.view, width, height);
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: '#E4EBE7', overflow: 'hidden' }]}
      onLayout={(e) => setSize(e.nativeEvent.layout)}
    >
      {!!a && !!b && !!width && (
        <Image
          source={{ uri: shot!.uri }}
          resizeMode="stretch"
          style={{ position: 'absolute', left: a.x, top: a.y, width: b.x - a.x, height: b.y - a.y }}
        />
      )}
      {props.dusk && <View style={[StyleSheet.absoluteFill, { backgroundColor: DUSK }]} />}
    </View>
  );
}
