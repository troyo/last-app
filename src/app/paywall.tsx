import { guideCount } from '../lib/card-tiers';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Book, BookPage, useBook } from '../components/Book';
import { CampPaywall } from '../components/PaywallCamp';
import {
  CABIN,
  CancelSheet,
  GapTable,
  GuideSteps,
  lockedGuide,
  MapGets,
  MapPair,
  PlanCards,
  PlanPick,
  Started,
} from '../components/PaywallParts';
import { Welcome } from '../components/Welcome';
import { AppIcon, IconName, Text } from '../components/ui';
import { labelArea } from '../lib/area-names';
import { itemsForPack } from '../lib/catalog';
import { useLibrary } from '../lib/LibraryContext';
import type { Bounds } from '../lib/map-areas';
import { PickedMap, savePickedMap } from '../lib/map-limit';
import { getAreas } from '../lib/offline-maps';
import {
  BuyStep,
  cancelOfferDue,
  copyFor,
  noteBuyCancelled,
  noteBuyTapped,
  noteCancelOfferShown,
  noteMapReplaced,
  notePaywallClosed,
  notePaywallShown,
  notePlanPicked,
  noteSecondShown,
  paywallText,
  PaywallSource,
  shouldOfferSecond,
  variant,
} from '../lib/paywall';
import {
  buy,
  initPurchases,
  lifetimeKey,
  PlanKey,
  priceOf,
  restore,
  TEST_MODE,
  trialDays,
  usePlan,
} from '../lib/purchases';
import { GOALS, getProfile } from '../lib/place';
import { loadWelcomeArt } from '../lib/welcome-art';
import { CampLook, useTheme } from '../lib/theme';
import { PAID_TOOLS } from '../lib/tools';
import { whatPackAdds } from '../lib/upgrade';

const TERMS_URL = 'https://trylastapp.com/terms/';
const PRIVACY_URL = 'https://trylastapp.com/privacy/';

// Two looks, same content. "plain" opens with the small library badge. "cabin" opens with the
// cabin picture from the welcome film across the top. Which one a phone gets is an A/B test
// (lib/paywall.ts).
const useLook = useTheme;

/** The versions being tested against each other. They show wherever the paywall opens from. */
const LEAN: string[] = ['trial', 'plan', 'camp'];

/** A panel: frosted glass on the plain look, dark glass on the film. */
function Box(props: { children: ReactNode; style?: object }) {
  const t = useLook();
  return (
    <View
      style={[
        { backgroundColor: t.card, borderColor: t.border, borderWidth: 1, borderRadius: 22 },
        props.style,
      ]}
    >
      {props.children}
    </View>
  );
}

function Cta(props: { label: string; onPress: () => void; disabled?: boolean; quiet?: boolean }) {
  const t = useLook();
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.cta,
        !props.quiet && { backgroundColor: t.accent },
        (pressed || props.disabled) && { opacity: props.disabled ? 0.45 : 0.85 },
      ]}
    >
      <Text
        style={{
          color: props.quiet ? t.text : t.accentText,
          fontSize: props.quiet ? 16 : 18,
          fontWeight: props.quiet ? '700' : '800',
        }}
      >
        {props.label}
      </Text>
    </Pressable>
  );
}

