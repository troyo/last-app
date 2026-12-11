import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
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
import { AppIcon, Button, Card, IconTile, Text } from '../components/ui';
import { openPaywall } from '../lib/paywall';
import { openRedeem } from '../lib/share';
import { Highlights } from '../components/UpgradeCard';
import { formatBytes, getCatalog, itemsForPack, packBytes, PackId } from '../lib/catalog';
import { freeSpaceBytes, remainingBytes } from '../lib/library';
import { useLibrary, useProgress } from '../lib/LibraryContext';
import {
  initPurchases,
  lifetimeKey,
  needsUnlock,
  Plan,
  priceOf,
  resetForTesting,
  restore,
  TEST_MODE,
  trialDays,
  usePlan,
} from '../lib/purchases';
import { CARD_SECTION_LOOK, cardCounts, CardSection } from '../lib/card-tiers';
import { TOPIC_LOOK, useTheme } from '../lib/theme';
import { whatPackAdds } from '../lib/upgrade';

const PACK_ART = {
  small: require('../../assets/illustrations/pack-small.png'),
  medium: require('../../assets/illustrations/pack-medium.png'),
  large: require('../../assets/illustrations/pack-large.png'),
} as const;

// Leave some room so the phone itself keeps working after the download.
const SAFETY_MARGIN = 500 * 1024 * 1024;

