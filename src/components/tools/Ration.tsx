// "Make food last": what they have, how long it has to last, and what that is a day.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LENGTHS } from '../../lib/calc';
import { getProfile } from '../../lib/place';
import {
  caloriesIn,
  dailyWords,
  Food,
  FOODS,
  FULL,
  fullDays,
  Larder,
  LOW,
  saveLarder,
  shareFor,
  useLarder,
} from '../../lib/rations';
import { useTheme } from '../../lib/theme';
import { Counter, Heading, Row, Rows } from '../blocks';
import { BigAnswer, ToolPage, Tips } from '../ToolPage';
import { Text } from '../ui';
import { TypeBox } from '../TypeBox';

/** Room for the longest answer on a regular phone. */
const ANSWER = 236;

const START = (): Larder => ({
  have: {},
  adults: getProfile()?.people ?? 2,
  kids: 0,
  days: 14,
});

export function Ration() {
  const t = useTheme();
  const saved = useLarder();
  const [blank] = useState(START);
  const l = saved ?? blank;
  const set = (change: Partial<Larder>) => saveLarder({ ...l, ...change });

  const total = caloriesIn(l.have);
  const lasts = total ? fullDays(l) : 0;
  const share = total ? shareFor(l) : 0;
  const length = (LENGTHS.find((x) => x.days === l.days)?.title ?? `${l.days} days`).toLowerCase();
  const enough = share >= FULL;
  const low = total > 0 && !enough && share < LOW;
  const days = lasts < 1 ? 'less than a day' : `${lasts} ${lasts === 1 ? 'day' : 'days'}`;
  const eat = FOODS.filter((f) => l.have[f.id]);

  return (
    <ToolPage
      tips={
        <>
          <Tips
            tips={[
              'Eat fresh food first, then frozen, then cans and dry food.',
              'Give fuller shares to children, anyone pregnant or nursing, the sick, and whoever works hardest.',
              'Never cut water to save it.',
              'Count again every week.',
            ]}
          />
          <Rows>
            <Row
              art="cans"
              title="How to ration fairly"
              onPress={() => router.push('/help/ration')}
            />
          </Rows>
        </>
      }
    >
      {/* The answer keeps its height, and the list of what to use comes after the boxes: either
          one growing would push the box being typed in behind the keyboard. */}
      {total ? (
        <BigAnswer
          height={ANSWER}
          over={enough ? 'You have enough for' : 'Each adult, each day'}
          big={enough ? length : `${share.toLocaleString()} calories`}
          under={
            enough
              ? `Everyone can eat full meals. It would last about ${lasts.toLocaleString()} days.`
              : `makes it last ${length}.${l.kids ? ' Half that for a small child.' : ''} ${
                  low
                    ? `That is too little to stay strong for long: ${lasts < 1 ? days : `only ${days}`} of full meals. Find more food now, or plan for fewer days.`
                    : `At 2,000, a full day’s food, it lasts ${days}.`
                }`
          }
          bad={low}
        />
      ) : (
        <BigAnswer
          height={ANSWER}
          big="What do you have?"
          under="Type in your food below. A rough count is fine."
        />
      )}
      <Heading>How long must it last?</Heading>
      <View style={s.pills}>
        {LENGTHS.map((x) => {
          const on = x.days === l.days;
          return (
            <Pressable
              key={x.days}
              onPress={() => set({ days: x.days })}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [
                s.pill,
                { backgroundColor: on ? t.accent : t.card, borderColor: on ? t.accent : t.border },
                pressed && { opacity: 0.6 },
              ]}
            >
              <Text style={{ color: on ? t.accentText : t.text, fontSize: 17, fontWeight: '700' }}>
                {x.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Heading>What do you have?</Heading>
      <Rows>
        {FOODS.map((f) => (
          <Have
            key={f.id}
            food={f}
            value={l.have[f.id] ?? 0}
            onChange={(n) => set({ have: { ...l.have, [f.id]: n } })}
          />
        ))}
      </Rows>
      {eat.length > 0 && (
        <>
          <Heading>What to use, for everyone</Heading>
          <Rows>
            {eat.map((f) => (
              <View key={f.id} accessible style={s.line}>
                <Text style={{ color: t.text, fontSize: 17, lineHeight: 23, flex: 1 }}>
                  {f.name}
                </Text>
                <Text style={[s.amount, { color: t.text }]}>{dailyWords(f, l)}</Text>
              </View>
            ))}
          </Rows>
        </>
      )}
      <Heading>Who’s eating?</Heading>
      <Rows>
        <Counter
          art="family"
          label="Adults and older kids"
          value={l.adults}
          min={1}
          onChange={(adults) => set({ adults })}
        />
        <Counter
          art="bottle"
          label="Children under 7"
          value={l.kids}
          onChange={(kids) => set({ kids })}
        />
      </Rows>
    </ToolPage>
  );
}

function Have(props: { food: Food; value: number; onChange: (n: number) => void }) {
  const t = useTheme();
  const { food, value } = props;
  return (
    <View style={s.have}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 22, fontWeight: '700' }}>
          {food.name}
        </Text>
        <Text style={{ color: t.muted, fontSize: 15, lineHeight: 20 }}>
          {food.size ?? `${food.unit[1][0].toUpperCase()}${food.unit[1].slice(1)}`}
        </Text>
      </View>
      <TypeBox
        value={value ? String(value) : ''}
        onChangeText={(text) => props.onChange(Number(text.replace(/\D/g, '').slice(0, 4)) || 0)}
        placeholder="0"
        placeholderTextColor={t.muted}
        keyboardType="number-pad"
        maxLength={4}
        // Any bigger and the second digit is outside the box.
        maxFontSizeMultiplier={1.5}
        selectTextOnFocus
        accessibilityLabel={`${food.name}, how many ${food.unit[1]}`}
        style={[s.box, { color: t.text, backgroundColor: t.soft, borderColor: t.border }]}
      />
    </View>
  );
}

const s = StyleSheet.create({
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 16, paddingVertical: 11 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  amount: { fontSize: 17, lineHeight: 23, fontWeight: '800', textAlign: 'right', maxWidth: '52%' },
  have: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  box: {
    width: 76,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
});
