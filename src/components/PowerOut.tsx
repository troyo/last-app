// "Power's out": the question that starts it, and what Home shows while it lasts.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { createContext, ReactNode, useContext, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { guidePicture, Heading, Picture, Row, Rows, Sheet, Tiles } from './blocks';
import { AppIcon, Button, Card, IconName, Text, Tile } from './ui';
import {
  FREEZER_HOURS,
  FRIDGE_HOURS,
  moveOutage,
  Outage,
  outageTasks,
  startOutage,
  toggleTask,
  useMinute,
  useOutage,
} from '../lib/power-out';
import { useTheme } from '../lib/theme';
import { say } from './Floats';

const WHEN: [string, number][] = [
  ['Just now', 0],
  ['About an hour ago', 1],
  ['A few hours ago', 3],
  ['Yesterday', 24],
];

const Ask = createContext({ ask: () => {}, change: () => {} });
/** `ask` opens "When did the power go out?", or the list if that is already answered.
 *  `change` opens the question again to fix the time. */
export const usePowerOut = () => useContext(Ask);

export function PowerOutProvider({ children }: { children: ReactNode }) {
  const t = useTheme();
  const outage = useOutage();
  const [open, setOpen] = useState(false);
  const actions = {
    ask: () => (outage ? router.navigate('/') : setOpen(true)),
    change: () => setOpen(true),
  };
  return (
    <Ask.Provider value={actions}>
      {children}
      <Sheet open={open} onClose={() => setOpen(false)}>
        <Text style={{ color: t.text, fontSize: 24, fontWeight: '800', lineHeight: 30 }}>
          When did the power go out?
        </Text>
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, marginBottom: 4 }}>
          Home turns into a short list for right now, and keeps track of your food.
        </Text>
        {WHEN.map(([label, hours]) => (
          <Button
            key={label}
            label={label}
            kind="secondary"
            onPress={() => {
              setOpen(false);
              if (outage) moveOutage(hours);
              else startOutage(hours);
              router.navigate('/');
            }}
          />
        ))}
        <Button label={outage ? 'Leave it as it is' : 'Not now'} kind="quiet" onPress={() => setOpen(false)} />
      </Sheet>
    </Ask.Provider>
  );
}

const time = (ms: number) =>
  new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const dayOf = (ms: number, now: number) =>
  new Date(ms).toDateString() === new Date(now).toDateString()
    ? ''
    : new Date(ms).toLocaleDateString(undefined, { weekday: 'long' });
const partOf = (ms: number) => {
  const h = new Date(ms).getHours();
  return h < 5 ? 'late at night' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'night';
};

/** "Since 4:10 PM" or "Since 4:10 PM Monday". */
export function sinceWords(o: Outage, now: number) {
  return `Since ${time(o.since)} ${dayOf(o.since, now)}`.trim();
}

