// The middle of Home: the headline with the search box and six quick buttons, the row that opens what to do when everything is down,
// and the tools. Few pictures on purpose, so the red button and the search box stay first.
import { Ionicons } from '@expo/vector-icons';
import { Href, router } from 'expo-router';
import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { Art } from '../lib/art';
import { PATH_PICTURE } from '../lib/path-picture';
import { usePicture } from '../lib/pictures';
import { useTextScale } from '../lib/text-scale';
import { useNight, useTheme } from '../lib/theme';
import { useHop } from '../lib/way-back';
import { PhotoRow, Tiles } from './blocks';
import { Card, ColorIcon, Text } from './ui';

const NEEDS: [Art, string, Href][] = [
  ['jug', 'Water', '/topic/water'],
  ['tent', 'Shelter', '/topic/shelter'],
  ['burn', 'Fire', '/help/fire'],
  ['cans', 'Food', '/topic/food'],
  ['lantern', 'Power', '/topic/power'],
  ['map', 'Maps', '/maps'],
];

/** "What do you need?" over two ways to answer it: the search box, then six small buttons. */
export function Needs(props: { ask: ReactNode }) {
  const t = useTheme();
  const hop = useHop();
  // With bigger text (Settings) one to a row, so no name is cut.
  const big = useTextScale() > 1.2;
  const buttons = NEEDS.map(([art, title, href]) => (
    <Card
      key={title}
      onPress={() => (href === '/maps' ? hop(href) : router.push(href))}
      label={title}
      style={s.need}
    >
      <ColorIcon name={art} size={34} bare />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={[s.needName, { color: t.text }]}
      >
        {title}
      </Text>
      <Ionicons name="chevron-forward" size={20} color={t.muted} />
    </Card>
  ));
  return (
    <View style={{ gap: 12, paddingTop: 8 }}>
      <Text accessibilityRole="header" style={[s.ask, { color: t.text }]}>
        What do you need?
      </Text>
      {props.ask}
      {big ? <View style={{ gap: 10 }}>{buttons}</View> : <Tiles across={2}>{buttons}</Tiles>}
    </View>
  );
}

const TOOLS: [Art, string, Href][] = [
  ['sos', 'SOS', '/tools/sos'],
  ['where', 'Where am I', '/tools/where'],
  ['starpin', 'Mark a spot', '/tools/mark'],
  ['tools', 'All tools', '/tools'],
];

/** The tools people reach for most, in one slim box. */
export function ToolRow() {
  const t = useTheme();
  // Four across; with bigger text (Settings) or a very small phone two, so no name is cut.
  const narrow = useWindowDimensions().width < 350;
  const big = useTextScale() > 1.2 || narrow;
  return (
    <Card style={s.box}>
      {TOOLS.map(([art, title, href]) => (
        <Pressable
          key={title}
          onPress={() => router.push(href)}
          accessibilityRole="button"
          accessibilityLabel={title}
          style={({ pressed }) => [
            s.item,
            // Longer names get more of the row, so all four stay the same size.
            big ? { width: '50%' } : { flexGrow: 1 },
            pressed && { opacity: 0.6, transform: [{ scale: 0.96 }] },
          ]}
        >
          <ColorIcon name={art} size={40} bare />
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[s.name, { color: t.text }]}
          >
            {title}
          </Text>
        </Pressable>
      ))}
    </Card>
  );
}

export function PathRow() {
  const picture = usePicture(PATH_PICTURE);
  const night = useNight();
  return (
    <PhotoRow
      title="If it all goes down"
      sub="What to do from hour 1 to year 1"
      onPress={() => router.push('/plan')}
      art={(style) => (
        <View style={[style, s.path]}>
          <Image
            source={picture}
            style={[s.pathArt, { opacity: night ? 0.6 : 1 }]}
            accessibilityIgnoresInvertColors
          />
        </View>
      )}
    />
  );
}

const s = StyleSheet.create({
  ask: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  need: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 58,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  needName: { flex: 1, fontSize: 17, lineHeight: 22, fontWeight: '700' },
  box: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 12,
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  item: { alignItems: 'center', gap: 5, minHeight: 66, paddingHorizontal: 2 },
  name: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  path: { aspectRatio: 720 / 520, overflow: 'hidden' },
  // The wide picture, moved so the two people walking are in the small frame.
  pathArt: { position: 'absolute', left: -52, bottom: 0, width: 214, height: 92 },
});
