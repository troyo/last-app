import { ComponentRef, ReactNode, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useTheme } from '../lib/theme';

/**
 * A page whose bottom bar rises with the keyboard. The app draws its own title bar above each
 * page, and iOS measures the keyboard from the top of the screen, so the page has to say how far
 * down it starts. Without that the bar stops one title bar too low, under the keyboard.
 */
export function KeyboardPage(props: { children: ReactNode }) {
  const t = useTheme();
  const page = useRef<ComponentRef<typeof View>>(null);
  const [top, setTop] = useState(0);
  return (
    <View
      ref={page}
      collapsable={false}
      style={{ flex: 1, backgroundColor: t.bg }}
      onLayout={() => page.current?.measureInWindow((_x, y) => setTop(Math.max(0, y || 0)))}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={top}
      >
        {props.children}
      </KeyboardAvoidingView>
    </View>
  );
}
