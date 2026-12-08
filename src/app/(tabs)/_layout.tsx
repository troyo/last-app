import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useTheme } from '../../lib/theme';

// The tabs at the bottom are the places people come back to. One-time setup
// (packs, terms, about) lives under More.
//
// These are the phone's own tabs, so on iPhone they are Apple's floating "liquid glass"
// bar with Apple's own icons, and pages scroll underneath it.
export default function TabsLayout() {
  const t = useTheme();
  return (
    <NativeTabs
      tintColor={t.accent}
      labelStyle={{ fontSize: 12, fontWeight: '600' }}
      backgroundColor={null}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="emergency">
        <NativeTabs.Trigger.Label>Emergency</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="staroflife.fill" md="emergency" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="maps">
        <NativeTabs.Trigger.Label>Maps</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="map.fill" md="map" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="search">
        <NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="more">
        <NativeTabs.Trigger.Label>More</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="ellipsis.circle.fill" md="more_horiz" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
