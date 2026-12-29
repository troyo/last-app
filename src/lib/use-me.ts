// Where you are, kept up to date as you move, for the pages with an arrow on them.
import { useEffect, useState } from 'react';
import { canLocateQuietly, followMe, JUST_NOW, locate } from './locate';

export function useMe() {
  const [me, setMe] = useState<[number, number] | null>(null);
  const [state, setState] = useState<'idle' | 'looking' | 'failed'>(() =>
    canLocateQuietly() ? 'looking' : 'idle',
  );
  const find = () => {
    setState('looking');
    locate(60000, JUST_NOW).then((fix) => {
      if (fix) setMe([fix.lon, fix.lat]);
      setState(fix ? 'idle' : 'failed');
    });
  };
  useEffect(() => {
    // Only on its own if they've said yes before, so the phone's question never pops up unasked.
    if (canLocateQuietly()) find();
  }, []);

  // The arrow and the miles keep up as they walk. Moves under about 10 yards are only GPS jitter.
  const found = !!me;
  useEffect(() => {
    if (!found) return;
    return followMe(({ lon, lat }) =>
      setMe((was) =>
        was && Math.abs(was[0] - lon) < 0.0001 && Math.abs(was[1] - lat) < 0.0001
          ? was
          : [lon, lat],
      ),
    );
  }, [found]);
  return { me, state, find };
}