export default function Packs() {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const { state, downloading, lastFailed, start, pause, removeAll, version } = useLibrary();
  const progress = useProgress();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const free = useMemo(() => freeSpaceBytes(), [version]);

  const catalog = getCatalog();
  const plan = usePlan();
  const tier = plan.tier;
  useEffect(() => {
    initPurchases();
  }, []);

  const restorePurchase = async () => {
    const r = await restore();
    if (r === 'offline')
      Alert.alert('No connection', 'Restoring needs internet for a moment. Please try again.');
    else if (r === 'nothing')
      Alert.alert('Nothing to restore', 'We couldn’t find an earlier purchase on this account.');
    else Alert.alert('All set', 'Your purchases are back.');
  };

  const choose = (pack: PackId) => {
    const need = remainingBytes(pack);
    if (need + SAFETY_MARGIN > free) {
      Alert.alert(
        'Not quite enough room',
        `This pack needs about ${formatBytes(need)}, and your phone has ${formatBytes(free)} free. Clearing a little space, or choosing a smaller pack, will do it.`,
      );
      return;
    }
    start(pack);
  };

  const pct = progress
    ? Math.round(
        // By size, not by file count, so one big manual doesn't make the bar look stuck.
        (Math.min(progress.doneBytes + progress.currentBytes, progress.totalBytes) /
          Math.max(progress.totalBytes, 1)) *
          100,
      )
    : 0;

  // The size being looked at: what's on the phone, or the biggest one they can have.
  const [sel, setSel] = useState<PackId>(
    () => state.pack ?? (tier === 'large' ? 'large' : 'small'),
  );
  const selPack = catalog.packs.find((p) => p.id === sel);
  const selAdds = whatPackAdds(sel);
  const selCurrent = state.pack === sel;
  const selLocked = needsUnlock(sel);
  const selDone = selCurrent && state.complete && remainingBytes(sel) === 0;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={s.wrap}>
      <PlanCard plan={plan} />

      {/* One picker instead of three big cards: tap a size, see what's in it, one button. */}
      <Card style={{ gap: 12 }}>
        <View style={{ gap: 2 }}>
          <Text style={[s.title, { color: t.text }]}>Choose your download size</Text>
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
            Bigger sizes include the smaller ones.
            {Number.isFinite(free) ? ` You have ${formatBytes(free)} free.` : ''}
          </Text>
        </View>
        <View style={{ gap: 8 }}>
          {catalog.packs.map((p) => {
            const on = sel === p.id;
            const saved = state.pack === p.id && state.complete && remainingBytes(p.id) === 0;
            return (
              <Pressable
                key={p.id}
                onPress={() => setSel(p.id)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={[s.size, { borderColor: on ? t.accent : t.border, backgroundColor: t.card }]}
              >
                <Image source={PACK_ART[p.id]} style={s.sizeArt} />
                <View style={{ flex: 1, gap: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>
                      {p.title}
                    </Text>
                    {saved ? (
                      <View style={[s.badge, { backgroundColor: t.soft }]}>
                        <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>
                          Saved
                        </Text>
                      </View>
                    ) : needsUnlock(p.id) ? (
                      <View style={[s.badge, { backgroundColor: t.sun }]}>
                        <Text style={{ color: '#3A2A00', fontSize: 15, fontWeight: '800' }}>
                          Unlimited
                        </Text>
                      </View>
                    ) : p.id === 'small' && tier === 'free' ? (
                      <View style={[s.badge, { backgroundColor: t.soft }]}>
                        <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>
                          Free
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={{ color: t.text, fontSize: 15 }}>
                    {itemsForPack(p.id).length.toLocaleString()} guides
                  </Text>
                </View>
                <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>
                  {formatBytes(packBytes(p.id))}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Inside sel={sel} v={String(useLocalSearchParams().v ?? 'rows')} />

        {selCurrent && downloading && progress ? (
          <View style={{ gap: 8 }}>
            <View style={[s.barBg, { backgroundColor: t.soft }]}>
              <View style={[s.bar, { width: `${pct}%`, backgroundColor: t.accent }]} />
            </View>
            <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }} numberOfLines={1}>
              {pct}% saved · {formatBytes(progress.doneBytes + progress.currentBytes)} of{' '}
              {formatBytes(progress.totalBytes)}
            </Text>
            <Button label="Pause" onPress={pause} kind="secondary" />
          </View>
        ) : selDone ? (
          <View style={[s.doneRow, { backgroundColor: t.soft }]}>
            <Ionicons name="checkmark-circle" size={22} color={t.good} />
            <Text style={{ color: t.good, fontWeight: '700', fontSize: 16, flex: 1 }}>
              On your phone and ready offline
            </Text>
          </View>
        ) : selLocked ? (
          <Button
            label={
              trialDays() > 0
                ? `Get ${selPack?.title} · try free for ${trialDays()} days`
                : `Get ${selPack?.title} with Unlimited`
            }
            onPress={() => openPaywall('packs')}
          />
        ) : selCurrent ? (
          <Button
            label={
              state.complete
                ? `Get the latest guides (${formatBytes(remainingBytes(sel))})`
                : 'Finish saving'
            }
            onPress={() => choose(sel)}
          />
        ) : (
          <Button
            label={`Save ${selPack?.title} to my phone (${formatBytes(remainingBytes(sel))})`}
            onPress={() => choose(sel)}
            disabled={downloading}
          />
        )}
      </Card>

      {lastFailed.length > 0 && !downloading && (
        <Card style={{ backgroundColor: t.soft }}>
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
            A few guides didn’t save this time, most likely a shaky connection. Nothing is lost. Tap
            “Finish saving” when your internet is back.
          </Text>
        </Card>
      )}

      {/* The plain promise, so nobody wonders about the catch. */}
      <Card style={{ gap: 14 }}>
        {PROMISES.map((r) => (
          <View key={r.title} style={s.promise}>
            <View style={[s.promiseIcon, { backgroundColor: t.soft }]}>
              <AppIcon name={r.icon} size={22} color={t.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>{r.title}</Text>
              <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>{r.body}</Text>
            </View>
          </View>
        ))}
      </Card>

      {tier !== 'large' && (
        <>
          <Button label="Already bought? Restore it" onPress={restorePurchase} kind="quiet" />
          <Button label="Got a code? Use it" onPress={() => openRedeem()} kind="quiet" />
        </>
      )}

      {TEST_MODE && (
        <Text
          style={{ color: t.warn, fontSize: 14 }}
          onPress={tier !== 'free' ? resetForTesting : undefined}
        >
          Test mode (web preview): nobody is charged.
          {tier !== 'free' ? ' Tap here to go back to the free plan.' : ''}
        </Text>
      )}

      {state.pack && (
        <Button
          label="Remove all downloads from this phone"
          kind="danger"
          onPress={() =>
            Alert.alert('Remove all downloads?', 'You’ll need internet to save them again.', [
              { text: 'Keep them', style: 'cancel' },
              { text: 'Remove', style: 'destructive', onPress: removeAll },
            ])
          }
        />
      )}
    </ScrollView>
  );
}

/** Top right of each pack: Free, part of Unlimited, or already yours. */
/** PREVIEW ONLY: three layouts for the "What's in" area. */
function Inside({ sel, v }: { sel: PackId; v: string }) {
  const t = useTheme();
  const catalog = getCatalog();
  const [tab, setTab] = useState<'topics' | 'books'>('topics');
  const [open, setOpen] = useState(false);
  const base = whatPackAdds(sel);
  // The built-in car and power cards count too, once they are in the app.
  const cards = cardCounts(sel);
  const extraTopics = (Object.keys(cards) as CardSection[])
    .filter((k) => cards[k] > 0)
    .map((k) => ({ id: `cards-${k}`, title: CARD_SECTION_LOOK[k].title, count: cards[k] }));
  const adds = {
    ...base,
    topics: [...base.topics.slice(0, 4), ...extraTopics, ...base.topics.slice(4)],
  };
  const title = catalog.packs.find((p) => p.id === sel)?.title;
  const look = (id: string) =>
    id.startsWith('cards-')
      ? CARD_SECTION_LOOK[id.slice(6) as CardSection]
      : (TOPIC_LOOK[id] ?? { icon: 'book-open-variant', hue: 'green' as const });
  const head = (
    <View style={{ gap: 1 }}>
      <Text style={{ color: t.text, fontSize: 19, fontWeight: '800' }}>What’s in {title}</Text>
      <Text style={{ color: t.text, fontSize: 15 }}>{PACK_COPY[sel].goodFor}</Text>
    </View>
  );
  if (v === 'd') {
    // D: three plain promises with one quiet check each. Topics hide behind one link.
    return (
      <View style={[s.inside, { borderTopColor: t.border }]}>
        {head}
        <View style={{ gap: 10 }}>
          {CAN_DO[sel].map((line) => (
            <View key={line} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <View style={{ marginTop: 1 }}>
                <AppIcon name="check-circle" size={22} color={t.accent} />
              </View>
              <Text style={{ color: t.text, fontSize: 17, lineHeight: 23, flex: 1 }}>{line}</Text>
            </View>
          ))}
        </View>
        <Pressable onPress={() => setOpen(!open)} accessibilityRole="button">
          <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>
            {open ? 'Hide topics' : 'See all topics'}
          </Text>
        </Pressable>
        {open && (
          <View style={{ gap: 6 }}>
            {adds.topics.map((tp) => (
              <View key={tp.id} style={{ flexDirection: 'row' }}>
                <Text style={{ color: t.text, fontSize: 16, flex: 1 }}>{tp.title}</Text>
                <Text style={{ color: t.text, fontSize: 16 }}>{tp.count.toLocaleString()}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  }
  if (v === 'e') {
    // E: one meter. How much of the whole library this size holds, and what it leaves out.
    const total = itemsForPack('large').length;
    const mine = itemsForPack(sel).length;
    const share = Math.max(3, Math.round((mine / total) * 100));
    return (
      <View style={[s.inside, { borderTopColor: t.border }]}>
        <View style={{ gap: 1 }}>
          <Text style={{ color: t.text, fontSize: 19, fontWeight: '800' }}>
            {sel === 'large'
              ? 'Large is the whole library'
              : `${title} holds ${mine.toLocaleString()} of ${total.toLocaleString()} guides`}
          </Text>
          <Text style={{ color: t.text, fontSize: 15 }}>{PACK_COPY[sel].goodFor}</Text>
        </View>
        <View style={[s.barBg, { backgroundColor: t.soft, height: 12 }]}>
          <View style={[s.bar, { width: `${share}%`, backgroundColor: t.accent }]} />
        </View>
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 23 }}>
          {sel === 'large'
            ? 'Nothing left out: every guide and every whole book, saved on your phone.'
            : `Leaves out ${(total - mine).toLocaleString()} guides, like ${MISSING[sel]}.`}
        </Text>
      </View>
    );
  }
  if (v === 'f') {
    // F: one short story and three plain facts. No lists to scan.
    const facts = [
      [itemsForPack(sel).length.toLocaleString(), 'guides'],
      [String(adds.topics.length), 'topics'],
      [formatBytes(packBytes(sel)), 'download'],
    ];
    return (
      <View style={[s.inside, { borderTopColor: t.border }]}>
        <View style={{ gap: 4 }}>
          <Text style={{ color: t.text, fontSize: 19, fontWeight: '800' }}>
            {title}: {PACK_COPY[sel].goodFor.toLowerCase()}
          </Text>
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 23 }}>{STORY[sel]}</Text>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {facts.map(([n, label], i) => (
            <View
              key={label}
              style={{
                flex: 1,
                alignItems: 'center',
                borderLeftWidth: i ? 1 : 0,
                borderLeftColor: t.border,
              }}
            >
              <Text style={{ color: t.text, fontSize: 20, fontWeight: '800' }}>{n}</Text>
              <Text style={{ color: t.text, fontSize: 15 }}>{label}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }
  if (v !== 'a' && v !== 'b' && v !== 'c') {
    // Today's layout: one icon row per topic, then the books.
    return (
      <View style={[s.inside, { borderTopColor: t.border }]}>
        {head}
        <View style={{ gap: 10 }}>
          {adds.topics.slice(0, 4 + extraTopics.length).map((tp) => (
            <View key={tp.id} style={s.topicRow}>
              <IconTile name={look(tp.id).icon} hue={look(tp.id).hue} size={34} />
              <Text
                style={{ color: t.text, fontSize: 17, fontWeight: '700', flex: 1 }}
                numberOfLines={1}
              >
                {tp.title}
              </Text>
              <Text style={{ color: t.text, fontSize: 16 }}>
                {tp.count.toLocaleString()} guides
              </Text>
            </View>
          ))}
        </View>
        {sel !== 'small' && adds.highlights.length > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>
              Whole books inside
            </Text>
            <Highlights p={adds} />
          </View>
        )}
      </View>
    );
  }
  if (v === 'a') {
    // A: icon grid, three across, six topics at a glance, books as one line.
    return (
      <View style={[s.inside, { borderTopColor: t.border }]}>
        {head}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
          {adds.topics.slice(0, 6).map((tp) => (
            <View
              key={tp.id}
              style={{ width: '33.33%', alignItems: 'center', gap: 4, paddingHorizontal: 6 }}
            >
              <IconTile name={look(tp.id).icon} hue={look(tp.id).hue} size={44} />
              <Text
                style={{ color: t.text, fontSize: 15, fontWeight: '700', textAlign: 'center' }}
                numberOfLines={2}
              >
                {tp.title}
              </Text>
              <Text style={{ color: t.text, fontSize: 15 }}>{tp.count.toLocaleString()}</Text>
            </View>
          ))}
        </View>
        {sel !== 'small' && adds.highlights.length > 0 && (
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <AppIcon name="bookshelf" size={22} color={t.accent} />
            <Text style={{ color: t.text, fontSize: 15, flex: 1, lineHeight: 21 }}>
              <Text style={{ fontWeight: '800', fontSize: 15 }}>Plus whole books: </Text>
              {adds.highlights.slice(0, 3).join(', ')} and more.
            </Text>
          </View>
        )}
      </View>
    );
  }
  if (v === 'b') {
    // B: two tabs, so only one short list shows at a time.
    const hasBooks = sel !== 'small' && adds.highlights.length > 0;
    const show = hasBooks ? tab : 'topics';
    return (
      <View style={[s.inside, { borderTopColor: t.border }]}>
        {head}
        {hasBooks && (
          <View
            style={{ flexDirection: 'row', backgroundColor: t.soft, borderRadius: 999, padding: 4 }}
          >
            {(['topics', 'books'] as const).map((k) => (
              <Pressable
                key={k}
                onPress={() => setTab(k)}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  paddingVertical: 8,
                  borderRadius: 999,
                  backgroundColor: show === k ? t.accent : 'transparent',
                }}
              >
                <Text
                  style={{
                    color: show === k ? t.accentText : t.text,
                    fontSize: 16,
                    fontWeight: '800',
                  }}
                >
                  {k === 'topics' ? 'Topics' : 'Whole books'}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
        {show === 'topics' ? (
          <View>
            {adds.topics.slice(0, 5).map((tp, i) => (
              <View
                key={tp.id}
                style={[
                  s.topicRow,
                  { paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderTopColor: t.border },
                ]}
              >
                <IconTile name={look(tp.id).icon} hue={look(tp.id).hue} size={34} />
                <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', flex: 1 }}>
                  {tp.title}
                </Text>
                <Text style={{ color: t.text, fontSize: 16 }}>{tp.count.toLocaleString()}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Highlights p={adds} />
        )}
      </View>
    );
  }
  // C: compare the three sizes in one small table, picked size highlighted.
  const packs = catalog.packs.map((p) => ({
    id: p.id as PackId,
    title: p.title,
    adds: whatPackAdds(p.id as PackId),
  }));
  const rows = whatPackAdds('large').topics.slice(0, 6);
  const col = (id: PackId) => ({
    width: 60,
    alignItems: 'center' as const,
    paddingVertical: 9,
    backgroundColor: id === sel ? t.soft : 'transparent',
  });
  return (
    <View style={[s.inside, { borderTopColor: t.border }]}>
      <View style={{ gap: 1 }}>
        <Text style={{ color: t.text, fontSize: 19, fontWeight: '800' }}>Compare the sizes</Text>
        <Text style={{ color: t.text, fontSize: 15 }}>Guides in each topic</Text>
      </View>
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }} />
          {packs.map((p) => (
            <View
              key={p.id}
              style={[col(p.id), { borderTopLeftRadius: 12, borderTopRightRadius: 12 }]}
            >
              <Text
                style={{ color: p.id === sel ? t.accent : t.text, fontSize: 15, fontWeight: '800' }}
              >
                {p.title}
              </Text>
            </View>
          ))}
        </View>
        {rows.map((tp, i) => (
          <View
            key={tp.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderTopWidth: 1,
              borderTopColor: t.border,
            }}
          >
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <IconTile name={look(tp.id).icon} hue={look(tp.id).hue} size={24} />
              <Text
                style={{ color: t.text, fontSize: 16, fontWeight: '700', flex: 1 }}
                numberOfLines={1}
              >
                {tp.title}
              </Text>
            </View>
            {packs.map((p) => (
              <View
                key={p.id}
                style={[
                  col(p.id),
                  i === rows.length - 1 && {
                    borderBottomLeftRadius: 12,
                    borderBottomRightRadius: 12,
                  },
                ]}
              >
                <Text
                  style={{ color: t.text, fontSize: 16, fontWeight: p.id === sel ? '800' : '400' }}
                >
                  {(p.adds.topics.find((x) => x.id === tp.id)?.count ?? 0).toLocaleString()}
                </Text>
              </View>
            ))}
          </View>
        ))}
      </View>
      {sel !== 'small' && adds.highlights.length > 0 && (
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
          <Text style={{ fontWeight: '800', fontSize: 15 }}>Plus whole books: </Text>
          {adds.highlights.slice(0, 2).join(', ')} and more.
        </Text>
      )}
    </View>
  );
}

function PriceTag(props: { pack: PackId; locked: boolean }) {
  const t = useTheme();
  const yours = props.pack !== 'small' && !props.locked;
  return (
    <View style={[s.tag, { backgroundColor: t.soft }]}>
      {yours && <Ionicons name="checkmark" size={16} color={t.accent} />}
      <Text style={{ color: t.accent, fontSize: 15, fontWeight: '700' }}>
        {yours ? 'Yours' : props.pack === 'small' ? 'Free' : 'Unlimited'}
      </Text>
    </View>
  );
}

const MANAGE_URL = 'https://apps.apple.com/account/subscriptions';
const day = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });

/** Where this person stands: free, trial, yearly, lifetime, or an earlier pack. */
function PlanCard({ plan }: { plan: Plan }) {
  const t = useTheme();
  const Row = (p: {
    icon: React.ComponentProps<typeof AppIcon>['name'];
    title: string;
    body: string;
  }) => (
    <View style={s.promise}>
      <View style={[s.promiseIcon, { backgroundColor: t.soft }]}>
        <AppIcon name={p.icon} size={22} color={t.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>{p.title}</Text>
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>{p.body}</Text>
      </View>
    </View>
  );
  if (plan.kind === 'lifetime')
    return (
      <Card>
        <Row
          icon="infinity"
          title="Unlimited, for life"
          body="Every guide and unlimited maps are yours. Nothing renews and nothing more to pay."
        />
      </Card>
    );
  if (plan.kind === 'yearly')
    return (
      <Card style={{ gap: 12 }}>
        <Row
          icon={plan.trial ? 'gift' : 'check-decagram'}
          title={plan.trial ? 'Unlimited free trial' : 'Unlimited, yearly'}
          body={
            plan.trial
              ? `Free until ${day(plan.endsAt)}. Then ${priceOf('yearly')} a year unless you cancel before that.`
              : `Renews ${day(plan.endsAt)} at ${priceOf('yearly')}. What you save stays on your phone even if you cancel.`
          }
        />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            label="Manage"
            kind="secondary"
            onPress={() => Linking.openURL(MANAGE_URL)}
            style={{ flex: 1 }}
          />
          <Button
            label="Go Lifetime"
            kind="secondary"
            onPress={() => router.push({ pathname: '/paywall', params: { from: 'trial' } })}
            style={{ flex: 1 }}
          />
        </View>
      </Card>
    );
  const days = trialDays();
  // The pitch is the real gap: how many guides they can open against how many there are.
  const all = itemsForPack('large').length;
  const have = itemsForPack(plan.kind === 'medium' ? 'medium' : 'small').length;
  const more = (all - have).toLocaleString();
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', lineHeight: 27 }}>
          {plan.keeps
            ? 'Your membership has ended'
            : `You have ${have.toLocaleString()} of ${all.toLocaleString()} guides`}
        </Text>
        {!plan.keeps && (
          <View style={[s.barBg, { backgroundColor: t.soft }]}>
            <View
              style={[
                s.bar,
                {
                  width: `${Math.max(3, Math.round((have / all) * 100))}%`,
                  backgroundColor: t.sun,
                },
              ]}
            />
          </View>
        )}
        <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
          {plan.kind === 'medium'
            ? `Medium is yours for good. Unlimited opens the other ${more}, and Lifetime is ${priceOf('lifetimeUpgrade')} for you, not ${priceOf('lifetime')}.`
            : plan.keeps
              ? 'Everything you saved still works. Rejoin to save new guides and more maps.'
              : `Unlimited opens the other ${more}: medical care, food, repairs and more. Plus as many offline maps as you like.`}
        </Text>
      </View>
      <Button
        label={days > 0 ? `Try Unlimited free for ${days} days` : 'See Unlimited'}
        onPress={() => openPaywall('packs')}
      />
    </Card>
  );
}

const PREVIOUS: Record<PackId, PackId | undefined> = {
  small: undefined,
  medium: 'small',
  large: 'medium',
};
const PREVIOUS_NAME: Record<PackId, string> = { small: '', medium: 'Small', large: 'Medium' };

// Plain words for each pack: who it is for, then what is in it. (The catalog carries its own
// summaries too; these are the ones people read here.)
// PREVIEW copy for the calmer "What's in" ideas.
const CAN_DO: Record<PackId, string[]> = {
  small: [
    'Stop bleeding, do CPR and treat burns',
    'Make water safe to drink',
    'Stay warm, build a fire and a shelter',
  ],
  medium: [
    'Everything in Small',
    'Grow, store and cook your own food',
    'Fix what breaks and keep the lights on',
    'Army and FEMA survival manuals',
  ],
  large: [
    'Everything in Medium',
    'Deeper medical care for when no doctor is coming',
    'Build and repair with hand tools',
    'Whole books, like the Army Ranger medic handbook',
  ],
};
const MISSING: Record<PackId, string> = {
  small: 'growing food, repairs and deeper medical care',
  medium: 'deeper medical care and whole field manuals',
  large: '',
};
const STORY: Record<PackId, string> = {
  small: 'The must-haves for an emergency: first aid, safe water, fire and shelter.',
  medium: 'How to keep going on your own: food, water, repairs and radio.',
  large: 'Our whole library, with deeper medical care, building and whole books.',
};

const PACK_COPY: Record<PackId, { goodFor: string; about: string }> = {
  small: {
    goodFor: 'For the first few days',
    about:
      'The must-haves: first aid, safe water, fire, shelter and a basic kit, plus 1 offline map. Small enough for any phone.',
  },
  medium: {
    goodFor: 'For weeks with no power or shops',
    about:
      'How to keep going on your own: grow and store food, find and clean water, stay clean and well, fix what breaks, and use a radio. Comes with Army and FEMA survival manuals. A lighter download than Large.',
  },
  large: {
    goodFor: 'For a year or more',
    about:
      'Our whole library. Deeper medical care for when no doctor is coming, building and repairs with hand tools, and hundreds more guides on growing, storing and cooking food.',
  },
};

const PROMISES: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  title: string;
  body: string;
}[] = [
  {
    icon: 'shield-check',
    title: 'Yours to keep',
    body: 'What you save as a paying member stays on your phone and works offline, even if you cancel. Or pay once for Lifetime and never think about it again.',
  },
  {
    icon: 'wifi-off',
    title: 'Works with no signal',
    body: 'Once a pack is saved, every guide opens with no internet, no cell service and no power grid.',
  },
  {
    icon: 'refresh',
    title: 'New guides as we add them',
    body: 'Unlimited includes every guide we add and every improvement to the old ones.',
  },
  {
    icon: 'book-check',
    title: 'From sources you can trust',
    body: 'Guides come from the US Army, FEMA, the CDC, the USDA, the Peace Corps and other open sources. See them all under More.',
  },
];

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 14, paddingBottom: 36 },
  h1: { fontSize: 26, fontWeight: '800', lineHeight: 32 },
  card: { padding: 0, overflow: 'hidden' },
  inner: { padding: 16, gap: 12 },
  art: { width: '100%', overflow: 'hidden' },
  ribbon: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  size: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 2.5,
  },
  sizeArt: { width: 36, height: 38 },
  inside: { borderTopWidth: 1, paddingTop: 14, gap: 14 },
  topicRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: { paddingHorizontal: 9, paddingVertical: 2, borderRadius: 999 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  packArt: { width: 44, height: 47 },
  title: { fontSize: 22, fontWeight: '800', lineHeight: 27 },
  label: { fontSize: 16, fontWeight: '800' },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  barBg: { height: 12, borderRadius: 6, overflow: 'hidden' },
  bar: { height: 12, borderRadius: 6 },
  doneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  promise: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  promiseIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
