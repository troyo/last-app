import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';
import { planPins } from '../../lib/family';

// The family plan on the map: a red dot for each meeting place and a blue one for each home
// that has a pin. They come from the plan saved on this phone, so they show with no signal.
export function FamilyPins({ labels }: { labels: boolean }) {
  const data = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: planPins().map((p) => ({
        type: 'Feature' as const,
        properties: { name: p.name, kind: p.kind },
        geometry: { type: 'Point' as const, coordinates: [p.lon, p.lat] },
      })),
    }),
    [],
  );
  if (!data.features.length) return null;
  return (
    <GeoJSONSource id="family-pins" data={data}>
      <Layer
        id="family-pins-dot"
        type="circle"
        paint={{
          'circle-color': ['match', ['get', 'kind'], 'meet', '#E03A40', '#1A56DB'],
          'circle-radius': 11,
          'circle-stroke-color': '#FFFFFF',
          'circle-stroke-width': 3,
        }}
      />
      {labels && (
        <Layer
          id="family-pins-name"
          type="symbol"
          layout={{
            'text-field': ['get', 'name'],
            'text-font': ['Noto Sans Bold'],
            'text-size': 13,
            'text-anchor': 'top',
            'text-offset': [0, 1.1],
            'text-max-width': 9,
            'text-allow-overlap': true,
          }}
          paint={{ 'text-color': '#14231D', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 }}
        />
      )}
    </GeoJSONSource>
  );
}
