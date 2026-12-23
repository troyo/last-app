// The circle on one sheet of paper, for a dead battery and for people without the app. The share
// sheet that opens prints it or saves it as a photo.
import { ComponentRef, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { MapPage, Says, Title } from '../../components/circle/parts';
import { Button, Text } from '../../components/ui';
import { byDistance, farWords, meetingSpot, useCircle } from '../../lib/circle';
import { shareSheet } from '../../lib/share';

export default function PaperPage() {
  const c = useCircle();
  const paper = useRef<ComponentRef<typeof View>>(null);
  const meet = meetingSpot(c);
  const people = byDistance(
    c.people.filter((p) => p.state === 'in'),
    c.home,
  );
  const print = async () => {
    try {
      const uri = await captureRef(paper, { format: 'png', quality: 1, width: 1275 });
      await shareSheet('', uri.startsWith('file') ? uri : `file://${uri}`, 'circle_paper');
    } catch {
      // Nothing was made, so there is nothing to share.
    }
  };
  return (
    <MapPage footer={<Button label="Print or save it" onPress={print} />}>
      <Title>Take it on paper</Title>
      <Says>{'For when a battery dies, or\nfor someone without the app.'}</Says>
      <View ref={paper} collapsable={false} style={s.paper}>
        <Text maxFontSizeMultiplier={1} style={s.title}>
          {c.name ? `${c.name}’s trusted circle` : 'My trusted circle'}
        </Text>
        {c.home && (
          <Line
            name="Home"
            lines={[[c.home.label, c.home.area || c.home.town].filter(Boolean).join(', ')]}
          />
        )}
        {people.map((p) => {
          const home = p.card?.home;
          return (
            <Line
              key={p.id}
              name={p.name}
              phone={p.phone}
              lines={
                home
                  ? [
                      [home.label, home.label && (home.area || home.town)]
                        .filter(Boolean)
                        .join(', '),
                      c.home ? `${farWords(c.home, home)} from home` : '',
                    ]
                  : []
              }
            />
          );
        })}
        {meet?.mine && (
          <Line
            name="If phones go down, meet at"
            lines={[
              meet.meet.spot.label ||
                `${meet.meet.spot.lat.toFixed(4)}, ${meet.meet.spot.lon.toFixed(4)}`,
            ]}
          />
        )}
      </View>
    </MapPage>
  );
}

const Line = (props: { name: string; phone?: string; lines: string[] }) => (
  <View>
    <Text maxFontSizeMultiplier={1} style={s.name}>
      {[props.name, props.phone?.replace(/[-\s]/g, (x) => (x === '-' ? '\u2011' : '\u00a0'))]
        .filter(Boolean)
        .join(', ')}
    </Text>
    {props.lines.filter(Boolean).map((l) => (
      <Text key={l} maxFontSizeMultiplier={1} style={s.line}>
        {l}
      </Text>
    ))}
  </View>
);

// Always black on white: it's paper.
const s = StyleSheet.create({
  paper: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0B1A15',
    borderRadius: 16,
    padding: 20,
    gap: 14,
    marginTop: 8,
  },
  title: { color: '#0B1A15', fontSize: 23, fontWeight: '800', lineHeight: 29 },
  name: { color: '#0B1A15', fontSize: 18, fontWeight: '800', lineHeight: 24 },
  line: { color: '#0B1A15', fontSize: 17, lineHeight: 23 },
});
