import { GeoJSONSource, Images, Layer } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';
import type { MyPlace } from '../../lib/my-places';
import { Place, toFeatures } from '../../lib/places-db';

/* eslint-disable @typescript-eslint/no-require-imports */
const PINS = {
  'pin-hospital': require('../../../assets/map/pin-hospital.png'),
  'pin-clinic': require('../../../assets/map/pin-clinic.png'),
  'pin-shelter': require('../../../assets/map/pin-shelter.png'),
  'pin-water': require('../../../assets/map/pin-water.png'),
  'pin-fire': require('../../../assets/map/pin-fire.png'),
  'pin-police': require('../../../assets/map/pin-police.png'),
  'pin-pharmacy': require('../../../assets/map/pin-pharmacy.png'),
  stripes: require('../../../assets/map/stripes.png'),
};
/* eslint-enable @typescript-eslint/no-require-imports */

type Press = { nativeEvent: { features: GeoJSON.Feature[] } };

/** The pictures the pins and the "not saved" stripes are drawn with. */
export const MapPictures = () => <Images images={PINS} />;

/**
 * The places on a map, each a round picture pin: small ones to choose from, and big ones with
 * their names for the closest help or the one picked. Never numbered bubbles, which say nothing
 * about where to go. `labels` is off on the plain map, which has no letters to draw words with.
 */
export function PlaceLayers(props: {
  places: Place[];
  /** Drawn big, on top, with their names. */
  main: Place[];
  labels: boolean;
  onPress: (e: Press) => void;
}) {
  const mainIds = props.main.map((p) => p.id).join(',');
  const small = useMemo(() => {
    const big = new Set(mainIds.split(',').map(Number));
    return toFeatures(props.places.filter((p) => !big.has(p.id)));
  }, [props.places, mainIds]);
  const main = useMemo(() => toFeatures(props.main), [props.main]);
  return (
    <>
      <GeoJSONSource
        id="places"
        data={small}
        onPress={props.onPress}
        hitbox={{ top: 12, right: 12, bottom: 12, left: 12 }}
      >
        <Layer
          id="places-pins"
          type="symbol"
          layout={{
            'icon-image': ['concat', 'pin-', ['get', 'kind']],
            'icon-size': ['interpolate', ['linear'], ['zoom'], 8, 0.13, 12, 0.22, 15, 0.32],
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
          }}
        />
        {props.labels && (
          <Layer
            id="places-names"
            type="symbol"
            minzoom={13.5}
            layout={{
              'text-field': ['get', 'name'],
              'text-font': ['Noto Sans Bold'],
              'text-size': 13,
              'text-anchor': 'top',
              'text-offset': [0, 1.4],
              'text-max-width': 9,
              'text-optional': true,
            }}
            paint={NAME}
          />
        )}
      </GeoJSONSource>
      <GeoJSONSource
        id="main-places"
        data={main}
        onPress={props.onPress}
        hitbox={{ top: 14, right: 14, bottom: 14, left: 14 }}
      >
        {/* Names under pins: the layer on top is placed first, and the names go round it. */}
        {props.labels && (
          <Layer
            id="main-names"
            type="symbol"
            layout={{
              'text-field': ['get', 'name'],
              'text-font': ['Noto Sans Bold'],
              'text-size': 15,
              // Under the pin, or wherever there's room when two places sit close together.
              'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
              'text-radial-offset': 2,
              'text-justify': 'auto',
              'text-max-width': 9,
            }}
            paint={NAME}
          />
        )}
        <Layer
          id="main-pins"
          type="symbol"
          layout={{
            'icon-image': ['concat', 'pin-', ['get', 'kind']],
            'icon-size': 0.44,
            'icon-allow-overlap': true,
            // Takes up its room, so no name is written across another pin.
            'icon-ignore-placement': false,
            'icon-padding': 0,
          }}
        />
      </GeoJSONSource>
    </>
  );
}

/** The places they saved themselves: an orange dot with its name, unlike any pin on the list. */
export function MyPins(props: {
  places: MyPlace[];
  labels: boolean;
  onPress: (id: string) => void;
}) {
  const data = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: props.places.map((p) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
        properties: { mine: p.id, name: p.name },
      })),
    }),
    [props.places],
  );
  return (
    <GeoJSONSource
      id="my-places"
      data={data}
      onPress={(e: Press) => {
        const id = e.nativeEvent.features?.[0]?.properties?.mine;
        if (id) props.onPress(String(id));
      }}
      hitbox={{ top: 14, right: 14, bottom: 14, left: 14 }}
    >
      <Layer
        id="my-places-dot"
        type="circle"
        paint={{
          'circle-radius': 11,
          'circle-color': '#E8641B',
          'circle-stroke-color': '#FFFFFF',
          'circle-stroke-width': 4,
        }}
      />
      {props.labels && (
        <Layer
          id="my-places-names"
          type="symbol"
          layout={{
            'text-field': ['get', 'name'],
            'text-font': ['Noto Sans Bold'],
            'text-size': 15,
            'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
            'text-radial-offset': 1.2,
            'text-justify': 'auto',
            'text-max-width': 9,
          }}
          paint={NAME}
        />
      )}
    </GeoJSONSource>
  );
}

const NAME = { 'text-color': '#14231D', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 };
