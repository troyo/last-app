import { router } from 'expo-router';
import { Row, Rows } from './blocks';

/** The way from Emergency to the plan. */
export function OurPlanRow() {
  return (
    <Rows>
      <Row
        art="leave"
        title="Stay or leave?"
        sub="How to decide, and what to do first"
        onPress={() => router.push('/our-plan')}
      />
    </Rows>
  );
}
