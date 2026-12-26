import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ComponentType, useEffect, useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { Signal } from '../../../modules/signal';
import {
  Choice,
  guidePicture,
  Heading,
  PhotoTile,
  Picture,
  Rows,
  Tiles,
} from '../../components/blocks';
import { ToolPage, Tips } from '../../components/ToolPage';
import { FoodCheck } from '../../components/tools/FoodCheck';
import { Mark } from '../../components/tools/Mark';
import { Plant } from '../../components/tools/Plant';
import { Ration } from '../../components/tools/Ration';
import { Retrace } from '../../components/tools/Retrace';
import { Solar } from '../../components/tools/Solar';
import { Bullets, Button, Card, ColorIcon, Text } from '../../components/ui';
import { pointWords, useHeading } from '../../lib/compass';
import { Fix, locate } from '../../lib/locate';
import { flashes } from '../../lib/morse';
import { openPaywall } from '../../lib/paywall';
import {
  addReading,
  pressureLog,
  Reading,
  trendOf,
  TrendKind,
  usePressure,
} from '../../lib/pressure';
import { trialDays, usePlan } from '../../lib/purchases';
import { shareSheet } from '../../lib/share';
import { useTheme } from '../../lib/theme';
import { PAID_TOOLS, PaidTool, ToolId, toolTitle } from '../../lib/tools';
import { useWalk } from '../../lib/trail';

// One page per tool. Each does one thing, says what it is doing in plain words,
// and has one big button.
export default function ToolScreen() {
  const { id } = useLocalSearchParams<{ id: ToolId }>();
  const plan = usePlan();
  const walking = !!useWalk();
  const paid = PAID_TOOLS.find((p) => p.id === id);
  // Someone out on a recorded walk always gets the way back, whatever happened to their plan.
  const locked = !!paid && plan.tier !== 'large' && !plan.keeps && !(id === 'retrace' && walking);
  return (
    <>
      <Stack.Screen options={{ title: toolTitle(id) }} />
      {locked ? <Locked tool={paid} /> : <Tool id={id} />}
    </>
  );
}

const PAGES: Record<ToolId, ComponentType> = {
  sos: Sos,
  where: Where,
  mark: Mark,
  compass: Compass,
  food: FoodCheck,
  watch: Watch,
  light: Light,
  retrace: Retrace,
  ration: Ration,
  plant: Plant,
  solar: Solar,
};
function Tool({ id }: { id: ToolId }) {
  const One = PAGES[id];
  return One ? <One /> : null;
}

/** A tool that comes with Unlimited: what it does, and the way to get it. */
function Locked({ tool }: { tool: PaidTool }) {
  const t = useTheme();
  const days = trialDays();
  return (
    <ToolPage>
      <Card style={s.center}>
        <ColorIcon name={tool.art} size={96} bare />
        <Text style={[s.failed, { color: t.text }]}>{tool.title}</Text>
        <Text style={[s.failedSay, { color: t.text }]}>{tool.lead}</Text>
      </Card>
      <Card>
        <Bullets items={tool.points} />
      </Card>
      <Button
        label={days > 0 ? `Try it free for ${days} days` : 'Get Unlimited'}
        onPress={() => openPaywall('tools')}
      />
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 23, textAlign: 'center' }}>
        Part of Unlimited, with every guide and all the offline maps you want.
      </Text>
    </ToolPage>
  );
}

/**
 * The whole screen as a signal lamp: white for "on", black for "off", at full size.
 * It repeats until tapped. The screen is kept awake while it runs.
 */