// The one paywall. Short on purpose: a headline that matches what the person was doing,
// what they get, the promise, two plans, one button. See lib/paywall.ts for the tests.
export default function Paywall() {
  const t = useLook();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    from?: string;
    guide?: string;
    area?: string;
    place?: string;
    name?: string;
    walk?: string;
  }>();
  const source = (params.from || 'more') as PaywallSource;
  // What they were doing, when it has a screen of its own: a locked guide, or a second map.
  const guide = source === 'guide' ? lockedGuide(params.guide) : null;
  const wanted = source === 'map' ? pickedMap(params) : null;
  const { state: library } = useLibrary();
  const plan = usePlan();
  const life = lifetimeKey();
  const days = trialDays();

  const [picked, setPicked] = useState<'yearly' | 'lifetime'>(() =>
    guide || wanted || LEAN.includes(variant('offer')) ? 'yearly' : variant('lead'),
  );
  const [busy, setBusy] = useState(false);
  const buying = useRef(false); // set at once, so a fast double tap can't buy or count twice
  // The "before you go" step: one more look at the other plan when someone closes.
  const [second, setSecond] = useState(false);
  // The page after a purchase, and the "you weren't charged" sheet (the plan they tried).
  const [started, setStarted] = useState(false);
  // What they just got, while the welcome plays. After it comes "Now make it work offline".
  const [welcome, setWelcome] = useState<{ key: PlanKey; trial: number } | null>(null);
  const [cancelled, setCancelled] = useState<PlanPick | null>(null);
  const [mapSaving, setMapSaving] = useState(false);
  // True from the tap on Buy, so the unlock itself doesn't close this screen first.
  const bought = useRef(false);
  // The picture on top shrinks so the page always fits without scrolling.
  const [pageH, setPageH] = useState(0);
  const [bodyH, setBodyH] = useState(0);
  const [footH, setFootH] = useState(0);
  // How much room there is above the home bar. Small screens lose the extras, never the offer.
  const room = pageH > 0 ? pageH - insets.bottom : 1000;
  const tight = room < 690;
  const { width: screenW, height: screenH } = useWindowDimensions();

  useEffect(() => {
    initPurchases();
    notePaywallShown(source);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // They already have everything (bought just now, or restored): nothing to sell.
  useEffect(() => {
    if (plan.tier === 'large' && !bought.current) router.back();
  }, [plan.tier]);

  const medium = plan.tier === 'medium';
  const extra = whatPackAdds('large', medium ? 'medium' : 'small').extra;
  const total = guideCount('large');
  const medical = itemsForPack('large').filter((i) => i.topic === 'first-aid').length;
  const copy = copyFor(source, { extra, medium });
  const layout = variant('layout');
  // Two pages on an open Duo, and on a closed one held sideways, where one page is too short.
  const duo = useBook();
  const short = !duo && screenW >= 640 && screenW > screenH;
  const book = duo || short;
  const cabin = variant('look') === 'cabin';
  // The paywall at the end of setup has its own, stronger offer (an A/B test, lib/paywall.ts):
  // "setup" speaks to how long they said they are preparing for, "gap" puts free next to Unlimited.
  // "trial" is the one paywall everyone gets now, wherever it opens from: free trial first,
  // Yearly picked, words read from GitHub. The older ones were for the end of setup only.
  const dealt = variant('offer');
  const offer = medium
    ? 'classic'
    : LEAN.includes(dealt) || source === 'onboarding'
      ? dealt
      : 'classic';
  // Screens with both plans side by side: a second map, a locked guide, and the "plan" version.
  const moment = wanted ? 'map' : guide ? 'guide' : offer === 'plan' ? 'plan' : null;
  const camp = offer === 'camp' && !moment;
  const lean = offer === 'trial' || camp || !!moment;
  // Test: Lifetime as a full row next to Yearly, instead of the text link.
  const rows = lean && variant('plans') === 'rows';
  const fresh = offer !== 'classic' || !!moment;
  const have = total - extra;
  const profile = getProfile();
  // The map they already have. Swapping is only offered when there is exactly one to swap.
  const areas = wanted ? getAreas() : [];
  const first = areas[0] && {
    id: areas[0].id,
    bounds: areas[0].bounds,
    title: labelArea(areas[0].bounds, areas[0].name).title,
  };
  const oneMap = areas.length === 1 ? first : undefined;

  const couldntSaveMap = () =>
    Alert.alert(
      'Couldn’t start the map',
      'Please check your internet connection, then tap Save again.',
    );
  const done = (key: PlanKey, trial: number) => {
    setCancelled(null);
    setWelcome({ key, trial });
    setStarted(true);
    // The map they came here for starts saving by itself.
    if (wanted)
      savePickedMap(wanted)
        .then(() => setMapSaving(true))
        .catch(couldntSaveMap);
  };

  const purchase = async (key: PlanKey, step: BuyStep = 'first') => {
    if (buying.current) return;
    buying.current = true;
    noteBuyTapped(source, key, step);
    setBusy(true);
    bought.current = true;
    loadWelcomeArt().catch(() => {}); // so the welcome starts right away
    const trial = trialDays(); // asked before buying: afterwards there is none left to offer
    const r = await buy(key).finally(() => (buying.current = false));
    setBusy(false);
    if (r === 'bought') return done(key, trial);
    bought.current = false;
    setCancelled(null);
    if (r === 'cancelled') {
      noteBuyCancelled(source, key, step);
      // Once in two weeks: the other plan, in case it suits them better.
      if (step === 'first' && cancelOfferDue()) {
        noteCancelOfferShown(source);
        setCancelled(key === 'yearly' ? 'yearly' : 'lifetime');
      }
    } else if (r === 'offline')
      Alert.alert(
        'No connection to the App Store',
        'Buying needs internet for a moment. After that, everything works offline.',
      );
    else if (r === 'failed')
      Alert.alert('That didn’t go through', 'You were not charged. Please try again in a moment.');
    else if (r === 'pending')
      Alert.alert(
        'Waiting for approval',
        'Your purchase is waiting to be approved. It unlocks by itself once it is.',
      );
  };

  const close = () => {
    // The lean paywall has no "before you go" screen: one come-back offer shows on a later visit.
    if (!lean && !second && !bought.current && shouldOfferSecond()) {
      noteSecondShown(source);
      setSecond(true);
      return;
    }
    notePaywallClosed(source);
    router.back();
  };

  // The free way out on the second map: swap it for the one they have.
  const swapMap = () => {
    if (!wanted || !oneMap) return;
    Alert.alert(
      `Replace your ${oneMap.title} map?`,
      `${wanted.title} saves first. Your ${oneMap.title} map is removed once the new one is ready.`,
      [
        { text: 'Keep it', style: 'cancel' },
        {
          text: 'Replace it',
          onPress: () =>
            savePickedMap(wanted, oneMap.id)
              .then(() => {
                noteMapReplaced();
                router.back();
              })
              .catch(couldntSaveMap),
        },
      ],
    );
  };

  const restorePurchase = async () => {
    const r = await restore();
    if (r === 'offline')
      Alert.alert('No connection', 'Restoring needs internet for a moment. Please try again.');
    else if (r === 'nothing')
      Alert.alert('Nothing to restore', 'We couldn’t find an earlier purchase on this account.');
    else Alert.alert('All set', 'Your purchases are back.');
  };

  const yearly = priceOf('yearly');
  const lifetime = priceOf(life);
  const key: PlanKey = picked === 'yearly' ? 'yearly' : life;
  const trial = picked === 'yearly' && days > 0;
  const pick = (p: 'yearly' | 'lifetime') => {
    setPicked(p);
    notePlanPicked(source, p);
  };
  // Places with their own reason to be here keep their own headline.
  const own = ['map', 'guide', 'search', 'topic', 'trial'].includes(source) ? copy : undefined;
  const text = paywallText(source, { total, extra, days, yearly, lifetime }, own);

  if (welcome)
    return (
      <Welcome
        plan={welcome.key === 'yearly' ? 'Unlimited' : 'Lifetime'}
        line={
          welcome.key !== 'yearly'
            ? 'Yours for life. Nothing more to pay.'
            : welcome.trial > 0
              ? `Your ${welcome.trial} free days start now.`
              : 'Everything is unlocked.'
        }
        button={library.pack === 'large' && library.complete ? 'Continue' : 'Save it to my phone'}
        onDone={() => setWelcome(null)}
      />
    );

  if (started)
    return (
      <Started
        saved={library.pack === 'large' && library.complete}
        mapTitle={mapSaving ? wanted?.title : undefined}
        onLibrary={() => router.replace({ pathname: '/packs', params: { size: 'large' } })}
        onMaps={() => {
          router.back();
          setTimeout(() => router.navigate('/maps'), 350);
        }}
        onLater={() => router.back()}
      />
    );

  if (second) {
    // They were closing. Offer the plan they didn't have picked, once, plainly. No countdown,
    // no discount: just the other way to get it.
    const other: 'yearly' | 'lifetime' = picked === 'yearly' ? 'lifetime' : 'yearly';
    const otherKey: PlanKey = other === 'yearly' ? 'yearly' : life;
    return (
      <View
        style={[
          s.page,
          {
            backgroundColor: t.solid,
            paddingTop: insets.top + 8,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}
      >
        <View style={[s.head, { justifyContent: 'flex-end' }]}>
          <CloseButton onPress={close} />
        </View>
        <View style={s.secondWrap}>
          <View style={[s.bigIcon, { backgroundColor: t.soft }]}>
            <AppIcon
              name={other === 'lifetime' ? 'infinity' : 'calendar-check'}
              size={34}
              color={t.accent}
            />
          </View>
          <Text style={[s.h1, { color: t.text, textAlign: 'center' }]}>
            {other === 'lifetime' ? 'Rather not subscribe?' : 'Rather try it first?'}
          </Text>
          <Text style={[s.lead, { color: t.text, textAlign: 'center' }]}>
            {other === 'lifetime'
              ? `Pay ${lifetime} once and Unlimited is yours for life. No renewals, nothing to cancel.`
              : days > 0
                ? `Use everything free for ${days} days. If it’s not for you, cancel and pay nothing.`
                : `Get everything for ${yearly} a year. Cancel anytime.`}
          </Text>
          <KeepPromise />
        </View>
        <View
          style={[
            s.footer,
            { paddingBottom: insets.bottom + 10, backgroundColor: t.solid, borderTopWidth: 0 },
          ]}
        >
          <Cta
            label={
              other === 'lifetime'
                ? `Get Lifetime · ${lifetime}`
                : days > 0
                  ? `Try free for ${days} days`
                  : `Start yearly · ${yearly}`
            }
            onPress={() => purchase(otherKey, 'second')}
            disabled={busy}
          />
          {other === 'yearly' && (
            <Text style={[s.terms, { color: t.text }]}>
              {days > 0
                ? `Then ${yearly} a year. Cancel anytime.`
                : 'Renews each year. Cancel anytime.'}
            </Text>
          )}
          <Cta label="No thanks" quiet onPress={close} />
          {/* Apple wants these on every screen that can start a subscription. */}
          <View style={s.links}>
            <Link label="Restore" onPress={restorePurchase} />
            <Link label="Terms" onPress={() => Linking.openURL(TERMS_URL)} />
            <Link label="Privacy" onPress={() => Linking.openURL(PRIVACY_URL)} />
          </View>
        </View>
      </View>
    );
  }

  // What Unlimited adds. Its own piece so the wide (open Duo) layout can place it by itself.
  const gets = wanted ? (
    <>
      <MapPair have={first} want={wanted} small={room < 620} />
      {/* On a small phone the two maps say it by themselves. */}
      {room >= 730 && !short && <MapGets total={total} tight={room < 765} />}
    </>
  ) : guide ? (
    <GuideSteps guide={guide} extra={extra} tight={tight} />
  ) : moment === 'plan' ? (
    <GapTable tight={tight || short} />
  ) : lean ? (
    text.blocks.includes('lines') ? (
      <Box style={s.outBox}>
        {text.lines.map(([bold, rest]) => (
          <View key={bold} style={s.out}>
            <AppIcon name="check-circle" size={22} color={t.accent} />
            <Text style={{ color: t.text, fontSize: 16, lineHeight: 21, flex: 1 }}>
              <Text style={[s.bold, { color: t.text }]}>{bold}</Text> {rest}
            </Text>
          </View>
        ))}
      </Box>
    ) : null
  ) : offer === 'simple' ? null : offer === 'gap' ? (
    <Box style={s.box}>
      <CompareRow head free="Free" full="Unlimited" />
      <CompareRow name="Guides" free={have.toLocaleString()} full={total.toLocaleString()} />
      <CompareRow name="Medical" free="Basics" full="Full library" />
      <CompareRow name="Offline maps" free="1" full="Unlimited" />
      <CompareRow name="Covers" free="A few days" full="A year or more" last />
    </Box>
  ) : (
    <Box style={s.getBox}>
      <Get
        title={`All ${total.toLocaleString()} guides`}
        body="Saved on your phone, offline."
        first
      />
      <Get title="The medical library" body="For when no doctor is coming." />
      <Get title="Food, water and power" body="Plans for weeks, not days." />
      <Get title="Unlimited offline maps" body="With walking directions." />
    </Box>
  );

  // The pieces of the page. A phone stacks them in one column. A folding phone held open
  // lays them over two pages (see below), so they are named once and used in both.
  const headline = (
    <>
      <Text style={[s.h1, tight && lean && s.h1Tight, { color: t.text, textAlign: 'center' }]}>
        {offer === 'gap'
          ? `You have ${have.toLocaleString()} of ${total.toLocaleString()} guides`
          : wanted
            ? 'Save a second map'
            : guide
              ? guide.steps.length > 1
                ? `See all ${guide.steps.length} steps`
                : 'Unlock this guide'
              : moment === 'plan'
                ? text.setup.title
                : lean
                  ? text.title
                  : copy.title}
      </Text>
      {offer === 'gap' && (
        <View style={[s.meter, { backgroundColor: t.soft }]}>
          <View
            style={[
              s.meterFill,
              { backgroundColor: t.accent, width: `${Math.max(4, (have / total) * 100)}%` },
            ]}
          />
        </View>
      )}
      <Text style={[s.lead, { color: t.text, textAlign: 'center' }]}>
        {wanted
          ? `Free keeps one map. Unlimited keeps${short ? ' ' : '\n'}home, work and family.`
          : guide
            ? guide.title
            : source === 'tools'
              ? `All ${total.toLocaleString()} guides, unlimited offline maps and ${PAID_TOOLS.length} more tools.`
              : moment === 'plan'
                ? text.setup.lead
                : lean
                  ? text.lead
                  : offer === 'setup'
                    ? setupLead(profile?.goal)
                    : offer === 'gap'
                      ? 'Save the rest while you still have internet. Once the power is out, you can’t download.'
                      : offer === 'simple'
                        ? `All ${total.toLocaleString()} guides and unlimited offline maps, saved on your phone.`
                        : copy.lead}
      </Text>
    </>
  );
  const mid = (
    <>
      {fresh ? (
        gets
      ) : layout === 'timeline' && trial ? (
        <Box style={s.box}>
          <Text style={[s.label, { color: t.text, marginBottom: 8 }]}>
            How your free trial works
          </Text>
          <Step icon="lock-open-variant" title="Today" body="Everything opens. Pay nothing." />
          <Step
            icon="bell-ring"
            title={`Day ${Math.max(days - 2, 1)}`}
            body="We remind you in the app."
          />
          <Step
            icon="calendar-check"
            title={`Day ${days}`}
            body={`Your year starts at ${yearly}.`}
            last
          />
        </Box>
      ) : (
        <Box style={[s.box, { gap: 9 }]}>
          <Benefit
            icon="book-open-page-variant"
            text={`All ${total.toLocaleString()} guides, offline`}
          />
          <Benefit
            icon="medical-bag"
            text={
              medical >= 100
                ? `${(Math.floor(medical / 100) * 100).toLocaleString()}+ medical guides`
                : 'A full shelf of medical guides'
            }
          />
          <Benefit icon="shield-star" text="Army survival and medic manuals" />
          <Benefit icon="map-marker-multiple" text="Unlimited offline maps" />
        </Box>
      )}
    </>
  );
  // The lean paywall: one highlighted plan (Yearly, free to start), the trial as three steps,
  // and Lifetime as a quiet second choice. Tapping Lifetime brings back the two plan rows.
  const leanPlans = (
    <>
      {text.blocks
        .filter((b) => b !== 'lines')
        .map((b) =>
          b === 'plan' ? (
            <PlanRow
              key={b}
              on
              onPress={() => pick('yearly')}
              name="Yearly"
              price={yearly}
              per="a year"
              note={days > 0 ? text.yearlyNote : 'Renews yearly. Cancel anytime.'}
              badge={days > 0 ? `${days} days free` : undefined}
            />
          ) : b === 'timeline' ? (
            days > 0 && (
              <Box key={b} style={s.tl}>
                {text.timeline.map(([day, what]) => (
                  <View key={day} style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>{day}</Text>
                    <Text
                      style={{ color: t.text, fontSize: 15, lineHeight: 19, textAlign: 'center' }}
                    >
                      {what}
                    </Text>
                  </View>
                ))}
              </Box>
            )
          ) : (
            <Pressable
              key={b}
              onPress={() => pick('lifetime')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`${text.lifetime} Lifetime, ${lifetime} once`}
            >
              <Text style={{ color: t.text, fontSize: 16, textAlign: 'center' }}>
                {text.lifetime}{' '}
                <Text style={{ color: t.accent, fontWeight: '800' }}>Lifetime {lifetime}</Text>
              </Text>
            </Pressable>
          ),
        )}
    </>
  );
  const plans = moment ? (
    <PlanCards picked={picked} onPick={pick} yearly={yearly} lifetime={lifetime} days={days} />
  ) : lean && picked === 'yearly' && !rows ? (
    leanPlans
  ) : (
    <>
      <View style={{ gap: 10 }}>
        <PlanRow
          on={picked === 'yearly'}
          onPress={() => pick('yearly')}
          name="Yearly"
          price={yearly}
          per="a year"
          note={
            days > 0
              ? lean
                ? text.yearlyNote
                : 'Cancel anytime.'
              : 'Renews yearly. Cancel anytime.'
          }
          badge={days > 0 ? `${days} days free` : undefined}
        />
        <PlanRow
          on={picked === 'lifetime'}
          onPress={() => pick('lifetime')}
          name="Lifetime"
          price={lifetime}
          per="once"
          note={medium ? 'Medium owner price.' : 'Pay once, yours for life.'}
          badge="Best value"
          gold
        />
      </View>
    </>
  );
  const links = (
    <View style={s.links}>
      <Link label="Restore" onPress={restorePurchase} />
      <Link label="Terms" onPress={() => Linking.openURL(TERMS_URL)} />
      <Link label="Privacy" onPress={() => Linking.openURL(PRIVACY_URL)} />
    </View>
  );
  const fine = (
    <>
      {lean ? null : fresh ? (
        trial && (
          <Text style={[s.terms, { color: t.text }]}>
            <Text style={s.bold}>Day {Math.max(days - 2, 1)}</Text> reminder.{' '}
            <Text style={s.bold}>Day {days}</Text> year starts at {yearly}.
          </Text>
        )
      ) : (
        <KeepPromise />
      )}

      {links}
      {TEST_MODE && (
        <Text style={{ color: t.warn, fontSize: 15, textAlign: 'center' }}>
          Test mode (web preview): nobody is charged.
        </Text>
      )}
    </>
  );
  const cta = (
    <>
      <Cta
        label={
          picked === 'lifetime'
            ? `Get Lifetime · ${lifetime}`
            : trial
              ? lean
                ? text.cta
                : offer === 'gap'
                  ? `Get all ${total.toLocaleString()} free for ${days} days`
                  : fresh
                    ? `Try it free for ${days} days`
                    : `Try free for ${days} days`
              : `Start Yearly · ${yearly}`
        }
        onPress={() => purchase(key)}
        disabled={busy}
      />
      <Text style={[s.terms, { color: t.text }]}>
        {picked === 'lifetime'
          ? 'One payment. No subscription.'
          : trial
            ? lean
              ? text.under
              : fresh
                ? // The price after the trial is on the Yearly row and in the Day 7 line above.
                  'Nothing to pay today. Cancel anytime.'
                : `Then ${yearly} a year. Cancel anytime.`
            : `${yearly} a year, renews each year. Cancel anytime.`}
      </Text>
      {oneMap && (
        <Pressable onPress={swapMap} hitSlop={8} accessibilityRole="button" style={s.swap}>
          <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800', textAlign: 'center' }}>
            Replace my {oneMap.title.split(',')[0]} map instead
          </Text>
        </Pressable>
      )}
    </>
  );

  const yearlyUnder = days > 0 ? text.under : `${yearly} a year, renews each year. Cancel anytime.`;
  const sheet = cancelled && (
    <CancelSheet
      tried={cancelled}
      yearly={yearly}
      lifetime={lifetime}
      days={days}
      yearlyCta={days > 0 ? text.cta : `Start Yearly · ${yearly}`}
      yearlyUnder={yearlyUnder}
      busy={busy}
      onBuy={(p) => purchase(p === 'yearly' ? 'yearly' : life, 'after_cancel')}
      onClose={() => setCancelled(null)}
      onKeepFree={close}
    />
  );
  if (camp)
    return (
      <CampLook.Provider value={true}>
        <CampPaywall
          title={text.camp.title}
          lines={text.camp.lines}
          picked={picked}
          onPick={pick}
          yearly={yearly}
          lifetime={lifetime}
          days={days}
          cta={
            picked === 'lifetime'
              ? `Get Lifetime · ${lifetime}`
              : trial
                ? text.cta
                : `Start Yearly · ${yearly}`
          }
          under={picked === 'lifetime' ? 'One payment. No subscription.' : yearlyUnder}
          busy={busy}
          onBuy={() => purchase(key)}
          close={<CloseButton onPress={close} onPicture />}
          links={links}
        />
        {sheet}
      </CampLook.Provider>
    );

  // The guide's own picture when there is one, the cabin otherwise.
  const art = guide?.picture ?? CABIN;
  // As tall as the room left over allows, so nothing has to scroll on a small phone.
  // On the very smallest screens there is no room for it at all, and the offer comes first.
  const spare = pageH - bodyH - footH;
  // With very large text even that isn't enough: the plans move up, and the details scroll.
  const plansFirst = lean && pageH > 0 && bodyH > 0 && footH > 0 && spare < -60;
  const noHero = lean && pageH > 0 && bodyH > 0 && footH > 0 && spare < insets.top + 48;
  const hero = !wanted && (cabin || !!guide);
  const heroH = lean
    ? Math.max(
        insets.top + 48,
        Math.min(insets.top + (guide ? 220 : moment ? 160 : 140), spare - 12),
      )
    : insets.top + (fresh && offer !== 'simple' ? 70 : 176);
  // Clear of the clock and camera column down the side of a closed Duo, and never wider than
  // is easy to read.
  const sides = {
    paddingLeft: insets.left + 18,
    paddingRight: insets.right + 18,
    width: '100%' as const,
    maxWidth: 560 + insets.left + insets.right,
    alignSelf: 'center' as const,
  };

  // Open like a book: the left page makes the case (picture, promise, what you get), the
  // right page is the whole decision (the two plans and the button) with nothing to scroll.
  if (book) {
    const left = (
      <BookPage
        top={short ? 0 : 14}
        bottom={16}
        contentContainerStyle={[{ gap: 12 }, short && s.bookShort]}
      >
        {!short && (
          <Image
            source={art}
            style={[s.bookArt, { height: lean ? 150 : fresh && offer !== 'simple' ? 120 : 210 }]}
            resizeMode="cover"
          />
        )}
        {headline}
        {mid}
      </BookPage>
    );
    const right = (
      <View
        style={{
          flex: 1,
          paddingTop: short ? insets.top + 10 : Math.max(insets.top, 18) + 4,
          paddingBottom: insets.bottom + 10,
        }}
      >
        <View style={{ alignItems: 'flex-end', paddingHorizontal: 18 }}>
          <CloseButton onPress={close} />
        </View>
        <View style={s.bookPick}>
          {plans}
          {cta}
          {fine}
        </View>
      </View>
    );
    return (
      <View style={[s.page, { backgroundColor: t.solid }]}>
        {short ? (
          // No fold to stay clear of here, so the two halves share the room evenly.
          <View style={[s.halves, { paddingLeft: insets.left, paddingRight: insets.right }]}>
            <View style={{ flex: 1 }}>{left}</View>
            <View style={{ flex: 1 }}>{right}</View>
          </View>
        ) : (
          <Book plain left={left} right={right} />
        )}
        {sheet}
      </View>
    );
  }

  return (
    <View
      style={[
        s.page,
        {
          backgroundColor: t.solid,
          paddingTop: noHero ? insets.top + 8 : hero ? 0 : insets.top + 8,
        },
      ]}
      onLayout={(e) => setPageH(e.nativeEvent.layout.height)}
    >
      {wanted ? (
        // The two maps are the picture here.
        <View style={[s.head, { justifyContent: 'flex-end', paddingRight: insets.right + 14 }]}>
          <CloseButton onPress={close} />
        </View>
      ) : noHero ? (
        <View style={[s.floatClose, { top: insets.top + 8, right: insets.right + 14 }]}>
          <CloseButton onPress={close} quiet />
        </View>
      ) : hero ? (
        <View>
          <Image source={art} style={[s.hero, { height: heroH }]} resizeMode="cover" />
          <View style={[s.heroClose, { top: insets.top + 8, right: insets.right + 14 }]}>
            <CloseButton onPress={close} onPicture quiet={lean} />
          </View>
        </View>
      ) : (
        <View style={s.head}>
          <View style={{ width: 38 }} />
          <Image source={require('../../assets/illustrations/library-badge.png')} style={s.art} />
          <CloseButton onPress={close} />
        </View>
      )}
      <ScrollView
        bounces={false}
        contentContainerStyle={[s.wrap, sides, tight && lean && s.wrapTight]}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={(_, h) => setBodyH(h)}
      >
        {headline}
        {plansFirst ? plans : mid}
        {plansFirst ? mid : plans}
        {fine}
      </ScrollView>

      <View
        onLayout={(e) => setFootH(e.nativeEvent.layout.height)}
        style={[
          s.footer,
          sides,
          { paddingBottom: insets.bottom + 10, backgroundColor: t.solid, borderTopColor: t.border },
          fresh && { borderTopWidth: 0 },
        ]}
      >
        {cta}
      </View>
      {sheet}
    </View>
  );
}

/** The map they picked, from the screen's address. Null when they came without one. */
function pickedMap(p: {
  area?: string;
  place?: string;
  name?: string;
  walk?: string;
}): PickedMap | null {
  const bounds = (p.area ?? '').split(',').map(Number);
  if (bounds.length !== 4 || !bounds.every(Number.isFinite) || !p.place) return null;
  return {
    bounds: bounds as Bounds,
    title: p.place,
    name: p.name || p.place,
    walk: p.walk !== '0',
  };
}

/** "Your free guides cover the first few days. For a few weeks without power..." */
function setupLead(goal?: keyof typeof GOALS): string {
  if (!goal || goal === '3-days')
    return 'Your free guides cover the basics. When an emergency runs long, you’ll want the rest.';
  return `Your free guides cover the first few days. For ${GOALS[goal].title.toLowerCase()} without power, you’ll want the rest.`;
}

/** One thing Unlimited adds: a check, a bold title, one short line. */
function Get(p: { title: string; body: string; first?: boolean }) {
  const t = useLook();
  return (
    <View
      style={[
        s.get,
        !p.first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
      ]}
    >
      <AppIcon name="check-circle" size={22} color={t.accent} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 16.5, fontWeight: '800', lineHeight: 21 }}>
          {p.title}
        </Text>
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>{p.body}</Text>
      </View>
    </View>
  );
}

/** One line of the Free next to Unlimited table. */
function CompareRow(p: {
  name?: string;
  free: string;
  full: string;
  head?: boolean;
  last?: boolean;
}) {
  const t = useLook();
  const weight = p.head ? '800' : '400';
  return (
    <View
      style={[
        s.compare,
        !p.head && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
      ]}
    >
      <Text style={{ color: t.text, fontSize: 15.5, fontWeight: '600', flex: 1.1 }}>
        {p.name ?? ''}
      </Text>
      <Text
        style={{ color: t.text, fontSize: 15.5, fontWeight: weight, flex: 1, textAlign: 'center' }}
      >
        {p.free}
      </Text>
      <View
        style={[
          s.compareFull,
          { backgroundColor: t.soft },
          p.head && { borderTopLeftRadius: 10, borderTopRightRadius: 10 },
          p.last && { borderBottomLeftRadius: 10, borderBottomRightRadius: 10 },
        ]}
      >
        <Text style={{ color: t.accent, fontSize: 15.5, fontWeight: '800', textAlign: 'center' }}>
          {p.full}
        </Text>
      </View>
    </View>
  );
}

function CloseButton({
  onPress,
  onPicture,
  quiet,
}: {
  onPress: () => void;
  onPicture?: boolean;
  /** A little smaller and softer. Still there from the first moment (an Apple rule). */
  quiet?: boolean;
}) {
  const t = useLook();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Close"
      hitSlop={12}
      style={[
        s.close,
        { backgroundColor: onPicture ? 'rgba(8,28,24,0.55)' : t.soft },
        quiet && s.closeQuiet,
      ]}
    >
      <Ionicons name="close" size={quiet ? 18 : 22} color={onPicture ? '#FFFFFF' : t.text} />
    </Pressable>
  );
}

