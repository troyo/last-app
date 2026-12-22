// The React Compiler skips this file: it reads the ticks straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Heading, Row, Rows } from '../../components/blocks';
import { howFor, useNeedSheet } from '../../components/NextUp';
import { ShareRow } from '../../components/ShareCard';
import { Card, ColorIcon, Text } from '../../components/ui';
import { Art } from '../../lib/art';
import {
  findChecklist,
  getChecklists,
  Group,
  isDone,
  itemKey,
  progressOf,
  toggle,
} from '../../lib/checklists';
import { areasOf } from '../../lib/plan';
import { getProfile } from '../../lib/place';
import { useTheme } from '../../lib/theme';
import { Book, BookPage, useBook } from '../../components/Book';

// The picture on each section's card, by the first words of its title.
const SECTION_ART: [string, Art][] = [
  ['Water', 'jug'],
  ['Food', 'cans'],
  ['Light', 'lantern'],
  ['Health', 'firstaid'],
  ['Warmth', 'blankets'],
  ['Papers', 'papers'],
  ['Staying sane', 'books'],
  ['Cooking', 'cook'],
  ['Heat', 'cook'],
  ['Keeping going', 'tools'],
  ['Growing', 'daylight'],
  ['News', 'radio'],
  ['Clothing', 'tools'],
  ['For hurricane', 'hurricane'],
  ['For tornado', 'tornado'],
  ['For earthquake', 'quake'],
  ['For wildfire', 'wildfire'],
  ['For floods', 'flood'],
  ['For cold', 'winter'],
  ['For the heat', 'hot'],
  ['For apartment', 'shelter'],
  ['Extra', 'where'],
];
const artFor = (title: string) =>
  SECTION_ART.find(([start]) => title.startsWith(start))?.[1] ?? 'list';

/** A line as a title and its details: "Food: cans, bars" and "Tarp (outdoors only)" both split. */
function split(text: string): [title: string, more?: string] {
  const m = /^(.+?): (.+)$/.exec(text) ?? /^(.+) \((.+)\)$/.exec(text);
  return m ? [m[1], m[2][0].toUpperCase() + m[2].slice(1)] : [text];
}

