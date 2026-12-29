// "Is the food still good?": when the power went out, and what that means for the fridge and the
// freezer. Hours and lists from FoodSafety.gov (4 hours; 48 hours full, 24 half full).
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { FREEZER_HOURS, FRIDGE_HOURS, useMinute, useOutage } from '../../lib/power-out';
import { useTheme } from '../../lib/theme';
import { Choice, Heading, Row, Rows } from '../blocks';
import { Say, ToolPage, Tips } from '../ToolPage';
import { Bullets, Card, ColorIcon, Text } from '../ui';
import type { Art } from '../../lib/art';

const HOUR = 3600e3;
const AGO: { hours: number; title: string }[] = [
  { hours: 0, title: 'Just now' },
  { hours: 2, title: '2 hours ago' },
  { hours: 4, title: '4 hours ago' },
  { hours: 8, title: '8 hours ago' },
  { hours: 24, title: '1 day ago' },
  { hours: 48, title: '2 days ago' },
];

/** "7:40 PM", "7:40 PM tomorrow", "7:40 PM on Friday". */
function when(at: number, now: number): string {
  const d = new Date(at);
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const midnight = (x: number) => new Date(x).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(at) - midnight(now)) / (24 * HOUR));
  if (days <= 0) return time;
  if (days === 1) return `${time} tomorrow`;
  return `${time} on ${d.toLocaleDateString(undefined, { weekday: 'long' })}`;
}

export function FoodCheck() {
  const t = useTheme();
  const outage = useOutage();
  const now = useMinute(true);
  // Told us already on "Power's out"? Start from that.
  const [picked, setPicked] = useState<{ hours: number; since: number } | null>(null);
  const [full, setFull] = useState(true);
  const since = picked?.since ?? outage?.since ?? null;
  const freezerHours = full ? FREEZER_HOURS : FREEZER_HOURS / 2;

  const fridgeOk = since !== null && now < since + FRIDGE_HOURS * HOUR;
  const freezerOk = since !== null && now < since + freezerHours * HOUR;
  const out = since === null ? 0 : (now - since) / HOUR;
  const sinceWords =
    out < 1
      ? 'less than an hour ago'
      : out < 48
        ? `about ${Math.round(out)} ${Math.round(out) === 1 ? 'hour' : 'hours'} ago`
        : `about ${Math.round(out / 24)} days ago`;

  return (
    <ToolPage
      tips={
        <>
          <Tips
            tips={[
              'Never taste food to check it. It can look and smell fine and still make you sick.',
              'Keep both doors shut. Every time you open them, the cold gets out.',
              'Not sure? Throw it out.',
            ]}
            source="FoodSafety.gov"
          />
          <Rows>
            <Row
              art="fridge"
              title="Keep food from spoiling"
              onPress={() => router.push('/help/food-cold')}
            />
          </Rows>
        </>
      }
    >
      <Heading>When did the power go out?</Heading>
      {outage && !picked && <Say>{`You told us it went out ${sinceWords}.`}</Say>}
      <View style={s.pills}>
        {AGO.map((a) => {
          const on = picked?.hours === a.hours;
          return (
            <Pressable
              key={a.hours}
              onPress={() => setPicked({ hours: a.hours, since: Date.now() - a.hours * HOUR })}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [
                s.pill,
                { backgroundColor: on ? t.accent : t.card, borderColor: on ? t.accent : t.border },
                pressed && { opacity: 0.6 },
              ]}
            >
              <Text style={{ color: on ? t.accentText : t.text, fontSize: 17, fontWeight: '700' }}>
                {a.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {since !== null && (
        <>
          <Part
            art="fridge"
            name="Fridge"
            ok={fridgeOk}
            big={
              fridgeOk
                ? `Good until ${when(since + FRIDGE_HOURS * HOUR, now)}`
                : 'Some of it has to go'
            }
            say={fridgeOk ? 'If the door stays shut. Then sort it, like this:' : undefined}
          >
            <Text style={[s.sub, { color: t.text }]}>Throw out</Text>
            <Bullets
              kind="dont"
              items={[
                'Meat, chicken, fish and lunch meat',
                'Milk, cream, yogurt, soft or shredded cheese',
                'Eggs, leftovers and anything cooked',
                'Cut fruit and cut vegetables',
              ]}
            />
            <Text style={[s.sub, { color: t.text }]}>Keep</Text>
            <Bullets
              kind="do"
              items={[
                'Hard cheese, butter and margarine',
                'Whole fruit and vegetables',
                'Bread, jam, peanut butter, ketchup, mustard and pickles',
              ]}
            />
          </Part>
          <Heading>How full is the freezer?</Heading>
          <Rows>
            <Choice title="Full" on={full} onPress={() => setFull(true)} />
            <Choice title="Half full or less" on={!full} onPress={() => setFull(false)} />
          </Rows>
          <Part
            art="freezer"
            name="Freezer"
            ok={freezerOk}
            big={
              freezerOk
                ? `Good until ${when(since + freezerHours * HOUR, now)}`
                : 'Check each thing'
            }
            say={freezerOk ? 'If the door stays shut. After that, feel each thing:' : undefined}
          >
            <Text style={[s.sub, { color: t.text }]}>Throw out</Text>
            <Bullets
              kind="dont"
              items={[
                'Meat, fish, meals and leftovers that are thawed and warmer than a fridge',
                'Ice cream, even if it’s only a little soft',
              ]}
            />
            <Text style={[s.sub, { color: t.text }]}>Keep</Text>
            <Bullets
              kind="do"
              items={[
                'Food that still has ice in it, or feels as cold as a fridge. Cook it or freeze it again',
                'Bread, plain fruit and fruit juice',
              ]}
            />
          </Part>
        </>
      )}
    </ToolPage>
  );
}

function Part(props: {
  art: Art;
  name: string;
  ok: boolean;
  big: string;
  say?: string;
  children: React.ReactNode;
}) {
  const t = useTheme();
  return (
    <Card style={{ gap: 10 }}>
      <View accessible accessibilityLiveRegion="polite" style={s.head}>
        <ColorIcon name={props.art} size={60} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>{props.name}</Text>
          <Text
            style={{
              color: props.ok ? t.text : t.bad,
              fontSize: 25,
              lineHeight: 31,
              fontWeight: '800',
            }}
          >
            {props.big}
          </Text>
        </View>
      </View>
      {!!props.say && <Say>{props.say}</Say>}
      {props.children}
    </Card>
  );
}

const s = StyleSheet.create({
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 16, paddingVertical: 11 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  sub: { fontSize: 17, fontWeight: '800', marginTop: 2 },
});
