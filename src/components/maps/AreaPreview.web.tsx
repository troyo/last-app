import { View } from 'react-native';
import { Bounds } from '../../lib/map-areas';
import { useTheme } from '../../lib/theme';
import { AppIcon } from '../ui';

// The browser has no map engine: show a plain panel the same size as the phone's preview.
export function AreaPreview(props: {
  bounds: Bounds;
  height: number;
  width?: number;
  unsaved?: boolean;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        height: props.height,
        backgroundColor: t.soft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppIcon name="map" size={56} color={t.good} />
    </View>
  );
}
