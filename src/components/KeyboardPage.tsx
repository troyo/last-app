import { ComponentRef, ReactNode, RefObject, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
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

/**
 * For a scrolling form inside a KeyboardPage: brings the box being typed in up above the
 * keyboard and the button floating over the page. Spread the result on the ScrollView.
 */
export function useBoxInView(
  scroller: RefObject<ComponentRef<typeof ScrollView> | null>,
  /** How much of the page's bottom the floating button covers. */
  covered: number,
) {
  const at = useRef(0);
  const frame = useRef<ComponentRef<typeof View>>(null);
  const reveal = () => {
    const box = TextInput.State.currentlyFocusedInput?.();
    if (!box || !frame.current) return;
    frame.current.measureInWindow((_x, top, _w, height) =>
      box.measureInWindow((_bx, y, _bw, h) => {
        const over = y + h + 16 - (top + height - covered);
        if (over > 0) scroller.current?.scrollTo({ y: at.current + over, animated: true });
      }),
    );
  };
  const latest = useRef(reveal);
  latest.current = reveal;
  useEffect(() => {
    // After the page has made room for the keyboard.
    const sub = Keyboard.addListener('keyboardDidShow', () =>
      setTimeout(() => latest.current(), 60),
    );
    return () => sub.remove();
  }, []);
  return {
    frame,
    // Moving to another box while the keyboard is already up.
    onFocus: () => {
      setTimeout(() => latest.current(), 60);
    },
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      at.current = e.nativeEvent.contentOffset.y;
    },
  };
}
