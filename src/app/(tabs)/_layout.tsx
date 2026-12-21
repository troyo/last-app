import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { Platform } from 'react-native';
import { useNight, useTheme } from '../../lib/theme';

// The five places people come back to, in the order they swipe through (components/TabSwipe).
// Emergency sits in the middle, always red, so it is where a thumb lands without looking.
// One-time setup, sharing and the fine print live in Settings, behind the gear.
//
// These are the phone's own tabs, so on iPhone they are Apple's floating "liquid glass"
// bar with Apple's own icons, and pages scroll underneath it.
// Each tab page sits on the app's colored backdrop (drawn once in the root layout).
// Without this the tab container paints the navigation theme's plain grey over it.
const CLEAR = { backgroundColor: 'transparent' } as const;
const RED = require('../../../assets/tabs/emergency.png');

export default function TabsLayout() {
  const t = useTheme();
  // Night mode keeps every bright patch off the screen, so the red badge becomes a plain icon.
  const night = useNight();
  return (
    <NativeTabs
      tintColor={t.accent}
      labelStyle={{ fontSize: 12, fontWeight: '600' }}
      backgroundColor={null}
    >
      <NativeTabs.Trigger name="index" contentStyle={CLEAR}>
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="search" contentStyle={CLEAR}>
        <NativeTabs.Trigger.Label>Guides</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="book.fill" md="menu_book" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="emergency" contentStyle={CLEAR}>
        <NativeTabs.Trigger.Label>Emergency</NativeTabs.Trigger.Label>
        {night || Platform.OS === 'android' ? (
          <NativeTabs.Trigger.Icon sf="staroflife.fill" md="emergency" />
        ) : (
          <NativeTabs.Trigger.Icon src={RED} renderingMode="original" />
        )}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="maps" contentStyle={CLEAR}>
        <NativeTabs.Trigger.Label>Map</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="map.fill" md="map" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="my-plan" contentStyle={CLEAR}>
        <NativeTabs.Trigger.Label>My plan</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="checklist" md="checklist" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
