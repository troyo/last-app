import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Beacon } from '../components/Beacon';
import { Glass, ON, Scene, SceneButton, SceneDots, sceneType } from '../components/Scene';
import { AppIcon, Button, Card, FadeIn, IconName, Text } from '../components/ui';
import { hasAgreed } from '../lib/agreement';
import {
  clearJoin,
  contactMemberId,
  decodePlan,
  everyone,
  FamilyPlan,
  getFamily,
  hasPin,
  adminId,
  hasPlan,
  holdJoin,
  isAdmin,
  nameGroup,
  setAdmin,
  joinedCount,
  deleteGroup,
  leaveGroup,
  nudgeText,
  removeMember,
  joinPlan,
  Member,
  newMember,
  Pin,
  planAsText,
  planPins,
  saveFamily,
  saveSelf,
} from '../lib/family';
import { loadContacts, Person, textPeople } from '../lib/contacts';
import { checkTexting, textInvites } from '../lib/plan-text';
import {
  fetchPlan,
  linkMaker,
  pushPlan,
  spotOf,
  syncPlan,
  whoFromTag,
  wipeShared,
} from '../lib/plan-share';
import { fetchInvite, getInvite, joinWithCode } from '../lib/invite';
import { locate } from '../lib/locate';
import { getMyCard } from '../lib/my-card';
import { Found, foundLabel, searchPlaces } from '../lib/place-search';
import { APP_LINK, shareSheet } from '../lib/share';
import { planPicture, PlanPictureHost } from '../components/PlanPicture';
import { nearName } from '../lib/area-names';
import { useDark, useTheme } from '../lib/theme';

// "How we find each other": the family plan for when phones don't work.
// Opened three ways:
//   /family?setup=1    during setup, on the film, a few short steps, always skippable.
//   /family            later, from Home or Settings, as one page to read and change.
//   /family?join=DATA  from a plan link someone sent: see their plan, say who you are, add
//                      your home, send it back. No account: the plan rides inside the link.

/** Colors for the form: the film's white-on-dark during setup, the app's own after. */
type Ink = {
  text: string;
  soft: string;
  /** A box you type in, the words typed in it, and its grayed example words. */
  field: string;
  fieldText: string;
  hint: string;
  /** A row you tap (pin my home). */
  panel: string;
  edge: string;
};

/**
 * Makes the message that carries the plan: the words, then the link that opens it in the app.
 * The link is the short one when the internet is there, the long one when it isn't.
 */
const messageMaker = async () => {
  const link = await linkMaker(getInvite().code);
  return (forId = '', update = false) => planAsText(APP_LINK, link(forId), update);
};

/**
 * Opens a text to one person with their own invite link. Phones don't let an app send a text by
 * itself, so the person still taps Send. With no number (or no texting) the share sheet opens.
 */
async function inviteOne(m: Member): Promise<boolean> {
  // A first invite goes out from Last App's number when that is set up: nothing to send by
  // hand. A second one to the same person always comes from this phone.
  if (!m.invited && m.phone.trim() && (await checkTexting()) && (await textInvites([m])).length)
    return true;
  const link = await linkMaker(getInvite().code);
  const words = nudgeText(m, link(m.id));
  const phone = m.phone.trim();
  // The meeting place on a map goes along as a picture: it shows what the plan is for.
  const pic = await planPicture();
  if (phone && (await textPeople([phone], words, pic))) return true;
  return shareSheet(words, pic, 'family_plan');
}

/**
 * Sends each person their own link, one text at a time, so their phone already knows who they
 * are and nobody has to pick a name. People with no phone number get the plain link through
 * the share sheet.
 */
async function sendToEach(members: Member[]): Promise<boolean> {
  let texted = false;
  let missed = false;
  const [pic, message] = await Promise.all([planPicture(), messageMaker()]);
  for (const m of members) {
    if (!m.name.trim()) continue;
    const phone = m.phone.trim();
    if (phone && (await textPeople([phone], message(m.id, !!m.joined), pic))) texted = true;
    else missed = true;
  }
  if (missed || !texted) return (await shareSheet(message(), pic, 'family_plan')) || texted;
  return texted;
}