// One checklist. Tap a line to tick it; it's remembered on this phone.
// The "i" on a line slides up the same panel Prep uses: a picture, why it matters, the way to
// its guide. Nothing opens inside the list, so every line keeps its size and place.
export default function ChecklistScreen() {
  const t = useTheme();
  const book = useBook();
  // From Prep: only one area of the list (water, food...), or only what's still missing.
  const { id, area, left } = useLocalSearchParams<{
    id: string;
    area?: string;
    left?: string;
  }>();
  const [, refresh] = useState(0);
  const { sheet, show } = useNeedSheet(() => refresh((n) => n + 1));
  const list = findChecklist(id);
  // Fixed when the page opens, so a line stays put (ticked) while you shop.
  const [part] = useState(() => {
    if (!list || (!area && !left)) return null;
    const areas = areasOf(list).filter((a) => !area || a.id === area);
    return areas
      .map((a) => ({
        title: a.title,
        items: left ? a.items.filter((i) => !isDone(itemKey(list.id, i.id))) : a.items,
      }))
      .filter((g) => g.items.length > 0);
  });
  if (!list) return null;
  const groups: Group[] = part ?? list.groups;
  const title = left
    ? 'Shopping list'
    : area && part?.[0]
      ? `${part[0].title}, ${list.title}`
      : `Ready for ${list.title}`;
  const p = progressOf(list);
  const profile = getProfile();

  const group = (g: Group) => {
    const have = g.items.filter((i) => isDone(itemKey(list.id, i.id))).length;
    return (
      <Card key={g.title} style={s.card}>
        <View style={s.groupHead}>
          <ColorIcon name={artFor(g.title)} size={52} />
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={[s.group, { color: t.text }]}>
              {g.title}
            </Text>
            <Text style={{ color: t.muted, fontSize: 15, lineHeight: 20 }}>
              {have === g.items.length ? 'All set' : `${have} of ${g.items.length} ready`}
            </Text>
          </View>
          {g.forYou && (
            <View style={[s.badge, { backgroundColor: t.sun }]}>
              <Text style={s.badgeText}>Your area</Text>
            </View>
          )}
        </View>
        {g.note && (
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 22, paddingBottom: 6 }}>
            {g.note}
          </Text>
        )}
        {g.items.map((item) => {
          const key = itemKey(list.id, item.id);
          const on = isDone(key);
          const [name, more] = split(item.text);
          return (
            <View key={item.id} style={s.line}>
              <Pressable
                onPress={() => {
                  toggle(key);
                  refresh((n) => n + 1);
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={item.text}
                style={({ pressed }) => [s.item, pressed && { opacity: 0.6 }]}
              >
                <View
                  style={[
                    s.box,
                    { borderColor: on ? t.accent : t.muted },
                    on && { backgroundColor: t.accent },
                  ]}
                >
                  {on && <Ionicons name="checkmark" size={18} color={t.accentText} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      s.itemText,
                      { color: on ? t.muted : t.text },
                      on && { textDecorationLine: 'line-through' },
                    ]}
                  >
                    {name}
                  </Text>
                  {!!more && (
                    <Text style={{ color: t.muted, fontSize: 15, lineHeight: 20 }}>{more}</Text>
                  )}
                </View>
              </Pressable>
              {(item.why || howFor(item.id)) && (
                <Pressable
                  onPress={() => show({ list, item })}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Tips for: ${item.text}`}
                  style={s.tipBtn}
                >
                  <Ionicons name="information-circle-outline" size={24} color={t.accent} />
                </Pressable>
              )}
            </View>
          );
        })}
      </Card>
    );
  };
  const share = (
    <ShareRow
      label="Send this list to someone"
      content={{
        title,
        kind: 'Checklist',
        lines: groups.flatMap((g) => g.items.map((i) => i.text)),
      }}
    />
  );
  const hint = (
    <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
      Not sure? Tap <Ionicons name="information-circle-outline" size={18} color={t.accent} /> for a
      quick tip.
    </Text>
  );
  const head = part ? (
    <>
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
        {left
          ? `What you still need to last ${list.title}. Check things off as you get them.`
          : `What to have at home to last ${list.title}.`}
      </Text>
      {hint}
    </>
  ) : (
    <>
      <Card style={s.top}>
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>{list.blurb}</Text>
        <View style={s.score}>
          <Text style={[s.big, { color: t.accent }]}>{p.done}</Text>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>of {p.total} ready</Text>
        </View>
        <View style={[s.barBg, { backgroundColor: t.soft }]}>
          <View
            style={[s.bar, { width: `${(p.done / p.total) * 100}%`, backgroundColor: t.accent }]}
          />
        </View>
      </Card>

      {/* Says who the list was written for, or offers to tailor it. */}
      <Pressable
        onPress={() => router.push(profile ? '/home-edit?what=people' : '/place')}
        style={[s.fit, { backgroundColor: t.soft }]}
      >
        <Ionicons name="location" size={18} color={t.accent} />
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 21, flex: 1 }}>
          {profile
            ? `Written for ${profile.people} ${profile.people === 1 ? 'person' : 'people'} in ${profile.place}.`
            : 'Tell us where you live and this list will fit your home.'}
        </Text>
        <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>
          {profile ? 'Change' : 'Set up'}
        </Text>
      </Pressable>
      {hint}
    </>
  );
  const foot = part ? (
    share
  ) : (
    <>
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 21 }}>
        General guidelines. Adjust for children, health needs and what you already have.
      </Text>
      <Heading>More checklists</Heading>
      <Rows>
        {getChecklists()
          .filter((l) => l.id !== list.id)
          .map((l) => (
            <Row
              key={l.id}
              icon="clipboard-check"
              title={`Ready for ${l.title}`}
              sub={`${progressOf(l).done} of ${progressOf(l).total} ready`}
              // Swaps the list, so Back still goes to where they came from in one tap.
              onPress={() => router.replace(`/checklist/${l.id}`)}
            />
          ))}
      </Rows>
      {share}
    </>
  );
  // Open like a book, the list runs down the left page and carries on down the right one,
  // so about twice as much of the kit is in view.
  const half = Math.ceil(groups.length / 2);

  return (
    <>
      <Stack.Screen options={{ title }} />
      {book ? (
        <Book
          style={{ backgroundColor: t.bg }}
          left={
            <BookPage safe={false} pad={18} top={6} contentContainerStyle={s.page}>
              {head}
              {groups.slice(0, half).map(group)}
            </BookPage>
          }
          right={
            <BookPage safe={false} pad={18} top={6} contentContainerStyle={s.page}>
              {groups.slice(half).map(group)}
              {foot}
            </BookPage>
          }
        />
      ) : (
        <ScrollView
          bounces={false}
          style={{ backgroundColor: t.bg }}
          contentContainerStyle={s.wrap}
        >
          {head}
          {groups.map(group)}
          {foot}
        </ScrollView>
      )}
      {sheet}
    </>
  );
}

const s = StyleSheet.create({
  page: { gap: 12 },
  wrap: { paddingHorizontal: 18, paddingTop: 6, gap: 12, paddingBottom: 40 },
  barBg: { height: 10, borderRadius: 5, overflow: 'hidden' },
  bar: { height: 10, borderRadius: 5 },
  fit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 14,
    paddingRight: 18,
    paddingVertical: 12,
    borderRadius: 16,
  },
  card: { paddingVertical: 14 },
  top: { gap: 8, paddingVertical: 16 },
  score: { flexDirection: 'row', alignItems: 'baseline', gap: 7 },
  big: { fontSize: 34, lineHeight: 40, fontWeight: '800' },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 8 },
  group: { fontSize: 20, lineHeight: 25, fontWeight: '800' },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 15, fontWeight: '800', color: '#3D2A00' },
  // Space keeps the lines apart, not rules.
  line: { flexDirection: 'row', alignItems: 'center', minHeight: 54 },
  item: { flex: 1, flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 8 },
  box: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  tipBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
