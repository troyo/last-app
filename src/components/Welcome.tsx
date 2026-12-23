// Plays the welcome (welcome-page.ts) full screen, right after someone starts Unlimited.
// If it can't be shown for any reason, it steps aside: nobody gets stuck after paying.
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { guideCount } from '../lib/card-tiers';
import { loadWelcomeArt } from '../lib/welcome-art';
import { welcomePage } from '../lib/welcome-page';

const NIGHT = '#04120D';

type Props = {
  plan: string;
  line: string;
  button: string;
  onDone: () => void;
};

const pageFor = async (p: Props) =>
  welcomePage({
    art: await loadWelcomeArt(),
    from: guideCount('small'),
    to: guideCount('large'),
    plan: p.plan,
    since: new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    line: p.line,
    button: p.button,
  });

export function Welcome(props: Props) {
  const [html, setHtml] = useState('');
  const [ready, setReady] = useState(false);
  const drawn = useRef(false);
  const left = useRef(false);
  const leave = () => {
    if (left.current) return;
    left.current = true;
    props.onDone();
  };
  const latest = useRef(leave);
  latest.current = leave;

  useEffect(() => {
    let live = true;
    pageFor(props)
      .then((page) => live && setHtml(page))
      .catch(() => latest.current());
    // Never drawn at all: go on without it. A slow, busy phone gets plenty of time, and has
    // the night scene to look at meanwhile.
    const timer = setTimeout(() => !drawn.current && latest.current(), 12000);
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={s.page}>
      <StatusBar style="light" />
      {/* The page's own first picture, there from the first moment while the page gets ready. */}
      <Image
        source={require('../../assets/open/night.jpg')}
        style={s.night}
        resizeMode="cover"
        fadeDuration={0}
      />
      {html !== '' && (
        <WebView
          originWhitelist={['*']}
          source={{ html }}
          style={s.clear}
          containerStyle={[s.clear, { opacity: ready ? 1 : 0 }]}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          contentInsetAdjustmentBehavior="never"
          textZoom={100}
          setSupportMultipleWindows={false}
          onError={leave}
          onContentProcessDidTerminate={leave}
          onRenderProcessGone={leave}
          onMessage={(e) => {
            const said = e.nativeEvent.data;
            if (said === 'ready') {
              drawn.current = true;
              setReady(true);
            } else if (said === 'next') leave();
            else if (said === 'finale' || said === 'open')
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            else if (said === 'tick')
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          }}
          // It never needs the internet, and never goes anywhere.
          onShouldStartLoadWithRequest={(r) => r.url === 'about:blank' || r.url.startsWith('data:')}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: NIGHT },
  night: { position: 'absolute', width: '100%', height: '100%' },
  clear: { flex: 1, backgroundColor: 'transparent' },
});
