import { GeoJSONSource, GeoJSONSourceRef, Layer } from '@maplibre/maplibre-react-native';
import { RefObject, useMemo } from 'react';
import { byKind, kindOf, Place, toFeatures } from '../../lib/places-db';

type Press = { nativeEvent: { features: GeoJSON.Feature[] } };

/**
 * The emergency places drawn on a map: hospitals biggest and never grouped, everything
 * else grouped into numbered bubbles when zoomed out, and a ring round the one picked.
 * `labels` is off on the plain map, which has no letter shapes to draw words with.
 */
export function PlaceLayers(props: {
  places: Place[];
  picked: Place | null;
  labels: boolean;
  othersRef: RefObject<GeoJSONSourceRef | null>;
  hospitalsRef: RefObject<GeoJSONSourceRef | null>;
  onPress: (e: Press, source: RefObject<GeoJSONSourceRef | null>) => void;
}) {
  const { labels } = props;
  // Built only when the places change, so moving the map or opening a card doesn't send
  // every pin to the map again (that was a big part of the lag).
  const { hospitals, rest } = useMemo(
    () => ({
      hospitals: toFeatures(props.places.filter((p) => p.kind === 'hospital')),
      rest: toFeatures(props.places.filter((p) => p.kind !== 'hospital')),
    }),
    [props.places],
  );
  const picked = useMemo(() => toFeatures(props.picked ? [props.picked] : []), [props.picked]);
  const red = kindOf('hospital')!.color;
  return (
    <>
      <GeoJSONSource
        id="places"
        ref={props.othersRef}
        data={rest}
        cluster
        clusterRadius={50}
        clusterMaxZoom={12}
        onPress={(e) => props.onPress(e, props.othersRef)}
        hitbox={{ top: 12, right: 12, bottom: 12, left: 12 }}
      >
        <Layer
          id="places-clusters"
          type="circle"
          filter={['has', 'point_count']}
          paint={{
            'circle-color': '#263238',
            'circle-opacity': 0.88,
            'circle-radius': ['step', ['get', 'point_count'], 15, 10, 18, 50, 22, 200, 27],
            'circle-stroke-color': '#FFFFFF',
            'circle-stroke-width': 2,
          }}
        />
        {labels && (
          <Layer
            id="places-cluster-count"
            type="symbol"
            filter={['has', 'point_count']}
            layout={{
              'text-field': ['get', 'point_count_abbreviated'],
              'text-font': ['Noto Sans Bold'],
              'text-size': 13,
              'text-allow-overlap': true,
            }}
            paint={{ 'text-color': '#FFFFFF' }}
          />
        )}
        <Layer
          id="places-pins"
          type="circle"
          filter={['!', ['has', 'point_count']]}
          paint={{
            'circle-color': byKind((k) => k.color, '#333333'),
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 7, 12, 11, 15, 14],
            'circle-stroke-color': '#FFFFFF',
            'circle-stroke-width': 2,
          }}
        />
        {labels && (
          <Layer
            id="places-letters"
            type="symbol"
            filter={['!', ['has', 'point_count']]}
            minzoom={10}
            layout={{
              'text-field': byKind((k) => k.letter, ''),
              'text-font': ['Noto Sans Bold'],
              'text-size': ['interpolate', ['linear'], ['zoom'], 10, 9, 15, 13],
              'text-allow-overlap': true,
              'text-ignore-placement': true,
            }}
            paint={{ 'text-color': '#FFFFFF' }}
          />
        )}
        {labels && (
          <Layer
            id="places-names"
            type="symbol"
            filter={['!', ['has', 'point_count']]}
            minzoom={13.5}
            layout={{
              'text-field': ['get', 'name'],
              'text-font': ['Noto Sans Bold'],
              'text-size': 12,
              'text-anchor': 'top',
              'text-offset': [0, 1.2],
              'text-max-width': 9,
              'text-optional': true,
            }}
            paint={{ 'text-color': '#14231D', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 }}
          />
        )}
      </GeoJSONSource>

      <GeoJSONSource
        id="hospitals"
        ref={props.hospitalsRef}
        data={hospitals}
        cluster
        clusterRadius={52}
        clusterMaxZoom={8}
        onPress={(e) => props.onPress(e, props.hospitalsRef)}
        hitbox={{ top: 14, right: 14, bottom: 14, left: 14 }}
      >
        <Layer
          id="hospital-clusters"
          type="circle"
          filter={['has', 'point_count']}
          paint={{
            'circle-color': red,
            'circle-radius': ['step', ['get', 'point_count'], 14, 10, 17, 50, 21],
            'circle-stroke-color': '#FFFFFF',
            'circle-stroke-width': 2.5,
          }}
        />
        {labels && (
          <Layer
            id="hospital-cluster-count"
            type="symbol"
            filter={['has', 'point_count']}
            layout={{
              'text-field': ['concat', 'H ', ['get', 'point_count_abbreviated']],
              'text-font': ['Noto Sans Bold'],
              'text-size': 12,
              'text-allow-overlap': true,
            }}
            paint={{ 'text-color': '#FFFFFF' }}
          />
        )}
        <Layer
          id="hospital-pins"
          type="circle"
          filter={['!', ['has', 'point_count']]}
          paint={{
            'circle-color': red,
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 5, 9, 9, 12, 13, 15, 16],
            'circle-stroke-color': '#FFFFFF',
            'circle-stroke-width': 2.5,
          }}
        />
        {labels && (
          <Layer
            id="hospital-letters"
            type="symbol"
            filter={['!', ['has', 'point_count']]}
            layout={{
              'text-field': 'H',
              'text-font': ['Noto Sans Bold'],
              'text-size': ['interpolate', ['linear'], ['zoom'], 7, 9, 12, 13, 15, 16],
              'text-allow-overlap': true,
              'text-ignore-placement': true,
            }}
            paint={{ 'text-color': '#FFFFFF' }}
          />
        )}
        {labels && (
          <Layer
            id="hospital-names"
            type="symbol"
            filter={['!', ['has', 'point_count']]}
            minzoom={11}
            layout={{
              'text-field': ['get', 'name'],
              'text-font': ['Noto Sans Bold'],
              'text-size': 13,
              'text-anchor': 'top',
              'text-offset': [0, 1.3],
              'text-max-width': 9,
              'text-optional': true,
            }}
            paint={{ 'text-color': '#8E1B1B', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 }}
          />
        )}
      </GeoJSONSource>

      <GeoJSONSource id="picked" data={picked}>
        <Layer
          id="picked-ring"
          type="circle"
          paint={{
            'circle-color': 'rgba(0,0,0,0)',
            'circle-radius': 22,
            'circle-stroke-color': '#111111',
            'circle-stroke-width': 3,
          }}
        />
      </GeoJSONSource>
    </>
  );
}
