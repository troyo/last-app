// The React Compiler skips this file: it reads the ticks straight from storage while drawing,
// and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Book, BookPage, useBook } from '../components/Book';
import { FLOAT_BAR, FloatBar } from '../components/blocks';
import { PlanPicture } from '../components/PlanParts';
import { Box } from '../components/PowerOut';
import { Button, Card, Text } from '../components/ui';
import {
  Checklist,
  findChecklist,
  isDone,
  Item,
  itemKey,
  progressOf,
  toggle,
} from '../lib/checklists';
import { areasOf, currentStep, markMissing, unasked } from '../lib/plan';
import { useTheme } from '../lib/theme';

type Part = { title: string; items: Item[] };

/** One page for each kind of thing. Water is a single line, so it shares a page with food. */
function partsOf(list: Checklist, want: (key: string) => boolean): Part[] {
  const parts: Part[] = [];
  for (const a of areasOf(list)) {
    const items = a.items.filter((i) => want(itemKey(list.id, i.id)));
    if (!items.length) continue;
    const last = parts[parts.length - 1];
    if (a.id === 'food' && last?.title === 'Water')
      parts[parts.length - 1] = { title: 'Water and food', items: [...last.items, ...items] };
    else parts.push({ title: a.title, items });
  }
  return parts;
}

// The home check: tick what you have, one kind of thing at a time. A few short pages of this fill
// on Prep and the shopping list.
export default function PlanCheck() {
  const t = useTheme();
  const book = useBook();
  const { step } = useLocalSearchParams<{ step?: string }>();
  // The list and its pages are fixed when this opens, so answers don't shuffle them.
  const [list] = useState(() => (step && findChecklist(step)) || currentStep());
  const [parts] = useState<Part[]>(() => {
    const open = new Set(unasked(list).map((i) => itemKey(list.id, i.id)));
    // Everything was answered once: go over what's still missing.
    return partsOf(list, (key) => (open.size ? open.has(key) : !isDone(key)));
  });
  const [at, setAt] = useState(0);
  const [, redraw] = useState(0);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const part = parts[at];
  const go = (to: number) => {
    setAt(to);
    scroller.current?.scrollTo({ y: 0, animated: false });
  };
  const next = () => {
    for (const i of part.items) {
      const key = itemKey(list.id, i.id);
      markMissing(key, !isDone(key));
    }
    go(at + 1);
  };
  const p = progressOf(list);
  const left = p.total - p.done;

  const body = part ? (
    <>
      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={[s.title, { color: t.text }]}>
          {part.title}
        </Text>
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
          Tap what you have at home. Leave the rest.
        </Text>
      </View>
      <Card style={{ paddingVertical: 2 }}>
        {part.items.map((item, i) => {
          const key = itemKey(list.id, item.id);
          const on = isDone(key);
          return (
            <Pressable
              key={item.id}
              onPress={() => {
                toggle(key);
                redraw((n) => n + 1);
              }}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={item.text}
              style={({ pressed }) => [
                s.row,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
                pressed && { opacity: 0.6 },
              ]}
            >
              <Text
                style={{
                  color: t.text,
                  fontSize: 17,
                  lineHeight: 23,
                  fontWeight: on ? '800' : '600',
                  flex: 1,
                }}
              >
                {item.text}
              </Text>
              <Box on={on} />
            </Pressable>
          );
        })}
      </Card>
    </>
  ) : (
    <>
      <PlanPicture style={{ borderRadius: 26 }} />
      <Text accessibilityRole="header" style={[s.title, { color: t.text }]}>
        {left ? `You have ${p.done} of ${p.total}` : `You’re ready for ${list.title}`}
      </Text>
      <Text style={{ color: t.text, fontSize: 18, lineHeight: 26 }}>
        {left
          ? `${left === 1 ? 'One thing is' : `${left} things are`} missing to last ${list.title}. ${left === 1 ? 'It’s' : 'They’re'} on your shopping list.`
          : 'You have everything on the list. Check the dates on food and batteries twice a year.'}
      </Text>
    </>
  );
  const buttons = part ? (
    <>
      <Button
        label={parts[at + 1] ? `Next: ${parts[at + 1].title}` : 'See where I stand'}
        onPress={next}
      />
      {at > 0 && <Button label="Go back one" kind="quiet" onPress={() => go(at - 1)} />}
    </>
  ) : left ? (
    <>
      <Button
        label="See my shopping list"
        onPress={() => router.replace(`/checklist/${list.id}?left=1`)}
      />
      <Button label="Back to Prep" kind="secondary" onPress={() => router.back()} />
    </>
  ) : (
    <Button label="Back to Prep" onPress={() => router.back()} />
  );
  const count = part && (
    <View accessible accessibilityLabel={`Page ${at + 1} of ${parts.length}`}>
      <View style={[s.bar, { backgroundColor: t.border }]}>
        <View
          style={{
            height: '100%',
            borderRadius: 4,
            width: `${((at + 1) / parts.length) * 100}%`,
            backgroundColor: t.accent,
          }}
        />
      </View>
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: part ? 'Check my home' : 'Where you stand' }} />
      {book ? (
        <Book
          left={
            <BookPage safe={false} pad={22} top={10} contentContainerStyle={{ gap: 18 }}>
              {count}
              {body}
            </BookPage>
          }
          right={
            <BookPage safe={false} pad={22} top={40} contentContainerStyle={{ gap: 12 }}>
              {buttons}
            </BookPage>
          }
        />
      ) : (
        <View style={{ flex: 1 }}>
          <ScrollView bounces={false} ref={scroller} contentContainerStyle={s.wrap}>
            {count}
            {body}
          </ScrollView>
          {part ? (
            <FloatBar
              label={parts[at + 1] ? `Next: ${parts[at + 1].title}` : 'See where I stand'}
              onPress={next}
              onBack={at > 0 ? () => go(at - 1) : undefined}
            />
          ) : (
            <SafeAreaView edges={['bottom']} style={s.foot}>
              {buttons}
            </SafeAreaView>
          )}
        </View>
      )}
    </>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: FLOAT_BAR, gap: 18 },
  title: {
    fontSize: 27,
    fontWeight: '800',
    lineHeight: 34,
    letterSpacing: -0.4,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, paddingVertical: 10 },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  foot: { paddingHorizontal: 20, paddingVertical: 8, gap: 10 },
});