function Flasher(props: {
  morse: string;
  label: string;
  /** The flashlight and the alarm too, in time with the screen. */
  lamp: boolean;
  alarm: boolean;
  onStop: () => void;
}) {
  const { lamp, alarm } = props;
  const [on, setOn] = useState(false);
  // The words run along the long side of the phone, so they can be as big as possible and
  // someone far away can read them. Long messages break into two lines.
  const { width, height } = useWindowDimensions();
  const long = Math.max(width, height);
  const short = Math.min(width, height);
  const words = props.label.trim().split(/\s+/);
  let lines = [props.label.trim()];
  if (props.label.trim().length > 9 && words.length > 1) {
    // Break at the space nearest the middle.
    let best = 1;
    let gap = Infinity;
    for (let i = 1; i < words.length; i++) {
      const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length);
      if (d < gap) {
        gap = d;
        best = i;
      }
    }
    lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
  }
  // A wider gap between words: at this size a single space all but disappears.
  lines = lines.map((l) => l.replace(/ /g, ' \u00A0'));
  const longest = Math.max(1, ...lines.map((l) => l.length));
  // Bold capitals are about 0.68 of their size wide.
  const size = Math.floor(
    Math.min((long * 0.86) / (longest * 0.68), (short * 0.7) / (lines.length * 1.05)),
  );
  useEffect(() => {
    const plan = flashes(props.morse);
    if (!plan.length) return;
    activateKeepAwakeAsync('signal').catch(() => {});
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      const now = plan[i % plan.length];
      setOn(now.on);
      if (lamp) Signal?.light(now.on);
      if (alarm) Signal?.sound(now.on);
      i += 1;
      timer = setTimeout(step, now.ms);
    };
    step();
    return () => {
      clearTimeout(timer);
      Signal?.end();
      deactivateKeepAwake('signal').catch(() => {});
    };
  }, [props.morse, lamp, alarm]);
  return (
    <Modal animationType="fade" onRequestClose={props.onStop} statusBarTranslucent>
      <Pressable
        onPress={props.onStop}
        accessibilityRole="button"
        accessibilityLabel="Stop the signal"
        style={[s.flash, { backgroundColor: on ? '#FFFFFF' : '#000000' }]}
      >
        <View
          style={{
            width: long,
            height: short,
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ rotate: width < height ? '90deg' : '0deg' }],
          }}
        >
          <Text
            style={{
              color: on ? '#000000' : '#FFFFFF',
              fontSize: size,
              lineHeight: size * 1.05,
              fontWeight: '800',
              textAlign: 'center',
            }}
          >
            {lines.join('\n')}
          </Text>
          <Text
            style={{
              position: 'absolute',
              bottom: 14,
              color: on ? '#000000' : '#FFFFFF',
              fontSize: 17,
              fontWeight: '700',
            }}
          >
            Tap anywhere to stop
          </Text>
        </View>
      </Pressable>
    </Modal>
  );
}

// The screen as a lamp: plain white, as bright as the phone allows, until tapped.
function Light() {
  const t = useTheme();
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    activateKeepAwakeAsync('light').catch(() => {});
    return () => {
      deactivateKeepAwake('light').catch(() => {});
    };
  }, [on]);
  return (
    <ToolPage
      tips={
        <Tips
          tips={[
            'Turn your screen brightness all the way up for the most light.',
            'Stand the phone against a clear water bottle to spread the light around a room.',
            'It uses battery fast. Turn it off as soon as you’re done.',
          ]}
        />
      }
    >
      <Card style={s.center}>
        <ColorIcon name="torch" size={64} />
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, textAlign: 'center' }}>
          Turns your whole screen white, like a small lamp. Good for reading, finding things, or
          lighting a room a little.
        </Text>
      </Card>
      <Button label="Turn the light on" onPress={() => setOn(true)} />
      {on && (
        <Modal animationType="fade" onRequestClose={() => setOn(false)} statusBarTranslucent>
          <Pressable
            onPress={() => setOn(false)}
            accessibilityRole="button"
            accessibilityLabel="Turn the light off"
            style={[s.flash, { backgroundColor: '#FFFFFF', justifyContent: 'flex-end' }]}
          >
            <Text style={{ color: '#6B6B6B', fontSize: 18, fontWeight: '700', marginBottom: 40 }}>
              Tap anywhere to turn off
            </Text>
          </Pressable>
        </Modal>
      )}
    </ToolPage>
  );
}

