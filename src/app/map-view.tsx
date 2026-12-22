import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AreaMap } from '../components/maps/AreaMap';

// A downloaded map, or emergency places on a plain map, opened with no internet.
export default function MapView() {
  // The map is always light, so its clock and battery are always dark. Pages opened on top of it
  // go back to their own.
  const focused = useIsFocused();
  return (
    <>
      {focused && <StatusBar style="dark" />}
      <AreaMap />
    </>
  );
}
