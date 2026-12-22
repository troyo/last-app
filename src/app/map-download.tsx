import { StatusBar } from 'expo-status-bar';
import { DownloadMap } from '../components/maps/DownloadMap';

// Choosing an area of map to download (the only screen with a live, online map).
export default function MapDownload() {
  // The map is always light, so its clock and battery are always dark.
  return (
    <>
      <StatusBar style="dark" />
      <DownloadMap />
    </>
  );
}
