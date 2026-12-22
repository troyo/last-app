import { router } from 'expo-router';
import { View } from 'react-native';
import { Heading, Row, Rows } from '../components/blocks';
import { Spread } from '../components/Book';
import { AppIcon, Card, Text } from '../components/ui';
import { useTheme } from '../lib/theme';

const OFFLINE = [
  'Every guide you’ve saved',
  'Maps you’ve saved, with walking directions',
  'The arrow to the closest hospital, shelter or water, or to a place you saved',
  'Ask, your plan, your lists and every tool',
];
const ONLINE = ['Saving more guides or a new map', 'Buying Unlimited', 'Writing to us'];

// What to open for what's happening, then what works with no signal. Each line goes there.
export default function About() {
  const t = useTheme();
  const go = (to: string) => () => router.push(to as never);
  const list = (lines: string[], icon: string, color: string) => (
    <Card style={{ gap: 13 }}>
      {lines.map((line) => (
        <View key={line} style={{ flexDirection: 'row', gap: 12 }}>
          <AppIcon name={icon} size={24} color={color} />
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, flex: 1 }}>{line}</Text>
        </View>
      ))}
    </Card>
  );
  return (
    <Spread split={2} contentContainerStyle={{ paddingHorizontal: 18, gap: 12, paddingBottom: 40 }}>
      <Heading>What to open, and when</Heading>
      <Rows>
        <Row
          art="firstaid"
          title="Someone’s hurt"
          sub="Emergency: tap what you see"
          onPress={go('/emergency')}
        />
        <Row
          art="bulb"
          title="The power’s out"
          sub="What to do first, hour by hour"
          onPress={go('/power-out')}
        />
        <Row
          art="compass"
          title="You need to get to help"
          sub="An arrow points the way"
          onPress={go('/closest')}
        />
        <Row art="map" title="You need a map" sub="Works once it’s saved" onPress={go('/maps')} />
        <Row
          art="chat"
          title="You have a question"
          sub="Ask it in your own words"
          onPress={go('/ask')}
        />
        <Row
          art="list"
          title="Nothing’s wrong yet"
          sub="Prep gets your home ready"
          onPress={go('/my-plan')}
        />
      </Rows>
      <Heading>Works with no signal</Heading>
      {list(OFFLINE, 'check-circle', t.accent)}
      <Heading>Needs internet for a moment</Heading>
      {list(ONLINE, 'wifi', t.text)}
      <Heading>What stays private</Heading>
      <Card style={{ gap: 10 }}>
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
          There’s no account. What you type, where you are, your plan and your lists stay on this
          phone.
        </Text>
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
          We count which guides and features get used, so we can make them better. The privacy
          policy has the details.
        </Text>
      </Card>
      <Rows>
        <Row art="sources" title="Where the guides come from" onPress={go('/sources')} />
        <Row art="shield" title="Safety and terms" onPress={go('/legal')} />
      </Rows>
    </Spread>
  );
}
