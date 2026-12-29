// What every tool's page is made of.
import { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTheme } from '../lib/theme';
import { Book, useBook } from './Book';
import { Card, Text } from './ui';

// On a phone it is one scrolling page. Open like a book, the tool itself is the left page and
// its tips are the right page.
export function ToolPage(props: { children: ReactNode; tips?: ReactNode }) {
  const book = useBook();
  const page = (inside: ReactNode) => (
    <ScrollView
      bounces={false}
      contentContainerStyle={s.wrap}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      showsVerticalScrollIndicator={!book}
    >
      {inside}
    </ScrollView>
  );
  if (book) return <Book left={page(props.children)} right={page(props.tips)} />;
  return page(
    <>
      {props.children}
      {props.tips}
    </>,
  );
}

/** The answer, big, with a line over it and a line under it. */
export function BigAnswer(props: {
  over?: string;
  big: string;
  under?: string;
  bad?: boolean;
  /** The least height, so the page below doesn't move when the answer changes. */
  height?: number;
}) {
  const t = useTheme();
  return (
    <Card style={[s.center, { minHeight: props.height, justifyContent: 'center' }]}>
      {!!props.over && (
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', textAlign: 'center' }}>
          {props.over}
        </Text>
      )}
      <Text style={[s.huge, { color: props.bad ? t.bad : t.text }]}>{props.big}</Text>
      {!!props.under && <Say center>{props.under}</Say>}
    </Card>
  );
}

export function Say(props: { children: ReactNode; center?: boolean }) {
  const t = useTheme();
  return (
    <Text
      style={{
        color: t.text,
        fontSize: 17,
        lineHeight: 24,
        textAlign: props.center ? 'center' : 'left',
      }}
    >
      {props.children}
    </Text>
  );
}

export function Tips(props: { title?: string; tips: string[]; source?: string }) {
  const t = useTheme();
  return (
    <Card style={{ gap: 8 }}>
      {!!props.title && (
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>{props.title}</Text>
      )}
      {props.tips.map((text) => (
        <View key={text} style={{ flexDirection: 'row', gap: 10 }}>
          <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800' }}>•</Text>
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, flex: 1 }}>{text}</Text>
        </View>
      ))}
      {!!props.source && (
        <Text style={{ color: t.text, fontSize: 15 }}>Source: {props.source}</Text>
      )}
    </Card>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 14, paddingBottom: 40 },
  center: { alignItems: 'center', gap: 8 },
  huge: { fontSize: 36, fontWeight: '800', lineHeight: 43, textAlign: 'center' },
});
