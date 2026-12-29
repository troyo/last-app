// The React Compiler skips this file: it reads the invite switch straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

// Asking people to pass Last App on: the card at the top of More, and the occasional pop-up
// for free users (rules in lib/share-popup.ts).
import { usePathname } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { hasAgreed } from '../lib/agreement';
import { useTier } from '../lib/purchases';
import { fetchMyCodes } from '../lib/friend-codes';
import { confirmJoin, fetchInvite, getInvite } from '../lib/invite';
import { invitesOn } from '../lib/paywall';
import { appMessage, FRIEND_OFFER, sendFriendCode, shareSheet } from '../lib/share';
import { noteAppLeft, noteAppOpened, noteShareClosed, noteShareTapped } from '../lib/share-popup';
import { useDark, useTheme } from '../lib/theme';
import { AppIcon, Button, Card, IconTile, Text } from './ui';

/** What to say, depending on whether the friend code is live yet. */
export function sharePitch() {
  const o = FRIEND_OFFER;
  return o.ready
    ? {
        title: 'Give a friend a discount',
        body: `Your own code gets them ${o.packName} for less.`,
        send: () => sendFriendCode(),
      }
    : {
        title: 'Get your people ready too',
        body: 'Send them Last App.',
        send: () => shareSheet(appMessage()),
      };
}

/** The share card at the bottom of More. */
export function ShareAppCard() {
  const t = useTheme();
  const p = sharePitch();
  return (
    <Card style={s.card}>
      <View style={s.cardTop}>
        <IconTile name="gift" hue="sun" size={52} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>{p.title}</Text>
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>{p.body}</Text>
        </View>
      </View>
      <Button label="Send to a friend" onPress={p.send} />
    </Card>
  );
}

// Pages where a pop-up must never appear: emergencies and the setup steps.
const QUIET = /^\/(help|show|hazard|situation|agree|welcome|place|first-pack|ready|circle)\b/;

/** Put once in the root layout. */
export function SharePopupHost() {
  const t = useTheme();
  const dark = useDark();
  const tier = useTier();
  const path = usePathname();
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  // What to do once the pop-up has fully closed (the share sheet). iPhone can't open the share
  // sheet while this pop-up is still closing: doing both at once made the app vanish
  // (Troy, 2026-12-16). So the pop-up closes first, then the share sheet opens.
  const after = useRef<null | (() => void)>(null);
  const runAfter = () => {
    const go = after.current;
    after.current = null;
    go?.();
  };
  // The newest values, for the app-state listener below.
  const now = useRef({ tier, path });
  now.current = { tier, path };

  useEffect(() => {
    const check = () => {
      const { tier: tr, path: pt } = now.current;
      if (!hasAgreed() || QUIET.test(pt)) return;
      if (noteAppOpened(tr)) setOpen(true);
    };
    // Pick up this phone's own friend codes when there's internet.
    if (FRIEND_OFFER.ready) fetchMyCodes();
    // Someone who has sent invites: pick up new friends (and free months) now and then.
    const invites = () => {
      // Invites ship switched off (see invitesOn in paywall.ts): then nothing is asked of the server.
      if (!invitesOn()) return;
      if (getInvite().code) fetchInvite();
      // A friend who joined and has since started Unlimited: count them for their inviter.
      confirmJoin();
    };
    invites();
    // Give the app a moment to settle before asking anything.
    const first = setTimeout(check, 4000);
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') {
        setTimeout(check, 1500);
        invites();
      } else noteAppLeft();
    });
    return () => {
      clearTimeout(first);
      sub.remove();
    };
  }, []);

  const p = sharePitch();
  const close = () => {
    noteShareClosed();
    setOpen(false);
  };
  const send = () => {
    noteShareTapped();
    after.current = () => {
      Promise.resolve(p.send()).catch(() => {});
    };
    setOpen(false);
    // Backup in case the phone never reports the pop-up as closed.
    setTimeout(runAfter, 700);
  };
  return (
    <Modal
      transparent
      animationType="fade"
      visible={open}
      onRequestClose={close}
      onDismiss={runAfter}
    >
      <Pressable
        style={[StyleSheet.absoluteFill, s.dim]}
        onPress={close}
        accessibilityLabel="Close"
      />
      <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, s.center]}>
        <View
          style={[
            s.panel,
            { backgroundColor: t.sheet, borderColor: t.cardEdge, width: Math.min(width - 28, 480) },
            dark && { shadowOpacity: 0 },
          ]}
        >
          <Pressable
            onPress={close}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={[s.x, { backgroundColor: t.soft }]}
          >
            <AppIcon name="close" size={20} color={t.text} />
          </Pressable>
          <IconTile
            name={FRIEND_OFFER.ready ? 'gift' : 'account-group'}
            hue={FRIEND_OFFER.ready ? 'sun' : 'violet'}
            size={64}
          />
          <Text style={[s.h, { color: t.text }]}>
            {FRIEND_OFFER.ready ? p.title : 'Know someone who should have this?'}
          </Text>
          <Text style={[s.body, { color: t.text }]}>{p.body}</Text>
          <Button label="Send to a friend" onPress={send} style={{ alignSelf: 'stretch' }} />
          <Button label="Not now" onPress={close} kind="quiet" />
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  card: { gap: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dim: { backgroundColor: 'rgba(11,26,21,0.38)' },
  center: { justifyContent: 'center', alignItems: 'center' },
  panel: {
    alignItems: 'center',
    borderRadius: 36,
    borderWidth: 1,
    paddingTop: 30,
    paddingHorizontal: 20,
    paddingBottom: 8,
    shadowColor: '#0B1A15',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  x: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  h: {
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 29,
    textAlign: 'center',
    marginTop: 14,
    paddingHorizontal: 20,
  },
  body: { fontSize: 16.5, lineHeight: 23, textAlign: 'center', marginTop: 8, marginBottom: 16 },
});
