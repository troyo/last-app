// Browser preview version: the same page in a frame.
import { useEffect, useRef, useState } from 'react';
import { guideCount } from '../lib/card-tiers';
import { loadWelcomeArt } from '../lib/welcome-art';
import { welcomePage } from '../lib/welcome-page';

export function Welcome(props: { plan: string; line: string; button: string; onDone: () => void }) {
  const [html, setHtml] = useState('');
  const done = useRef(props.onDone);
  done.current = props.onDone;
  useEffect(() => {
    loadWelcomeArt().then((art) =>
      setHtml(
        welcomePage({
          ...props,
          art,
          from: guideCount('small'),
          to: guideCount('large'),
          since: new Date().toLocaleDateString('en-US', { dateStyle: 'medium' }),
        }),
      ),
    );
    const listen = (e: MessageEvent) => e.data === 'next' && done.current();
    addEventListener('message', listen);
    return () => removeEventListener('message', listen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <iframe srcDoc={html} style={{ flex: 1, border: 0, background: '#04120D' }} />;
}
