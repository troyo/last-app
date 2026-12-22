// The React Compiler skips this file: it reads the saved plan straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { hasPlan } from '../lib/our-plan';
import { getProfile } from '../lib/place';
import { Row, Rows } from './blocks';

/** The way from Emergency to the plan they made. Nothing to see until there is one. */
export function OurPlanRow() {
  const [, bump] = useState(0);
  useFocusEffect(useCallback(() => bump((n) => n + 1), []));
  if (!hasPlan()) return null;
  return (
    <Rows>
      <Row
        art="meet"
        title={getProfile()?.people === 1 ? 'My emergency plan' : 'Our plan'}
        sub="Where to go and who to call"
        onPress={() => router.push('/our-plan')}
      />
    </Rows>
  );
}
