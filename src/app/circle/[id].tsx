// One person: where they are, how to get there or reach them, and how to take them out.
import { useLocalSearchParams } from 'expo-router';
import { PersonPage } from '../../components/circle/PersonPage';

export default function CirclePerson() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PersonPage id={id} />;
}
