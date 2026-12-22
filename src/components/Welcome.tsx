// Plays the welcome (welcome-page.ts) full screen, right after someone starts Unlimited.
// If it can't be shown for any reason, it steps aside: nobody gets stuck after paying.
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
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
  const ready = useRef(false);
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
    // Not drawn after a few seconds: go on without it.
    const timer = setTimeout(() => !ready.current && latest.current(), 5000);
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={s.page}>
      <StatusBar style="light" />
      {html !== '' && (
        <WebView
          originWhitelist={['*']}
          source={{ html }}
          style={s.page}
          containerStyle={s.page}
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
            if (said === 'ready') ready.current = true;
            else if (said === 'next') leave();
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

const s = StyleSheet.create({ page: { flex: 1, backgroundColor: NIGHT } });
