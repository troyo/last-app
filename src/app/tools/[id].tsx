import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { guidePicture, Heading, PhotoTile, Picture, Tiles } from '../../components/blocks';
import { Book, useBook } from '../../components/Book';
import { Button, Card, ColorIcon, Text } from '../../components/ui';
import { pointWords, useHeading } from '../../lib/compass';
import { Fix, locate } from '../../lib/locate';
import { flashes, toMorse } from '../../lib/morse';
import { findState, getProfile } from '../../lib/place';
import {
  addReading,
  pressureLog,
  Reading,
  trendOf,
  TrendKind,
  usePressure,
} from '../../lib/pressure';
import { shareSheet } from '../../lib/share';
import { clock, spanWords, sunTimes } from '../../lib/sun';
import { useTheme } from '../../lib/theme';
import { ToolId, toolTitle } from '../../lib/tools';

// A tool's page. On a phone it is one scrolling page. Open like a book, the tool itself is
// the left page and its tips are the right page.
function Page(props: { children: ReactNode; tips?: ReactNode }) {
  const book = useBook();
  if (!book)
    return (
      <ScrollView
        bounces={false}
        contentContainerStyle={s.wrap}
        keyboardShouldPersistTaps="handled"
      >
        {props.children}
        {props.tips}
      </ScrollView>
    );
  const page = (inside: ReactNode) => (
    <ScrollView
      bounces={false}
      contentContainerStyle={s.wrap}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {inside}
    </ScrollView>
  );
  return <Book left={page(props.children)} right={page(props.tips)} />;
}

// One page per tool. Each does one thing, says what it is doing in plain words,
// and has one big button.
export default function Tool() {
  const { id } = useLocalSearchParams<{ id: ToolId }>();
  return (
    <>
      <Stack.Screen options={{ title: toolTitle(id) }} />
      {id === 'sos' && <Sos />}
      {id === 'morse' && <Morse />}
      {id === 'compass' && <Compass />}
      {id === 'where' && <Where />}
      {id === 'daylight' && <Daylight />}
      {id === 'storm' && <Storm />}
      {id === 'watch' && <Watch />}
      {id === 'light' && <Light />}
    </>
  );
}

/**
 * The whole screen as a signal lamp: white for "on", black for "off", at full size.
 * It repeats until tapped. The screen is kept awake while it runs.
 */
function Flasher(props: { morse: string; label: string; onStop: () => void }) {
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
      i += 1;
      timer = setTimeout(step, now.ms);
    };
    step();
    return () => {
      clearTimeout(timer);
      deactivateKeepAwake('signal').catch(() => {});
    };
  }, [props.morse]);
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
    <Page
      tips={
        <Card style={{ gap: 8 }}>
          <Tip text="Turn your screen brightness all the way up for the most light." />
          <Tip text="Stand the phone against a clear water bottle to spread the light around a room." />
          <Tip text="It uses battery fast. Turn it off as soon as you’re done." />
        </Card>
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
    </Page>
  );
}

function Sos() {
  const t = useTheme();
  const [running, setRunning] = useState(false);
  return (
    <Page
      tips={
        <Card style={{ gap: 8 }}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>To be seen</Text>
          <Tip text="Turn your screen brightness all the way up." />
          <Tip text="Hold the screen toward where help may come from: a road, the sky, open water." />
          <Tip text="It shows best at night. In daylight, wave something bright instead." />
          <Tip text="It uses a lot of battery. Signal when you hear or see someone, then rest." />
        </Card>
      }
    >
      <Card style={s.center}>
        <Text style={[s.big, { color: t.text }]}>· · · — — — · · ·</Text>
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, textAlign: 'center' }}>
          Three short, three long, three short. It means “I need help” everywhere in the world.
        </Text>
      </Card>
      <Button label="Start flashing SOS" onPress={() => setRunning(true)} />
      {running && <Flasher morse="... --- ..." label="SOS" onStop={() => setRunning(false)} />}
    </Page>
  );
}

