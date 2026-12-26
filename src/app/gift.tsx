// The React Compiler skips this file: it reads the plan, prices and the gift straight from
// storage while drawing. See docs/react-compiler.md.
'use no memo';

// Buy Lifetime, gift Lifetime (lib/gift.ts). One page with two halves: the offer, and sending
// the gift. People who already own Lifetime start at the second.
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Linking, useWindowDimensions } from 'react-native';
import {
  GiftButton,
  GiftLine,
  GiftLinks,
  GiftNote,
  GiftPage,
  GiftTitle,
  GiftWords,
} from '../components/Gift';
import { Started } from '../components/PaywallParts';
import {
  fetchGift,
  GIFT_LAST_DAY,
  GiftAnswer,
  GiftFrom,
  giftOn,
  noteGiftBought,
  noteGiftBuy,
  noteGiftClosed,
  noteGiftShown,
  sendGift,
  useGift,
} from '../lib/gift';
import { useLibrary } from '../lib/LibraryContext';
import { variant } from '../lib/paywall';
import { buy, initPurchases, lifetimeKey, priceOf, restore, usePlan } from '../lib/purchases';

const TERMS_URL = 'https://trylastapp.com/terms/';
const PRIVACY_URL = 'https://trylastapp.com/privacy/';

const home = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function GiftScreen() {
  const { from: raw } = useLocalSearchParams<{ from?: string }>();
  const from: GiftFrom = raw === 'popup' || raw === 'settings' ? raw : 'home';
  const plan = usePlan();
  const { state: library } = useLibrary();
  const [step, setStep] = useState<'offer' | 'send' | 'started'>(() =>
    plan.kind === 'lifetime' ? 'send' : 'offer',
  );
  const [justBought, setJustBought] = useState(false);
  const [busy, setBusy] = useState(false);
  const short = useWindowDimensions().height < 560;
  const saved = library.pack === 'large' && library.complete;

  useEffect(() => {
    initPurchases();
    if (step === 'offer') noteGiftShown(from);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Restored, or bought on another phone: on to the gift.
  useEffect(() => {
    if (plan.kind === 'lifetime') setStep((now) => (now === 'offer' ? 'send' : now));
  }, [plan.kind]);

  // The switch went off or the date passed while a link to this page was still around.
  const over = step === 'offer' && !giftOn();
  useEffect(() => {
    if (over) home();
  }, [over]);

  const purchase = async () => {
    if (busy) return;
    setBusy(true);
    const r = await buy(lifetimeKey());
    setBusy(false);
    noteGiftBuy(from, r);
    if (r === 'bought') {
      noteGiftBought();
      setJustBought(true);
      setStep('send');
    } else if (r === 'offline')
      Alert.alert(
        'No connection to the App Store',
        'Buying needs internet for a moment. After that, everything works offline.',
      );
    else if (r === 'failed')
      Alert.alert('That didn’t go through', 'You were not charged. Please try again in a moment.');
    else if (r === 'pending') {
      // It unlocks by itself once approved, and the gift is then waiting on Home.
      noteGiftBought();
      Alert.alert(
        'Waiting for approval',
        'Your purchase is waiting to be approved. Your gift will be on Home once it is.',
      );
    }
  };

  const restorePurchase = async () => {
    const r = await restore();
    if (r === 'offline')
      Alert.alert('No connection', 'Restoring needs internet for a moment. Please try again.');
    else if (r === 'nothing')
      Alert.alert('Nothing to restore', 'We couldn’t find an earlier purchase on this account.');
    else Alert.alert('All set', 'Your purchases are back.');
  };

  if (over) return null;

  if (step === 'started')
    return (
      <Started
        saved={saved}
        onLibrary={() => router.replace({ pathname: '/packs', params: { size: 'large' } })}
        onMaps={() => {
          home();
          setTimeout(() => router.navigate('/maps'), 350);
        }}
        onLater={home}
      />
    );

  if (step === 'send')
    return (
      <Send
        justBought={justBought}
        // New owners still have the whole library to save; everyone else goes back Home.
        onDone={() => (justBought && !saved ? setStep('started') : home())}
      />
    );

  // A phone held sideways has no room for the ticket or the list.
  const version = short ? 'deal' : variant('gift');
  const price = priceOf(lifetimeKey());
  return (
    <GiftPage
      onClose={() => {
        noteGiftClosed(from);
        home();
      }}
      foot={
        <>
          <GiftButton
            label={version === 'ticket' ? 'Get both' : `Get both for ${price}`}
            onPress={purchase}
            disabled={busy}
          />
          <GiftNote>
            {version === 'ticket' ? '' : 'Pay once. '}Offer ends {GIFT_LAST_DAY}.
          </GiftNote>
          <GiftLinks
            links={[
              ['Restore', restorePurchase],
              ['Terms', () => Linking.openURL(TERMS_URL)],
              ['Privacy', () => Linking.openURL(PRIVACY_URL)],
            ]}
          />
        </>
      }
    >
      <GiftWords version={version} price={price} />
    </GiftPage>
  );
}

// Right after buying, the store's records can take a few seconds to reach the server.
const TRIES_MS = [0, 3000, 6000, 12000];

function Send(p: { justBought: boolean; onDone: () => void }) {
  const gift = useGift();
  const [answer, setAnswer] = useState<GiftAnswer | null>(gift.url ? 'ready' : null);
  const live = useRef(true);
  const get = useCallback(async () => {
    setAnswer(null);
    let last: GiftAnswer = 'wait';
    for (const ms of TRIES_MS) {
      if (ms) await new Promise((r) => setTimeout(r, ms));
      if (!live.current) return;
      last = await fetchGift();
      if (last !== 'wait') break;
    }
    if (live.current) setAnswer(last);
  }, []);
  useEffect(() => {
    live.current = true;
    if (!gift.url) get();
    return () => {
      live.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ready = answer === 'ready';
  const sent = ready && !!gift.sentAt;
  const words: [string, string] = sent
    ? ['Your gift is on its way', 'Your friend opens it on their iPhone.\nIt works once.']
    : ready || answer === null
      ? [
          p.justBought ? 'You’re set for life.\nNow pick your friend.' : 'You have a gift to send',
          'One Lifetime, for one friend\nwith an iPhone.',
        ]
      : answer === 'no'
        ? ['No gift on this one', 'You get one gift for each\nLifetime you buy.']
        : answer === 'wait'
          ? ['Your gift is almost ready', 'It can take a few minutes.\nLook for it on Home.']
          : ['Your gift is safe', 'We need internet for a moment\nto get it ready.'];

  return (
    <GiftPage
      onClose={p.onDone}
      foot={
        sent ? (
          <>
            <GiftButton label={p.justBought ? 'Continue' : 'Go to Home'} onPress={p.onDone} />
            <GiftLinks links={[['Send it again', () => void sendGift()]]} />
          </>
        ) : answer === 'no' ? (
          <GiftButton label={p.justBought ? 'Continue' : 'Go to Home'} onPress={p.onDone} />
        ) : (
          <>
            <GiftButton
              label={answer === null ? 'Getting your gift…' : ready ? 'Send the gift' : 'Try again'}
              onPress={ready ? () => void sendGift() : get}
              disabled={answer === null}
            />
            <GiftNote>You can also find it in Settings.</GiftNote>
            <GiftLinks links={[['Do it later', p.onDone]]} />
          </>
        )
      }
    >
      <GiftTitle>{words[0]}</GiftTitle>
      <GiftLine>{words[1]}</GiftLine>
    </GiftPage>
  );
}
