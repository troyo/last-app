// The voice in the picture guides: reads each step out loud, then listens for "next", "back" or
// "repeat", so nobody has to touch the phone. It all happens on the phone: no signal needed, and
// no sound is saved or sent anywhere.
//
// Speaking and listening take turns, or the phone would hear itself say "next".
import type {
  ExpoSpeechRecognitionErrorEvent,
  ExpoSpeechRecognitionOptions,
  ExpoSpeechRecognitionResultEvent,
  SetCategoryOptions,
} from 'expo-speech-recognition';
import { NativeModule, requireOptionalNativeModule } from 'expo';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { Speaker } from '../../modules/speaker';
import { File, Paths } from './fs';
import { type Command, makeHearing } from './voice-words';

declare class EarNative extends NativeModule<{
  start: () => void;
  end: () => void;
  error: (e: ExpoSpeechRecognitionErrorEvent) => void;
  result: (e: ExpoSpeechRecognitionResultEvent) => void;
  volumechange: (e: { value: number }) => void;
}> {
  start(options: ExpoSpeechRecognitionOptions): void;
  abort(): void;
  supportsOnDeviceRecognition(): boolean;
  getPermissionsAsync(): Promise<{ granted: boolean }>;
  requestPermissionsAsync(): Promise<{ granted: boolean }>;
  setCategoryIOS(options: SetCategoryOptions): void;
  setAudioSessionActiveIOS(on: boolean, options?: { notifyOthersOnDeactivation: boolean }): void;
}

// Asked for by name instead of importing the package: that would crash an older build that gets
// this code as an update but doesn't have the microphone part built in.
const Ear = requireOptionalNativeModule<EarNative>('ExpoSpeechRecognition');
const IPHONE = Platform.OS === 'ios';

/** What they chose last time: hands-free on, or the voice off. The next guide starts the same. */
type Choice = { on?: boolean; voice?: boolean };
const FILE = new File(Paths.document, 'hands-free.json');
function lastChoice(): Choice {
  try {
    return FILE.exists ? (JSON.parse(FILE.textSync()) as Choice) : {};
  } catch {
    return {};
  }
}
function remember(choice: Choice) {
  try {
    FILE.writeSync(JSON.stringify({ ...lastChoice(), ...choice }));
  } catch {
    // they can choose again next time
  }
}
export const voiceWanted = () => lastChoice().voice !== false;
export const rememberVoice = (voice: boolean) => remember({ voice });

// Without this an iPhone plays the voice like a game's sounds: nothing at all when the phone is
// on silent, and most phones are. These two are heard on silent, and turn music down meanwhile.
const TALK: SetCategoryOptions = {
  category: 'playback',
  categoryOptions: ['duckOthers'],
  mode: 'spokenAudio',
};
// The same with the microphone open. Out of the loud speaker, not the one you hold to your ear.
const TALK_AND_LISTEN: SetCategoryOptions = {
  category: 'playAndRecord',
  categoryOptions: ['defaultToSpeaker', 'allowBluetooth', 'duckOthers'],
  mode: 'default',
};

function setSound(listening: boolean) {
  if (!IPHONE || !Ear) return;
  try {
    Ear.setCategoryIOS(listening ? TALK_AND_LISTEN : TALK);
  } catch {
    // a phone call has the sound: the words are still on the screen
  }
  if (!listening) return;
  try {
    Speaker?.keepBuzzing();
  } catch {
    // no buzz, but it still listens
  }
}

/** Give the sound back, so their music comes up again. */
function letGo() {
  if (!IPHONE || !Ear) return;
  // The voice and the microphone take a moment to stop, and it's refused until they have.
  setTimeout(() => {
    if (guidesOpen) return;
    try {
      Ear.setAudioSessionActiveIOS(false, { notifyOthersOnDeactivation: true });
    } catch {
      // something else is still playing
    }
  }, 500);
}
let guidesOpen = 0;

function canListen(): boolean {
  try {
    return !!Ear?.supportsOnDeviceRecognition();
  } catch {
    return false;
  }
}

function tooQuiet(): boolean {
  try {
    const v = Speaker?.volume();
    return v !== undefined && v < 0.1;
  } catch {
    return false;
  }
}

/** Why hands-free isn't on: they said no to the microphone, or this phone can't do it. */
export type HandsProblem = 'permission' | 'phone' | null;

/**
 * Reads `words` out loud each time they (or `at`) change, and calls `onCommand` with what they
 * say back. `voice` turns the reading off and on; hands-free works either way.
 */
