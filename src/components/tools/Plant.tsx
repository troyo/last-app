// "What to plant": what can go in the ground today where they live, and what comes next.
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Fix, locate } from '../../lib/locate';
import { useMyPlaces } from '../../lib/my-places';
import { findState, getProfile } from '../../lib/place';
import { dayWords, frostAt, Planting, plantingNow } from '../../lib/planting';
import { useTheme } from '../../lib/theme';
import { Heading, Row, Rows } from '../blocks';
import { BigAnswer, Say, ToolPage, Tips } from '../ToolPage';
import { Button, Card, Text } from '../ui';

const DAY = 86400000;

export function Plant() {
  const t = useTheme();
  const home = useMyPlaces().find((p) => p.kind === 'home');
  const [state] = useState(() => findState(getProfile()?.state));
  const [fix, setFix] = useState<Fix | null>(null);
  const [looking, setLooking] = useState<'idle' | 'looking' | 'failed'>('idle');
  const at = fix ?? home ?? state;
  const lat = at?.lat;
  const lon = at?.lon;
  const frost = useMemo(
    () => (lat === undefined || lon === undefined ? null : frostAt(lat, lon)),
    [lat, lon],
  );
  const [today] = useState(() => new Date());
  const list = useMemo(() => (frost ? plantingNow(frost, today) : null), [frost, today]);
  const exact = !!(fix ?? home);

  const find = () => {
    setLooking('looking');
    locate(60000).then((f) => {
      if (f) setFix(f);
      setLooking(f ? 'idle' : 'failed');
    });
  };
  const findButton = !exact && (
    <>
      {looking === 'failed' && <Say>Can’t find you yet. Go outside, then try again.</Say>}
      <Button
        label={
          looking === 'looking'
            ? 'Looking…'
            : at
              ? 'Make it exact for where I am'
              : 'Use where I am'
        }
        kind={at ? 'secondary' : 'primary'}
        disabled={looking === 'looking'}
        onPress={find}
      />
    </>
  );
  const guides = (
    <Rows>
      <Row art="seedling" title="Start a food garden" onPress={() => router.push('/help/garden')} />
      <Row
        art="plate"
        title="Grow beans and potatoes"
        onPress={() => router.push('/help/staples')}
      />
    </Rows>
  );

  if (!at)
    return (
      <ToolPage tips={guides}>
        <BigAnswer
          big="Where do you live?"
          under="What you can plant depends on when it freezes there."
        />
        {findButton}
      </ToolPage>
    );
  if (!frost || !list || frost.kind === 'cold')
    return (
      <ToolPage tips={guides}>
        <BigAnswer
          big={frost ? 'It can freeze any month here' : 'We only have US dates'}
          under={
            frost
              ? 'Grow under cover: a window, a greenhouse or a box with a clear lid. Kale, radishes and lettuce do best.'
              : 'Ask a neighbor when the last frost of spring is. Plant beans, corn and squash after it.'
          }
        />
        {findButton}
      </ToolPage>
    );

  const { now, next } = list;
  const place = exact ? 'near you' : `in the middle of ${state?.name}`;
  return (
    <ToolPage
      tips={
        <>
          <Tips
            tips={[
              frost.kind === 'dates'
                ? `The last frost ${place} is around ${dayWords(frost.last)}. The first one in fall is around ${dayWords(frost.first)}. Hills and low spots can be weeks off.`
                : `It hardly freezes ${place}, so the heat of summer is what to plan around.`,
              'Frost on the way? Cover young plants with a sheet at night.',
              'Always look at the seed packet too. It knows your kind of seed.',
            ]}
            source={
              frost.kind === 'dates'
                ? 'NOAA frost dates 1991 to 2020. Purdue and Illinois Extension'
                : `NOAA frost dates 1991 to 2020. University of ${frost.zone === 'w' ? 'California' : 'Florida'} Extension`
            }
          />
          {guides}
        </>
      }
    >
      <BigAnswer
        over="Plant outside now"
        big={
          now.length
            ? now
                .slice(0, 2)
                .map((p) => p.crop.name)
                .join(', ')
            : 'Nothing yet'
        }
        under={
          now.length > 2
            ? `and ${now.length - 2} more, below.`
            : now.length
              ? undefined
              : next.length
                ? `First up: ${next[0].crop.name.toLowerCase()}, around ${date(today, next[0])}. Until then, grow sprouts or lettuce by a sunny window.`
                : undefined
        }
      />
      {findButton}
      {now.length > 0 && (
        <>
          <Heading>Plant now</Heading>
          <Rows>
            {now.map((p) => (
              <Line
                key={p.crop.id}
                p={p}
                end={p.left < 21 ? `Plant by ${date(today, { ...p, wait: p.left })}` : undefined}
              />
            ))}
          </Rows>
        </>
      )}
      {next.length > 0 && (
        <>
          <Heading>Coming up</Heading>
          <Card style={{ paddingVertical: 4 }}>
            {next.map((p, i) => (
              <View
                key={p.crop.id}
                accessible
                style={[
                  s.next,
                  i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
                ]}
              >
                <Text style={{ color: t.text, fontSize: 17, lineHeight: 23, flex: 1 }}>
                  {p.crop.name}
                </Text>
                <Text style={{ color: t.text, fontSize: 17, lineHeight: 23, fontWeight: '800' }}>
                  {date(today, p)}
                </Text>
              </View>
            ))}
          </Card>
        </>
      )}
    </ToolPage>
  );
}

const date = (today: Date, p: Planting) =>
  new Date(today.getTime() + p.wait * DAY).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
  });

function Line(props: { p: Planting; end?: string }) {
  const t = useTheme();
  const { crop } = props.p;
  return (
    <View accessible style={{ paddingVertical: 12, gap: 2 }}>
      <Text style={{ color: t.text, fontSize: 18, lineHeight: 24, fontWeight: '800' }}>
        {crop.name}
      </Text>
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>{crop.how}</Text>
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
        {crop.eat.startsWith('early') ? `Ready ${crop.eat}` : `Ready in about ${crop.eat}`}
      </Text>
      {!!props.end && (
        <Text style={{ color: t.bad, fontSize: 16, lineHeight: 22, fontWeight: '700' }}>
          {props.end}
        </Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  next: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
});
