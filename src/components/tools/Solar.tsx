// "Aim a solar panel": which way, and how far to tilt it. The usual rule for panels moved by hand:
// tilt it by your latitude, 15 degrees steeper in winter and 15 flatter in summer.
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useHeading } from '../../lib/compass';
import { Fix, locate } from '../../lib/locate';
import { findState, getProfile } from '../../lib/place';
import { useTheme } from '../../lib/theme';
import { useTilt } from '../../lib/tilt';
import { Heading, Row, Rows } from '../blocks';
import { ahead, Arrow, turnWords } from '../HelpArrow';
import { BigAnswer, Say, ToolPage, Tips } from '../ToolPage';
import { Button, Card, Text } from '../ui';

/** Degrees from flat. `lat` is minus in the south, where the seasons are the other way round. */
export function panelTilt(lat: number, month: number): number {
  const m = lat < 0 ? (month + 6) % 12 : month;
  // March and September sit in between.
  const season = m === 2 || m === 8 ? 0 : m > 2 && m < 8 ? -15 : 15;
  return Math.max(5, Math.min(80, Math.round((Math.abs(lat) + season) / 5) * 5));
}

/** Near enough: a few degrees off costs almost no power. */
const CLOSE = 5;

export function Solar() {
  const t = useTheme();
  const { heading } = useHeading();
  const tilt = useTilt();
  const [state] = useState(() => findState(getProfile()?.state));
  const [month] = useState(() => new Date().getMonth());
  const [fix, setFix] = useState<Fix | null>(null);
  const [looking, setLooking] = useState(false);
  const lat = fix?.lat ?? state?.lat;

  if (lat === undefined)
    return (
      <ToolPage>
        <BigAnswer
          big="Where are you?"
          under="The best tilt depends on how far north or south you are."
        />
        <Button
          label={looking ? 'Looking…' : 'Use where I am'}
          disabled={looking}
          onPress={() => {
            setLooking(true);
            locate(60000).then((f) => {
              if (f) setFix(f);
              setLooking(false);
            });
          }}
        />
      </ToolPage>
    );

  const south = lat >= 0;
  const side = south ? 'south' : 'north';
  const want = panelTilt(lat, month);
  const turn = heading === null ? null : ((south ? 180 : 0) - heading + 360) % 360;
  const facing = turn !== null && ahead(turn);
  const off = tilt === null ? null : tilt - want;
  const good = off !== null && Math.abs(off) <= CLOSE;

  return (
    <ToolPage
      tips={
        <>
          <Tips
            title="Get more out of it"
            tips={[
              'Keep all of it in the sun. Shade on one corner can cut most of the power.',
              'In a hurry? Turn it toward the sun every couple of hours: morning, midday and afternoon.',
              'Wipe off dust, leaves and snow.',
              'Tie it down or weigh it down. Wind can pick it up.',
            ]}
          />
          <Rows>
            <Row
              art="solar"
              title="Charge a phone from the sun"
              onPress={() => router.push('/help/solar-phone')}
            />
          </Rows>
        </>
      }
    >
      <Card style={{ alignItems: 'center', gap: 6 }}>
        <Side tilt={want} />
        <Text style={[s.big, { color: t.text }]}>{`Face ${side}, tilted ${want}°`}</Text>
        <Say center>
          {want <= 20
            ? 'Almost flat, because the sun is high right now.'
            : want >= 50
              ? 'Steep, because the sun is low right now.'
              : 'About halfway up.'}
        </Say>
      </Card>

      <Heading>{`1. Find ${side}`}</Heading>
      <Card style={{ alignItems: 'center', gap: 12 }}>
        {turn === null ? (
          <Say center>
            {south
              ? 'No compass on this phone. At midday the sun is due south, so point the panel at it then.'
              : 'No compass on this phone. At midday the sun is due north, so point the panel at it then.'}
          </Say>
        ) : (
          <>
            <View style={[s.disc, { backgroundColor: facing ? t.accent : t.soft }]}>
              <Arrow turn={turn} size={104} color={facing ? t.accentText : t.accent} />
            </View>
            <Text style={[s.step, { color: t.text }]}>
              {facing ? `That’s ${side}` : turnWords(turn)}
            </Text>
            <Say center>
              Hold your phone flat, a few steps away from the panel. Then turn the panel to face
              that way.
            </Say>
          </>
        )}
      </Card>

      <Heading>2. Set the tilt</Heading>
      <Card style={{ alignItems: 'center', gap: 8 }}>
        {tilt === null ? (
          <Say center>
            {`Prop up the back edge until it leans about ${want}° from flat. Halfway to standing up is 45°.`}
          </Say>
        ) : (
          <>
            <Text style={[s.huge, { color: good ? t.accent : t.text }]}>{`${tilt}°`}</Text>
            <Text style={[s.step, { color: t.text }]}>
              {good ? 'That’s it' : off! < 0 ? 'Raise the back edge' : 'Lower the back edge'}
            </Text>
            <Say center>Lay your phone flat on the panel.</Say>
          </>
        )}
      </Card>
    </ToolPage>
  );
}

/** The panel from the side, at the tilt it needs, with the sun in front of it. */
function Side({ tilt }: { tilt: number }) {
  const t = useTheme();
  const r = (tilt * Math.PI) / 180;
  const x = 62;
  const y = 122;
  const long = 104;
  // Low edge at the left, facing the sun on the left.
  const ex = x + Math.cos(r) * long;
  const ey = y - Math.sin(r) * long;
  const ax = x + 34;
  return (
    <Svg
      width={220}
      height={136}
      viewBox="0 0 220 136"
      accessibilityLabel={`A panel at ${tilt} degrees`}
    >
      <Circle cx={26} cy={28} r={14} fill="#F5B83D" />
      <Line
        x1={20}
        y1={y + 5}
        x2={206}
        y2={y + 5}
        stroke={t.muted}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Line
        x1={ex}
        y1={ey}
        x2={ex}
        y2={y + 4}
        stroke={t.muted}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Line x1={x} y1={y} x2={ex} y2={ey} stroke="#E8783A" strokeWidth={12} strokeLinecap="round" />
      <Line
        x1={x}
        y1={y - 3}
        x2={ex}
        y2={ey - 3}
        stroke="#2F5D8C"
        strokeWidth={6}
        strokeLinecap="round"
      />
      <Path
        d={`M ${ax} ${y} A 34 34 0 0 0 ${x + Math.cos(r) * 34} ${y - Math.sin(r) * 34}`}
        stroke={t.text}
        strokeWidth={2.5}
        fill="none"
      />
    </Svg>
  );
}

const s = StyleSheet.create({
  big: { fontSize: 28, lineHeight: 34, fontWeight: '800', textAlign: 'center' },
  huge: { fontSize: 52, lineHeight: 60, fontWeight: '800', fontVariant: ['tabular-nums'] },
  step: { fontSize: 22, lineHeight: 28, fontWeight: '800', textAlign: 'center' },
  disc: {
    width: 136,
    height: 136,
    borderRadius: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
