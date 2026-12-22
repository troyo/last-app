// The React Compiler skips this file: it reads the ticks straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Heading, Row, Rows } from '../../components/blocks';
import { howFor } from '../../components/NextUp';
import { ShareRow } from '../../components/ShareCard';
import { Card, Text } from '../../components/ui';
import {
  findChecklist,
  getChecklists,
  isDone,
  itemKey,
  progressOf,
  toggle,
} from '../../lib/checklists';
import { getProfile } from '../../lib/place';
import { useTheme } from '../../lib/theme';
import { Book, BookPage, useBook } from '../../components/Book';

// One checklist. Tap a line to tick it; it's remembered on this phone.
// "Why?" on a line opens a short, plain explanation of why it matters, and the way to its guide.
export default function ChecklistScreen() {
  const t = useTheme();
  const book = useBook();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [, refresh] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const list = findChecklist(id);
  if (!list) return null;
  const p = progressOf(list);
  const profile = getProfile();

  const group = (g: (typeof list.groups)[number]) => (
    <View key={g.title} style={{ gap: 8 }}>
      <View style={s.groupHead}>
        <Text style={[s.group, { color: t.text }]}>{g.title}</Text>
        {g.forYou && (
          <View style={[s.badge, { backgroundColor: t.sun }]}>
            <Text style={s.badgeText}>For your area</Text>
          </View>
        )}
      </View>
      {g.note && <Text style={{ color: t.text, fontSize: 16, lineHeight: 21 }}>{g.note}</Text>}
      <Card style={{ paddingVertical: 4 }}>
        {g.items.map((item, i) => {
          const key = itemKey(list.id, item.id);
          const on = isDone(key);
          const showWhy = open === key;
          const how = howFor(item.id);
          return (
            <View
              key={item.id}
              style={[
                i > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: t.border,
                },
              ]}
            >
              <View style={s.line}>
                <Pressable
                  onPress={() => {
                    toggle(key);
                    refresh((n) => n + 1);
                  }}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={s.item}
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
                  <Text
                    style={[
                      s.itemText,
                      { color: on ? t.muted : t.text },
                      on && { textDecorationLine: 'line-through' },
                    ]}
                  >
                    {item.text}
                  </Text>
                </Pressable>
                {(item.why || how) && (
                  <Pressable
                    onPress={() =>
                      item.why ? setOpen(showWhy ? null : key) : router.push(`/help/${how}`)
                    }
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.why ? 'Why' : 'How'}: ${item.text}`}
                    style={s.whyBtn}
                  >
                    <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>
                      {showWhy ? 'Close' : item.why ? 'Why?' : 'How?'}
                    </Text>
                  </Pressable>
                )}
              </View>
              {showWhy && (
                <View style={[s.why, { backgroundColor: t.soft }]}>
                  <Text style={{ color: t.text, fontSize: 15, lineHeight: 22 }}>{item.why}</Text>
                  {how && (
                    <Pressable
                      onPress={() => router.push(`/help/${how}`)}
                      accessibilityRole="button"
                      style={s.how}
                    >
                      <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>
                        Show me how
                      </Text>
                      <Ionicons name="chevron-forward" size={18} color={t.accent} />
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          );
        })}
      </Card>
    </View>
  );
  const head = (
    <>
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 21 }}>{list.blurb}</Text>
      <View style={[s.barBg, { backgroundColor: t.border }]}>
        <View
          style={[s.bar, { width: `${(p.done / p.total) * 100}%`, backgroundColor: t.accent }]}
        />
      </View>
      <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>
        {p.done} of {p.total} done
      </Text>

      {/* Says who the list was written for, or offers to tailor it. */}
      <Pressable onPress={() => router.push('/place')} style={[s.fit, { backgroundColor: t.soft }]}>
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
    </>
  );
  const foot = (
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
      <ShareRow
        label="Send this list to someone"
        content={{
          title: `Ready for ${list.title}`,
          kind: 'Checklist',
          lines: list.groups.flatMap((g) => g.items.map((i) => i.text)),
        }}
      />
    </>
  );
  // Open like a book, the list runs down the left page and carries on down the right one,
  // so about twice as much of the kit is in view.
  const half = Math.ceil(list.groups.length / 2);

  return (
    <>
      <Stack.Screen options={{ title: `Ready for ${list.title}` }} />
      {book ? (
        <Book
          style={{ backgroundColor: t.bg }}
          left={
            <BookPage safe={false} pad={18} top={6} contentContainerStyle={s.page}>
              {head}
              {list.groups.slice(0, half).map(group)}
            </BookPage>
          }
          right={
            <BookPage safe={false} pad={18} top={6} contentContainerStyle={s.page}>
              {list.groups.slice(half).map(group)}
              {foot}
            </BookPage>
          }
        />
      ) : (
        <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={s.wrap}>
          {head}
          {list.groups.map(group)}
          {foot}
        </ScrollView>
      )}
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
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  group: { fontSize: 18, fontWeight: '800' },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 15, fontWeight: '800', color: '#3D2A00' },
  line: { flexDirection: 'row', alignItems: 'center' },
  item: { flex: 1, flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 13 },
  box: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: { flex: 1, fontSize: 16, lineHeight: 22 },
  whyBtn: { minWidth: 52, height: 44, alignItems: 'flex-end', justifyContent: 'center' },
  how: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  why: { marginLeft: 38, marginBottom: 12, padding: 12, borderRadius: 14 },
});
