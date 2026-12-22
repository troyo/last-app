import { Pressable, StyleSheet, View } from 'react-native';
import { Mark, Rows } from '../components/blocks';
import { Spread } from '../components/Book';
import { Text } from '../components/ui';
import { trackUse } from '../lib/analytics';
import { setTextScale, TEXT_SCALES, useTextSize } from '../lib/text-scale';
import { useTheme } from '../lib/theme';

// Every size is shown at its own size, so the choice is made by looking.
export default function TextSize() {
  const t = useTheme();
  const at = useTextSize();
  return (
    <Spread contentContainerStyle={s.wrap} split={1}>
      <Text style={{ color: t.text, fontSize: 18, lineHeight: 25 }}>
        Pick the one that’s easiest to read. Every page changes with it.
      </Text>
      <Rows>
        {TEXT_SCALES.map((size, i) => {
          // The page is already drawn at the picked size, so undo that to show each one's own.
          const px = (n: number) => (n * size.by) / TEXT_SCALES[at].by;
          return (
            <Pressable
              key={size.name}
              onPress={() => {
                setTextScale(i);
                trackUse('setting_change', { setting: 'text_size', choice: size.name });
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: i === at }}
              accessibilityLabel={`${size.name} text`}
              style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={{ color: t.text, fontSize: px(18), lineHeight: px(24), fontWeight: '700' }}
                >
                  {size.name}
                </Text>
                <Text style={{ color: t.text, fontSize: px(17), lineHeight: px(23) }}>
                  Press hard on the wound.
                </Text>
              </View>
              <Mark on={i === at} />
            </Pressable>
          );
        })}
      </Rows>
    </Spread>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 18, paddingTop: 10, gap: 14, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 },
});
