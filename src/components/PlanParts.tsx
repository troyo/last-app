import { Image, StyleProp, View, ViewStyle } from 'react-native';
import { useNight } from '../lib/theme';

/** The picture on My plan. Calm and serious, no cartoon people: this is a survival app. */
export function PlanPicture({ style }: { style?: StyleProp<ViewStyle> }) {
  const night = useNight();
  return (
    <View style={[{ aspectRatio: 17 / 10, overflow: 'hidden' }, style]}>
      <Image
        source={require('../../assets/illustrations/ready-home.webp')}
        accessibilityIgnoresInvertColors
        style={{ width: '100%', height: '100%', opacity: night ? 0.5 : 1 }}
        resizeMode="cover"
      />
    </View>
  );
}
