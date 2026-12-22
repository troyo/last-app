// Shows a saved article on the phone.
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { WebView } from 'react-native-webview';

const LINK_PREFIX = 'lastapp://item/';
const HELP_PREFIX = 'lastapp://help/';
const SHARE_LINK = 'lastapp://share';

export type ReaderCommand =
  | { type: 'find'; query: string }
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'clear' };
export type ReaderMessage = { type: 'find'; count: number; at: number } | { type: 'ready' };
export type HtmlViewHandle = { send: (cmd: ReaderCommand) => void };

export const HtmlView = forwardRef<
  HtmlViewHandle,
  {
    html: string;
    background: string;
    dark: boolean;
    onOpenItem: (id: string) => void;
    /** A link to one of the app's own step-by-step cards. */
    onOpenHelp?: (id: string) => void;
    /** The "Send this to someone" link at the end of a guide. */
    onShare?: () => void;
    onMessage?: (msg: ReaderMessage) => void;
    onReady?: () => void;
  }
>(function HtmlView(props, ref) {
  const web = useRef<{ injectJavaScript: (code: string) => void } | null>(null);
  useImperativeHandle(ref, () => ({
    send: (cmd) =>
      web.current?.injectJavaScript(
        `window.__reader && window.__reader(${JSON.stringify(cmd)}); true;`,
      ),
  }));
  return (
    <WebView
      bounces={false}
      ref={(w) => {
        web.current = w;
      }}
      originWhitelist={['*']}
      source={{ html: props.html }}
      style={{ backgroundColor: props.background }}
      forceDarkOn={props.dark}
      // The page says when it has been drawn (see reader-page.ts). "Loaded" comes earlier than
      // that on a long guide, so it only counts as a fallback a moment later.
      onLoadEnd={() => setTimeout(() => props.onReady?.(), 1500)}
      onMessage={(e) => {
        try {
          const msg: ReaderMessage = JSON.parse(e.nativeEvent.data);
          if (msg.type === 'ready') props.onReady?.();
          else props.onMessage?.(msg);
        } catch {
          // not one of ours
        }
      }}
      // Block every network request: this page must work offline, and
      // shouldn't leak what someone is reading. Links to other saved
      // guides open inside the app.
      onShouldStartLoadWithRequest={(req) => {
        if (req.url.startsWith(LINK_PREFIX)) {
          props.onOpenItem(req.url.slice(LINK_PREFIX.length));
          return false;
        }
        if (req.url === SHARE_LINK) {
          props.onShare?.();
          return false;
        }
        if (req.url.startsWith(HELP_PREFIX)) {
          props.onOpenHelp?.(req.url.slice(HELP_PREFIX.length));
          return false;
        }
        return req.url === 'about:blank' || req.url.startsWith('data:');
      }}
    />
  );
});