/** The promise, in the same words everywhere it appears. */
export function KeepPromise() {
  const t = useLook();
  return (
    <View style={[s.promise, { backgroundColor: t.soft }]}>
      <AppIcon name="shield-check" size={26} color={t.accent} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>Yours to keep</Text>
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>
          Guides you save while paying stay, even if you cancel.
        </Text>
      </View>
    </View>
  );
}

function Benefit({ icon, text }: { icon: IconName; text: string }) {
  const t = useLook();
  return (
    <View style={s.benefit}>
      <AppIcon name={icon} size={20} color={t.accent} />
      <Text style={{ color: t.text, fontSize: 15, lineHeight: 21, flex: 1 }}>{text}</Text>
    </View>
  );
}

function Step(p: { icon: IconName; title: string; body: string; last?: boolean }) {
  const t = useLook();
  // Three even columns: the dot, the day, what happens. Each row is one line, so the days
  // line up down the card.
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ alignItems: 'center' }}>
        <View style={[s.stepDot, { backgroundColor: t.accent }]}>
          <AppIcon name={p.icon} size={15} color={t.accentText} />
        </View>
        {!p.last && <View style={[s.stepLine, { backgroundColor: t.accent }]} />}
      </View>
      <View style={[s.stepText, !p.last && { paddingBottom: 10 }]}>
        <Text style={{ color: t.text, fontSize: 15, fontWeight: '800', width: 54 }}>{p.title}</Text>
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 21, flex: 1 }}>{p.body}</Text>
      </View>
    </View>
  );
}

