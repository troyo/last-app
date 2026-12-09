// "Send this to someone": turns a first aid card, checklist or guide into a picture and opens
// the share sheet with it. The picture is drawn off screen in the brand's own colors (the same
// in light and dark mode, since it ends up on someone else's phone) and captured as a PNG.

import { Ionicons } from '@expo/vector-icons';
import { ComponentRef, useRef } from 'react';
import { Image, Platform, Pressable, StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { APP_LINK, shareSheet } from '../lib/share';
import { useTheme } from '../lib/theme';
import { Card, IconTile, Text } from './ui';

export type ShareContent = {
  title: string;
  /** Up to 5 short lines (steps or items). Longer lists are cut with "and more". */
  lines: string[];
  /** Shown above the title, like "First aid" or "Checklist". */
  kind: string;
  /** A short paragraph instead of (or before) the lines, for guides. */
  blurb?: string;
  /** Numbered steps (1, 2, 3) or plain bullets. */
  numbered?: boolean;
};

const MAX = 5;

/** First sentence of a step: the action, without the detail. */
/** The first two or three sentences of a guide, as plain text, for its share picture. */
export function blurbOf(html: string): string {
  const para = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? '';
  const text = para
    .replace(/<[^>]+>/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#?\w+;/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  let out = '';
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    if (out && (out + ' ' + sentence).length > 220) break;
    out = out ? `${out} ${sentence}` : sentence;
  }
  return out.length > 260 ? `${out.slice(0, 257)}…` : out;
}

export function leadLine(step: string): string {
  const m = step.match(/^(.{6,90}?[.?!])\s/);
  return (m ? m[1] : step).replace(/[.]$/, '');
}

export function Picture({ c }: { c: ShareContent }) {
  const shown = c.lines.slice(0, MAX);
  const more = c.lines.length - shown.length;
  return (
    <View style={p.card}>
      <View style={p.glow} />
      <View style={p.top}>
        <Image source={require('../../assets/icon.png')} style={p.icon} />
        <Text style={p.brand}>Last App</Text>
        <Text style={p.kind}>{c.kind}</Text>
      </View>
      <Text style={p.title}>{c.title}</Text>
      {!!c.blurb && <Text style={p.line}>{c.blurb}</Text>}
      <View style={{ gap: 9 }}>
        {shown.map((l, i) => (
          <View key={i} style={p.row}>
            <View style={p.num}>
              {c.numbered ? (
                <Text style={p.numText}>{i + 1}</Text>
              ) : (
                <Ionicons name="checkmark" size={16} color="#12382D" />
              )}
            </View>
            <Text style={p.line}>{l}</Text>
          </View>
        ))}
        {more > 0 && <Text style={p.more}>+ {more} more in the app</Text>}
      </View>
      <View style={p.foot}>
        <Text style={p.footText}>Works offline</Text>
        <Text style={p.get}>Get Last App →</Text>
      </View>
    </View>
  );
}

/**
 * The hidden picture and a function that sends it. The picture has to be on screen (off to the
 * side) for the phone to capture it. On the web there's no capture, so just the words go.
 */
function useSharePicture(content: ShareContent, message: string) {
  const shot = useRef<ComponentRef<typeof View>>(null);
  const busy = useRef(false);
  const send = async () => {
    if (busy.current) return;
    busy.current = true;
    let file: string | undefined;
    if (Platform.OS !== 'web' && shot.current) {
      try {
        file = await captureRef(shot.current, { format: 'png', quality: 1, result: 'tmpfile' });
      } catch {
        // No picture this time: the words and link still go.
      }
    }
    await shareSheet(message, file);
    busy.current = false;
  };
  const picture =
    Platform.OS === 'web' ? null : (
      <View
        style={p.offscreen}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View ref={shot} collapsable={false}>
          <Picture c={content} />
        </View>
      </View>
    );
  return { picture, send };
}

/** A row that sends this page as a picture. Put it near the end of a page. */
export function ShareRow({ content, label }: { content: ShareContent; label?: string }) {
  const t = useTheme();
  const { picture, send } = useSharePicture(
    content,
    `${content.title}, from Last App, a survival guide that works with no internet: ${APP_LINK}`,
  );
  return (
    <>
      {picture}
      <Card onPress={send} style={p.rowCard}>
        <IconTile name="share-variant" hue="blue" size={44} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>
            {label ?? 'Send this to someone'}
          </Text>
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }} numberOfLines={1}>
            As a picture they can keep
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={t.muted} />
      </Card>
    </>
  );
}

/** Just the share icon, for a page's top bar (guides). */
export function ShareIcon({ content }: { content: ShareContent }) {
  const t = useTheme();
  const { picture, send } = useSharePicture(
    content,
    `${content.title}, from Last App: ${APP_LINK}`,
  );
  return (
    <>
      {picture}
      <Pressable
        onPress={send}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Share this guide"
      >
        <Ionicons name="share-outline" size={24} color={t.accent} />
      </Pressable>
    </>
  );
}

const p = StyleSheet.create({
  offscreen: { position: 'absolute', left: -5000, top: 0 },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  card: {
    width: 390,
    padding: 26,
    paddingBottom: 22,
    borderRadius: 32,
    backgroundColor: '#1F5C4A',
    overflow: 'hidden',
    gap: 16,
  },
  glow: {
    position: 'absolute',
    top: -160,
    left: -40,
    width: 470,
    height: 320,
    borderRadius: 235,
    backgroundColor: '#2A7560',
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 34, height: 34, borderRadius: 9 },
  brand: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', flex: 1 },
  kind: {
    color: '#12382D',
    backgroundColor: '#F6B93B',
    fontSize: 15,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
  },
  title: { color: '#FFFFFF', fontSize: 28, lineHeight: 33, fontWeight: '800', letterSpacing: -0.5 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  num: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F6B93B',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  numText: { color: '#12382D', fontSize: 15, fontWeight: '800' },
  line: { color: '#FFFFFF', fontSize: 17, lineHeight: 24, flex: 1 },
  more: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', marginLeft: 38 },
  foot: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.35)',
    paddingTop: 14,
    marginTop: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  footText: { color: '#FFFFFF', fontSize: 15 },
  get: { color: '#F6B93B', fontSize: 15, fontWeight: '800' },
});