/** The step to do now, and the rest to tick off. */
export function OutageList({ outage }: { outage: Outage }) {
  const t = useTheme();
  const tasks = outageTasks();
  const next = tasks.find((k) => !outage.done.includes(k.id));
  return (
    <>
      <Text
        accessibilityRole="header"
        style={{ color: t.text, fontSize: 26, fontWeight: '800', lineHeight: 32 }}
      >
        {!next
          ? `You did all ${tasks.length}. Nice work.`
          : outage.done.length > 0
            ? 'Do this next'
            : 'Do this first'}
      </Text>
      {next && (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <Picture source={guidePicture(next.card)} style={{ borderRadius: 0 }} />
          <View style={{ padding: 16, paddingBottom: 6, gap: 6 }}>
            <Text style={{ color: t.text, fontSize: 25, fontWeight: '800', lineHeight: 31 }}>
              {next.title}
            </Text>
            <Text style={{ color: t.text, fontSize: 18, lineHeight: 25 }}>{next.why}</Text>
            <Button
              label="I did it"
              onPress={() => {
                toggleTask(next.id);
                say('Done. One less thing.', () => toggleTask(next.id));
              }}
              style={{ marginTop: 8 }}
            />
            <Button
              label="Show me how"
              kind="quiet"
              onPress={() => router.push(`/help/${next.card}`)}
              style={{ paddingVertical: 12 }}
            />
          </View>
        </Card>
      )}
      <Rows>
        {tasks
          .filter((k) => k !== next)
          .map((k) => {
            const on = outage.done.includes(k.id);
            return (
              <Pressable
                key={k.id}
                onPress={() => toggleTask(k.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={s.tick}
              >
                <Box on={on} />
                <Text
                  style={{
                    color: t.text,
                    fontSize: 18,
                    fontWeight: on ? '500' : '700',
                    lineHeight: 24,
                    flex: 1,
                    textDecorationLine: on ? 'line-through' : 'none',
                  }}
                >
                  {k.title}
                </Text>
              </Pressable>
            );
          })}
      </Rows>
    </>
  );
}

/** The square you tick. */
export function Box({ on }: { on: boolean }) {
  const t = useTheme();
  return (
    <View
      style={[
        s.box,
        { borderColor: on ? t.accent : t.muted },
        on && { backgroundColor: t.accent },
      ]}
    >
      {on && <Ionicons name="checkmark" size={20} color={t.accentText} />}
    </View>
  );
}

const NEEDS: [string, IconName, string][] = [
  ['light', 'lightbulb-on', 'Make light'],
  ['cook', 'pot-steam', 'Cook food'],
  ['cool', 'fan-off', 'Stay cool'],
  ['warm', 'radiator-off', 'Stay warm'],
  ['toilet', 'toilet', 'Use the toilet'],
  ['phone', 'battery-charging', 'Save my phone'],
];

/** Is the food safe, the one thing that can kill you, and the guides people need. */
export function OutageMore({ outage }: { outage: Outage }) {
  const t = useTheme();
  const now = useMinute(true);
  const fridge = outage.since + FRIDGE_HOURS * 3600000;
  const freezer = outage.since + FREEZER_HOURS * 3600000;
  const verdict = (ok: boolean) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <Ionicons
        name={ok ? 'checkmark-circle' : 'alert-circle'}
        size={24}
        color={ok ? t.good : t.bad}
      />
      <Text style={{ color: ok ? t.good : t.bad, fontSize: 17, fontWeight: '800' }}>
        {ok ? 'Safe' : 'Check'}
      </Text>
    </View>
  );
  return (
    <>
      <Heading>Is my food safe?</Heading>
      <Rows>
        <Row
          icon="fridge"
          title="Fridge"
          sub={
            fridge > now
              ? `Until about ${time(fridge)} ${dayOf(fridge, now)}`.trim()
              : `It’s been over ${FRIDGE_HOURS} hours`
          }
          end={verdict(fridge > now)}
          onPress={() => router.push('/help/food-cold')}
        />
        <Row
          icon="snowflake"
          title="Full freezer"
          sub={
            freezer > now
              ? `Until ${dayOf(freezer, now) || 'this'} ${partOf(freezer)}`
              : 'It’s been over 2 days'
          }
          end={verdict(freezer > now)}
          onPress={() => router.push('/help/food-cold')}
        />
      </Rows>
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22, textAlign: 'center' }}>
        Only if both doors stay shut. A half-full freezer lasts one day.
      </Text>
      <Card
        onPress={() => router.push('/help/generator')}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          backgroundColor: t.dangerTint,
          borderColor: 'transparent',
        }}
      >
        <AppIcon name="warning" size={30} color={t.bad} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.bad, fontSize: 18, fontWeight: '800', lineHeight: 23 }}>
            Never run a grill, camp stove or generator inside
          </Text>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>The fumes can kill.</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={t.bad} />
      </Card>
      <Heading>What do you need?</Heading>
      <Tiles across={2}>
        {NEEDS.map(([id, icon, title]) => (
          <Tile
            key={id}
            icon={icon}
            hue="green"
            title={title}
            onPress={() => router.push(`/help/${id}`)}
          />
        ))}
      </Tiles>
    </>
  );
}

const s = StyleSheet.create({
  tick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    minHeight: 58,
    paddingVertical: 10,
  },
  box: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