function Morse() {
  const t = useTheme();
  const [words, setWords] = useState('');
  const [running, setRunning] = useState(false);
  const morse = toMorse(words);
  return (
    <Page
      tips={
        <Text style={{ color: t.text, fontSize: 16, lineHeight: 23 }}>
          Keep it short. Few people read Morse, so use SOS if you just need help.
        </Text>
      }
    >
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
        Type a short message. The screen will flash it in Morse code, over and over.
      </Text>
      <TextInput
        value={words}
        onChangeText={setWords}
        placeholder="Like: NEED WATER"
        placeholderTextColor={t.muted}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={40}
        accessibilityLabel="Message to flash"
        style={[s.input, { color: t.text, backgroundColor: t.card, borderColor: t.cardEdge }]}
      />
      {!!morse && (
        <Card>
          <Text style={{ color: t.text, fontSize: 22, lineHeight: 32, letterSpacing: 2 }}>
            {morse.replace(/\./g, '·').replace(/-/g, '—')}
          </Text>
        </Card>
      )}
      <Button label="Start flashing" disabled={!morse} onPress={() => setRunning(true)} />
      {running && (
        <Flasher
          morse={morse}
          label={words.trim().toUpperCase()}
          onStop={() => setRunning(false)}
        />
      )}
    </Page>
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
      <Page>
        <Picture source={guidePicture('find-way', 5)} style={{ borderRadius: 24 }} />
        <Text style={[s.failed, { color: t.text }]}>
          {missing ? 'This phone has no compass' : 'The compass isn’t working'}
        </Text>
        <Text style={[s.failedSay, { color: t.text }]}>
          You can still find north. The sun rises in the east and sets in the west. At midday in
          North America it sits to the south.
        </Text>
        <Button label="Find your way without it" onPress={() => router.push('/help/find-way')} />
      </Page>
    );
  }
  const deg = heading ?? 0;
  return (
    <Page
      tips={
        <Card style={{ gap: 8 }}>
          <Tip text="Hold the phone flat, like a plate." />
          <Tip text="The red line points north. Turn until N is at the top to face north." />
          <Tip text="Step away from cars, metal and magnets. They throw the needle off." />
          <Tip text="If it looks wrong, wave the phone in a figure 8 a few times." />
        </Card>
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
    </Page>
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
      <Page>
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
      </Page>
    );
  return (
    <Page
      tips={
        <Card style={{ gap: 8 }}>
          <Tip text="It works best outside, with open sky above you." />
          <Tip text="The first time can take a minute or two. Hold still." />
          <Tip text="If you’re moving, check again before you tell anyone." />
        </Card>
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
    </Page>
  );
}

function Daylight() {
  const t = useTheme();
  const profile = getProfile();
  const home = findState(profile?.state);
  const [fix, setFix] = useState<Fix | null>(null);
  const [looking, setLooking] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    tick.current = setInterval(() => setNow(new Date()), 30000);
    return () => {
      if (tick.current) clearInterval(tick.current);
    };
  }, []);

  const at = fix ?? (home ? { lat: home.lat, lon: home.lon } : null);
  const today = at ? sunTimes(at.lat, at.lon, now) : null;
  const useGps = () => {
    setLooking(true);
    locate(60000).then((f) => {
      if (f) setFix(f);
      setLooking(false);
    });
  };

  if (!at || !today) {
    return (
      <Page>
        <Card style={s.center}>
          <ColorIcon name="daylight" size={64} />
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, textAlign: 'center' }}>
            To work out when it gets dark, the app needs to know roughly where you are.
          </Text>
        </Card>
        <Button
          label={looking ? 'Looking…' : 'Use where I am now'}
          disabled={looking}
          onPress={useGps}
        />
      </Page>
    );
  }

  const { rise, set } = today;
  const up = !!rise && !!set && now >= rise && now < set;
  const tomorrow = sunTimes(at.lat, at.lon, new Date(now.getTime() + 86400000));
  const nextRise = rise && now < rise ? rise : tomorrow.rise;
  return (
    <Page
      tips={
        <Card style={{ gap: 8 }}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>
            Use the light you have
          </Text>
          <Tip text="Stop and set up shelter while you still have two hours of light." />
          <Tip text="It stays light enough to see for about 30 minutes after sunset." />
          <Tip text="No clock? Hold your hand out at arm’s length. Each finger between the sun and the horizon is about 15 minutes." />
        </Card>
      }
    >
      <Card style={s.center}>
        {up && set ? (
          <>
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>Daylight left</Text>
            <Text style={[s.huge, { color: t.text }]}>
              {spanWords(set.getTime() - now.getTime())}
            </Text>
            <Text style={{ color: t.text, fontSize: 19 }}>The sun sets at {clock(set)}</Text>
          </>
        ) : nextRise ? (
          <>
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>It’s dark now</Text>
            <Text style={[s.huge, { color: t.text }]}>
              {spanWords(nextRise.getTime() - now.getTime())}
            </Text>
            <Text style={{ color: t.text, fontSize: 19 }}>until sunrise at {clock(nextRise)}</Text>
          </>
        ) : (
          <Text style={{ color: t.text, fontSize: 19, textAlign: 'center' }}>
            This far north or south, the sun doesn’t rise and set as usual today.
          </Text>
        )}
      </Card>
      {rise && set && (
        <View style={s.times}>
          <Time label="Sunrise" value={clock(rise)} />
          <Time label="Sunset" value={clock(set)} />
          <Time label="Daylight" value={spanWords(set.getTime() - rise.getTime())} />
        </View>
      )}
      {!fix && (
        <>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 23, textAlign: 'center' }}>
            Worked out for the middle of {home?.name}. It can be off by up to half an hour.
          </Text>
          <Button
            label={looking ? 'Looking…' : 'Make it exact for where I am'}
            kind="secondary"
            disabled={looking}
            onPress={useGps}
          />
        </>
      )}
    </Page>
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

