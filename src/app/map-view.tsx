import { StatusBar } from 'expo-status-bar';
import { AreaMap } from '../components/maps/AreaMap';

// A downloaded map, or emergency places on a plain map, opened with no internet.
export default function MapView() {
  // The map is always light, so its clock and battery are always dark.
  return (
    <>
      <StatusBar style="dark" />
      <AreaMap />
    </>
  );
}
