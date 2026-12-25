// People as faces with their names under them, in rows that wrap: twenty fit where a list would
// hold six. Used at night right after inviting, and on the circle's own page.
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { firstName, Person } from '../../lib/circle';
import { ON } from '../Scene';
import { Text } from '../ui';
import { Face, YOU } from './parts';

/** Whoever still needs an invite comes first, where they can't be missed. */
export const inOrder = (people: Person[]) =>
  [...people].sort((a, b) => Number(b.state === 'new') - Number(a.state === 'new'));

export function Faces(props: {
  people: Person[];
  /** How wide each person's space is, and how big their face. */
  tile: number;
  size: number;
  onPerson?: (p: Person) => void;
  /** Choosing who to send an invite to again: every face is a button. */
  picking?: boolean;
  /** Puts an "Add" circle at the end. */
  onAdd?: () => void;
  /** Every face opens that person, not only the ones who still need an invite. */
  tap?: boolean;
  /** A word or two under the name, like how far away they are. */
  sub?: (p: Person) => string;
  /** Puts you first, with this under it. */
  you?: string;
  /** Puts a red minus on every face, on the page for taking someone out. */
  minus?: boolean;
}) {
  const { tile, size } = props;
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={s.faces}>
      {props.you !== undefined && (
        <View style={[s.tile, { width: tile }]} accessible accessibilityLabel={`You, ${props.you}`}>
          <Face letters="You" color={YOU} size={size} style={s.ring} />
          <Text maxFontSizeMultiplier={1.2} style={s.name}>
            You
          </Text>
          <Text maxFontSizeMultiplier={1.2} numberOfLines={2} style={s.sub}>
            {props.you}
          </Text>
        </View>
      )}
      {props.people.map((p) => {
        const waiting = p.state === 'new';
        const name = firstName(p.name);
        const sub = props.sub?.(p);
        return (
          <Pressable
            key={p.id}
            disabled={!props.onPerson || (!props.tap && !props.picking && !waiting)}
            onPress={() => props.onPerson?.(p)}
            accessibilityRole={props.onPerson ? 'button' : 'text'}
            accessibilityLabel={
              props.picking
                ? `Send ${name} the invite again`
                : [
                    name,
                    waiting
                      ? 'not invited yet'
                      : sub || (p.state === 'sent' && 'hasn’t joined yet'),
                  ]
                    .filter(Boolean)
                    .join(', ')
            }
            style={({ pressed }) => [s.tile, { width: tile }, pressed && { opacity: 0.6 }]}
          >
            <View>
              <Face person={p} size={size} style={s.ring} />
              {props.minus && (
                <View style={s.minus}>
                  <Ionicons name="remove" size={18} color="#FFFFFF" />
                </View>
              )}
            </View>
            <Text
              maxFontSizeMultiplier={1.2}
              numberOfLines={name.includes(' ') ? 2 : 1}
              style={s.name}
            >
              {name}
            </Text>
            {!!sub && (
              <Text maxFontSizeMultiplier={1.2} numberOfLines={2} style={s.sub}>
                {sub}
              </Text>
            )}
          </Pressable>
        );
      })}
      {props.onAdd && (
        <Pressable
          onPress={props.onAdd}
          accessibilityRole="button"
          accessibilityLabel="Add someone"
          style={({ pressed }) => [s.tile, { width: tile }, pressed && { opacity: 0.6 }]}
        >
          <View style={[s.add, round]}>
            <Ionicons name="add" size={size / 2} color={ON.text} />
          </View>
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={s.name}>
            Add
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  faces: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 16 },
  tile: { alignItems: 'center', gap: 4 },
  ring: { borderWidth: 3, borderColor: '#FFFFFF' },
  add: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  minus: {
    position: 'absolute',
    right: -4,
    top: -3,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 3,
    borderColor: '#0B1A2C',
    backgroundColor: '#C93A26',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sub: { color: '#D5E0EA', fontSize: 15, lineHeight: 19, marginTop: -2, textAlign: 'center' },
  name: { color: ON.text, fontSize: 15.5, fontWeight: '700', lineHeight: 19, textAlign: 'center' },
});
