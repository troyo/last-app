import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Switch } from 'react-native';
import { Heading, Row, Rows } from '../components/blocks';
import { Spread } from '../components/Book';
import { ShareAppCard } from '../components/SharePrompt';
import { guideCount } from '../lib/card-tiers';
import { SUPPORT_FORM_KEY } from '../lib/config';
import { useLibrary } from '../lib/LibraryContext';
import { invitesOn } from '../lib/paywall';
import { getProfile, GOALS } from '../lib/place';
import { trialDays, useTier } from '../lib/purchases';
import { getTextScale, TEXT_SCALES, useTextScale } from '../lib/text-scale';
import { setNight, useNight, useTheme } from '../lib/theme';
import { pitchFor } from '../lib/upgrade';

// Everything you set once and rarely touch, behind the gear: your home, this phone, the app.
export default function Settings() {
  const t = useTheme();
  const night = useNight();
  useTextScale(); // redraw when the size changes
  // An answer may have changed on the page we just came back from.
  const [, refresh] = useState(0);
  useFocusEffect(useCallback(() => refresh((n) => n + 1), []));
  const profile = getProfile();
  const { state, downloading } = useLibrary();
  const pitch = pitchFor(useTier());
  const days = trialDays();
  const go = (to: string) => () => router.push(to as never);

  return (
    <Spread contentContainerStyle={s.wrap} split={4}>
      {/* The offer, for anyone who doesn't have everything yet. */}
      {!!state.pack && !!pitch && pitch.extra > 0 && (
        <Rows>
          <Row
            icon="shield-star"
            title="Get Unlimited"
            sub={`All ${guideCount('large').toLocaleString()} guides and unlimited maps${days > 0 ? `. Free for ${days} days` : ''}`}
            onPress={go('/paywall?from=more')}
          />
        </Rows>
      )}
      <Heading>Your home</Heading>
      <Rows>
        <Row
          icon="map-marker-radius"
          title="My place"
          sub={
            profile
              ? `${profile.place[0].toUpperCase()}${profile.place.slice(1)}`
              : 'Fit the guides to your area'
          }
          onPress={go('/place')}
        />
        {!!profile && (
          <Row
            icon="account-group"
            title="My household"
            sub={`${profile.people} ${profile.people === 1 ? 'person' : 'people'}, ${profile.pets} ${profile.pets === 1 ? 'pet' : 'pets'}`}
            onPress={go('/place?only=home')}
          />
        )}
        {!!profile && (
          <Row
            icon="calendar-range"
            title="How long I’m prepping for"
            sub={profile.goal ? GOALS[profile.goal].title : 'Not set yet'}
            onPress={go('/place?only=goal')}
          />
        )}
      </Rows>
      <Heading>This phone</Heading>
      <Rows>
        <Row
          icon="weather-night"
          title="Night mode"
          sub="Black screen, dim red words. Saves battery."
          end={
            <Switch
              value={night}
              onValueChange={setNight}
              accessibilityLabel="Night mode"
              trackColor={{ true: t.accent }}
            />
          }
        />
        <Row
          icon="format-size"
          title="Text size"
          sub={TEXT_SCALES[getTextScale()].name}
          onPress={go('/text-size')}
        />
        <Row
          icon="bag-personal"
          title="My library"
          sub={
            downloading
              ? 'Saving your guides…'
              : state.pack
                ? 'Guides on this phone'
                : 'Get the free guides'
          }
          onPress={go('/packs')}
        />
      </Rows>
      <Heading>Last App</Heading>
      <Rows>
        <Row
          icon="gift"
          title={invitesOn() ? 'Invite friends' : 'Share and codes'}
          sub={invitesOn() ? 'Get a free month for each friend' : 'Send Last App, or use a code'}
          onPress={go('/give')}
        />
        {/* Hidden until the form has somewhere to send to. */}
        {!!SUPPORT_FORM_KEY && (
          <Row icon="forum" title="Support" sub="Send us a message" onPress={go('/support')} />
        )}
        <Row icon="information" title="How Last App works" onPress={go('/about')} />
        <Row
          icon="bookshelf"
          title="Sources"
          sub="Where the first aid and guides come from"
          onPress={go('/sources')}
        />
        <Row icon="shield-check" title="Safety and terms" onPress={go('/legal')} />
        <Row icon="hand-wave" title="Show the welcome tour" onPress={go('/welcome')} />
      </Rows>
      <ShareAppCard />
    </Spread>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 18, paddingTop: 6, gap: 12, paddingBottom: 40 },
});
