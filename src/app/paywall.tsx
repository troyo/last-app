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
import { AppIcon, IconName, Text } from '../components/ui';
import { itemsForPack } from '../lib/catalog';
import {
  copyFor,
  noteBuyTapped,
  notePaywallClosed,
  notePaywallShown,
  notePlanPicked,
  noteSecondShown,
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
import { useTheme } from '../lib/theme';
import { whatPackAdds } from '../lib/upgrade';
import { Book, BookPage, useBook } from '../components/Book';

const TERMS_URL = 'https://trylastapp.com/terms/';
const PRIVACY_URL = 'https://trylastapp.com/privacy/';

// Two looks, same content. "plain" opens with the small library badge. "cabin" opens with the
// cabin picture from the welcome film across the top. Which one a phone gets is an A/B test
// (lib/paywall.ts).
const useLook = useTheme;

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
  const book = useBook();
  // A short screen, like the Duo's front one: the picture gives up room so both plans and
  // the button are in view at once.
  const short = useWindowDimensions().height < 720;
  const { from } = useLocalSearchParams<{ from?: string }>();
  const source = (from || 'more') as PaywallSource;
  const plan = usePlan();
  const life = lifetimeKey();
  const days = trialDays();

  const [picked, setPicked] = useState<'yearly' | 'lifetime'>(() => variant('lead'));
  const [busy, setBusy] = useState(false);
  // The "before you go" step: one more look at the other plan when someone closes.
  const [second, setSecond] = useState(false);
  const bought = useRef(false);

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
  const cabin = variant('look') === 'cabin';
  // The paywall at the end of setup has its own, stronger offer (an A/B test, lib/paywall.ts):
  // "setup" speaks to how long they said they are preparing for, "gap" puts free next to Unlimited.
  const offer = source === 'onboarding' && !medium ? variant('offer') : 'classic';
  const fresh = offer !== 'classic';
  const have = total - extra;
  const profile = getProfile();

  const done = (key: PlanKey) => {
    bought.current = true;
    const trial = key === 'yearly' && days > 0;
    Alert.alert(
      trial ? 'Your free trial has started' : 'Unlimited is yours',
      'Save the full library to your phone now, so it’s there when you need it? Wi-Fi is best.',
      [
        { text: 'Later', style: 'cancel', onPress: () => router.back() },
        { text: 'Save it now', onPress: () => router.replace('/packs') },
      ],
    );
  };

  const purchase = async (key: PlanKey, isSecond = false) => {
    if (busy) return;
    noteBuyTapped(source, key, isSecond);
    setBusy(true);
    const r = await buy(key);
    setBusy(false);
    if (r === 'bought') done(key);
    else if (r === 'offline')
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
    if (!second && !bought.current && shouldOfferSecond()) {
      noteSecondShown(source);
      setSecond(true);
      return;
    }
    notePaywallClosed(source);
    router.back();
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

  if (second) {
    // They were closing. Offer the plan they didn't have picked, once, plainly. No countdown,
    // no discount: just the other way to get it.
    const other: 'yearly' | 'lifetime' = picked === 'yearly' ? 'lifetime' : 'yearly';
    const otherKey: PlanKey = other === 'yearly' ? 'yearly' : life;
    return (
      <View style={[s.page, { backgroundColor: t.solid, paddingTop: insets.top + 8 }]}>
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
            onPress={() => purchase(otherKey, true)}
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
        </View>
      </View>
    );
  }

  // What Unlimited adds. Its own piece so the wide (open Duo) layout can place it by itself.
  const gets =
    offer === 'simple' ? null : offer === 'gap' ? (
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

  const proof = (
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
  // The headline and the line under it change with the setup paywall version being tested.
  const title =
    offer === 'gap'
      ? `You have ${have.toLocaleString()} of ${total.toLocaleString()} guides`
      : copy.title;
  const lead =
    offer === 'setup'
      ? setupLead(profile?.goal)
      : offer === 'gap'
        ? 'Save the rest while you still have internet. Once the power is out, you can’t download.'
        : offer === 'simple'
          ? `All ${total.toLocaleString()} guides and unlimited offline maps, saved on your phone.`
          : copy.lead;
  const meter =
    offer === 'gap' ? (
      <View style={[s.meter, { backgroundColor: t.soft }]}>
        <View
          style={[
            s.meterFill,
            { backgroundColor: t.accent, width: `${Math.max(4, (have / total) * 100)}%` },
          ]}
        />
      </View>
    ) : null;
  const pitch = (
    <>
      <Text style={[s.h1, { color: t.text, textAlign: 'center' }]}>{title}</Text>
      {meter}
      <Text style={[s.lead, { color: t.text, textAlign: 'center' }]}>{lead}</Text>
      {proof}
    </>
  );
  // Under the plans: the trial dates in one line on the setup versions, the promise elsewhere.
  const afterPlans = fresh ? (
    trial ? (
      <Text style={[s.terms, { color: t.text }]}>
        <Text style={s.bold}>Day {Math.max(days - 2, 1)}</Text> reminder.{' '}
        <Text style={s.bold}>Day {days}</Text> year starts at {yearly}.
      </Text>
    ) : null
  ) : (
    <KeepPromise />
  );
  const plans = (
    <View style={{ gap: 10 }}>
      <PlanRow
        on={picked === 'yearly'}
        onPress={() => pick('yearly')}
        name="Yearly"
        price={yearly}
        per="a year"
        note={days > 0 ? 'Cancel anytime.' : 'Renews yearly. Cancel anytime.'}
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
  );
  const fine = (
    <>
      <View style={s.links}>
        <Link label="Restore" onPress={restorePurchase} />
        <Link label="Terms" onPress={() => Linking.openURL(TERMS_URL)} />
        <Link label="Privacy" onPress={() => Linking.openURL(PRIVACY_URL)} />
      </View>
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
              ? offer === 'gap'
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
            ? fresh
              ? // The price after the trial is on the Yearly row and in the Day 7 line above.
                'Nothing to pay today. Cancel anytime.'
              : `Then ${yearly} a year. Cancel anytime.`
            : `${yearly} a year, renews each year. Cancel anytime.`}
      </Text>
    </>
  );

  // Open like a book: the cabin picture fills the left page with the promise in big type
  // under it, like the cover of a book. The right page is the whole decision: what you get,
  // the two plans and the button, all in view with nothing to scroll.
  if (book)
    return (
      <View style={[s.page, { backgroundColor: t.solid }]}>
        <Book
          plain
          left={
            <View style={[s.bookCover, { paddingTop: insets.top + 14 }]}>
              <Image
                source={require('../../assets/illustrations/paywall-cabin.png')}
                style={s.bookArt}
                resizeMode="cover"
              />
              <Text style={[s.bookTitle, { color: t.text }]}>{title}</Text>
              <Text style={[s.bookLead, { color: t.text }]}>{lead}</Text>
              {meter}
              {!fresh && <KeepPromise />}
            </View>
          }
          right={
            <View
              style={{ flex: 1, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10 }}
            >
              <View style={{ alignItems: 'flex-end', paddingHorizontal: 18 }}>
                <CloseButton onPress={close} />
              </View>
              <View style={s.bookPick}>
                {proof}
                {plans}
                {fresh && afterPlans}
                {cta}
                {fine}
              </View>
            </View>
          }
        />
      </View>
    );

  return (
    <View style={[s.page, { backgroundColor: t.solid, paddingTop: cabin ? 0 : insets.top + 8 }]}>
      {cabin ? (
        <View>
          <Image
            source={require('../../assets/illustrations/paywall-cabin.png')}
            style={[
              s.hero,
              { height: insets.top + (fresh && offer !== 'simple' ? 70 : short ? 104 : 176) },
            ]}
            resizeMode="cover"
          />
          <View style={[s.heroClose, { top: insets.top + 8 }]}>
            <CloseButton onPress={close} onPicture />
          </View>
        </View>
      ) : (
        <View style={s.head}>
          <View style={{ width: 38 }} />
          <Image source={require('../../assets/illustrations/library-badge.png')} style={s.art} />
          <CloseButton onPress={close} />
        </View>
      )}
      <ScrollView contentContainerStyle={s.wrap} showsVerticalScrollIndicator={false}>
        {pitch}
        {plans}
        {afterPlans}

        {fine}
      </ScrollView>

      <View
        style={[
          s.footer,
          { paddingBottom: insets.bottom + 10, backgroundColor: t.solid, borderTopColor: t.border },
          fresh && { borderTopWidth: 0 },
        ]}
      >
        {cta}
      </View>
    </View>
  );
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

function CloseButton({ onPress, onPicture }: { onPress: () => void; onPicture?: boolean }) {
  const t = useLook();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Close"
      hitSlop={12}
      style={[s.close, { backgroundColor: onPicture ? 'rgba(8,28,24,0.55)' : t.soft }]}
    >
      <Ionicons name="close" size={22} color={onPicture ? '#FFFFFF' : t.text} />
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
  page: { flex: 1 },
  bookCover: { flex: 1, paddingLeft: 18, paddingRight: 4, paddingBottom: 16, gap: 10 },
  // The picture takes whatever room the words leave, so it is as big as the page allows.
  bookArt: { width: '100%', flex: 1, minHeight: 120, borderRadius: 28, marginBottom: 6 },
  bookTitle: { fontSize: 34, fontWeight: '800', lineHeight: 39, letterSpacing: -0.6 },
  bookLead: { fontSize: 18, lineHeight: 25, marginBottom: 4 },
  bookPick: { flex: 1, justifyContent: 'center', paddingHorizontal: 18, gap: 11 },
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
