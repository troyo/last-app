// The React Compiler skips this file: it reads the answers straight from storage while drawing,
// and the compiler would keep showing the first ones. See docs/react-compiler.md.
'use no memo';

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Switch, View } from 'react-native';
import { guidePicture, Heading, PhotoRow, Picture, Row, Rows, Tiles } from '../components/blocks';
import { sceneNow } from '../components/HomeScene';
import { ScenePage } from '../components/ScenePage';
import { sharePitch } from '../components/SharePrompt';
import { Button, Card, Text, Tile } from '../components/ui';
import { UpgradeHero } from '../components/UpgradeCard';
import { SUPPORT_FORM_KEY } from '../lib/config';
import { useLibrary } from '../lib/LibraryContext';
import { invitesOn } from '../lib/paywall';
import { getProfile, GOALS } from '../lib/place';
import { getTextScale, TEXT_SCALES, useTextScale } from '../lib/text-scale';
import { setNight, useNight, useTheme } from '../lib/theme';
import { topicPicture } from '../lib/topic-pictures';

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
  const go = (to: string) => () => router.push(to as never);

  const share = sharePitch();
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  const first = (
    <>
      {profile ? (
        <>
          <Heading>Your home</Heading>
          <Tiles>
            <Tile
              small
              art="where"
              title={`${profile.place[0].toUpperCase()}${profile.place.slice(1)}`}
              label="My place"
              onPress={go('/place')}
            />
            <Tile
              small
              art="family"
              title={
                count(profile.people, 'person', 'people') +
                (profile.pets ? `,\n${count(profile.pets, 'pet', 'pets')}` : '')
              }
              onPress={go('/place?only=home')}
            />
            <Tile
              small
              art="calendar"
              title={profile.goal ? GOALS[profile.goal].title : 'How long?'}
              onPress={go('/place?only=goal')}
            />
          </Tiles>
        </>
      ) : (
        <PhotoRow
          strong
          picture={topicPicture('disasters')}
          title="Make this fit your home"
          sub="Takes about a minute"
          onPress={go('/place')}
        />
      )}
      {/* The offer, for anyone who doesn't have everything yet. */}
      {!!state.pack && <UpgradeHero from="more" />}
      <Heading>This phone</Heading>
      <Rows>
        <Row
          art="moon"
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
          art="letters"
          title="Text size"
          sub={TEXT_SCALES[getTextScale()].name}
          onPress={go('/text-size')}
        />
        <Row
          art="books"
          title="My library"
          sub={
            downloading
              ? 'Saving your guides…'
              : state.pack
                ? 'They all work offline'
                : 'Get the free guides'
          }
          onPress={go('/packs')}
        />
      </Rows>
    </>
  );
  const rest = (
    <>
      <Heading>Help and info</Heading>
      <Rows>
        {/* Hidden until the form has somewhere to send to. */}
        {!!SUPPORT_FORM_KEY && (
          <Row art="chat" title="Support" sub="Send us a message" onPress={go('/support')} />
        )}
        <Row art="phone" title="How Last App works" onPress={go('/about')} />
        <Row
          art="sources"
          title="Sources"
          sub="Where first aid comes from"
          onPress={go('/sources')}
        />
        <Row art="shield" title="Safety and terms" onPress={go('/legal')} />
        <Row art="cabin" title="Show the welcome tour" onPress={go('/welcome')} />
      </Rows>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <Picture
          source={guidePicture('meeting')}
          style={{ width: '100%', aspectRatio: 1.7, borderRadius: 0 }}
        />
        <View style={{ padding: 18, gap: 14 }}>
          <View style={{ gap: 2 }}>
            <Text style={{ color: t.text, fontSize: 20, fontWeight: '800', lineHeight: 26 }}>
              {share.title}
            </Text>
            <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>{share.body}</Text>
          </View>
          <Button label="Send to a friend" onPress={share.send} />
        </View>
      </Card>
      <Rows>
        <Row
          art="gift"
          title={invitesOn() ? 'Invite friends' : 'Have a code?'}
          sub={invitesOn() ? 'Get a free month for each friend' : 'Use it here'}
          onPress={go('/give')}
        />
      </Rows>
    </>
  );

  return <ScenePage scene={sceneNow()} title="Settings" first={first} rest={rest} />;
}