// Count the seconds between the flash and the thunder. Sound takes about five seconds to
// travel a mile, so seconds / 5 = miles. Under 30 seconds is the danger zone, but thunder you
// can hear at all means lightning can reach you, so the far answer still says to get inside.
// (US National Weather Service lightning safety guidance.)
function Storm() {
  const t = useTheme();
  const [from, setFrom] = useState<number | null>(null);
  const [secs, setSecs] = useState<number | null>(null);
  const [, tick] = useState(0);
  useEffect(() => {
    if (from === null) return;
    const id = setInterval(() => tick((n) => n + 1), 200);
    return () => clearInterval(id);
  }, [from]);
  const counting = from !== null;
  const live = counting ? (Date.now() - from) / 1000 : 0;
  const miles = secs === null ? null : secs / 5;
  const close = secs !== null && secs < 30;
  const whole = Math.round(miles ?? 0);
  const milesWords =
    (miles ?? 0) < 0.5
      ? 'right on top of you'
      : `about ${whole} ${whole === 1 ? 'mile' : 'miles'} away`;
  return (
    <Page
      tips={
        <Card style={{ gap: 8 }}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>Staying safe</Text>
          <Tip text="If you can hear thunder at all, lightning can reach you." />
          <Tip text="A building or a hard-top car with the windows up is safe. A tent or a porch is not." />
          <Tip text="Stay in for 30 minutes after the last thunder you hear." />
          <Tip text="Caught outside? Get away from tall trees, open fields, hilltops and water. Don’t lie flat." />
          <Text style={{ color: t.text, fontSize: 15 }}>Source: US National Weather Service</Text>
        </Card>
      }
    >
      <Card style={s.center}>
        {secs === null ? (
          <>
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>
              {counting ? 'Counting… tap when you hear thunder' : 'How far away is the lightning?'}
            </Text>
            <Text style={[s.huge, { color: t.text }]}>
              {counting ? `${Math.floor(live)} seconds` : 'Tap at the flash'}
            </Text>
          </>
        ) : (
          <>
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>The lightning is</Text>
            <Text style={[s.huge, { color: t.text }]}>{milesWords}</Text>
            <Text
              style={{
                color: close ? t.bad : t.text,
                fontSize: 19,
                fontWeight: '700',
                textAlign: 'center',
              }}
            >
              {close
                ? 'Close enough to strike you. Get inside a building or a car now.'
                : 'Lightning can still reach you this far away. Get inside now, then count again to see if it’s coming closer.'}
            </Text>
          </>
        )}
      </Card>
      {secs === null ? (
        <Button
          label={counting ? 'I hear the thunder' : 'I see the flash'}
          onPress={() => {
            if (counting) {
              setSecs(live);
              setFrom(null);
            } else setFrom(Date.now());
          }}
        />
      ) : (
        <Button label="Count again" onPress={() => setSecs(null)} />
      )}
    </Page>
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
      <Page>
        <Card style={{ gap: 8 }}>
          <Text style={{ color: t.text, fontSize: 20, fontWeight: '800' }}>
            This phone can’t read air pressure
          </Text>
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
            Watch the sky instead. Clouds getting lower and darker, a sudden cool wind, or the wind
            swinging around all mean weather is coming.
          </Text>
        </Card>
      </Page>
    );
  }
  if (hpa === null) {
    return (
      <Page>
        <Card style={s.center}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>
            Checking the air pressure…
          </Text>
        </Card>
      </Page>
    );
  }
  const trend = trendOf(rows, { at: Date.now(), hpa });
  const w = WATCH[trend.kind];
  const change = Math.abs(trend.per3h);
  const hours = Math.round(trend.spanMin / 6) / 10;
  return (
    <Page
      tips={
        <Card style={{ gap: 8 }}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>Good to know</Text>
          <Tip text="Works with no signal. It uses a sensor inside your phone." />
          <Tip text="Your phone can only take a reading while Last App is open. Open the app every hour or so when the weather worries you." />
          <Tip text="Stay at the same height. Going up a hill or a few floors drops the pressure too, and looks like a storm." />
          <Tip text="This is a hint, not a forecast. A thunderstorm can build with no warning. Trust the sky and any official alert first." />
          <Text style={{ color: t.text, fontSize: 15 }}>
            Based on the 3-hour pressure bands used in marine weather forecasts (UK Met Office).
          </Text>
        </Card>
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
    </Page>
  );
}

function Tip({ text }: { text: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800' }}>•</Text>
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, flex: 1 }}>{text}</Text>
    </View>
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
  input: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 20,
    fontWeight: '700',
  },
  flash: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
});
