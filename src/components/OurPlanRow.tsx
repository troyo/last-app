import { router } from 'expo-router';
import { Row, Rows } from './blocks';

/** The way from Emergency to the plan. */
export function OurPlanRow() {
  return (
    <Rows>
      <Row
        art="list"
        title="If the grid goes down"
        sub="What to do, in order"
        onPress={() => router.push('/our-plan')}
      />
    </Rows>
  );
}