export default function Family() {
  const {
    setup,
    join,
    code,
    me,
    s: key,
  } = useLocalSearchParams<{
    setup?: string;
    join?: string;
    code?: string;
    me?: string;
    /** A short link's key (see plan-share.ts). */
    s?: string;
  }>();
  const [plan, setPlan] = useState(getFamily);
  const change = (c: Partial<FamilyPlan>) => setPlan(saveFamily(c));
  const setSelf = (c: Partial<Member>) => setPlan(saveSelf(c));
  const send = async () => shareSheet((await messageMaker())(), await planPicture(), 'family_plan');
  // This phone's invite code rides along in the link, so a friend who joins counts for them.
  useEffect(() => {
    fetchInvite().catch(() => {});
    // A group with a short link: pick up what the others saved (a friend's new home) and park
    // anything newer from this phone. Quiet, and nothing happens with no internet.
    if (!join)
      syncPlan()
        .then((f) => f && setPlan(f))
        .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The host draws the meeting-place picture off screen for any text this page sends.
  return (
    <>
      <PlanPictureHost />
      {join === 's' && key ? (
        <JoinShort share={{ code: spotOf(key), key }} me={me ?? ''} setPlan={setPlan} />
      ) : join ? (
        <Join data={join} code={code ?? ''} me={me ?? ''} setPlan={setPlan} />
      ) : setup ? (
        <Setup plan={plan} change={change} setSelf={setSelf} send={send} />
      ) : (
        <Page plan={plan} change={change} setSelf={setSelf} send={send} />
      )}
    </>
  );
}

type Shared = {
  plan: FamilyPlan;
  change: (c: Partial<FamilyPlan>) => void;
  setSelf: (c: Partial<Member>) => void;
  send: () => void;
};

// Setup runs on the same film as the rest of setup (welcome, your place, "you're all set"),
// with the same white button and glass panels. The one thing of its own is a small red
// beacon at the top of the first page.
// Boxes you type in are solid white with dark words, like the white button: on a moving
// picture a see-through box is easy to miss.
const FIELD_HINT = '#66756F';
// Boxes to type in on the dark film: a little lighter than the page with a clear outline,
// so they read as boxes without glaring. White is kept for the one main button.
const FILM_FIELD = 'rgba(255,255,255,0.10)';
const FILM_EDGE = 'rgba(255,255,255,0.38)';
const FILM_HINT = 'rgba(255,255,255,0.68)';
const FILM: Ink = {
  text: ON.text,
  soft: ON.soft,
  field: FILM_FIELD,
  fieldText: '#FFFFFF',
  hint: FILM_HINT,
  panel: 'rgba(8, 28, 24, 0.78)',
  edge: FILM_EDGE,
};
/** How much the film is darkened: a little behind a headline, a lot behind a form. */
const DIM = { story: 0.62, form: 0.84 };

function Setup({ plan, change, setSelf, send }: Shared) {
  const [step, setStep] = useState(0);
  const openContacts = useRef<() => void>(() => {});
  const [picking, setPicking] = useState(false);
  const openAway = useRef<() => void>(() => {});
  const [awayOpen, setAwayOpen] = useState(false);
  const [awayList, setAwayList] = useState(false);
  // Start with the name from their emergency card, if they made one.
  useEffect(() => {
    if (!plan.self?.name && getMyCard().name.trim()) setSelf({ name: getMyCard().name.trim() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Leaving, by finishing or skipping, is remembered so setup never asks twice.
  const leave = () => {
    change({ asked: true });
    router.replace('/');
  };
  const named = plan.members.filter((m) => m.name.trim());
  // Text everyone at once where the phone can; otherwise the usual share sheet.
  const invite = async (m: Member) => {
    if (!(await inviteOne(m))) return;
    change({
      sentAt: Date.now(),
      members: getFamily().members.map((x) => (x.id === m.id ? { ...x, invited: Date.now() } : x)),
    });
  };
  const homePin = hasPin(plan.self) ? { lat: plan.self.lat, lon: plan.self.lon } : undefined;
  // One tap for everyone, when our server can text for them (see plan-text.ts).
  const [canText, setCanText] = useState(false);
  const [texting, setTexting] = useState(false);
  useEffect(() => {
    checkTexting().then(setCanText);
  }, []);
  const waiting = named.filter((m) => !m.invited && m.phone.trim());
  const inviteAll = async () => {
    setTexting(true);
    const sent = await textInvites(waiting);
    setTexting(false);
    // Anyone it couldn't text is still on the list, with their own button, as before.
    if (sent.length < waiting.length) setCanText(false);
    if (!sent.length) return;
    change({
      sentAt: Date.now(),
      members: getFamily().members.map((x) =>
        sent.includes(x.id) ? { ...x, invited: Date.now() } : x,
      ),
    });
  };
  const oneTap = canText && waiting.length > 0;
  const invitedCount = named.filter((m) => m.invited).length;
  const nextUp = named.find((m) => !m.invited);
  const allInvited = named.length > 0 && !nextUp;
  return (
    <Scene dim={step === 0 || step === 6 ? DIM.story : DIM.form}>
      {/* Setup draws its own top: no back arrow and title from the app. */}
      <Stack.Screen options={{ header: () => null, gestureEnabled: false }} />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.top}>
          {step > 0 && (
            <>
              <Pressable
                onPress={() => setStep(step - 1)}
                accessibilityRole="button"
                accessibilityLabel="Back"
                hitSlop={12}
                style={s.backBtn}
              >
                <AppIcon name="chevron-left" size={30} color="#FFFFFF" />
              </Pressable>
              <SceneDots count={6} at={step - 1} />
            </>
          )}
        </View>
        <ScrollView
          contentContainerStyle={s.film}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
        >
          {step === 0 && (
            <FadeIn key="why" style={{ gap: 14 }}>
              <View style={{ alignItems: 'center' }}>
                <Beacon size={120} />
              </View>
              <Text style={[sceneType.title, { textAlign: 'center' }]}>
                If phones go down, how will you find each other?
              </Text>
              <Text style={[sceneType.lead, { textAlign: 'center' }]}>
                After big storms, families have gone days with no way to call. Make a plan now and
                everyone knows where to go.
              </Text>
              <Glass style={{ gap: 12 }}>
                <Point icon="account-group" text="Pick the people you’d go find" />
                <Point icon="map-marker" text="Choose two places to meet" />
                <Point icon="send" text="Send it. They add their homes to your map" />
              </Glass>
            </FadeIn>
          )}
          {step === 1 && (
            <FadeIn key="you" style={{ gap: 14 }}>
              <Text style={sceneType.title}>First, you</Text>
              <Text style={sceneType.lead}>
                Your people will see your name and where home is, so they know where to find you.
              </Text>
              <HomeFields
                ink={FILM}
                name={plan.self?.name ?? ''}
                onName={(name) => setSelf({ name })}
                home={plan.self?.home ?? ''}
                onHome={(home) => setSelf({ home })}
                pin={hasPin(plan.self) ? plan.self : undefined}
                onPin={(pin) => setSelf(pin ?? { lat: undefined, lon: undefined })}
              />
            </FadeIn>
          )}
          {step === 2 && (
            <FadeIn key="who" style={{ gap: 14 }}>
              <Text style={sceneType.title}>Who would you go find?</Text>
              {!picking && (
                <Text style={sceneType.lead}>
                  Family, close friends, a neighbor you trust. Most people pick three to six, and
                  each one gets an invite.
                </Text>
              )}
              <PeoplePicker
                plan={plan}
                change={change}
                openRef={openContacts}
                onStarted={setPicking}
              />
            </FadeIn>
          )}
          {step === 3 && (
            <FadeIn key="near" style={{ gap: 14 }}>
              <StepIcon name="home-map-marker" />
              <Text style={sceneType.title}>Pick a meeting spot near home</Text>
              <Text style={sceneType.lead}>
                If you have to leave fast, everyone in your group walks here. No call needed.
              </Text>
              <PlaceInput
                ink={FILM}
                label="Meeting place close to home"
                hideLabel
                hint="Search a park, school or address"
                value={plan.near}
                pin={plan.nearPin}
                near={homePin}
                onChange={(near, nearPin) => change({ near, nearPin })}
              />
              <Glass style={{ gap: 12 }}>
                <Point icon="map-marker" text="Pinned on your group’s offline maps" />
                <Point icon="walk" text="Everyone in your group can walk to it with no signal" />
              </Glass>
            </FadeIn>
          )}
          {step === 4 && (
            <FadeIn key="far" style={{ gap: 14 }}>
              <StepIcon name="map-marker-distance" />
              <Text style={sceneType.title}>Pick a backup spot</Text>
              <Text style={sceneType.lead}>
                If you can’t reach {plan.near.trim().split(',')[0] || 'the first spot'}, your group
                meets here instead. Pick somewhere farther away that you all know.
              </Text>
              <PlaceInput
                ink={FILM}
                label="Meeting place farther away"
                hideLabel
                hint="Search a library, school or address"
                value={plan.far}
                pin={plan.farPin}
                near={homePin}
                onChange={(far, farPin) => change({ far, farPin })}
              />
            </FadeIn>
          )}
          {step === 5 && (
            <FadeIn key="away" style={{ gap: 14 }}>
              <StepIcon name="phone" />
              <Text style={sceneType.title}>Who should your group check in with?</Text>
              {!awayList && (
                <Text style={sceneType.lead}>
                  Pick someone in another city. Calls far away often get through when local ones
                  don’t, so everyone in your group tells this person they’re OK.
                </Text>
              )}
              <AwayPick
                plan={plan}
                change={change}
                openRef={openAway}
                onOpened={setAwayOpen}
                onList={setAwayList}
              />
            </FadeIn>
          )}
          {step === 6 && (
            <FadeIn key="send" style={{ gap: 14 }}>
              <Text style={sceneType.title}>
                {allInvited ? 'Everyone’s invited' : 'Invite your people'}
              </Text>
              <Text style={sceneType.lead}>
                {allInvited
                  ? 'When they join, their homes show up on your map.'
                  : oneTap
                    ? 'One tap and we text each of them their own invite for you. It says it is from you.'
                    : 'Each person gets their own text. It opens ready to go: just press Send.'}
              </Text>
              {!!plan.near.trim() && (
                <Glass style={{ gap: 12 }}>
                  <Point icon="map-marker" text={`Meet at ${plan.near.trim().split(',')[0]}`} />
                  {!!plan.far.trim() && (
                    <Point
                      icon="map-marker-distance"
                      text={`Backup: ${plan.far.trim().split(',')[0]}`}
                    />
                  )}
                  {!!plan.awayName.trim() && (
                    <Point icon="phone" text={`Check in with ${plan.awayName.trim()}`} />
                  )}
                </Glass>
              )}
              <Glass style={{ paddingVertical: 6 }}>
                {named.map((m, i) => (
                  <Pressable
                    key={m.id}
                    onPress={() => invite(m)}
                    accessibilityRole="button"
                    accessibilityLabel={`${m.invited ? 'Send again to' : 'Invite'} ${m.name}`}
                    style={({ pressed }) => [
                      s.inviteRow,
                      i > 0 && { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.14)' },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Face name={m.name} n={i} size={44} />
                    <View style={{ flex: 1 }}>
                      <Text
                        numberOfLines={1}
                        style={{ color: '#FFFFFF', fontSize: 19, fontWeight: '800' }}
                      >
                        {m.name}
                      </Text>
                      <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: 16 }}>
                        {m.invited
                          ? 'Invited. Tap to send again'
                          : m.phone.trim() || 'No number: we’ll share the link'}
                      </Text>
                    </View>
                    {m.invited ? (
                      <View style={s.inviteTick}>
                        <AppIcon name="check" size={20} color="#FFFFFF" />
                      </View>
                    ) : (
                      <View style={[s.inviteTick, s.inviteWait]} />
                    )}
                  </Pressable>
                ))}
              </Glass>
              <Text style={{ color: '#FFFFFF', fontSize: 16, lineHeight: 22, textAlign: 'center' }}>
                {invitedCount} of {named.length} invited
              </Text>
            </FadeIn>
          )}
        </ScrollView>
        <View style={s.footer}>
          {step === 0 && <SceneButton label="Make our plan" onPress={() => setStep(1)} />}
          {step === 1 && (
            <SceneButton
              label={plan.self?.name.trim() ? 'Continue' : 'Add your name'}
              disabled={!plan.self?.name.trim()}
              onPress={() => setStep(2)}
            />
          )}
          {step === 2 &&
            (picking ? (
              <SceneButton
                label={named.length ? `Continue with ${named.length}` : 'Pick at least one person'}
                disabled={!named.length}
                onPress={() => setStep(3)}
              />
            ) : (
              <SceneButton label="Continue" onPress={() => openContacts.current()} />
            ))}
          {step === 3 && (
            <SceneButton
              label={plan.near.trim() ? 'Continue' : 'Add your meeting place'}
              disabled={!plan.near.trim()}
              onPress={() => setStep(4)}
            />
          )}
          {step === 4 && (
            <>
              <SceneButton
                label="Continue"
                disabled={!plan.far.trim()}
                onPress={() => setStep(5)}
              />
              <SceneButton kind="quiet" label="Skip this one" onPress={() => setStep(5)} />
            </>
          )}
          {step === 5 && (
            <>
              {plan.awayName.trim() || awayOpen ? (
                <SceneButton
                  label="Continue"
                  disabled={!plan.awayName.trim()}
                  onPress={() => setStep(6)}
                />
              ) : (
                <SceneButton label="Choose from my contacts" onPress={() => openAway.current()} />
              )}
              <SceneButton kind="quiet" label="Skip this one" onPress={() => setStep(6)} />
            </>
          )}
          {step === 6 && nextUp && oneTap && (
            <SceneButton
              label={
                texting
                  ? 'Inviting'
                  : waiting.length === 1
                    ? `Invite ${waiting[0].name.trim().split(/\s+/)[0]}`
                    : `Invite all ${waiting.length}`
              }
              disabled={texting}
              onPress={inviteAll}
            />
          )}
          {step === 6 && nextUp && !oneTap && (
            <SceneButton
              label={`Invite ${nextUp.name.trim().length <= 18 ? nextUp.name.trim() : nextUp.name.trim().split(/\s+/)[0]}`}
              onPress={() => invite(nextUp)}
            />
          )}
          {step === 6 && !nextUp && <SceneButton label="Done" onPress={leave} />}
          {step === 6 && nextUp && (
            <SceneButton
              kind="quiet"
              label={invitedCount ? 'Finish later' : 'I’ll invite them later'}
              onPress={leave}
            />
          )}
          {step < 4 && <SceneButton kind="quiet" label="Skip for now" onPress={leave} />}
        </View>
      </SafeAreaView>
    </Scene>
  );
}

/** The picture at the top of a one-question page. */
function StepIcon(p: { name: IconName }) {
  return (
    <View style={[s.pointIcon, { width: 64, height: 64, borderRadius: 20 }]}>
      <AppIcon name={p.name} size={34} color={ON.glow} />
    </View>
  );
}

/**
 * The far-away people to check in with. From the phone's contacts (a heads-up first, so the
 * iPhone's question makes sense, then a list to search and tick), or typed in one at a time.
 * Either way they land in the same row of chips on top. Up to five, kept as plain words
 * ("Uncle Ben, Grandma Rosa") so every other screen and the plan link carry them unchanged.
 */
function AwayPick({
  plan,
  change,
  openRef,
  onOpened,
  onList,
}: Pick<Shared, 'plan' | 'change'> & {
  openRef: React.MutableRefObject<() => void>;
  onOpened: (open: boolean) => void;
  /** True once people are being picked: the page drops its paragraph to make room. */
  onList?: (open: boolean) => void;
}) {
  const [book, setBook] = useState<Person[] | null>(null);
  const [typing, setTyping] = useState(false);
  const [find, setFind] = useState('');
  const [note, setNote] = useState('');
  const [typed, setTyped] = useState('');
  const [typedPhone, setTypedPhone] = useState('');
  const listTall = Math.max(220, Math.round(useWindowDimensions().height * 0.36));
  openRef.current = async () => {
    const r = await loadContacts();
    if (r.ok) setBook(r.people);
    else {
      setTyping(true);
      setNote(
        r.why === 'denied'
          ? 'Contacts are turned off for Last App. Type their name and number here instead.'
          : 'Contacts aren’t available here. Type their name and number instead.',
      );
    }
  };
  const clean = (t: string) => t.replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
  const names = plan.awayName.split(', ').filter(Boolean);
  const phones = plan.awayPhone.split(', ');
  const picked = names.map((name, i) => ({ name, phone: phones[i] ?? '' }));
  const full = picked.length >= 5;
  const set = (list: { name: string; phone: string }[]) =>
    change({
      awayName: list.map((x) => x.name).join(', '),
      awayPhone: list.map((x) => x.phone).join(', '),
    });
  const has = (c: Person) => names.includes(clean(c.name));
  const toggle = (c: Person) => {
    if (has(c)) set(picked.filter((x) => x.name !== clean(c.name)));
    else if (!full) set([...picked, { name: clean(c.name), phone: clean(c.phone) }]);
    setFind('');
  };
  const addTyped = () => {
    const name = clean(typed);
    if (!name || full || names.includes(name)) return;
    set([...picked, { name, phone: clean(typedPhone) }]);
    setTyped('');
    setTypedPhone('');
  };
  const open = !!book || typing || picked.length > 0;
  useEffect(() => onOpened(open), [open, onOpened]);
  useEffect(() => onList?.(open), [open, onList]);

  if (!open) {
    return (
      <View style={{ gap: 14 }}>
        <Glass style={{ gap: 12 }}>
          <Point
            icon="account-search"
            text="Your iPhone may ask to share your contacts. Tap Allow so you can search for them."
          />
          <Point icon="lock" text="Your contacts stay on this phone." />
        </Glass>
        <Pressable onPress={() => setTyping(true)} accessibilityRole="button" hitSlop={8}>
          <Text style={[s.byHand, { textAlign: 'center' }]}>Or type it in</Text>
        </Pressable>
      </View>
    );
  }
  const want = find.trim().toLowerCase();
  const shown = (book ?? []).filter((c) => !want || c.name.toLowerCase().includes(want));
  return (
    <View style={{ gap: 12 }}>
      {picked.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={s.chips}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 24 }}
        >
          {picked.map((m, i) => (
            <Pressable
              key={m.name}
              onPress={() => set(picked.filter((x) => x.name !== m.name))}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${m.name}`}
              hitSlop={4}
              style={s.chip}
            >
              <Face name={m.name} n={i + 2} size={30} />
              <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '700' }}>{m.name}</Text>
              <AppIcon name="close" size={18} color="#FFFFFF" />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <Text style={{ color: '#FFFFFF', fontSize: 17, lineHeight: 23, fontWeight: '700' }}>
          {book
            ? 'Tap someone who lives in another city. You can pick more than one.'
            : 'Add someone who lives in another city. You can add more than one.'}
        </Text>
      )}
      {!!note && <Text style={{ color: '#FFFFFF', fontSize: 16, lineHeight: 22 }}>{note}</Text>}
      {!!book && (
        <Glass style={s.book}>
          <View style={s.findBox}>
            <AppIcon name="magnify" size={22} color={FILM_HINT} />
            <TextInput
              returnKeyType="done"
              value={find}
              onChangeText={setFind}
              placeholder="Search your contacts"
              placeholderTextColor={FILM_HINT}
              accessibilityLabel="Search your contacts"
              style={[
                { flex: 1, minWidth: 0, fontSize: 18, color: '#FFFFFF', paddingVertical: 12 },
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              ]}
            />
            {!!find && (
              <Pressable
                onPress={() => {
                  setFind('');
                  Keyboard.dismiss();
                }}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                hitSlop={12}
              >
                <AppIcon name="close-circle" size={22} color="#FFFFFF" />
              </Pressable>
            )}
          </View>
          {!shown.length && (
            <Text style={{ color: '#FFFFFF', fontSize: 16, lineHeight: 22 }}>
              Nobody by that name. Try another spelling, or type them in below.
            </Text>
          )}
          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            style={{ maxHeight: typing ? Math.min(listTall, 190) : listTall }}
          >
            {shown.slice(0, 200).map((c) => {
              const on = has(c);
              return (
                <Pressable
                  key={c.id}
                  onPress={() => toggle(c)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`Pick ${c.name}`}
                  style={[s.contact, full && !on && { opacity: 0.5 }]}
                >
                  <Face name={c.name} n={c.name.length + c.name.charCodeAt(0)} size={42} />
                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '700' }}
                    >
                      {c.name}
                    </Text>
                    <Text style={{ color: '#FFFFFF', fontSize: 16 }}>{c.phone}</Text>
                  </View>
                  <View
                    style={[s.tick, on && { backgroundColor: '#1C8361', borderColor: '#1C8361' }]}
                  >
                    {on && <AppIcon name="check" size={18} color="#FFFFFF" />}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </Glass>
      )}
      {typing ? (
        <Glass style={{ gap: 10 }}>
          <TextInput
            returnKeyType="done"
            value={typed}
            onChangeText={setTyped}
            placeholder="Name"
            placeholderTextColor={FILM_HINT}
            accessibilityLabel="Their name"
            maxLength={30}
            style={[s.input, s.whiteField, { fontSize: 18 }]}
          />
          <TextInput
            returnKeyType="done"
            value={typedPhone}
            onChangeText={setTypedPhone}
            onSubmitEditing={addTyped}
            keyboardType="phone-pad"
            placeholder="Phone number"
            placeholderTextColor={FILM_HINT}
            accessibilityLabel="Their phone number"
            maxLength={24}
            style={[s.input, s.whiteField, { fontSize: 18 }]}
          />
          <Pressable
            onPress={addTyped}
            disabled={!typed.trim() || full}
            accessibilityRole="button"
            accessibilityLabel="Add this person"
            style={({ pressed }) => [
              s.handAdd,
              (!typed.trim() || full) && { opacity: 0.45 },
              pressed && { opacity: 0.8 },
            ]}
          >
            <AppIcon name="plus" size={20} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '800' }}>
              {full
                ? 'Five is the most'
                : typed.trim()
                  ? `Add ${typed.trim().split(/\s+/)[0]}`
                  : 'Add to the list'}
            </Text>
          </Pressable>
        </Glass>
      ) : (
        <Pressable onPress={() => setTyping(true)} accessibilityRole="button" hitSlop={8}>
          <Text style={s.byHand}>Or type it in</Text>
        </Pressable>
      )}
      {!book && !note && (
        <Pressable onPress={() => openRef.current()} accessibilityRole="button" hitSlop={8}>
          <Text style={s.byHand}>Choose from my contacts</Text>
        </Pressable>
      )}
    </View>
  );
}

function Point(p: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={s.pointIcon}>
        <AppIcon name={p.icon} size={20} color={ON.glow} />
      </View>
      <Text style={{ color: ON.text, fontSize: 17, lineHeight: 24, flex: 1 }}>{p.text}</Text>
    </View>
  );
}

/**
 * Pick people from the phone's contacts (after its own permission question), or type a name.
 * Whoever is picked shows as a row on top, so it is always clear who is in the plan.
 */
function PeoplePicker({
  plan,
  change,
  openRef,
  onStarted,
}: Pick<Shared, 'plan' | 'change'> & {
  /** Lets the page's main button open the contact list. */
  openRef: React.MutableRefObject<() => void>;
  /** True once the list is open or someone is being typed in, so the page swaps its button. */
  onStarted: (started: boolean) => void;
}) {
  const [book, setBook] = useState<Person[] | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [find, setFind] = useState('');
  const [typed, setTyped] = useState('');
  const [typedPhone, setTypedPhone] = useState('');
  const [byHand, setByHand] = useState(false);
  const [going, setGoing] = useState<Member | null>(null);
  const members = plan.members;
  const has = (p: Person) => members.some((m) => m.id === contactMemberId(p.id));
  const toggle = (p: Person) => {
    change({
      members: has(p)
        ? members.filter((m) => m.id !== contactMemberId(p.id))
        : [...members, { id: contactMemberId(p.id), name: p.name, phone: p.phone, place: '' }],
    });
    // Picked from a search: clear it, so the whole list is back and the next name can be
    // typed straight away. The keyboard stays up.
    if (!has(p)) setFind('');
  };
  // The list scrolls in a window of its own, so the picked names and the search box stay put
  // above it however far down the contacts go.
  const listTall = Math.max(220, Math.round(useWindowDimensions().height * 0.4));
  const open = async () => {
    setBusy(true);
    const r = await loadContacts();
    setBusy(false);
    if (!r.ok) setByHand(true);
    if (r.ok) {
      setBook(r.people);
      setNote(r.people.length ? '' : 'No contacts with a phone number were found.');
    } else {
      setNote(
        r.why === 'denied'
          ? 'Contacts are turned off for Last App. Add people manually below, or turn contacts on in your phone’s Settings.'
          : 'Contacts aren’t available here. Add people manually below.',
      );
    }
  };
  const addTyped = () => {
    const name = typed.trim();
    if (!name) return;
    change({ members: [...members, { ...newMember(), name, phone: typedPhone.trim() }] });
    setTyped('');
    setTypedPhone('');
  };
  openRef.current = open;
  const started = !!book || byHand || members.length > 0;
  useEffect(() => onStarted(started), [started, onStarted]);
  const want = find.trim().toLowerCase();
  const shown = (book ?? []).filter((p) => !want || p.name.toLowerCase().includes(want));
  return (
    <View style={{ gap: 12 }}>
      {(members.length > 0 || !!book) && (
        <Text style={{ color: '#FFFFFF', fontSize: 16, lineHeight: 22, fontWeight: '700' }}>
          {members.length
            ? cheer(members.length)
            : 'Tap everyone you’d go find. You can pick more than one.'}
        </Text>
      )}
      {members.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={s.chips}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 24 }}
        >
          {members.map((m) => (
            <Pressable
              key={m.id}
              onPress={() => setGoing(m)}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${m.name}`}
              hitSlop={4}
              style={s.chip}
            >
              <Face name={m.name} n={members.indexOf(m)} size={30} />
              <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '700' }}>{m.name}</Text>
              <AppIcon name="close" size={18} color="#FFFFFF" />
            </Pressable>
          ))}
        </ScrollView>
      )}
      {!!book && (
        <Text style={{ color: '#FFFFFF', fontSize: 17, lineHeight: 23, fontWeight: '700' }}>
          {members.length === 0
            ? 'Tap everyone you’d want to find. You can pick as many as you like.'
            : members.length < 3
              ? `${members.length} picked. Keep going: most people pick three to six.`
              : `${members.length} picked. Anyone else? A neighbor, a close friend?`}
        </Text>
      )}
      {going && (
        <Confirm
          title={`Take ${going.name.trim()} off your list?`}
          text="You can add them back any time."
          yes={`Remove ${going.name.trim()}`}
          onYes={() => {
            change({ members: members.filter((x) => x.id !== going.id) });
            setGoing(null);
          }}
          onNo={() => setGoing(null)}
        />
      )}

      {!book ? (
        <>
          {!started ? (
            <View style={s.crowd}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {[52, 62, 76, 62, 52].map((size, i) => (
                  <View
                    key={i}
                    style={[
                      s.crowdFace,
                      {
                        width: size,
                        height: size,
                        borderRadius: size,
                        marginLeft: i ? -12 : 0,
                        zIndex: 3 - Math.abs(i - 2),
                        backgroundColor: i === 2 ? '#FFFFFF' : FACES[i],
                      },
                    ]}
                  >
                    <AppIcon
                      name={i === 2 ? 'plus' : 'account'}
                      size={size * 0.5}
                      color={i === 2 ? ON.ink : '#FFFFFF'}
                    />
                  </View>
                ))}
              </View>
              <Glass style={{ gap: 12, alignSelf: 'stretch' }}>
                <Point
                  icon="account-search"
                  text="Next, your iPhone asks to share your contacts. Tap Allow so you can pick who to invite."
                />
                <Point
                  icon="lock"
                  text="Your contacts stay on this phone. We only use them to text your invites."
                />
              </Glass>
            </View>
          ) : (
            <Pressable
              onPress={open}
              disabled={busy}
              accessibilityRole="button"
              style={({ pressed }) => [s.pick, pressed && { opacity: 0.85 }]}
            >
              <AppIcon name="account-multiple-plus" size={24} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800', flex: 1 }}>
                {busy ? 'Opening…' : 'Choose from my contacts'}
              </Text>
              <AppIcon name="chevron-right" size={26} color="#FFFFFF" />
            </Pressable>
          )}
          {!!note && <Text style={{ color: '#FFFFFF', fontSize: 16, lineHeight: 23 }}>{note}</Text>}
        </>
      ) : (
        <Glass style={s.book}>
          <View style={s.findBox}>
            <AppIcon name="magnify" size={22} color={FILM_HINT} />
            <TextInput
              returnKeyType="done"
              value={find}
              onChangeText={setFind}
              placeholder="Search your contacts"
              placeholderTextColor={FILM_HINT}
              accessibilityLabel="Search your contacts"
              style={[
                { flex: 1, minWidth: 0, fontSize: 18, color: '#FFFFFF', paddingVertical: 12 },
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              ]}
            />
          </View>
          {!!note && <Text style={{ color: '#FFFFFF', fontSize: 16 }}>{note}</Text>}
          {!!want && !shown.length && (
            <Text style={{ color: '#FFFFFF', fontSize: 16, lineHeight: 22 }}>
              Nobody by that name. Try another spelling, or add them manually below.
            </Text>
          )}
          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            style={{ maxHeight: listTall }}
          >
            {shown.slice(0, 200).map((p) => {
              const on = has(p);
              return (
                <Pressable
                  key={p.id}
                  onPress={() => toggle(p)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={s.contact}
                >
                  <Face name={p.name} n={p.name.length + p.name.charCodeAt(0)} size={42} />
                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '700' }}
                    >
                      {p.name}
                    </Text>
                    <Text style={{ color: '#FFFFFF', fontSize: 16 }}>{p.phone}</Text>
                  </View>
                  <View
                    style={[s.tick, on && { backgroundColor: '#1C8361', borderColor: '#1C8361' }]}
                  >
                    {on && <AppIcon name="check" size={18} color="#FFFFFF" />}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </Glass>
      )}

      {!byHand ? (
        <Pressable onPress={() => setByHand(true)} accessibilityRole="button" hitSlop={8}>
          <Text style={[s.byHand, !started && { textAlign: 'center' }]}>Or add manually</Text>
        </Pressable>
      ) : (
        <Glass style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={s.handFace}>
              {typed.trim() ? (
                <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '800' }}>
                  {typed.trim().charAt(0).toUpperCase()}
                </Text>
              ) : (
                <AppIcon name="account-plus" size={24} color="#FFFFFF" />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#FFFFFF', fontSize: 19, fontWeight: '800' }}>Add someone</Text>
              <Text style={{ color: ON.soft, fontSize: 15 }}>
                Their number is how we invite them
              </Text>
            </View>
          </View>
          <TextInput
            returnKeyType="done"
            value={typed}
            onChangeText={setTyped}
            placeholder="Name"
            placeholderTextColor={FILM_HINT}
            accessibilityLabel="Their name"
            maxLength={40}
            style={[s.input, s.whiteField, { fontSize: 18 }]}
          />
          <TextInput
            returnKeyType="done"
            value={typedPhone}
            onChangeText={setTypedPhone}
            onSubmitEditing={addTyped}
            keyboardType="phone-pad"
            placeholder="Phone number"
            placeholderTextColor={FILM_HINT}
            accessibilityLabel="Their phone number"
            maxLength={24}
            style={[s.input, s.whiteField, { fontSize: 18 }]}
          />
          <Pressable
            onPress={addTyped}
            disabled={!typed.trim()}
            accessibilityRole="button"
            accessibilityLabel="Add this person"
            style={({ pressed }) => [
              s.handAdd,
              !typed.trim() && { opacity: 0.45 },
              pressed && { opacity: 0.8 },
            ]}
          >
            <AppIcon name="plus" size={20} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '800' }}>
              {typed.trim() ? `Add ${typed.trim().split(/\s+/)[0]}` : 'Add to my list'}
            </Text>
          </Pressable>
        </Glass>
      )}
    </View>
  );
}