export function useGuideVoice(props: {
  words: string | undefined;
  at: number;
  voice: boolean;
  onCommand: (c: Command) => void;
}) {
  const { words, at, voice } = props;
  const [hands, setHands] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [heard, setHeard] = useState('');
  const [quiet, setQuiet] = useState(false);
  const [problem, setProblem] = useState<HandsProblem>(null);
  const onCommand = useRef(props.onCommand);
  useEffect(() => {
    onCommand.current = props.onCommand;
  });

  // One talker-and-listener for as long as the guide is open.
  const [engine] = useState(() => makeEngine());
  useEffect(() => {
    engine.open({
      onHearing: setHearing,
      onHeard: setHeard,
      onCommand: (c) => onCommand.current(c),
      onFail: (why) => {
        setHands(false);
        setProblem(why);
      },
    });
    return engine.close;
  }, [engine]);

  // On again by itself if they used it last time and the microphone is still allowed.
  useEffect(() => {
    if (!canListen() || !lastChoice().on) return;
    let here = true;
    Ear?.getPermissionsAsync()
      .then((p) => {
        if (here && p.granted) {
          engine.setHands(true);
          engine.listen(); // or once it's done reading, if it's in the middle of a step
          setHands(true);
        }
      })
      .catch(() => {});
    return () => {
      here = false;
    };
  }, [engine]);

  const readStep = useCallback(
    (tip = false) => {
      if (!words) return;
      setQuiet(voice && tooQuiet());
      engine.say(voice ? (tip ? `${words} ${TIP}` : words) : '');
    },
    [engine, words, voice],
  );
  useEffect(() => {
    readStep();
  }, [readStep, at]);

  const toggleHands = async () => {
    if (hands) {
      engine.setHands(false);
      setHands(false);
      remember({ on: false });
      return;
    }
    if (!canListen()) return setProblem('phone');
    engine.hush(); // not talking over the question
    const ok = await Ear?.requestPermissionsAsync().catch(() => null);
    if (!engine.isOpen()) return;
    if (!ok?.granted) return setProblem('permission');
    setProblem(null);
    engine.setHands(true);
    setHands(true);
    remember({ on: true });
    readStep(true);
  };

  return {
    /** False on builds without the microphone part, where hands-free isn't offered at all. */
    offered: !!Ear,
    hands,
    hearing,
    /** The last thing it made out, shown so they can see it hears them. Never kept. */
    heard,
    quiet,
    problem,
    toggleHands,
    again: () => readStep(),
    say: engine.say,
  };
}

const TIP = 'When you’re ready, say next.';
/** Long enough to hear whether "next" is the whole sentence or "next to him". */
const SETTLE = 450;
/** The voice lets go of the sound just after its last word, which would cut off the microphone. */
const BREATH = 300;
/** Listening longer than this without a word gets a fresh start: iPhones go deaf after a while. */
const FRESH = 45000;

type Listeners = {
  onHearing: (on: boolean) => void;
  onHeard: (words: string) => void;
  onCommand: (c: Command) => void;
  onFail: (why: HandsProblem) => void;
};

