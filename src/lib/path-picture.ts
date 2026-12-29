// The pictures for "If it all goes down": the wide one on Home and at the top of its page, and
// one for each job in it.
import { guidePicture } from '../components/blocks';
import type { PlanJob } from './year-plan';

/** Two people walking from a dark town to a farm. */
export const PATH_PICTURE: number = require('../../assets/path/light.webp');

/** Jobs that have no guide of their own, or whose guide's picture says something else than the job. */
const OWN: Record<string, number> = {
  'hour/heads': require('../../assets/show/ai/rb-meeting-0.webp'),
  'hour/danger': require('../../assets/show/ai/flood-high.webp'),
  'day/count': require('../../assets/show/ai/rat-count.webp'),
  'day/food': require('../../assets/show/ai/rat-order.webp'),
  'day/room': require('../../assets/show/ai/warm-room.webp'),
  'day/stay': require('../../assets/show/ai/rb-co-poison-0.webp'),
  'week/jobs': require('../../assets/show/ai/rb-meeting-2.webp'),
  'week/source': require('../../assets/show/ai/findw-flow.webp'),
  'week/ration': require('../../assets/show/ai/rat-divide.webp'),
  'month/rain': require('../../assets/show/ai/findw-tarp.webp'),
  'month/plant': require('../../assets/show/ai/gar-seed.webp'),
  'month/small': require('../../assets/show/ai/wound-cover.webp'),
  'month/morale': require('../../assets/show/ai/rb-morale-5.webp'),
  'spring/greens': require('../../assets/show/ai/for-dandelion.webp'),
  'spring/repair': require('../../assets/show/ai/rb-roof-tarp-6.webp'),
  'summer/waterplan': require('../../assets/show/ai/gar-water.webp'),
  'summer/bugs': require('../../assets/show/ai/rb-germs-8.webp'),
  'fall/harvest': require('../../assets/show/ai/keep-store.webp'),
  'fall/count2': require('../../assets/show/ai/rat-recount.webp'),
  'fall/woodpile': require('../../assets/show/ai/fw-stack.webp'),
  'fall/seal': require('../../assets/show/ai/warm-room.webp'),
  'fall/clothes': require('../../assets/show/ai/warm-cover.webp'),
  'fall/chimney': require('../../assets/show/ai/path-chimney.webp'),
  'winter/oneroom': require('../../assets/show/ai/warm-floor.webp'),
  'winter/vitc': require('../../assets/show/ai/path-crate.webp'),
  'winter/fumes': require('../../assets/show/ai/rb-co-poison-6.webp'),
  'winter/planspring': require('../../assets/show/ai/gar-crops.webp'),
  'rebuild/mill': require('../../assets/show/ai/path-mill.webp'),
  'rebuild/health': require('../../assets/show/ai/rb-remedies-7.webp'),
  'rebuild/trade': require('../../assets/show/ai/rb-no-cards-4.webp'),
};

export function jobPicture(phase: string, job: PlanJob): number | undefined {
  const guide = job.open?.href?.match(/^\/help\/(.+)$/)?.[1];
  return OWN[`${phase}/${job.id}`] ?? (guide ? guidePicture(guide) : undefined);
}
