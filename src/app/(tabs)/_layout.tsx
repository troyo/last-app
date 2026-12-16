import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBook } from '../../components/Book';
import { useTheme } from '../../lib/theme';

// The tabs at the bottom are the places people come back to. One-time setup
// (packs, terms, about) lives under More.
//
// These are the phone's own tabs, so on iPhone they are Apple's floating "liquid glass"
// bar with Apple's own icons, and pages scroll underneath it.
// Each tab page sits on the app's colored backdrop (drawn once in the root layout).
// Without this the tab container paints the navigation theme's plain grey over it.
const CLEAR = { backgroundColor: 'transparent' } as const;

export default function TabsLayout() {
  const t = useTheme();
  // A closed folding phone puts its clock and these tabs in a column down the right side:
  // each page stays out from under it. (An open book makes its own room.)
  const insets = useSafeAreaInsets();
  const book = useBook();
  const page = book ? CLEAR : { ...CLEAR, paddingLeft: insets.left, paddingRight: insets.right };
  return (
    <NativeTabs
      tintColor={t.accent}
      labelStyle={{ fontSize: 12, fontWeight: '600' }}
      backgroundColor={null}
    >
      <NativeTabs.Trigger name="index" contentStyle={page}>
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="emergency" contentStyle={page}>
        <NativeTabs.Trigger.Label>Emergency</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="staroflife.fill" md="emergency" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="maps" contentStyle={page}>
        <NativeTabs.Trigger.Label>Maps</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="map.fill" md="map" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="search" contentStyle={page}>
        <NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="more" contentStyle={page}>
        <NativeTabs.Trigger.Label>More</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="ellipsis.circle.fill" md="more_horiz" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
