import { MapsScreen } from '../../components/MapsScreen';
import { TabPage } from '../../components/ui';

// The Maps tab: the downloaded-maps page (components/MapsScreen) on the colored wash.
export default function Maps() {
  return (
    <TabPage tab="maps">
      <MapsScreen />
    </TabPage>
  );
}
