// Joining someone's trusted circle: from the link in their text, or by pasting it after getting
// the app. Your home, your first name, and you can find each other.
import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { HomeSteps } from '../../components/circle/HomeSteps';
import { NameStep } from '../../components/circle/NameStep';
import { Face } from '../../components/circle/parts';
import { Blank, TwoHomes } from '../../components/circle/TwoHomes';
import { ON, SceneButton } from '../../components/Scene';
import { goBack } from '../../components/ScenePage';
import { SendTo } from '../../components/SendTo';
import { hasAgreed } from '../../lib/agreement';
import { trackUse } from '../../lib/analytics';
import {
  farWords,
  firstName,
  getCircle,
  milesTo,
  MOST_PEOPLE,
  Person,
  saveCircle,
  WALK_MILES,
  walkWords,
} from '../../lib/circle';
import { holdInvite, inviteDone, keyIn } from '../../lib/circle-join';
import { Invite, joinCircle, openInvite } from '../../lib/circle-share';
import { setupDone } from '../../lib/first-pack';
import { formatMiles } from '../../lib/places-db';

type Step = 'paste' | 'opening' | 'hello' | 'home' | 'name' | 'joining' | 'done' | 'stuck';
type Trouble = 'gone' | 'used' | 'offline' | 'bad' | 'mine' | 'full' | 'lost' | 'send';

