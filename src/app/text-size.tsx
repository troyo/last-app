import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spread } from '../components/Book';
import { Card, Text } from '../components/ui';
import { trackUse } from '../lib/analytics';
import { getTextScale, setTextScale, TEXT_SCALES, useTextScale } from '../lib/text-scale';
import { useTheme } from '../lib/theme';

// Three sizes, each shown at its own size, so the choice is made by looking.
export default function TextSize() {
  const t = useTheme();
  const now = useTextScale(); // redraw when the size changes
  const at = getTextScale();
  return (
    <Spread contentContainerStyle={s.wrap} split={1}>
      <Text style={{ color: t.text, fontSize: 18, lineHeight: 25 }}>
        Pick the one that’s easiest to read. Every page changes with it.
      </Text>
      {TEXT_SCALES.map((size, i) => {
        const on = i === at;
        // The page is already drawn at the chosen size, so undo that to show each one's own.
        const px = (n: number) => (n * size.by) / now;
        return (
          <Pressable
            key={size.name}
            onPress={() => {
              setTextScale(i);
              trackUse('setting_change', { setting: 'text_size', choice: TEXT_SCALES[i].name });
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${size.name} text`}
          >
            <Card style={[s.row, on && { borderColor: t.accent, borderWidth: 2 }]}>
              <View
                style={[
                  s.dot,
                  { borderColor: on ? t.accent : t.muted },
                  on && { backgroundColor: t.accent },
                ]}
              >
                {on && <Ionicons name="checkmark" size={20} color={t.accentText} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{ color: t.text, fontSize: px(20), lineHeight: px(26), fontWeight: '800' }}
                >
                  {size.name}
                </Text>
                <Text style={{ color: t.text, fontSize: px(17), lineHeight: px(24) }}>
                  Press hard on the wound.
                </Text>
              </View>
            </Card>
          </Pressable>
        );
      })}
    </Spread>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 12, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 88 },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
