// People as faces with their names under them, in rows that wrap: twenty fit where a list would
// hold six. Used at night right after inviting, and on the circle's own page.
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { firstName, Person } from '../../lib/circle';
import { ON } from '../Scene';
import { Text } from '../ui';
import { Face } from './parts';

/** Whoever still needs an invite comes first, where they can't be missed. */
export const inOrder = (people: Person[]) =>
  [...people].sort((a, b) => Number(b.state === 'new') - Number(a.state === 'new'));

export function Faces(props: {
  people: Person[];
  /** How wide each person's space is, and how big their face. */
  tile: number;
  size: number;
  onPerson: (p: Person) => void;
  /** Choosing who to send an invite to again: every face is a button. */
  picking?: boolean;
  /** Puts an "Add" circle at the end. */
  onAdd?: () => void;
  /** The words' color, off the night picture. There, every face opens that person. */
  ink?: string;
}) {
  const { tile, size, ink = ON.text } = props;
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View
      style={[
        s.faces,
        // Off the night picture, the first face lines up with the words over it.
        !!props.ink && { justifyContent: 'flex-start', marginHorizontal: (size - tile) / 2 },
      ]}
    >
      {props.people.map((p) => {
        const waiting = p.state === 'new';
        const name = firstName(p.name);
        return (
          <Pressable
            key={p.id}
            disabled={!props.ink && !props.picking && !waiting}
            onPress={() => props.onPerson(p)}
            accessibilityRole="button"
            accessibilityLabel={
              props.picking
                ? `Send ${name} the invite again`
                : `${name}, ${waiting ? 'not invited yet' : 'invited'}`
            }
            style={({ pressed }) => [s.tile, { width: tile }, pressed && { opacity: 0.6 }]}
          >
            {waiting ? (
              <View style={[s.empty, round, { borderColor: ink }]}>
                <Text maxFontSizeMultiplier={1} style={[s.letter, { color: ink }]}>
                  {name.charAt(0).toUpperCase()}
                </Text>
              </View>
            ) : (
              <Face person={p} size={size} style={!props.ink && s.ring} />
            )}
            <Text
              maxFontSizeMultiplier={1.2}
              numberOfLines={name.includes(' ') ? 2 : 1}
              style={[s.name, { color: ink }]}
            >
              {name}
            </Text>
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
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[s.name, { color: ink }]}>
            Add
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  faces: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 12 },
  tile: { alignItems: 'center', gap: 4 },
  ring: { borderWidth: 3, borderColor: '#FFFFFF' },
  empty: {
    borderWidth: 3,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  add: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: { fontSize: 24, fontWeight: '800' },
  name: { fontSize: 15.5, fontWeight: '700', lineHeight: 19, textAlign: 'center' },
});
