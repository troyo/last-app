import { Linking, View } from 'react-native';
import { Heading, Row, Rows } from '../components/blocks';
import { Spread } from '../components/Book';
import { AppIcon, Card, Text } from '../components/ui';
import { TERMS } from '../lib/agreement';
import { useTheme } from '../lib/theme';

const SHORT = [
  'This is general information, not medical or legal advice.',
  'If you can reach a doctor or emergency services, do that first.',
  'Guides can be wrong or out of date. You use them at your own risk.',
];

// The safety terms: the three things that matter most, then every word of them.
export default function Legal() {
  const t = useTheme();
  return (
    <Spread
      split={4}
      contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 0, gap: 12, paddingBottom: 40 }}
    >
      <Heading>The short version</Heading>
      <Card style={{ gap: 14 }}>
        {SHORT.map((line) => (
          <View key={line} style={{ flexDirection: 'row', gap: 12 }}>
            <AppIcon name="check-circle" size={24} color={t.accent} />
            <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, flex: 1 }}>{line}</Text>
          </View>
        ))}
      </Card>
      <Heading>More to read</Heading>
      <Rows>
        <Row
          art="shield"
          title="Privacy policy"
          sub="Opens on our website"
          onPress={() => Linking.openURL('https://trylastapp.com/privacy/').catch(() => {})}
        />
        <Row
          art="papers"
          title="Terms of use"
          sub="Opens on our website"
          onPress={() => Linking.openURL('https://trylastapp.com/terms/').catch(() => {})}
        />
      </Rows>
      <Heading>The full terms</Heading>
      <Card style={{ gap: 18 }}>
        {TERMS.map((section) => (
          <View key={section.title} style={{ gap: 4 }}>
            <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', lineHeight: 24 }}>
              {section.title}
            </Text>
            <Text style={{ color: t.text, fontSize: 16, lineHeight: 24 }}>{section.body}</Text>
          </View>
        ))}
      </Card>
    </Spread>
  );
}
