// "Power's out": a page of its own, so Home never changes under anyone. It opens from Home or
// Emergency, has a way back at the top left, and picks up where it was until the lights are on.
import { router } from 'expo-router';
import { Pressable } from 'react-native';
import { Tiles } from '../components/blocks';
import { say } from '../components/Floats';
import { OutageList, OutageMore, sinceWords, usePowerOut } from '../components/PowerOut';
import { goBack, onScene, ScenePage } from '../components/ScenePage';
import { Button, Text, Tile } from '../components/ui';
import { trackUse } from '../lib/analytics';
import { endOutage, resumeOutage, useMinute, useOutage } from '../lib/power-out';

export default function PowerOut() {
  const powerOut = usePowerOut();
  const outage = useOutage();
  const now = useMinute(true);
  const backOn = () => {
    const was = endOutage();
    if (was) trackUse('power_out', { status: 'ended' });
    goBack();
    say('Good to hear. We’ll stop counting.', () => was && resumeOutage(was));
  };

  const since = !!outage && (
    <Pressable
      onPress={powerOut.change}
      accessibilityRole="button"
      accessibilityLabel={`${sinceWords(outage, now)}. Change the time`}
      hitSlop={8}
      style={{ minHeight: 40, justifyContent: 'center' }}
    >
      <Text style={onScene}>
        {sinceWords(outage, now)}
        {'  '}
        <Text style={[onScene, { textDecorationLine: 'underline' }]}>Change</Text>
      </Text>
    </Pressable>
  );

  const first = outage ? (
    <>
      <OutageList outage={outage} />
      <Button label="The power is back on" kind="secondary" onPress={backOn} />
    </>
  ) : (
    // Opened from an old link, or the undo ran out: ask instead of showing an empty page.
    <Button label="Tell us when it went out" onPress={powerOut.change} />
  );
  const rest = !!outage && (
    <>
      <OutageMore outage={outage} />
      <Tiles>
        <Tile small art="torch" title="Light" onPress={() => router.push('/tools/light')} />
        <Tile small art="sos" title="SOS" onPress={() => router.push('/tools/sos')} />
        <Tile small art="hospital" title="Closest help" onPress={() => router.push('/closest')} />
      </Tiles>
    </>
  );

  return <ScenePage scene="out" title="Power’s out" under={since} first={first} rest={rest} />;
}
