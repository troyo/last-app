// "Pick up where you left off": the guide someone was in the middle of, one tap away on Home
// and on Emergency. A phone call or a dropped phone shouldn't cost them their place.
import { SHOW_ME } from '../lib/show-me';
import { LeftOff } from '../lib/left-off';
import { findQuickHelp } from '../lib/quick-help';
import { guidePicture, PhotoRow } from './blocks';

export function PickUp(props: { left: LeftOff | null; onPress: (id: string) => void }) {
  const { left } = props;
  const card = left && findQuickHelp(left.id);
  if (!left || !card) return null;
  const total = SHOW_ME[left.id]?.length ?? card.steps.length;
  return (
    <PhotoRow
      strong
      picture={guidePicture(left.id, left.step)}
      title={card.title}
      sub={`You were on step ${left.step + 1} of ${total}`}
      onPress={() => props.onPress(left.id)}
    />
  );
}
