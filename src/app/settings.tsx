// The React Compiler skips this file: it reads the answers straight from storage while drawing,
// and the compiler would keep showing the first ones. See docs/react-compiler.md.
'use no memo';

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, ScrollView, Switch, View } from 'react-native';
import { guidePicture, Heading, PhotoRow, Picture, Row, Rows } from '../components/blocks';
import { Book, BookPage, useBook } from '../components/Book';
import { switchNight } from '../components/NightMode';
import { sharePitch } from '../components/SharePrompt';
import { Button, Card, Text } from '../components/ui';
import { UpgradeHero } from '../components/UpgradeCard';
import { SUPPORT_FORM_KEY } from '../lib/config';
import { hasGift, useGift } from '../lib/gift';
import { useLibrary } from '../lib/LibraryContext';
import { invitesOn } from '../lib/paywall';
import { getProfile, GOALS } from '../lib/place';
import { openReviewPage } from '../lib/rate';
import { TEXT_SCALES, useTextSize } from '../lib/text-scale';
import { useNight, useTheme } from '../lib/theme';
import { topicPicture } from '../lib/topic-pictures';

// Everything you set once and rarely touch, behind the gear: your home, this phone, the app.
export default function Settings() {
  const t = useTheme();
  const book = useBook();
  const night = useNight();
  const size = useTextSize();
  // An answer may have changed on the page we just came back from.
  const [, refresh] = useState(0);
  useFocusEffect(useCallback(() => refresh((n) => n + 1), []));
  const gift = useGift();
  const profile = getProfile();
  const { state, downloading } = useLibrary();
  const go = (to: string) => () => router.push(to as never);

  const share = sharePitch();
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  const change = <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>Change</Text>;

  const first = (
    <>
      {profile ? (
        <>
          <Heading>Your home</Heading>
          <Rows>
            <Row
              art="where"
              title="Where I live"
              sub={`${profile.place[0].toUpperCase()}${profile.place.slice(1)}`}
              end={change}
              onPress={go('/home-edit?what=place')}
            />
            <Row
              art="family"
              title="Who’s at home"
              sub={
                count(profile.people, 'person', 'people') +
                (profile.pets ? `, ${count(profile.pets, 'pet', 'pets')}` : '')
              }
              end={change}
              onPress={go('/home-edit?what=people')}
            />
            <Row
              art="calendar"
              title="Getting ready for"
              sub={profile.goal ? GOALS[profile.goal].title : 'Not set yet'}
              end={change}
              onPress={go('/home-edit?what=goal')}
            />
          </Rows>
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
              onValueChange={switchNight}
              accessibilityLabel="Night mode"
              trackColor={{ true: t.accent }}
            />
          }
        />
        <Row
          art="letters"
          title="Text size"
          sub={TEXT_SCALES[size].name}
          onPress={go('/text-size')}
        />
        <Row
          art="books"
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
        {Platform.OS === 'ios' && (
          <Row
            art="starpin"
            title="Rate Last App"
            sub="It helps other people find it"
            onPress={openReviewPage}
          />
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
        {hasGift() && (
          <Row
            art="gift"
            title="Your Lifetime gift"
            sub={gift.sentAt ? 'Sent. Tap to send it again.' : 'Ready to send to a friend'}
            onPress={go('/gift?from=settings')}
          />
        )}
        <Row
          art="gift"
          title={invitesOn() ? 'Invite friends' : 'Share, or use a code'}
          sub={invitesOn() ? 'Get a free month for each friend' : 'Send the app, or type a code'}
          onPress={go('/give')}
        />
      </Rows>
    </>
  );

  if (book)
    return (
      <Book
        left={<BookPage contentContainerStyle={{ gap: 14 }}>{first}</BookPage>}
        right={<BookPage contentContainerStyle={{ gap: 14 }}>{rest}</BookPage>}
      />
    );
  return (
    <ScrollView
      bounces={false}
      contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, gap: 14, paddingBottom: 40 }}
    >
      {first}
      {rest}
    </ScrollView>
  );
}
