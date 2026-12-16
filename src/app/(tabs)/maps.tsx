import { sideSafe } from '../../components/Book';
import { MapsScreen } from '../../components/MapsScreen';
import { TabPage } from '../../components/ui';

// The Maps tab: the downloaded-maps page (components/MapsScreen) on the colored wash.
export default sideSafe(Maps);

function Maps() {
  return (
    <TabPage>
      <MapsScreen />
    </TabPage>
  );
}