function Sos() {
  const t = useTheme();
  const [running, setRunning] = useState(false);
  const [lamp, setLamp] = useState(true);
  const [alarm, setAlarm] = useState(true);
  return (
    <ToolPage
      tips={
        <Tips
          title="To be found"
          tips={[
            'Point the back of your phone toward where help may come from: a road, the sky, open water.',
            'Light shows best at night. In daylight, wave something bright too.',
            ...(Signal
              ? ['Turn the volume all the way up, and hold the phone away from your ears.']
              : ['Turn your screen brightness all the way up.']),
            'It uses a lot of battery. Signal when you hear or see someone, then rest.',
          ]}
        />
      }
    >
      <Card style={s.center}>
        <Text style={[s.big, { color: t.text }]}>· · · — — — · · ·</Text>
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, textAlign: 'center' }}>
          Three short, three long, three short. It means “I need help” everywhere in the world.
        </Text>
      </Card>
      <Button label="Start SOS" onPress={() => setRunning(true)} />
      {/* Not every build can do these two; the screen always flashes. */}
      {!!Signal && (
        <Rows>
          <Choice many art="torch" title="Flashlight" on={lamp} onPress={() => setLamp(!lamp)} />
          <Choice many art="sos" title="Loud alarm" on={alarm} onPress={() => setAlarm(!alarm)} />
        </Rows>
      )}
      {running && (
        <Flasher
          morse="... --- ..."
          label="SOS"
          lamp={lamp}
          alarm={alarm}
          onStop={() => setRunning(false)}
        />
      )}
    </ToolPage>
  );
}

function Compass() {
  const t = useTheme();
  const { heading, missing } = useHeading();
  // Some phones say they have a compass and then never answer. Don't leave anyone waiting.
  const [slow, setSlow] = useState(false);
  const waiting = heading === null;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(timer);
  }, [waiting]);
  const size = 280;
  const c = size / 2;
  if (missing || (waiting && slow)) {
    return (
      <ToolPage>
        <Picture source={guidePicture('find-way', 5)} style={{ borderRadius: 24 }} />
        <Text style={[s.failed, { color: t.text }]}>
          {missing ? 'This phone has no compass' : 'The compass isn’t working'}
        </Text>
        <Text style={[s.failedSay, { color: t.text }]}>
          You can still find north. The sun rises in the east and sets in the west. At midday in
          North America it sits to the south.
        </Text>
        <Button label="Find your way without it" onPress={() => router.push('/help/find-way')} />
      </ToolPage>
    );
  }
  const deg = heading ?? 0;
  return (
    <ToolPage
      tips={
        <Tips
          tips={[
            'Hold the phone flat, like a plate.',
            'The red line points north. Turn until N is at the top to face north.',
            'Step away from cars, metal and magnets. They throw the needle off.',
            'If it looks wrong, wave the phone in a figure 8 a few times.',
          ]}
        />
      }
    >
      <View style={s.center}>
        <Text style={{ color: t.text, fontSize: 40, fontWeight: '800' }}>
          {heading === null ? 'Finding north…' : pointWords(deg)}
        </Text>
        <Text style={{ color: t.text, fontSize: 19 }}>
          {heading === null ? ' ' : `${Math.round(deg)}° · the top of your phone points this way`}
        </Text>
      </View>
      <View style={s.center}>
        <Svg width={size} height={size} accessibilityLabel="Compass">
          <Circle cx={c} cy={c} r={c - 4} fill={t.card} stroke={t.text} strokeWidth={3} />
          {/* The dial turns so that N always sits where north really is. */}
          <Svg x={0} y={0} width={size} height={size}>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
              const r = ((a - deg - 90) * Math.PI) / 180;
              const label = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][a / 45];
              const main = a % 90 === 0;
              return (
                <SvgText
                  key={a}
                  x={c + Math.cos(r) * (c - 34)}
                  y={c + Math.sin(r) * (c - 34) + (main ? 10 : 7)}
                  fontSize={main ? 28 : 18}
                  fontWeight="800"
                  fill={a === 0 ? '#E03A40' : t.text}
                  textAnchor="middle"
                >
                  {label}
                </SvgText>
              );
            })}
            {(() => {
              const r = ((-deg - 90) * Math.PI) / 180;
              return (
                <Line
                  x1={c}
                  y1={c}
                  x2={c + Math.cos(r) * (c - 70)}
                  y2={c + Math.sin(r) * (c - 70)}
                  stroke="#E03A40"
                  strokeWidth={6}
                  strokeLinecap="round"
                />
              );
            })()}
          </Svg>
          {/* A fixed mark at the top: the way the phone is pointing. */}
          <Path d={`M ${c - 12} 2 L ${c + 12} 2 L ${c} 24 Z`} fill={t.text} />
          <Circle cx={c} cy={c} r={7} fill={t.text} />
        </Svg>
      </View>
    </ToolPage>
  );
}

