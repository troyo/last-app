// "Retrace my steps": record a walk, then follow the arrow back along it. No map and no signal.
import { useEffect, useMemo, useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { useHeading } from '../../lib/compass';
import { locate, locationRefused } from '../../lib/locate';
import { directionTo } from '../../lib/places-db';
import { useTheme } from '../../lib/theme';
import {
  alongPath,
  endWalk,
  keepWalking,
  lengthWords,
  LonLat,
  setBack,
  startWalk,
  turnBack,
  usePath,
  useWalk,
  wayBack,
} from '../../lib/trail';
import { useMe } from '../../lib/use-me';
import { ahead, bearingTo, turnWords, WayArrow } from '../HelpArrow';
import { BigAnswer, Say, ToolPage, Tips } from '../ToolPage';
import { Button, Card, Text } from '../ui';

export function Retrace() {
  const walk = useWalk();
  const path = usePath(!!walk);
  if (!walk) return <Start />;
  if (walk.recording) return <Recording since={walk.since} path={path} />;
  return <GoingBack path={path} back={walk.back ?? path.length - 1} />;
}

const stop = () =>
  Alert.alert('Delete this walk?', 'The arrow won’t be able to lead you back.', [
    { text: 'Keep it', style: 'cancel' },
    { text: 'Delete it', style: 'destructive', onPress: endWalk },
  ]);

const TIPS = (
  <Tips
    title="Before you count on it"
    tips={[
      'Start it before you set off. It can’t know where you walked before.',
      'You can lock your phone and put it in your pocket. Don’t swipe the app closed: that stops it.',
      'It uses more battery than usual. Start with a good charge.',
      'Look back now and then, and remember what you see. A phone can break or run out.',
    ]}
  />
);

function Start() {
  const [state, setState] = useState<'idle' | 'looking' | 'off' | 'lost' | 'full'>('idle');
  const start = () => {
    setState('looking');
    locate(60000).then((fix) => {
      if (!fix) return setState(locationRefused() ? 'off' : 'lost');
      if (!startWalk()) setState('full');
    });
  };
  return (
    <ToolPage tips={TIPS}>
      <BigAnswer
        big={
          state === 'off'
            ? 'Location is off'
            : state === 'lost'
              ? 'Can’t find you yet'
              : state === 'full'
                ? 'It didn’t start'
                : 'Going for a walk?'
        }
        under={
          state === 'off'
            ? 'Turn on Location for Last App in Settings, then try again.'
            : state === 'lost'
              ? 'Go outside, under open sky, then try again.'
              : state === 'full'
                ? 'Your phone may be full. Free up some space and try again.'
                : 'Start this when you set off. It remembers every turn, and an arrow leads you back the same way.'
        }
      />
      <Button
        label={state === 'looking' ? 'Finding you…' : 'Start recording'}
        disabled={state === 'looking'}
        onPress={start}
      />
      {state === 'off' && (
        <Button
          label="Open Settings"
          kind="secondary"
          onPress={() => Linking.openSettings().catch(() => {})}
        />
      )}
    </ToolPage>
  );
}

function Recording(props: { since: number; path: LonLat[] }) {
  const { since, path } = props;
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), Math.max(0, since + 45000 - Date.now()));
    return () => clearTimeout(timer);
  }, [since]);
  const along = useMemo(() => alongPath(path), [path]);
  const far = along[along.length - 1] ?? 0;
  const time = new Date(since).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  const none = path.length === 0;
  return (
    <ToolPage tips={TIPS}>
      <BigAnswer
        over={`Recording since ${time}`}
        big={
          none
            ? slow
              ? 'No path yet'
              : 'Finding you…'
            : path.length < 2
              ? 'Ready. Start walking'
              : lengthWords(far)
        }
        under={
          none && slow
            ? 'Go outside, under open sky. If that doesn’t help, turn on Precise Location for Last App in Settings.'
            : 'You can lock your phone. It keeps recording in your pocket.'
        }
        bad={none && slow}
      />
      {none && slow && (
        <Button
          label="Open Settings"
          kind="secondary"
          onPress={() => Linking.openSettings().catch(() => {})}
        />
      )}
      {path.length > 1 && <PathPicture path={path} />}
      <Button
        label="Take me back"
        disabled={path.length < 2}
        onPress={() => turnBack(path.length)}
      />
      <Button label="Stop and delete" kind="secondary" onPress={stop} />
    </ToolPage>
  );
}

