// Everything about the circle that isn't needed every day, one button each.
import { router } from 'expo-router';
import { View } from 'react-native';
import { Big, MapPage, Title } from '../../components/circle/parts';
import { meetingSpot, useCircle, walkable } from '../../lib/circle';
import { useAreas } from '../../lib/offline-maps';

export default function CircleMore() {
  const c = useCircle();
  const { areas, loaded } = useAreas();
  const { home } = c;
  const meet = meetingSpot(c);
  const joined = c.people.some((p) => p.state === 'in');
  const mapped =
    !!home &&
    areas.some(
      ({ bounds: b }) =>
        home.lon >= b[0] && home.lon <= b[2] && home.lat >= b[1] && home.lat <= b[3],
    );
  return (
    <MapPage middle>
      <Title>More options</Title>
      <View style={{ gap: 12, marginTop: 14 }}>
        {(!!meet || walkable(c).length > 0) && (
          <Big
            icon="flag"
            title={meet ? 'Our meeting spot' : 'Pick a meeting spot'}
            onPress={() => router.push('/circle/meet')}
          />
        )}
        {home && loaded && !mapped && (
          <Big
            icon="map"
            title="Save this map for offline"
            onPress={() =>
              router.push({
                pathname: '/map-download',
                params: { lon: home.lon, lat: home.lat },
              })
            }
          />
        )}
        {joined && (
          <Big icon="printer" title="Print a copy" onPress={() => router.push('/circle/paper')} />
        )}
        <Big
          icon="home"
          title={home ? 'Change my home' : 'Add my home'}
          onPress={() => router.push('/circle/start?at=home')}
        />
        {c.people.length > 0 && (
          <Big
            icon="account-minus"
            title="Remove someone"
            onPress={() => router.push('/circle/remove')}
          />
        )}
      </View>
    </MapPage>
  );
}