function makeEngine() {
  let on: Listeners | null = null;
  let hands = false;
  let talking = false;
  let away = false; // the app is in the background, where the microphone must be off
  let turn = 0; // only the newest thing said may open the microphone when it ends
  let open = false; // the microphone, or on its way to being open
  let since = 0;
  let failed = 0;
  let hear = makeHearing();
  let pending: Command | null = null;
  let lastSound = 0; // when the microphone last gave any sound at all, even silence
  let lastWord = 0;
  let yourTurn = false; // it has just finished reading
  let deaf = 0;
  let watch: ReturnType<typeof setInterval> | undefined;
  let settle: ReturnType<typeof setTimeout> | undefined;
  let restart: ReturnType<typeof setTimeout> | undefined;
  let subs: { remove: () => void }[] = [];

  const shouldListen = () => !!on && hands && !talking && !away;

  function listen() {
    clearTimeout(restart);
    if (!shouldListen()) return;
    hear = makeHearing();
    setSound(true);
    open = true;
    try {
      Ear?.start({
        lang: 'en-US',
        interimResults: true,
        continuous: true,
        requiresOnDeviceRecognition: true, // works with no signal, and nothing leaves the phone
        addsPunctuation: false,
        contextualStrings: ['next', 'go back', 'repeat', 'start over', 'done'],
        iosTaskHint: 'confirmation',
        maxAlternatives: 5,
        volumeChangeEventOptions: { enabled: true, intervalMillis: 250 },
        iosCategory: TALK_AND_LISTEN,
      });
    } catch {
      retry();
    }
  }

  function forget() {
    clearTimeout(settle);
    pending = null;
  }

  function deafen() {
    clearTimeout(restart);
    clearInterval(watch);
    forget();
    if (!open) return;
    open = false;
    on?.onHearing(false);
    on?.onHeard('');
    try {
      Ear?.abort();
    } catch {
      // it wasn't listening
    }
  }

  // Listening stops by itself now and then (a long silence, a call, headphones coming out).
  function retry() {
    clearTimeout(restart);
    restart = setTimeout(listen, Math.min(400 * 2 ** failed, 5000));
  }

  // "Listening" can be a lie: the sound gets taken away and nobody says so. Start again when no
  // sound at all comes in, or when it has been open for long.
  function check() {
    if (!open || !shouldListen()) return;
    const now = Date.now();
    const silent = now - Math.max(lastSound, since) > 2500;
    if (silent && deaf < 3) deaf++;
    else if (now - Math.max(lastWord, since) < FRESH) return;
    deafen();
    retry();
  }

  function say(text: string) {
    const mine = ++turn;
    deafen();
    Speech.stop().catch(() => {});
    talking = !!text;
    if (!text) return listen();
    setSound(hands);
    const over = () => {
      if (mine !== turn) return;
      talking = false;
      yourTurn = true;
      clearTimeout(restart);
      restart = setTimeout(listen, BREATH);
    };
    Speech.speak(text, {
      rate: 0.92,
      language: 'en-US',
      onDone: over,
      onStopped: over,
      onError: over,
    });
  }

  function hush() {
    turn++;
    talking = false;
    deafen();
    Speech.stop().catch(() => {});
  }

  function onResult(e: ExpoSpeechRecognitionResultEvent) {
    if (!shouldListen()) return;
    failed = 0;
    lastWord = Date.now();
    const { command, said } = hear(
      e.results.map((r) => r.transcript),
      lastWord,
      e.isFinal,
    );
    // Nothing new, which is how a phone often ends a sentence: "next" still counts.
    if (!said) return;
    on?.onHeard(said);
    if (!command) return forget(); // it was the start of something longer
    if (command === pending && !e.isFinal) return;
    forget();
    pending = command;
    settle = setTimeout(
      () => {
        pending = null;
        if (shouldListen()) on?.onCommand(command);
      },
      e.isFinal ? 0 : SETTLE,
    );
  }

  function onError(e: ExpoSpeechRecognitionErrorEvent) {
    if (!shouldListen()) return;
    // Most stops are passing (silence, a call taking the microphone): "end" comes next and it
    // tries again. These don't pass by themselves.
    if (!['not-allowed', 'service-not-allowed', 'language-not-supported'].includes(e.error)) return;
    hands = false;
    deafen();
    on?.onFail(e.error === 'not-allowed' && !/on-device/i.test(e.message) ? 'permission' : 'phone');
  }

  return {
    open(listeners: Listeners) {
      on = listeners;
      guidesOpen++;
      if (!Ear) return;
      subs = [
        Ear.addListener('start', () => {
          clearTimeout(restart);
          open = true;
          since = Date.now();
          // Started late, after the voice began again or the guide closed.
          if (!shouldListen()) return deafen();
          on?.onHearing(true);
          clearInterval(watch);
          watch = setInterval(check, 1000);
          // A small tap to say "your turn", for someone not looking at the phone.
          if (yourTurn && Platform.OS !== 'web')
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          yourTurn = false;
        }),
        Ear.addListener('volumechange', () => {
          lastSound = Date.now();
          deaf = 0;
        }),
        Ear.addListener('end', () => {
          // Stopping by itself right after it started means something is in the way: wait longer
          // each time. (Not `open`: we stopped it ourselves.)
          if (open) failed = Date.now() - since < 3000 ? failed + 1 : 0;
          open = false;
          clearInterval(watch);
          on?.onHearing(false);
          if (shouldListen()) retry();
        }),
        Ear.addListener('error', onError),
        Ear.addListener('result', onResult),
        AppState.addEventListener('change', (s) => {
          if (s === 'background') {
            away = true;
            if (hands) deafen();
          } else if (s === 'active' && away) {
            away = false;
            listen();
          }
        }),
      ];
    },
    close() {
      hush();
      on = null;
      hands = false;
      subs.forEach((s) => s.remove());
      subs = [];
      guidesOpen--;
      letGo();
    },
    isOpen: () => !!on,
    setHands(next: boolean) {
      hands = next;
      failed = 0;
      if (!next) deafen();
    },
    listen,
    say,
    hush,
  };
}