const spot = (v: number, pos: string, neg: string) =>
  `${Math.abs(v).toFixed(5)}° ${v >= 0 ? pos : neg}`;

function Where() {
  const t = useTheme();
  const [fix, setFix] = useState<Fix | null>(null);
  const [state, setState] = useState<'idle' | 'looking' | 'failed'>('idle');
  const find = () => {
    setState('looking');
    locate(60000).then((f) => {
      setFix(f);
      setState(f ? 'idle' : 'failed');
    });
  };
  if (state === 'failed')
    return (
      <ToolPage>
        <Picture source={guidePicture('find-way', 5)} style={{ borderRadius: 24 }} />
        <Text style={[s.failed, { color: t.text }]}>Can’t find you yet</Text>
        <Text style={[s.failedSay, { color: t.text }]}>
          Go outside, where you can see open sky. Hold still for a minute, then try again. No signal
          is needed.
        </Text>
        <Button label="Try again" onPress={find} />
        <Button
          kind="secondary"
          label="Check that Location is on"
          onPress={() => Linking.openSettings().catch(() => {})}
        />
        <Heading>Without GPS</Heading>
        <Tiles across={2}>
          <PhotoTile
            picture={guidePicture('lost')}
            title="If you’re lost"
            onPress={() => router.push('/help/lost')}
          />
          <PhotoTile
            picture={guidePicture('find-way')}
            title="Find your way"
            onPress={() => router.push('/help/find-way')}
          />
        </Tiles>
      </ToolPage>
    );
  return (
    <ToolPage
      tips={
        <Tips
          tips={[
            'It works best outside, with open sky above you.',
            'The first time can take a minute or two. Hold still.',
            'If you’re moving, check again before you tell anyone.',
          ]}
        />
      }
    >
      {fix ? (
        <Card style={s.center}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>You are at</Text>
          <Text style={[s.coords, { color: t.text }]} selectable>
            {spot(fix.lat, 'N', 'S')}
          </Text>
          <Text style={[s.coords, { color: t.text }]} selectable>
            {spot(fix.lon, 'E', 'W')}
          </Text>
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, textAlign: 'center' }}>
            Read these two numbers to a rescuer, or write them on a note. They pin your spot to
            within a few steps, anywhere on Earth.
          </Text>
        </Card>
      ) : (
        <Card style={s.center}>
          <ColorIcon name="where" size={64} />
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, textAlign: 'center' }}>
            Your phone can find where you are from satellites. It works with no cell signal and no
            Wi‑Fi.
          </Text>
        </Card>
      )}
      {fix && (
        <Button
          label="Send my spot to someone"
          onPress={() =>
            shareSheet(
              `I am at ${spot(fix.lat, 'N', 'S')}, ${spot(fix.lon, 'E', 'W')}. Type those two numbers into any map to find me.`,
              undefined,
              'my_spot',
            )
          }
        />
      )}
      <Button
        kind={fix ? 'secondary' : 'primary'}
        label={
          state === 'looking' ? 'Looking… this can take a minute' : fix ? 'Check again' : 'Find me'
        }
        disabled={state === 'looking'}
        onPress={find}
      />
    </ToolPage>
  );
}

function Time(p: { label: string; value: string }) {
  const t = useTheme();
  return (
    <Card style={{ flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 6 }}>
      <Text style={{ color: t.text, fontSize: 15 }}>{p.label}</Text>
      <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', textAlign: 'center' }}>
        {p.value}
      </Text>
    </Card>
  );
}