/** What the line above the picked names says: always a nudge to add a few more. */
function cheer(n: number) {
  if (n === 1) return '1 picked. Tap more names to add them too.';
  if (n < 3) return `${n} picked. Most people pick three to six. Who else?`;
  if (n < 6) return `${n} picked. Anyone else you’d go find?`;
  return `${n} picked. Nice, everyone you add gets an invite.`;
}

const FACES = ['#1C8361', '#E8601E', '#3B6FD4', '#B0489A', '#C9952B', '#2A8F9C'];

/** A person as a colored circle with their first letter. An outline until they have joined. */
function Face(p: { name: string; n: number; size?: number; waiting?: boolean }) {
  const t = useTheme();
  const size = p.size ?? 46;
  const color = FACES[p.n % FACES.length];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size,
        backgroundColor: p.waiting ? t.solid : color,
        borderWidth: p.waiting ? 2.5 : 0,
        borderColor: color,
        borderStyle: p.waiting ? 'dashed' : 'solid',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        style={{ color: p.waiting ? color : '#FFFFFF', fontSize: size * 0.42, fontWeight: '800' }}
      >
        {p.name.trim().charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

// "My group": everyone in the plan, who has joined, where you meet, and the tools to keep
// it current. Whoever started the group can add and remove people; everyone keeps their
// own home up to date.
function Page({ plan, change, setSelf, send }: Shared) {
  const t = useTheme();
  const dark = useDark();
  const ink: Ink = {
    text: t.text,
    soft: t.text,
    field: t.card,
    fieldText: t.text,
    hint: dark ? 'rgba(255,255,255,0.6)' : FIELD_HINT,
    panel: t.card,
    edge: t.cardEdge,
  };
  const admin = isAdmin(plan);
  const people = everyone(plan);
  const pins = planPins(plan);
  const { joined, all } = joinedCount(plan);
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [editPlaces, setEditPlaces] = useState(false);
  const [naming, setNaming] = useState(false);
  /** Who the "are you sure?" pop-up is asking about ('leave' for leaving the group). */
  const [sure, setSure] = useState<string | null>(null);
  const boss = people.find((m) => m.id === plan.owner)?.name.trim() || plan.from?.trim() || '';
  const setMember = (id: string, c: Partial<Member>) =>
    change({ members: plan.members.map((m) => (m.id === id ? { ...m, ...c } : m)) });
  const nudge = async (m: Member) => {
    if ((await inviteOne(m)) && !m.joined) setMember(m.id, { invited: Date.now() });
  };
  const sendAll = async () => {
    await sendToEach(plan.members);
    change({ sentAt: Date.now() });
  };

  // Nothing yet: one clear way in, the same short steps as setup.
  if (!people.length && !hasPlan(plan)) {
    return (
      <ScrollView contentContainerStyle={s.page}>
        <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 22 }}>
          <Beacon size={96} />
          <Text style={{ color: t.text, fontSize: 24, fontWeight: '800', textAlign: 'center' }}>
            If phones go down, how will you find each other?
          </Text>
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, textAlign: 'center' }}>
            Start a group with the people you’d look for first. Agree where to meet, and see
            everyone’s home on a map that works with no signal.
          </Text>
        </Card>
        <Button label="Start my group" onPress={() => router.push('/family?setup=1')} />
      </ScrollView>
    );
  }

  const status = (m: Member) => {
    if (m.id === plan.self?.id)
      return hasPin(m)
        ? 'Your home is pinned'
        : m.home?.trim()
          ? 'Your home is added'
          : 'Add your home';
    if (!m.joined) return m.invited ? 'Invited, hasn’t joined yet' : 'Not invited yet';
    return hasPin(m)
      ? 'Joined, home pinned'
      : m.home?.trim()
        ? 'Joined, home added'
        : 'Joined, no home yet';
  };

  const going = sure && sure !== 'leave' ? plan.members.find((m) => m.id === sure) : undefined;
  return (
    <>
      <ScrollView
        contentContainerStyle={s.page}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
        {/* The group at a glance: everyone's face (filled in once they've joined) and the count. */}
        <View style={{ alignItems: 'center', gap: 6, paddingTop: 6, paddingBottom: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
            {people.slice(0, 7).map((m, i) => (
              <View
                key={m.id}
                style={{
                  marginLeft: i ? -12 : 0,
                  borderRadius: 40,
                  borderWidth: 3,
                  borderColor: t.solid,
                  backgroundColor: t.solid,
                }}
              >
                <Face name={m.name} n={i} size={58} waiting={!m.joined && m.id !== plan.self?.id} />
              </View>
            ))}
          </View>
          <Text style={{ color: t.text, fontSize: 28, fontWeight: '800', textAlign: 'center' }}>
            {plan.name?.trim() || (!admin && boss ? `${boss}’s group` : 'Your group')}
          </Text>
          <Text style={{ color: t.text, fontSize: 18, lineHeight: 25, textAlign: 'center' }}>
            {all === 0
              ? 'Nobody in it yet'
              : joined === all
                ? `All ${all} have joined`
                : `${joined} of ${all} have joined`}
          </Text>
          {admin &&
            (naming ? (
              <View style={{ alignSelf: 'stretch', gap: 10, paddingTop: 6 }}>
                <Input
                  ink={ink}
                  label="Group name"
                  hint="Like: The Alvarez family"
                  value={plan.name ?? ''}
                  onChange={(name) => change(nameGroup(name))}
                />
                <Button label="Done" onPress={() => setNaming(false)} />
              </View>
            ) : (
              <Button
                kind="quiet"
                label={plan.name?.trim() ? 'Rename the group' : 'Name your group'}
                onPress={() => setNaming(true)}
              />
            ))}
        </View>

        <Text style={[s.h, { color: t.text }]}>People</Text>
        <Card style={{ paddingVertical: 4 }}>
          {people.map((m, i) => {
            const me = m.id === plan.self?.id;
            const on = open === m.id;
            return (
              <View key={m.id} style={i > 0 && { borderTopWidth: 1, borderTopColor: t.cardEdge }}>
                <Pressable
                  onPress={() => {
                    setOpen(on ? null : m.id);
                    setSure(null);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: on }}
                  accessibilityLabel={`${m.name}. ${status(m)}`}
                  style={s.memberRow}
                >
                  <Face name={m.name} n={i} waiting={!m.joined && !me} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>
                      {m.name.trim()}
                      {me ? ' (you)' : ''}
                      {adminId(plan, m.id) ? ' · Admin' : ''}
                    </Text>
                    <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>{status(m)}</Text>
                  </View>
                  <AppIcon name={on ? 'chevron-up' : 'chevron-down'} size={24} color={t.text} />
                </Pressable>
                {on && me && (
                  <View style={s.memberOpen}>
                    <HomeFields
                      ink={ink}
                      name={m.name}
                      onName={(name) => setSelf({ name })}
                      home={m.home ?? ''}
                      onHome={(home) => setSelf({ home })}
                      pin={hasPin(m) ? m : undefined}
                      onPin={(pin) => setSelf(pin ?? { lat: undefined, lon: undefined })}
                    />
                  </View>
                )}
                {on && !me && (
                  <View style={s.memberOpen}>
                    {!!m.home?.trim() && (
                      <Text
                        style={{ color: t.text, fontSize: 17, lineHeight: 24, fontWeight: '700' }}
                      >
                        Home: {m.home.trim()}
                      </Text>
                    )}
                    {hasPin(m) && (
                      <Button
                        kind="secondary"
                        label="Show their home on the map"
                        onPress={() =>
                          router.push({
                            pathname: '/map-view',
                            params: { lat: String(m.lat), lon: String(m.lon) },
                          })
                        }
                      />
                    )}
                    <Input
                      ink={ink}
                      phone
                      label="Their phone number"
                      hint="Stays on your phone"
                      value={m.phone}
                      onChange={(phone) => setMember(m.id, { phone })}
                    />
                    {admin && (
                      <Button
                        label={
                          m.joined
                            ? 'Ask them to update their info'
                            : m.invited
                              ? 'Send the invite again'
                              : 'Send their invite'
                        }
                        onPress={() => nudge(m)}
                      />
                    )}
                    {admin && m.id !== plan.owner && (
                      <Button
                        kind="secondary"
                        label={
                          adminId(plan, m.id)
                            ? `Stop ${m.name.trim()} being an admin`
                            : `Make ${m.name.trim()} an admin`
                        }
                        onPress={() => change(setAdmin(m.id, !adminId(plan, m.id)))}
                      />
                    )}
                    {admin && !m.joined && (
                      <Input
                        ink={ink}
                        label="Name"
                        hint="Name"
                        value={m.name}
                        onChange={(name) => setMember(m.id, { name })}
                      />
                    )}
                    {admin && m.id !== plan.owner && (
                      <Button
                        kind="danger"
                        label={`Remove ${m.name.trim()}`}
                        onPress={() => setSure(m.id)}
                      />
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </Card>
        {admin ? (
          adding ? (
            <AddPerson
              ink={ink}
              onAdd={(m) => {
                change({ members: [...plan.members, m] });
                setAdding(false);
                setOpen(m.id);
              }}
              onPick={(m) => change({ members: [...getFamily().members, m] })}
              onUnpick={(id) => change({ members: getFamily().members.filter((x) => x.id !== id) })}
              onClose={() => setAdding(false)}
              taken={plan.members.map((m) => m.id)}
              room={12 - people.length}
            />
          ) : (
            people.length < 12 && (
              <Button kind="secondary" label="Add someone" onPress={() => setAdding(true)} />
            )
          )
        ) : (
          !!boss && (
            <Text style={{ color: t.text, fontSize: 16, lineHeight: 23 }}>
              Admins invite, add and remove people. {boss} started this group.
            </Text>
          )
        )}

        <Text style={[s.h, { color: t.text }]}>Where we meet</Text>
        {hasPlan(plan) && !editPlaces && (
          <Card>
            <Summary plan={plan} ink={ink} placesOnly />
          </Card>
        )}
        {editPlaces || !hasPlan(plan) ? (
          <>
            <Places plan={plan} change={change} ink={ink} pins />
            {hasPlan(plan) && <Button label="Done" onPress={() => setEditPlaces(false)} />}
          </>
        ) : (
          <Button
            kind="secondary"
            label="Change or pin the meeting places"
            onPress={() => setEditPlaces(true)}
          />
        )}

        {hasPlan(plan) && (
          <>
            <Text style={[s.h, { color: t.text }]}>Keep everyone up to date</Text>
            <Button
              label={admin ? 'Send the latest plan to everyone' : 'Send my update to the group'}
              onPress={sendAll}
            />
            <Text style={{ color: t.text, fontSize: 16, lineHeight: 23 }}>
              {admin
                ? 'They tap the link, add or fix their home, and send it back. When you open what they send, your list and map update.'
                : 'Changed your home? Send it so everyone’s list and map update.'}
            </Text>
          </>
        )}
        {pins.length > 0 && (
          <Button
            kind="secondary"
            label={`See ${pins.length === 1 ? 'the pin' : `all ${pins.length} pins`} on the map`}
            onPress={() =>
              router.push({
                pathname: '/map-view',
                params: { lat: String(pins[0].lat), lon: String(pins[0].lon) },
              })
            }
          />
        )}

        <Card style={{ gap: 8, marginTop: 8 }}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>
            If you miss each other
          </Text>
          <Tip text="Leave a note on your front door: who you are, where you went, and the time." />
          <Tip text="Check the meeting place at the same time each day, like noon." />
          <Tip text="A text often gets through when a call won’t. Keep it short." />
        </Card>

        {admin ? (
          <Button kind="danger" label="Delete this group" onPress={() => setSure('delete')} />
        ) : (
          <Button kind="quiet" label="Leave this group" onPress={() => setSure('leave')} />
        )}
      </ScrollView>
      {/* Deleting asks twice, and the second time says plainly that it is for good. */}
      {sure === 'delete' ? (
        <Confirm
          title="Delete this group?"
          text={`${plan.name?.trim() || 'Your group'}, its ${people.length} ${people.length === 1 ? 'person' : 'people'}, every home and both meeting places come off this phone.`}
          yes="Delete the group"
          onYes={() => setSure('delete2')}
          onNo={() => setSure(null)}
        />
      ) : sure === 'delete2' ? (
        <Confirm
          title="This is permanent"
          text="There is no undo and no backup. To get it back you would have to set the whole group up again. The invite link stops working. Other people keep the copy on their own phones until they delete it too."
          yes="Yes, delete it for good"
          onYes={() => {
            // The locked copy on our server goes too, right away.
            wipeShared(plan.share);
            deleteGroup();
            router.replace('/');
          }}
          onNo={() => setSure(null)}
        />
      ) : sure === 'leave' ? (
        <Confirm
          title="Leave this group?"
          text="The plan, the meeting places and everyone’s homes come off this phone. You can join again from the invite link."
          yes="Leave the group"
          onYes={() => {
            leaveGroup();
            router.replace('/');
          }}
          onNo={() => setSure(null)}
        />
      ) : (
        !!going && (
          <Confirm
            title={`Remove ${going.name.trim()} from your group?`}
            text={
              going.joined
                ? 'They come off your list and map. Send the latest plan afterwards so everyone else’s list updates too.'
                : 'They come off your list, and the invite you sent them stops adding them back.'
            }
            yes={`Remove ${going.name.trim()}`}
            onYes={() => {
              change(removeMember(going.id));
              setOpen(null);
              setSure(null);
            }}
            onNo={() => setSure(null)}
          />
        )
      )}
    </>
  );
}

/** "Are you sure?" before anything that can't be undone with one tap. */
function Confirm(p: {
  title: string;
  text: string;
  yes: string;
  onYes: () => void;
  onNo: () => void;
}) {
  const t = useTheme();
  return (
    <Modal transparent animationType="fade" onRequestClose={p.onNo}>
      <View style={s.veil}>
        <View
          accessibilityViewIsModal
          style={[s.ask, { backgroundColor: t.solid, borderColor: t.cardEdge }]}
        >
          <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', textAlign: 'center' }}>
            {p.title}
          </Text>
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, textAlign: 'center' }}>
            {p.text}
          </Text>
          <Button kind="danger" label={p.yes} onPress={p.onYes} />
          <Button kind="secondary" label="Cancel" onPress={p.onNo} />
        </View>
      </View>
    </Modal>
  );
}

/**
 * Add people: tick as many as you like from the phone's contacts (the list stays open and the
 * picked names sit on top), or type one in.
 */
function AddPerson(p: {
  ink: Ink;
  taken: string[];
  /** How many more the group has room for. */
  room: number;
  /** A typed person: added, and the card closes on them. */
  onAdd: (m: Member) => void;
  /** A contact ticked or unticked; the list stays open for more. */
  onPick: (m: Member) => void;
  onUnpick: (id: string) => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [book, setBook] = useState<Person[] | null>(null);
  const [find, setFind] = useState('');
  const [note, setNote] = useState('');
  // Who was already in the group when this opened stays out of the list; who is ticked here
  // stays in it, so a wrong tap can be undone.
  const [before] = useState(() => p.taken);
  const [picked, setPicked] = useState<Member[]>([]);
  const { height } = useWindowDimensions();
  const openBook = async () => {
    const r = await loadContacts();
    if (r.ok) {
      setBook(r.people);
      if (!r.people.length) setNote('No contacts with a phone number were found.');
    } else
      setNote(
        r.why === 'denied'
          ? 'Contacts are turned off for Last App. Type their name instead, or turn contacts on in your phone’s Settings.'
          : 'Contacts aren’t available here. Type their name instead.',
      );
  };
  const isOn = (c: Person) => picked.some((m) => m.id === contactMemberId(c.id));
  const full = p.room <= 0;
  const unpick = (id: string) => {
    setPicked((was) => was.filter((m) => m.id !== id));
    p.onUnpick(id);
  };
  const toggle = (c: Person) => {
    const id = contactMemberId(c.id);
    if (isOn(c)) unpick(id);
    else {
      if (full) return;
      const m = { id, name: c.name, phone: c.phone, place: '' };
      setPicked((was) => [...was, m]);
      p.onPick(m);
    }
    // Clear the search so the next name is easy to find.
    setFind('');
  };
  const want = find.trim().toLowerCase();
  const shown = (book ?? [])
    .filter((c) => !before.includes(contactMemberId(c.id)))
    .filter((c) => !want || c.name.toLowerCase().includes(want));
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ color: t.text, fontSize: 19, fontWeight: '800', flex: 1 }}>
          {book ? 'Add people' : 'Add someone'}
        </Text>
        <Pressable
          onPress={p.onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
          hitSlop={12}
        >
          <AppIcon name="close" size={24} color={t.text} />
        </Pressable>
      </View>
      {book ? (
        <>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 22, fontWeight: '700' }}>
            {full
              ? 'Your group is full. Untick someone to pick another.'
              : picked.length
                ? cheer(picked.length)
                : 'Tap everyone you’d go find. You can pick more than one.'}
          </Text>
          {picked.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ gap: 8 }}
            >
              {picked.map((m) => (
                <Pressable
                  key={m.id}
                  onPress={() => unpick(m.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${m.name}`}
                  hitSlop={4}
                  style={[s.addedChip, { backgroundColor: t.text }]}
                >
                  <Text style={{ color: t.solid, fontSize: 16, fontWeight: '700' }}>{m.name}</Text>
                  <AppIcon name="close" size={16} color={t.solid} />
                </Pressable>
              ))}
            </ScrollView>
          )}
          <Input ink={p.ink} hint="Search your contacts" value={find} onChange={setFind} />
          {!!note && <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>{note}</Text>}
          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            style={{ maxHeight: Math.max(260, height * 0.45) }}
          >
            {shown.slice(0, 60).map((c) => {
              const on = isOn(c);
              return (
                <Pressable
                  key={c.id}
                  onPress={() => toggle(c)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on, disabled: !on && full }}
                  style={[s.contact, !on && full && { opacity: 0.4 }]}
                >
                  <View
                    style={[
                      s.tick,
                      { borderColor: t.text },
                      on && { backgroundColor: t.text, borderColor: t.text },
                    ]}
                  >
                    {on && <AppIcon name="check" size={18} color={t.solid} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text, fontSize: 18, fontWeight: '700' }}>{c.name}</Text>
                    <Text style={{ color: t.text, fontSize: 16 }}>{c.phone}</Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
          <Button
            label={picked.length ? `Done, added ${picked.length}` : 'Close'}
            onPress={p.onClose}
          />
        </>
      ) : (
        <>
          <Button kind="secondary" label="Pick from my contacts" onPress={openBook} />
          {!!note && <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>{note}</Text>}
          <Input
            ink={p.ink}
            label="Or type their name"
            hint="Name"
            value={name}
            onChange={setName}
          />
          <Input
            ink={p.ink}
            phone
            label="Their phone number"
            hint="So you can text them the invite"
            value={phone}
            onChange={setPhone}
          />
          <Button
            label="Add to the group"
            disabled={!name.trim()}
            onPress={() => p.onAdd({ ...newMember(), name: name.trim(), phone: phone.trim() })}
          />
        </>
      )}
    </Card>
  );
}

/** The one person in another city everyone checks in with. */
function Away(props: {
  plan: FamilyPlan;
  change: (c: Partial<FamilyPlan>) => void;
  ink: Ink;
  labelled?: boolean;
  /** On a setup card: a heading says what this is, so the fields need no label or footnote. */
  card?: boolean;
}) {
  const { plan, change, ink } = props;
  return (
    <View style={{ gap: 12 }}>
      <Input
        ink={ink}
        label={
          props.card
            ? undefined
            : props.labelled
              ? 'Someone out of town to check in with'
              : 'Their name'
        }
        hint={props.card ? 'Name, like Aunt Carmen' : 'Like: Aunt Carmen in Atlanta'}
        value={plan.awayName}
        onChange={(awayName) => change({ awayName })}
      />
      <Input
        ink={ink}
        label={props.labelled ? undefined : 'Their phone number'}
        hint={props.labelled ? 'Their phone number' : 'So everyone has it saved'}
        value={plan.awayPhone}
        onChange={(awayPhone) => change({ awayPhone })}
        phone
      />
      {!props.card && (
        <Text style={{ color: ink.soft, fontSize: 15, lineHeight: 21 }}>
          Far-away calls often work when local ones don’t. Everyone tells this person they’re OK.
        </Text>
      )}
    </View>
  );
}

function Places(props: {
  plan: FamilyPlan;
  change: (c: Partial<FamilyPlan>) => void;
  ink: Ink;
  /** Offer to pin each meeting place (left out of setup, which happens on the couch). */
  pins?: boolean;
  /** The out-of-town person has a page of their own in setup. */
  away?: boolean;
}) {
  const { plan, change, ink } = props;
  const home = hasPin(plan.self) ? { lat: plan.self.lat, lon: plan.self.lon } : undefined;
  return (
    <View style={{ gap: 12 }}>
      <>
        <PlaceInput
          ink={ink}
          label="1. Close to home"
          hint="Search a place or address"
          value={plan.near}
          pin={plan.nearPin}
          near={home}
          onChange={(near, nearPin) => change({ near, nearPin })}
          here={props.pins}
        />
      </>
      <>
        <PlaceInput
          ink={ink}
          label="2. Farther away"
          hint="Like: Central Library, a school, a park"
          value={plan.far}
          pin={plan.farPin}
          near={home}
          onChange={(far, farPin) => change({ far, farPin })}
          here={props.pins}
        />
      </>
      {props.away !== false && (
        <>
          <Away plan={plan} change={change} ink={ink} labelled />
        </>
      )}
    </View>
  );
}

function Summary({ plan, ink, placesOnly }: { plan: FamilyPlan; ink: Ink; placesOnly?: boolean }) {
  const people = everyone(plan);
  const Row = (p: { n: string; title: string; text: string }) => (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Text style={{ color: ink.text, fontSize: 24, fontWeight: '800', width: 22 }}>{p.n}</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ color: ink.soft, fontSize: 15, fontWeight: '700' }}>{p.title}</Text>
        <Text style={{ color: ink.text, fontSize: 18, lineHeight: 25, fontWeight: '700' }}>
          {p.text}
        </Text>
      </View>
    </View>
  );
  return (
    <View style={{ gap: 12 }}>
      {!!plan.near.trim() && <Row n="1" title="Meet here first" text={plan.near.trim()} />}
      {!!plan.far.trim() && (
        <Row
          n={plan.near.trim() ? '2' : '1'}
          title="If we can’t get there"
          text={plan.far.trim()}
        />
      )}
      {!!plan.awayName.trim() && (
        <Row
          n={String(1 + (plan.near.trim() ? 1 : 0) + (plan.far.trim() ? 1 : 0))}
          title="Everyone checks in with"
          text={`${plan.awayName.trim()}${plan.awayPhone.trim() ? `\n${plan.awayPhone.trim()}` : ''}`}
        />
      )}
      {!placesOnly && people.length > 0 && (
        <Text style={{ color: ink.text, fontSize: 16, lineHeight: 23 }}>
          {people
            .map((m) => {
              const where = m.home?.trim() || m.place.trim();
              return `${m.name.trim()}${where ? ` (${where})` : ''}`;
            })
            .join(', ')}
        </Text>
      )}
    </View>
  );
}

/** Name (optional), home in words, and a button that pins home where the phone is now. */
function HomeFields(p: {
  ink: Ink;
  name?: string;
  onName?: (v: string) => void;
  home: string;
  onHome: (v: string) => void;
  pin?: Pin;
  /** No pin means the place was cleared, or typed and not yet picked from the list. */
  onPin: (pin?: Pin) => void;
}) {
  return (
    <View style={{ gap: 12 }}>
      {p.onName && (
        <Input
          ink={p.ink}
          label="Your name"
          hint="What your people call you"
          value={p.name ?? ''}
          onChange={p.onName}
        />
      )}
      <PlaceInput
        ink={p.ink}
        label="Your home"
        hint="Search your address"
        value={p.home}
        pin={p.pin}
        onChange={(home, pin) => {
          p.onHome(home);
          p.onPin(pin);
        }}
        here
        hereLabel="I’m home now: use where I am"
      />
    </View>
  );
}

/**
 * One box that finds a real place. Type a landmark or an address, pick a match, and the spot is
 * pinned on the map. With no signal it still finds the places saved in the app, and the
 * "I'm there now" row pins from GPS.
 */
function PlaceInput(p: {
  ink: Ink;
  label: string;
  /** The page's headline already asks the question: no label over the box. */
  hideLabel?: boolean;
  hint: string;
  value: string;
  pin?: Pin;
  /** Typing keeps the pin only while the words still match what was picked. */
  onChange: (text: string, pin?: Pin) => void;
  near?: Pin;
  here?: boolean;
  hereLabel?: string;
}) {
  const { ink } = p;
  const [found, setFound] = useState<Found[]>([]);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState('');
  const turn = useRef(0);
  const type = (text: string) => {
    p.onChange(text, undefined);
    setNote('');
    const mine = ++turn.current;
    if (text.trim().length < 3) {
      setFound([]);
      setOpen(false);
      return;
    }
    setOpen(true);
    setBusy(true);
    setTimeout(async () => {
      if (mine !== turn.current) return;
      const got = await searchPlaces(text, p.near);
      if (mine !== turn.current) return;
      setFound(got);
      setBusy(false);
    }, 350);
  };
  const pick = (f: Found) => {
    turn.current++;
    setOpen(false);
    setFound([]);
    p.onChange(foundLabel(f), { lat: f.lat, lon: f.lon });
  };
  const here = async () => {
    setLocating(true);
    setNote('');
    const fix = await locate();
    setLocating(false);
    if (fix) {
      setOpen(false);
      // A GPS pin has no address, so it is named for the nearest town: "Near Miami, FL".
      p.onChange(nearName(fix.lat, fix.lon), { lat: fix.lat, lon: fix.lon });
    } else setNote('Couldn’t find you. Step outside for a clear view of the sky and try again.');
  };
  const clear = () => {
    turn.current++;
    setOpen(false);
    setFound([]);
    setNote('');
    p.onChange('', undefined);
  };
  const head = p.hideLabel ? null : (
    <Text style={{ color: ink.text, fontSize: 16, fontWeight: '700' }}>{p.label}</Text>
  );
  // Chosen: one tidy row that says what was picked, with a way to change it. Nothing else to
  // tap, so it is clear the place is set.
  if (p.pin) {
    return (
      <View style={{ gap: 6 }}>
        {head}
        <View style={[s.input, s.search, { backgroundColor: ink.field, borderColor: ink.edge }]}>
          <AppIcon
            name="map-marker"
            size={22}
            color={ink.field === FILM_FIELD ? '#FF7A70' : '#D32F2F'}
          />
          <Text
            numberOfLines={2}
            style={{ flex: 1, color: ink.fieldText, fontSize: 17, fontWeight: '700' }}
          >
            {p.value}
          </Text>
          <Pressable onPress={clear} accessibilityRole="button" hitSlop={10}>
            <Text style={{ color: ink.fieldText, fontSize: 16, fontWeight: '700' }}>Change</Text>
          </Pressable>
        </View>
        {!p.hideLabel && (
          <Text style={{ color: ink.text, fontSize: 15, lineHeight: 21 }}>
            Pinned on the map. Everyone can walk to it with no signal.
          </Text>
        )}
      </View>
    );
  }
  const typing = !!p.value.trim();
  return (
    <View style={{ gap: 6 }}>
      {head}
      <View style={[s.found, { backgroundColor: ink.field, borderColor: ink.edge }]}>
        <View style={[s.search, { paddingHorizontal: 14, paddingVertical: 12 }]}>
          <AppIcon name="magnify" size={22} color={ink.hint} />
          <TextInput
            returnKeyType="done"
            value={p.value}
            onChangeText={type}
            placeholder={p.hint}
            placeholderTextColor={ink.hint}
            maxLength={80}
            accessibilityLabel={p.label}
            style={[
              { flex: 1, minWidth: 0, color: ink.fieldText, fontSize: 18, paddingVertical: 0 },
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
            ]}
          />
        </View>
        {open && (
          <View style={{ borderTopWidth: 1, borderTopColor: ink.edge }}>
            {found.map((f, i) => (
              <Pressable
                key={`${f.title}${f.lat}${f.lon}`}
                onPress={() => pick(f)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  s.foundRow,
                  i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: ink.edge },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <AppIcon
                  name="map-marker"
                  size={20}
                  color={ink.field === FILM_FIELD ? '#FF7A70' : '#D32F2F'}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    numberOfLines={1}
                    style={{ color: ink.fieldText, fontSize: 17, fontWeight: '700' }}
                  >
                    {f.title}
                  </Text>
                  {!!f.sub && (
                    <Text numberOfLines={1} style={{ color: ink.fieldText, fontSize: 15 }}>
                      {f.sub}
                    </Text>
                  )}
                </View>
              </Pressable>
            ))}
            {!found.length && (
              <Text style={{ color: ink.fieldText, fontSize: 16, lineHeight: 22, padding: 14 }}>
                {busy ? 'Searching…' : 'No match. Try the street address.'}
              </Text>
            )}
          </View>
        )}
      </View>
      {!open && typing && (
        <Text style={{ color: ink.text, fontSize: 15, lineHeight: 21 }}>
          Not on the map yet. Pick a match from the list to pin it.
        </Text>
      )}
      {/* The other way to set it, offered only while the box is empty: one or the other. */}
      {p.here && !typing && (
        <>
          <Text style={{ color: ink.text, fontSize: 15, fontWeight: '700', textAlign: 'center' }}>
            or
          </Text>
          <Pressable
            onPress={here}
            disabled={locating}
            accessibilityRole="button"
            style={({ pressed }) => [
              s.input,
              s.search,
              { borderColor: ink.text, backgroundColor: 'transparent' },
              pressed && { opacity: 0.7 },
            ]}
          >
            <AppIcon name="crosshairs-gps" size={22} color={ink.text} />
            <Text style={{ flex: 1, color: ink.text, fontSize: 17, fontWeight: '700' }}>
              {locating ? 'Finding you…' : (p.hereLabel ?? 'Use where I am right now')}
            </Text>
          </Pressable>
        </>
      )}
      {!!note && <Text style={{ color: ink.text, fontSize: 16, lineHeight: 22 }}>{note}</Text>}
    </View>
  );
}

// A short link: the plan is not in the link, so it is fetched (locked) and opened with the
// key from the link. That needs the internet once. After that the plan is on this phone.
function JoinShort(props: {
  share: { code: string; key: string };
  /** Two letters that say who the link was made for (whoTag), if it is a personal one. */
  me: string;
  setPlan: (f: FamilyPlan) => void;
}) {
  const agreed = hasAgreed();
  const [got, setGot] = useState<Awaited<ReturnType<typeof fetchPlan>> | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!agreed) return;
    clearJoin();
    let on = true;
    setGot(null);
    fetchPlan(props.share.code, props.share.key).then((r) => on && setGot(r));
    return () => {
      on = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tries]);
  // Opened before setup: keep the link, finish the first pages, and setup brings them back.
  if (!agreed) {
    holdJoin('s', '', props.me, props.share);
    return <Redirect href="/" />;
  }
  if (got?.ok)
    return (
      <Join
        data={got.data}
        code=""
        me={whoFromTag(props.me, decodePlan(got.data)?.people ?? [])}
        share={props.share}
        setPlan={props.setPlan}
      />
    );
  const offline = got?.why === 'offline';
  return (
    <Scene dim={DIM.story}>
      <Stack.Screen options={{ header: () => null, gestureEnabled: false }} />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.top} />
        <ScrollView contentContainerStyle={s.film}>
          {!got ? (
            <FadeIn key="wait" style={{ gap: 14, alignItems: 'center' }}>
              <Beacon size={96} />
              <Text style={[sceneType.title, { textAlign: 'center' }]}>Getting the plan</Text>
            </FadeIn>
          ) : (
            <FadeIn key={got.why} style={{ gap: 14 }}>
              <Text style={sceneType.title}>
                {offline
                  ? 'You need the internet for a moment'
                  : got.why === 'gone'
                    ? 'This invite has run out'
                    : 'This plan link doesn’t look right'}
              </Text>
              <Text style={sceneType.lead}>
                {offline
                  ? 'Joining a plan takes the internet once. After that it is saved on this phone and works with no signal.'
                  : got.why === 'gone'
                    ? 'Invites last 30 days. Ask them to send the plan again.'
                    : 'Part of it may be missing. Ask them to send the plan again.'}
              </Text>
            </FadeIn>
          )}
        </ScrollView>
        <View style={s.footer}>
          {offline && <SceneButton label="Try again" onPress={() => setTries((n) => n + 1)} />}
          {!!got && (
            <SceneButton
              kind={offline ? 'quiet' : undefined}
              label="Close"
              onPress={() => router.replace('/')}
            />
          )}
        </View>
      </SafeAreaView>
    </Scene>
  );
}

// A plan someone sent. Four short pages on the film: their plan, which person you are, where
// your home is, and sending your home back so it lands on everyone's map.
function Join(props: {
  data: string;
  code: string;
  /** Who the link was made for, when it is a personal one. */
  me: string;
  /** Set when the plan came through a short link: where its locked copy is parked. */
  share?: { code: string; key: string };
  setPlan: (f: FamilyPlan) => void;
}) {
  const inc = useMemo(() => decodePlan(props.data), [props.data]);
  const mine = useMemo(getFamily, []);
  // A link for the plan this phone is already in just brings newer details.
  const same = !!inc && mine.id === inc.id && !!mine.self;
  const [step, setStep] = useState(0);
  // A personal link already says which person this is, so there is nothing to pick.
  const preset = inc?.people.find((p) => p.id === props.me && !p.joined)?.id ?? '';
  const [meId, setMeId] = useState(preset);
  const [name, setName] = useState('');
  const [home, setHome] = useState(mine.self?.home ?? '');
  const [pin, setPin] = useState<Pin | undefined>(
    hasPin(mine.self) ? { lat: mine.self.lat, lon: mine.self.lon } : undefined,
  );
  const [now, setNow] = useState<FamilyPlan | null>(null);
  const [sent, setSent] = useState(false);
  // With a short link the home travels by itself: 'busy' while it is being saved to the
  // group's locked copy, 'done' once it is there. Otherwise it is texted back, as before.
  const [shared, setShared] = useState<'' | 'busy' | 'done'>('');
  const agreed = hasAgreed();
  useEffect(() => {
    if (!agreed) return;
    clearJoin();
    if (same && inc) {
      let f = joinPlan(inc);
      if (props.share && !f.share?.code) f = saveFamily({ share: props.share });
      setNow(f);
      props.setPlan(f);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Opened before setup: keep the link, finish the first pages, and setup brings them back.
  if (!agreed) {
    if (inc) holdJoin(props.data, props.code, props.me, props.share);
    return <Redirect href="/" />;
  }
  const leave = () => router.replace('/');
  const from = inc?.from.trim() || 'Someone';
  const others = (inc?.people ?? []).filter((p) => !p.joined);
  const who = meId ? (inc?.people.find((p) => p.id === meId)?.name ?? '') : name.trim();
  const save = () => {
    if (!inc) return;
    joinPlan(inc, meId || undefined, name);
    let f = saveSelf({ home: home.trim(), ...(pin ?? {}), joined: true });
    if (props.share) {
      f = saveFamily({ share: props.share });
      setShared('busy');
      pushPlan().then((ok) => setShared(ok ? 'done' : ''));
    }
    setNow(f);
    props.setPlan(f);
    // Their friend's invite: counted quietly, and only matters once Unlimited starts.
    if (props.code) joinWithCode(props.code).catch(() => {});
    setStep(3);
  };
  const sendBack = async () => {
    const phones = getFamily()
      .members.map((m) => m.phone.trim())
      .filter(Boolean);
    const pic = await planPicture();
    const words = (await messageMaker())('', true);
    const texted = phones.length > 0 && (await textPeople(phones, words, pic));
    if (texted || (await shareSheet(words, pic, 'family_plan'))) setSent(true);
  };

  let body: React.ReactNode;
  let foot: React.ReactNode;
  if (!inc) {
    body = (
      <FadeIn key="bad" style={{ gap: 14 }}>
        <Text style={sceneType.title}>This plan link doesn’t look right</Text>
        <Text style={sceneType.lead}>
          Part of it may be missing. Ask them to send the plan again.
        </Text>
      </FadeIn>
    );
    foot = <SceneButton label="Close" onPress={leave} />;
  } else if (same) {
    const f = now ?? mine;
    body = (
      <FadeIn key="same" style={{ gap: 14 }}>
        <View style={{ alignItems: 'center' }}>
          <Beacon size={96} />
        </View>
        <Text style={[sceneType.title, { textAlign: 'center' }]}>Your plan is up to date</Text>
        <Text style={[sceneType.lead, { textAlign: 'center' }]}>
          {inc.from.trim() ? `${inc.from.trim()} sent the latest.` : 'Here is the latest.'} Homes
          with a pin are on your map.
        </Text>
        <Glass>
          <Summary plan={f} ink={FILM} />
        </Glass>
      </FadeIn>
    );
    foot = <SceneButton label="Done" onPress={() => router.replace('/family')} />;
  } else if (step === 0) {
    body = (
      <FadeIn key="plan" style={{ gap: 14 }}>
        <View style={{ alignItems: 'center' }}>
          <Beacon size={96} />
        </View>
        <Text style={[sceneType.title, { textAlign: 'center' }]}>
          {preset ? `${who.split(/\s+/)[0]}, ` : ''}
          {inc.name ? `${from} added you to ${inc.name}` : `${from} added you to a plan`}
        </Text>
        <Text style={[sceneType.lead, { textAlign: 'center' }]}>
          If phones go down, this is how you find each other.
        </Text>
        <Glass>
          <Summary plan={{ ...mine, ...inc, members: inc.people, self: undefined }} ink={FILM} />
        </Glass>
        {hasPlan(mine) && (
          <Text style={[sceneType.lead, { color: ON.text, fontWeight: '700' }]}>
            Joining replaces the plan you made on this phone.
          </Text>
        )}
      </FadeIn>
    );
    foot = (
      <>
        <SceneButton label="Join the plan" onPress={() => setStep(preset ? 2 : 1)} />
        <SceneButton kind="quiet" label="Not now" onPress={leave} />
      </>
    );
  } else if (step === 1) {
    body = (
      <FadeIn key="me" style={{ gap: 12 }}>
        <Text style={sceneType.title}>Which one is you?</Text>
        {others.map((p) => (
          <Pressable
            key={p.id}
            onPress={() => {
              setMeId(p.id);
              setName('');
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: meId === p.id }}
            style={s.pick}
          >
            <View
              style={[
                s.tick,
                meId === p.id && { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
              ]}
            >
              {meId === p.id && <AppIcon name="check" size={18} color={ON.ink} />}
            </View>
            <Text style={{ color: '#FFFFFF', fontSize: 19, fontWeight: '800', flex: 1 }}>
              {p.name}
            </Text>
          </Pressable>
        ))}
        <TextInput
          returnKeyType="done"
          value={name}
          onChangeText={(v) => {
            setName(v);
            if (v) setMeId('');
          }}
          placeholder={others.length ? 'Not on the list? Type your name' : 'Your name'}
          placeholderTextColor={FILM_HINT}
          accessibilityLabel="Type your name"
          maxLength={40}
          style={[s.input, s.whiteField, { fontSize: 18 }]}
        />
      </FadeIn>
    );
    foot = (
      <SceneButton
        label={who ? `I’m ${who}` : 'Pick your name'}
        disabled={!who}
        onPress={() => setStep(2)}
      />
    );
  } else if (step === 2) {
    body = (
      <FadeIn key="home" style={{ gap: 14 }}>
        <Text style={sceneType.title}>Where’s home, {who}?</Text>
        <Text style={sceneType.lead}>
          {from} and the others will see it, so they know where to look for you. It stays on your
          phones.
        </Text>
        <HomeFields ink={FILM} home={home} onHome={setHome} pin={pin} onPin={setPin} />
      </FadeIn>
    );
    foot = (
      <>
        <SceneButton label={home.trim() || pin ? 'Save my home' : 'Continue'} onPress={save} />
      </>
    );
  } else {
    body = (
      <FadeIn key="in" style={{ gap: 14 }}>
        <View style={{ alignItems: 'center' }}>
          <Beacon size={96} />
        </View>
        <Text style={[sceneType.title, { textAlign: 'center' }]}>You’re in the plan</Text>
        <Text style={[sceneType.lead, { textAlign: 'center' }]}>
          {shared === 'done'
            ? `${from} and the others get your home the next time their phones are online. The plan is saved on this phone and works with no signal.`
            : shared === 'busy'
              ? 'Saving your home to the plan.'
              : sent
                ? 'Sent. The plan is saved on this phone and works with no signal.'
                : `One last thing: send your home back, so it lands on ${from}’s map too.`}
        </Text>
        <Glass>
          <Summary plan={now ?? mine} ink={FILM} />
        </Glass>
      </FadeIn>
    );
    foot =
      shared === 'busy' ? (
        <SceneButton label="Saving" disabled onPress={leave} />
      ) : sent || shared === 'done' ? (
        <SceneButton label="Done" onPress={leave} />
      ) : (
        <>
          <SceneButton label={`Send my home to ${from}`} onPress={sendBack} />
          <SceneButton kind="quiet" label="Not now" onPress={leave} />
        </>
      );
  }
  return (
    <Scene dim={!!inc && !same && (step === 1 || step === 2) ? DIM.form : DIM.story}>
      <Stack.Screen options={{ header: () => null, gestureEnabled: false }} />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.top}>
          {!!inc && !same && step > 0 && step < 3 && (
            <>
              <Pressable
                onPress={() => setStep(preset && step === 2 ? 0 : step - 1)}
                accessibilityRole="button"
                accessibilityLabel="Back"
                hitSlop={12}
                style={s.backBtn}
              >
                <AppIcon name="chevron-left" size={30} color="#FFFFFF" />
              </Pressable>
              {!preset && <SceneDots count={3} at={step - 1} />}
            </>
          )}
        </View>
        <ScrollView
          contentContainerStyle={s.film}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
        >
          {body}
        </ScrollView>
        <View style={s.footer}>{foot}</View>
      </SafeAreaView>
    </Scene>
  );
}

function Input(props: {
  ink: Ink;
  label?: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  phone?: boolean;
  /** No box of its own: it sits inside a person's row. */
  bare?: boolean;
}) {
  const { ink } = props;
  return (
    <View style={{ gap: 4 }}>
      {!!props.label && (
        <Text style={{ color: ink.text, fontSize: 16, fontWeight: '700' }}>{props.label}</Text>
      )}
      <TextInput
        returnKeyType="done"
        value={props.value}
        onChangeText={props.onChange}
        placeholder={props.hint}
        placeholderTextColor={ink.hint}
        keyboardType={props.phone ? 'phone-pad' : 'default'}
        maxLength={80}
        accessibilityLabel={props.label ?? props.hint}
        style={[
          { color: props.bare ? ink.text : ink.fieldText, fontSize: 18 },
          props.bare
            ? { paddingVertical: 4 }
            : [s.input, { backgroundColor: ink.field, borderColor: ink.edge }],
        ]}
      />
    </View>
  );
}

function Tip({ text }: { text: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800' }}>•</Text>
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, flex: 1 }}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  top: { height: 48, justifyContent: 'center', alignItems: 'center' },
  backBtn: { position: 'absolute', left: 14, top: 8 },
  // Starts at the top like the other setup pages, so short pages don't sink to the bottom.
  film: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 20 },
  footer: { paddingHorizontal: 24, paddingTop: 14, paddingBottom: 12, gap: 4 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: ON.chip,
    borderRadius: 999,
    paddingLeft: 7,
    paddingRight: 14,
    paddingVertical: 7,
  },
  pick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: ON.card,
    borderColor: ON.edge,
    borderWidth: 1.5,
    borderRadius: 22,
    padding: 14,
  },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  pointIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(123, 227, 180, 0.16)',
  },
  book: { gap: 6, paddingBottom: 6 },
  findBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: FILM_FIELD,
    borderWidth: 1,
    borderColor: FILM_EDGE,
    borderRadius: 16,
    paddingHorizontal: 12,
  },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  tick: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  handFace: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1C8361',
    alignItems: 'center',
    justifyContent: 'center',
  },
  handAdd: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    paddingVertical: 12,
  },
  add: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: ON.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  whiteField: { backgroundColor: FILM_FIELD, borderColor: FILM_EDGE, color: '#FFFFFF' },
  page: { padding: 18, gap: 12, paddingBottom: 48 },
  h: { fontSize: 20, fontWeight: '800', marginTop: 8 },
  veil: {
    flex: 1,
    backgroundColor: 'rgba(5, 14, 12, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  ask: { width: '100%', maxWidth: 420, borderRadius: 26, borderWidth: 1, padding: 22, gap: 12 },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  memberOpen: { gap: 12, paddingBottom: 16 },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  input: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  // The row runs edge to edge so names slide under the sides of the screen.
  chips: { marginHorizontal: -24, flexGrow: 0 },
  addedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  crowd: { alignItems: 'center', gap: 16, paddingTop: 28, paddingBottom: 8 },
  crowdFace: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#0B1B26',
  },
  inviteRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  inviteWait: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  inviteTick: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1C8361',
    alignItems: 'center',
    justifyContent: 'center',
  },
  byHand: { color: '#FFFFFF', fontSize: 17, fontWeight: '700', textDecorationLine: 'underline' },
  found: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  foundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
