// The opening film, "When the lights go out": a town loses power, a family sits by the
// campfire with the guide still on, sparks draw help in the stars, and the sun comes up.
// It ships inside the app as four short clips (made by tools/film/export.js), so it plays
// with no internet. Words and buttons are never in the picture: the screens draw their own.
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet, View } from 'react-native';

/** Behind the film, for the instant before it starts. It opens by fading up from this. */
export const FILM_DARK = '#040A18';

// Every clip plays its move once, then goes round and round from `rest` to its end (8 s).
// The end melts into the frame at `rest`, so the jump back can't be seen.
const LOOP = 8;
type Clip = { source: number; rest: number };
const CLIPS: Clip[] = [
  { source: require('../../assets/video/lights-out.mp4'), rest: 7 },
  { source: require('../../assets/video/campfire.mp4'), rest: 5 },
  { source: require('../../assets/video/stars.mp4'), rest: 5 },
  { source: require('../../assets/video/sunrise.mp4'), rest: 16 },
];
const SUNRISE = CLIPS[3];

/** True when the phone is set to show less movement. */
export function useCalm(): boolean {
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((on) => alive && setCalm(on))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setCalm);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return calm;
}

/** The welcome pages' film. Change `page` and the camera moves on to that page's scene. */
export function Film(props: { page: number }) {
  const { page } = props;
  const calm = useCalm();
  const [trip, setTrip] = useState({ page, from: -1 });
  if (trip.page !== page) setTrip({ page, from: trip.page });
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {CLIPS.map((clip, i) =>
        // Only this page's clip, its neighbors and the one we came from are kept loaded.
        Math.abs(i - page) <= 1 || i === trip.from ? (
          <Layer
            key={i}
            clip={clip}
            calm={calm}
            on={i === page}
            under={i === trip.from}
            // Going back, there is no move to play: land in the scene as it was left.
            settled={trip.from > i}
          />
        ) : null
      )}
    </View>
  );
}

function Layer(props: {
  clip: Clip;
  calm: boolean;
  on: boolean;
  under: boolean;
  settled: boolean;
}) {
  const { clip, calm, on, settled } = props;
  const player = useVideoPlayer(clip.source, (p) => {
    p.loop = false;
    p.muted = true;
  });
  const shown = useRef(new Animated.Value(0)).current;

  useEventListener(player, 'playToEnd', () => {
    player.currentTime = clip.rest;
    player.play();
  });

  useEffect(() => {
    if (on) {
      const still = calm || settled;
      player.currentTime = still ? clip.rest : 0;
      if (calm) player.pause();
      else player.play();
      shown.setValue(0);
      const fade = Animated.timing(shown, {
        toValue: 1,
        duration: still ? 600 : 280,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      });
      fade.start();
      return () => fade.stop();
    }
    // The next page's scene is laid over this one. Once it covers it, this one can stop.
    const t = setTimeout(() => {
      try {
        player.pause();
      } catch {
        // the player is already gone
      }
    }, 700);
    return () => clearTimeout(t);
  }, [on, settled, calm, player, clip, shown]);

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { opacity: shown, zIndex: on ? 2 : props.under ? 1 : 0 }]}
    >
      <Picture player={player} />
    </Animated.View>
  );
}

function Picture(props: {
  player: ReturnType<typeof useVideoPlayer>;
  onFirstFrameRender?: () => void;
}) {
  return (
    <VideoView
      {...props}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      nativeControls={false}
      allowsPictureInPicture={false}
      playsInline
    />
  );
}

// Where the sunrise was when a setup screen last looked, shared by every setup screen.
let seen: { at: number; when: number } | null = null;

/**
 * The film's last scene, sunrise, going round and round behind the rest of setup. It carries
 * on from where the last screen left it, so moving between screens feels like one place.
 */
export function Sunrise() {
  const calm = useCalm();
  const [drawn, setDrawn] = useState(false);
  const player = useVideoPlayer(SUNRISE.source, (p) => {
    p.loop = false;
    p.muted = true;
  });
  useEventListener(player, 'playToEnd', () => {
    player.currentTime = SUNRISE.rest;
    player.play();
  });
  useEffect(() => {
    const on = seen ? Math.max(0, seen.at - SUNRISE.rest) + (Date.now() - seen.when) / 1000 : 0;
    player.currentTime = SUNRISE.rest + (on % LOOP);
    if (calm) player.pause();
    else player.play();
    const tick = setInterval(() => {
      try {
        seen = { at: player.currentTime, when: Date.now() };
      } catch {
        // the player is gone: keep the last spot we saw
      }
    }, 250);
    return () => clearInterval(tick);
  }, [player, calm]);
  // A still of the same scene shows until the clip has drawn, so there is never a flash.
  const shown = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!drawn) return;
    Animated.timing(shown, {
      toValue: 1,
      delay: 120, // the very first picture can be the clip's start, before it has jumped ahead
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [drawn, shown]);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image
        source={require('../../assets/video/sunrise.jpg')}
        style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
        resizeMode="cover"
        fadeDuration={0}
      />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: shown }]}>
        <Picture player={player} onFirstFrameRender={() => setDrawn(true)} />
      </Animated.View>
    </View>
  );
}