export default function JoinCircle() {
  const { k, first, lost } = useLocalSearchParams<{ k?: string; first?: string; lost?: string }>();
  const [step, setStep] = useState<Step>(k ? 'opening' : lost ? 'stuck' : 'paste');
  const [why, setWhy] = useState<Trouble>('lost');
  const [invite, setInvite] = useState<Invite | null>(null);
  const [person, setPerson] = useState<Person | null>(null);
  const [wrong, setWrong] = useState(false);
  const last = useRef(k ?? '');
  // Joining in the middle of setup leads back to it. After setup it leads to the circle.
  const midway = !!first && !setupDone();
  const agreed = hasAgreed();
  // Only for counting: this invite is how they came to the app.
  const newHere = first || !setupDone() ? 'yes' : 'no';

  const stuck = (reason: Trouble) => {
    setWhy(reason);
    setStep('stuck');
  };
  const open = async (key: string, pasted: boolean) => {
    last.current = key;
    setStep('opening');
    const got = await openInvite(key);
    if (!got.ok) return stuck(got.why);
    if (getCircle().people.length >= MOST_PEOPLE) return stuck('full');
    trackUse('circle_invite_opened', { new_here: newHere });
    setInvite(got.invite);
    // The web page they pasted from has already said whose circle this is.
    setStep(pasted ? 'home' : 'hello');
  };
  useEffect(() => {
    if (!agreed) {
      if (k) holdInvite(k);
      return;
    }
    if (k) open(k, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k]);
  // Setup first: Home sends them through the terms, then straight back here.
  if (!agreed) return <SendTo href="/" />;

  const leave = () => {
    inviteDone();
    if (first) router.replace('/');
    else goBack();
  };
  const paste = (text: string) => {
    const key = keyIn(text);
    setWrong(!key);
    if (key) open(key, true);
  };
  const join = async () => {
    if (!invite) return;
    setStep('joining');
    const who = await joinCircle(invite);
    if (!who) return stuck('send');
    trackUse('circle_invite_accepted', { new_here: newHere });
    saveCircle({ seen: true });
    inviteDone();
    setPerson(who);
    setStep('done');
  };
  const them = firstName(invite?.card.name ?? '');
  const home = !!getCircle().home;
  const you = home ? <Face letters="You" size={60} style={s.ring} /> : <Blank letters="You?" />;
  const theirs = (
    <Face letters={them.charAt(0).toUpperCase()} color="#C94F12" size={60} style={s.ring} />
  );

  if (step === 'paste')
    return (
      <TwoHomes
        title={'Did someone\ninvite you?'}
        lead={
          wrong
            ? 'That isn’t an invite. Open your friend’s text, tap the link, then come back here.'
            : 'Tap Paste to open your invite.'
        }
        onBack={first ? undefined : leave}
        lit={home ? 'both' : 'theirs'}
        them={<Blank letters="?" />}
        you={you}
        footer={
          <>
            {Platform.OS === 'ios' && Clipboard.isPasteButtonAvailable ? (
              // Apple's own button: a tap on it is the permission, so there's no question after.
              <Clipboard.ClipboardPasteButton
                style={{ height: 56 }}
                acceptedContentTypes={['url', 'plain-text']}
                cornerStyle="capsule"
                displayMode="labelOnly"
                backgroundColor="#FFFFFF"
                foregroundColor={ON.ink}
                onPress={(got) => got.type === 'text' && paste(got.text)}
              />
            ) : (
              <SceneButton
                label="Paste"
                onPress={async () => paste(await Clipboard.getStringAsync().catch(() => ''))}
              />
            )}
            <SceneButton
              label={first ? 'No, nobody invited me' : 'Not now'}
              kind="quiet"
              onPress={leave}
            />
          </>
        }
      />
    );
  if (step === 'hello')
    return (
      <TwoHomes
        title={`Join ${them}’s\ntrusted circle`}
        lead={'If phones go down, you’ll know\nwhere to find each other.'}
        onBack={first ? undefined : leave}
        lit={home ? 'both' : 'theirs'}
        them={theirs}
        you={you}
        footer={
          <>
            <SceneButton
              label="Join"
              onPress={() => {
                const c = getCircle();
                setStep(!c.home ? 'home' : !c.name ? 'name' : 'joining');
                if (c.home && c.name) join();
              }}
            />
            <SceneButton label="Not now" kind="quiet" onPress={leave} />
          </>
        }
      />
    );
  if (step === 'home')
    return (
      <HomeSteps
        title={`Show ${them}\nwhere you live`}
        lead={'Only people in your\ntrusted circle can see it.'}
        skip="Skip for now"
        old={getCircle().home}
        onBack={() => setStep(k ? 'hello' : 'paste')}
        onDone={(home) => {
          if (home) saveCircle({ home });
          setStep('name');
        }}
      />
    );
  if (step === 'name')
    return (
      <NameStep
        lead={`It’s what ${them} will see.`}
        onBack={() => setStep(getCircle().home && k ? 'hello' : 'home')}
        onDone={(name) => {
          saveCircle({ name });
          join();
        }}
      />
    );
  if (step === 'done' && person) return <Joined person={person} first={midway} />;
  if (step === 'stuck') {
    // The invite you sent someone, tapped on your own phone: it says whose it is.
    const mine = why === 'mine' && getCircle().people.find((p) => p.link.invite === last.current);
    const [title, lead] = mine
      ? [
          `This invite is\nfor ${firstName(mine.name)}`,
          `Once ${firstName(mine.name)} taps it, you’ll see\neach other’s homes.`,
        ]
      : TROUBLE[why];
    const again = why === 'offline' || why === 'send';
    return (
      <TwoHomes
        title={title}
        lead={lead}
        onBack={first ? undefined : leave}
        lit={home ? 'yours' : 'none'}
        them={mine ? <Face person={mine} size={60} style={s.ring} /> : <Blank letters="?" />}
        line={!!mine && home}
        you={you}
        footer={
          again ? (
            <>
              <SceneButton
                label="Try again"
                onPress={() => (why === 'send' ? join() : open(last.current, !k))}
              />
              <SceneButton label="Not now" kind="quiet" onPress={leave} />
            </>
          ) : why === 'mine' ? (
            <SceneButton
              label="See my circle"
              onPress={() => {
                inviteDone();
                router.replace('/circle');
              }}
            />
          ) : (
            <SceneButton label={midway ? 'Keep going' : 'OK'} onPress={leave} />
          )
        }
      />
    );
  }
  return (
    <TwoHomes
      title={step === 'joining' ? 'Joining…' : 'Opening your invite…'}
      footer={<View style={{ height: 56 }} />}
      lit={home ? 'both' : 'theirs'}
      them={
        <Blank>
          <ActivityIndicator size="small" color={ON.text} />
        </Blank>
      }
      you={you}
    />
  );
}

const TROUBLE: Record<Trouble, [string, string]> = {
  gone: ['This invite has\nrun out', 'Ask your friend to\nsend you a new one.'],
  used: [
    'This invite was\nalready used',
    'Each invite is for one person.\nAsk your friend for a new one.',
  ],
  offline: [
    'No internet\nright now',
    'You only need it this once. After\nthat, it works with no signal.',
  ],
  send: ['No internet\nright now', 'You’re almost in. Try again\nwhen you’re back online.'],
  bad: [
    'This invite\nisn’t complete',
    'Part of the link is missing.\nAsk your friend to send it again.',
  ],
  lost: [
    'This invite\nisn’t complete',
    'Part of the link is missing.\nAsk your friend to send it again.',
  ],
  mine: ['This is an invite\nyou made', 'It’s for your friend to open\non their own phone.'],
  full: [
    'Your circle\nis full',
    `It holds ${MOST_PEOPLE} people. Remove someone,\nthen open this invite again.`,
  ],
};

function Joined(props: { person: Person; first: boolean }) {
  const { person } = props;
  const name = firstName(person.name);
  const home = getCircle().home;
  const at = person.card?.home ?? null;
  const miles = milesTo(home, at);
  const next = () => (props.first ? router.replace('/') : router.replace('/circle'));
  return (
    <TwoHomes
      title={`You and ${name} can\nfind each other`}
      lead={
        miles === null
          ? !home
            ? `Add your home anytime, so ${name} can find you too.`
            : `${name}’s home shows up here once it’s shared.`
          : miles < 0.03
            ? 'You live in the same place.'
            : miles <= WALK_MILES
              ? `You live ${formatMiles(miles)} apart.\nThat’s ${walkWords(miles).replace(/ walk$/, ' on foot')}.`
              : `You live ${formatMiles(miles)} apart. ${farWords(null, at!) ? `${name} is in ${at!.town || at!.label}.` : ''}`
      }
      lit={home ? (at ? 'both' : 'yours') : at ? 'theirs' : 'none'}
      line={!!home && !!at}
      them={<Face person={person} size={60} style={s.ring} />}
      you={home ? <Face letters="You" size={60} style={s.ring} /> : <Blank letters="You?" />}
      footer={
        <>
          {props.first ? (
            <SceneButton label="Keep going" onPress={next} />
          ) : (
            <>
              <SceneButton label="See my circle" onPress={next} />
              <SceneButton
                label="Add my own people"
                kind="quiet"
                onPress={() => router.replace('/circle/start?at=people')}
              />
            </>
          )}
        </>
      }
    />
  );
}

const s = StyleSheet.create({
  ring: { borderWidth: 3, borderColor: '#FFFFFF' },
});