// What each pressure trend means, in plain words. A guess from one sensor, never a forecast.
const WATCH: Record<TrendKind, { head: string; text: string; bad?: boolean }> = {
  wait: {
    head: 'Just started',
    text: 'Open this again in about an hour. What matters is how it changes between readings.',
  },
  steady: {
    head: 'Steady',
    text: 'No big change is showing. The weather will likely hold for now.',
  },
  rising: {
    head: 'Rising',
    text: 'Pressure is going up. That usually means the weather is clearing.',
  },
  falling: {
    head: 'Falling',
    text: 'The weather is likely turning. Wind or rain may arrive in the next 12 hours. Check again in an hour.',
  },
  fast: {
    head: 'Falling fast',
    text: 'A storm is likely within hours. Get ready now: bring things in, charge phones, fill water.',
    bad: true,
  },
  veryFast: {
    head: 'Falling very fast',
    text: 'Strong wind and heavy weather could be close. Get to solid shelter and stay there.',
    bad: true,
  },
};

function Watch() {
  const t = useTheme();
  const { hpa, missing } = usePressure();
  const [rows, setRows] = useState<Reading[]>(pressureLog);
  // Keep the first live reading, then one every ten minutes while this stays open.
  useEffect(() => {
    if (hpa !== null) setRows(addReading(hpa));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hpa === null, Math.floor(Date.now() / 600e3)]);
  if (missing) {
    return (
      <ToolPage>
        <Card style={{ gap: 8 }}>
          <Text style={{ color: t.text, fontSize: 20, fontWeight: '800' }}>
            This phone can’t read air pressure
          </Text>
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
            Watch the sky instead. Clouds getting lower and darker, a sudden cool wind, or the wind
            swinging around all mean weather is coming.
          </Text>
        </Card>
      </ToolPage>
    );
  }
  if (hpa === null) {
    return (
      <ToolPage>
        <Card style={s.center}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>
            Checking the air pressure…
          </Text>
        </Card>
      </ToolPage>
    );
  }
  const trend = trendOf(rows, { at: Date.now(), hpa });
  const w = WATCH[trend.kind];
  const change = Math.abs(trend.per3h);
  const hours = Math.round(trend.spanMin / 6) / 10;
  return (
    <ToolPage
      tips={
        <Tips
          title="Good to know"
          tips={[
            'Works with no signal. It uses a sensor inside your phone.',
            'Your phone can only take a reading while Last App is open. Open the app every hour or so when the weather worries you.',
            'Stay at the same height. Going up a hill or a few floors drops the pressure too, and looks like a storm.',
            'This is a hint, not a forecast. A thunderstorm can build with no warning. Trust the sky and any official alert first.',
          ]}
          source="3-hour pressure bands used in marine weather forecasts (UK Met Office)"
        />
      }
    >
      <Card style={s.center}>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>Air pressure is</Text>
        <Text style={[s.huge, { color: w.bad ? t.bad : t.text }]}>{w.head}</Text>
        <Text style={{ color: t.text, fontSize: 19, lineHeight: 26, textAlign: 'center' }}>
          {w.text}
        </Text>
      </Card>
      <View style={s.times}>
        <Time label="Right now" value={`${Math.round(hpa)} mb`} />
        <Time
          label={
            trend.kind === 'wait' ? 'Change' : `Last ${hours === 1 ? 'hour' : `${hours} hours`}`
          }
          value={
            trend.kind === 'wait'
              ? 'Not yet'
              : `${trend.per3h < 0 ? 'Down' : 'Up'} ${((change * trend.spanMin) / 180).toFixed(1)} mb`
          }
        />
      </View>
    </ToolPage>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 14, paddingBottom: 40 },
  center: { alignItems: 'center', gap: 8 },
  failed: { fontSize: 28, fontWeight: '800', lineHeight: 34, textAlign: 'center' },
  failedSay: { fontSize: 18, lineHeight: 26, textAlign: 'center' },
  times: { flexDirection: 'row', gap: 8 },
  big: { fontSize: 30, fontWeight: '800', letterSpacing: 1, textAlign: 'center' },
  huge: { fontSize: 38, fontWeight: '800', lineHeight: 46, textAlign: 'center' },
  coords: { fontSize: 32, fontWeight: '800', lineHeight: 40, fontVariant: ['tabular-nums'] },
  flash: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
});