function GoingBack(props: { path: LonLat[]; back: number }) {
  const { path, back } = props;
  const { heading, missing } = useHeading();
  const { me, state, find } = useMe();
  const along = useMemo(() => alongPath(path), [path]);
  const way = useMemo(
    () => (me && path.length > 1 ? wayBack(path, along, me, back) : null),
    [me, path, along, back],
  );
  // Kept, so closing the app in the middle doesn't start the way back over.
  const at = way?.at;
  useEffect(() => {
    if (at !== undefined) setBack(at);
  }, [at]);

  if (path.length < 2)
    return (
      <ToolPage>
        <BigAnswer big="No path to follow" under="The walk was too short to lead you back." />
        <Button label="Start over" onPress={endWalk} />
      </ToolPage>
    );
  if (!me || !way)
    return (
      <ToolPage>
        <BigAnswer
          big={state === 'failed' ? 'Can’t find you yet' : 'Finding you…'}
          under="Stand still, under open sky if you can. With no signal it can take a minute."
        />
        <PathPicture path={path} />
        {state !== 'looking' && <Button label="Find me" onPress={find} />}
        <Button label="Stop and delete" kind="secondary" onPress={stop} />
      </ToolPage>
    );
  if (way.done)
    return (
      <ToolPage>
        <BigAnswer big="You’re back" under="This is where you started." />
        <PathPicture path={path} me={me} />
        <Button label="Finish" onPress={endWalk} />
      </ToolPage>
    );

  const live = heading !== null && !missing;
  // With no compass the arrow still helps: up is north.
  const turn = (bearingTo(me, way.to) - (live ? heading : 0) + 360) % 360;
  return (
    <ToolPage
      tips={
        <Tips
          tips={[
            live
              ? 'Hold your phone flat. The arrow turns with you.'
              : 'This phone has no compass. Point the top of it north, then go the way the arrow points.',
            'Trust your eyes first. If water, ice or a fallen tree is in the way, go around it.',
          ]}
        />
      }
    >
      <Card style={{ alignItems: 'center', gap: 6, paddingTop: 20 }}>
        <WayArrow
          turn={turn}
          heading={live ? heading : 0}
          facing={live && ahead(turn)}
          art={way.off ? 'walkroute' : 'trail'}
        />
        <Headline>{live ? turnWords(turn) : `Go ${directionTo(me, way.to)}`}</Headline>
        <Say center>
          {way.off
            ? `You’re about ${lengthWords(way.off)} off your path. The arrow leads back to it.`
            : `${lengthWords(way.left)} to where you started`}
        </Say>
      </Card>
      <PathPicture path={path} me={me} at={way.at} />
      <Button
        label="Keep walking instead"
        kind="secondary"
        onPress={() => keepWalking(path, way.at)}
      />
      <Button label="Stop and delete" kind="secondary" onPress={stop} />
    </ToolPage>
  );
}

function Headline(props: { children: string }) {
  const t = useTheme();
  return <Text style={[s.headline, { color: t.text }]}>{props.children}</Text>;
}

/** The walk seen from above, north up: a dot where it began, a dot where they are. */
function PathPicture(props: { path: LonLat[]; me?: LonLat; at?: number }) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const { path, me, at } = props;
  const H = 190;
  const PAD = 22;
  const all = me ? [...path, me] : path;
  const squash = Math.cos((path[0][1] * Math.PI) / 180);
  const xs = all.map((p) => p[0] * squash);
  const ys = all.map((p) => -p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min(
    (width - PAD * 2) / Math.max(x1 - x0, 1e-5),
    (H - PAD * 2) / Math.max(y1 - y0, 1e-5),
  );
  const put = (p: LonLat) => [
    width / 2 + (p[0] * squash - (x0 + x1) / 2) * scale,
    H / 2 + (-p[1] - (y0 + y1) / 2) * scale,
  ];
  const line = (list: LonLat[]) => list.map((p) => put(p).join(',')).join(' ');
  const [sx, sy] = put(path[0]);
  const [mx, my] = put(me ?? path[path.length - 1]);
  return (
    <Card style={{ paddingHorizontal: 0, paddingVertical: 0, gap: 0 }}>
      <View
        style={{ height: H }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessible
        accessibilityLabel="A drawing of your walk, with north at the top"
      >
        {width > 0 && (
          <Svg width={width} height={H}>
            <Polyline
              points={line(path)}
              stroke={t.border}
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Polyline
              points={line(at === undefined ? path : path.slice(0, at + 1))}
              stroke={t.accent}
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Circle cx={sx} cy={sy} r={9} fill="#E8783A" stroke="#FFFFFF" strokeWidth={3} />
            <Circle cx={mx} cy={my} r={9} fill="#2F7BE8" stroke="#FFFFFF" strokeWidth={3} />
          </Svg>
        )}
      </View>
      <View style={s.key}>
        <Dot color="#E8783A" text="Start" />
        <Dot color="#2F7BE8" text="You" />
      </View>
    </Card>
  );
}

function Dot(props: { color: string; text: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: props.color }} />
      <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>{props.text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  headline: { fontSize: 26, lineHeight: 32, fontWeight: '800', textAlign: 'center' },
  key: { flexDirection: 'row', justifyContent: 'center', gap: 24, paddingBottom: 14 },
});
