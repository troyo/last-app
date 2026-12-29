// The box people type in, everywhere but Search (which works the same way by itself).
//
// React Native's own way is to send every letter to the app and have the app write the whole
// text back into the box. Someone typing fast is a letter or two ahead of that answer, and the
// letters in between were lost: a phone number came out short. So here the box keeps what is
// typed, and the app only writes in it when it wants something else there: an emptied box after
// Send, a name that was picked, or digits with the letters taken out.
import { ComponentProps, useState } from 'react';
import { TextInput, useWindowDimensions } from 'react-native';
import { useTheme } from '../lib/theme';

type Props = Omit<ComponentProps<typeof TextInput>, 'defaultValue' | 'value'> & { value: string };

export function TypeBox({ value, onChangeText, onBlur, ...rest }: Props) {
  const [typed, setTyped] = useState(value);
  // The text the box was last given. It has to stay the same while someone types, because the
  // phone takes any change to it as an order to replace what is there.
  const [given, setGiven] = useState(value);
  const differs = value !== typed;
  // Dark mode or a new text size in the middle of typing: the phone needs the words again to
  // redraw them, or a long message stays dark on dark.
  const look = `${useTheme().text} ${useWindowDimensions().fontScale}`;
  const [drawn, setDrawn] = useState(look);
  if (drawn !== look) {
    setDrawn(look);
    if (!differs) setGiven(typed);
  }
  if (differs && given !== value) setGiven(value);
  return (
    <TextInput
      {...rest}
      defaultValue={given}
      value={differs ? value : undefined}
      onChangeText={(text) => {
        setTyped(text);
        onChangeText?.(text);
      }}
      onBlur={(e) => {
        // Nobody is typing now. A box redrawn later (dark mode, bigger text) keeps the text.
        if (!differs) setGiven(typed);
        onBlur?.(e);
      }}
    />
  );
}
