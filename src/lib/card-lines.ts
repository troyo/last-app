// The short line under a guide's name in a list. A guide's own `when` runs to four lines in a
// narrow row, which made every box a different height. These fit in two, as whole thoughts, so
// nothing ends in "…". Only for lists: the guide itself always shows its full `when` and steps.
// Keep each one to about 40 letters.
import { findQuickHelp } from './quick-help';

const LINES: Record<string, string> = {
  'store-water': 'Fill up while the taps still run.',
  'food-cold': 'The fridge and freezer are off.',
  generator: 'Get power without the deadly fumes.',
  bleeding: 'Blood is flowing or soaking through.',
  'baby-care': 'No heat or AC, and a baby at home.',
  'roof-tarp': 'Rain is getting in after a storm.',
  chainsaw: 'Trees block your way or hit the house.',
  mold: 'Your home got wet or smells moldy.',
  'broken-bone': 'Strong pain, swelling, or it looks bent.',
  cpr: 'Won’t wake up, not breathing normally.',
  signal: 'You need people to find you.',
  'elec-safe': 'Read before you touch any wire.',
  water: 'You’re not sure the water is clean.',
  toilet: 'It won’t flush or the taps are dry.',
  burn: 'Burned by heat, hot liquid or steam.',
  pets: 'For dogs, cats and other pets.',
  lost: 'You don’t know the way back.',
  drowning: 'Struggling in water, or just pulled out.',
  cold: 'Hard shivering, clumsy or sleepy.',
  warm: 'It’s cold and the heating is off.',
  firewood: 'Wood is your only heat this winter.',
  'car-no-start': 'You turn the key and nothing runs.',
  'car-stuck': 'Wheels spin in mud, snow or sand.',
  heat: 'Very hot, confused or dizzy.',
  cool: 'It’s hot and the power is out.',
  dehydration: 'Losing fluid fast, weak or dizzy.',
  choking: 'They can’t talk, cough or breathe.',
  wound: 'Bleeding is slow. Keep germs out.',
  seizure: 'They fall, go stiff and shake.',
  allergy: 'Swelling, hives or trouble breathing.',
  'snake-bite': 'Any snake you can’t be sure is safe.',
  sick: 'A fever, a bad cough or diarrhea.',
  tooth: 'It hurts, broke or got knocked out.',
  birth: 'A baby is coming and no help is near.',
  power: 'No electricity, no idea for how long.',
  light: 'It’s dark and you need to see.',
  cook: 'Hot food with no stove or microwave.',
  phone: 'You can’t charge it right now.',
  'car-charge': 'Any car with a battery will do.',
  'baby-feed': 'The power or clean water is out.',
  'find-water': 'The taps are dry and you have none.',
  'find-way': 'No compass and no signal.',
  shelter: 'A night outside, or a home with no heat.',
};

export const lineFor = (id: string): string | undefined => LINES[id] ?? findQuickHelp(id)?.when;