function PlanRow(p: {
  on: boolean;
  onPress: () => void;
  name: string;
  price: string;
  per: string;
  note: string;
  badge?: string;
  gold?: boolean;
}) {
  const t = useLook();
  return (
    <Pressable
      onPress={p.onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: p.on }}
      accessibilityLabel={`${p.name}, ${p.price} ${p.per}. ${p.note}`}
      style={[s.plan, { backgroundColor: t.card, borderColor: p.on ? t.accent : t.border }]}
    >
      <Ionicons
        name={p.on ? 'radio-button-on' : 'radio-button-off'}
        size={26}
        color={p.on ? t.accent : t.text}
      />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>{p.name}</Text>
          {!!p.badge && (
            <View style={[s.badge, { backgroundColor: p.gold ? t.sun : t.accent }]}>
              <Text
                style={{
                  color: p.gold ? '#3A2A00' : t.accentText,
                  fontSize: 15,
                  fontWeight: '800',
                }}
              >
                {p.badge}
              </Text>
            </View>
          )}
        </View>
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>{p.note}</Text>
      </View>
      {/* The amount charged is the biggest price on the page (an Apple rule, and fair). */}
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ color: t.text, fontSize: 22, fontWeight: '800' }}>{p.price}</Text>
        <Text style={{ color: t.text, fontSize: 15 }}>{p.per}</Text>
      </View>
    </Pressable>
  );
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useLook();
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="link">
      <Text style={{ color: t.accent, fontSize: 15, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  halves: { flex: 1, flexDirection: 'row' },
  bookShort: { flexGrow: 1, justifyContent: 'center', gap: 8 },
  floatClose: { position: 'absolute', zIndex: 2 },
  swap: { paddingVertical: 6 },
  bookArt: { width: '100%', borderRadius: 24 },
  bookPick: { flex: 1, justifyContent: 'center', paddingHorizontal: 18, gap: 11 },
  page: { flex: 1 },
  hero: {
    width: '100%',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    marginBottom: 12,
  },
  heroClose: { position: 'absolute', right: 14 },
  cta: {
    minHeight: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  wrap: { paddingHorizontal: 18, paddingTop: 0, paddingBottom: 14, gap: 11 },
  wrapTight: { gap: 8, paddingBottom: 4 },
  box: { paddingVertical: 13, paddingHorizontal: 14, gap: 0 },
  close: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    marginBottom: 6,
  },
  art: { width: 58, height: 58, marginTop: 4 },
  h1Tight: { fontSize: 24, lineHeight: 28 },
  h1: { fontSize: 26, fontWeight: '800', lineHeight: 31 },
  lead: { fontSize: 16, lineHeight: 22 },
  label: { fontSize: 17, fontWeight: '800' },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  promise: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 18,
  },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', paddingTop: 2 },
  stepLine: { width: 3, flex: 1, opacity: 0.35, borderRadius: 2 },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 2.5,
  },
  badge: { paddingHorizontal: 9, paddingVertical: 2, borderRadius: 999 },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 28, paddingTop: 2 },
  footer: {
    paddingHorizontal: 18,
    paddingTop: 10,
    gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  terms: { fontSize: 15, textAlign: 'center', lineHeight: 20 },
  bold: { fontWeight: '800' },
  closeQuiet: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(8,28,24,0.4)' },
  outBox: { paddingVertical: 6, paddingHorizontal: 14 },
  out: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  tl: { flexDirection: 'row', gap: 6, paddingVertical: 10, paddingHorizontal: 8 },
  meter: { height: 12, borderRadius: 6, overflow: 'hidden' },
  meterFill: { height: 12, borderRadius: 6 },
  get: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 5 },
  getBox: { paddingVertical: 5, paddingHorizontal: 14 },
  compare: { flexDirection: 'row', alignItems: 'center' },
  compareFull: { flex: 1.25, paddingVertical: 8 },
  secondWrap: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, gap: 14 },
  bigIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
