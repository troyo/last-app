// The React Compiler skips this file: it reads the ticks straight from storage while drawing,
// and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Book, BookPage, useBook } from '../components/Book';
import { ItemPicture } from '../components/NextUp';
import { FamilyPicture } from '../components/PlanParts';
import { Button, Text } from '../components/ui';
import { findChecklist, isDone, Item, itemKey, progressOf, toggle } from '../lib/checklists';
import { currentStep, markMissing, unasked } from '../lib/plan';
import { useTheme } from '../lib/theme';

/** The first sentence of the reason: enough to answer "do I have this?" */
const brief = (why?: string) => why?.match(/^.*?[.!?](?=\s|$)/)?.[0];

// The home check: one thing at a time, "I have it" or "I don't have it yet". Two minutes of this
// fills in My plan and the shopping list, so nobody faces a long list of boxes.
export default function PlanCheck() {
  const t = useTheme();
  const book = useBook();
  const { height } = useWindowDimensions();
  const { step } = useLocalSearchParams<{ step?: string }>();
  // The list and the questions are fixed when the page opens, so answers don't shuffle them.
  const [list] = useState(() => (step && findChecklist(step)) || currentStep());
  const [items] = useState<Item[]>(() => {
    const open = unasked(list);
    if (open.length) return open;
    // Everything was answered once: go over what's still missing.
    return list.groups.flatMap((g) => g.items).filter((i) => !isDone(itemKey(list.id, i.id)));
  });
  const [at, setAt] = useState(0);
  const item = items[at];

  const answer = (have: boolean) => {
    const key = itemKey(list.id, item.id);
    if (isDone(key) !== have) toggle(key);
    markMissing(key, !have);
    setAt(at + 1);
  };
  const p = progressOf(list);
  const left = p.total - p.done;

  // On a small iPhone the words matter more than the picture.
  const short = !book && height < 650;
  const picture = item ? (
    <ItemPicture
      key={item.id}
      id={item.id}
      size={short ? 96 : Math.min(190, height * 0.23)}
      style={{
        aspectRatio: undefined,
        height: short ? 116 : Math.min(260, height * 0.3),
        borderRadius: 26,
      }}
    />
  ) : (
    <FamilyPicture style={{ borderRadius: 26 }} />
  );
  const words = item ? (
    <View style={{ gap: 8 }}>
      <Text
        accessibilityRole="header"
        style={[s.title, { color: t.text }, short && { fontSize: 23, lineHeight: 29 }]}
      >
        {item.text}
      </Text>
      {!!item.why && (
        <Text style={{ color: t.text, fontSize: 18, lineHeight: 26, textAlign: 'center' }}>
          {brief(item.why)}
        </Text>
      )}
    </View>
  ) : (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={[s.title, { color: t.text }]}>
        {left ? `You have ${p.done} of ${p.total}` : `You’re ready for ${list.title}`}
      </Text>
      <Text style={{ color: t.text, fontSize: 18, lineHeight: 26, textAlign: 'center' }}>
        {left
          ? `Get ${left === 1 ? 'one more thing' : `${left} more things`} and your home can last ${list.title}. They’re on your shopping list.`
          : 'You have everything on the list. Check the dates on food and batteries twice a year.'}
      </Text>
    </View>
  );
  const buttons = item ? (
    <>
      <Button label="I have it" onPress={() => answer(true)} />
      <Button label="I don’t have it yet" kind="secondary" onPress={() => answer(false)} />
      <Button
        label="Go back one"
        kind="quiet"
        disabled={at === 0}
        onPress={() => setAt(at - 1)}
        style={at === 0 && { opacity: 0 }}
      />
    </>
  ) : left ? (
    <>
      <Button
        label="See my shopping list"
        onPress={() => router.replace(`/checklist/${list.id}?left=1`)}
      />
      <Button label="Back to My plan" kind="secondary" onPress={() => router.back()} />
    </>
  ) : (
    <Button label="Back to My plan" onPress={() => router.back()} />
  );
  const count = item && (
    <View style={{ gap: 8 }}>
      <View style={[s.bar, { backgroundColor: t.border }]}>
        <View
          style={{
            height: '100%',
            borderRadius: 4,
            width: `${((at + 1) / items.length) * 100}%`,
            backgroundColor: t.accent,
          }}
        />
      </View>
      <Text style={{ color: t.text, fontSize: 16, fontWeight: '700', textAlign: 'center' }}>
        {at + 1} of {items.length}
      </Text>
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Do you have this?' }} />
      {book ? (
        <Book
          left={
            <BookPage safe={false} pad={22} top={10} contentContainerStyle={{ gap: 18 }}>
              {count}
              {picture}
            </BookPage>
          }
          right={
            <BookPage safe={false} pad={22} top={40} contentContainerStyle={{ gap: 18 }}>
              {words}
              {buttons}
            </BookPage>
          }
        />
      ) : (
        <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={s.wrap}>
            {count}
            {picture}
            {words}
          </ScrollView>
          {/* Always in the same place, so a thumb can run through the list. */}
          <View style={s.foot}>{buttons}</View>
        </SafeAreaView>
      )}
    </>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 16, gap: 18 },
  title: {
    fontSize: 27,
    fontWeight: '800',
    lineHeight: 34,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  foot: { paddingHorizontal: 20, paddingTop: 8, gap: 10 },
});
