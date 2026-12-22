// The voice in the picture guides: reads each step out loud, then listens for "next", "back" or
// "repeat", so nobody has to touch the phone. It all happens on the phone: no signal needed, and
// no sound is saved or sent anywhere.
//
// It listens while it reads, so nobody has to wait for the end of a step. Newer iPhones take their
// own voice out of what the microphone hears; for the rest, voice-words.ts tells the two apart.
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
import { type Command, type Echo, makeHearing, wordsOf } from './voice-words';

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
/** Android gives the sound to either the voice or the microphone, so there they take turns. */
const TURNS = Platform.OS === 'android';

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
  try {
    Speaker?.cancelEcho?.();
  } catch {
    // it hears itself, which is allowed for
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
 * say back. `voice` turns the reading off and on; hands-free works either way. `start` turns
 * hands-free on right away, for someone who came in by asking for it.
 */
export function useGuideVoice(props: {
  words: string | undefined;
  at: number;
  voice: boolean;
  start: boolean;
  onCommand: (c: Command) => void;
}) {
  const { words, at, voice, start } = props;
  const [hands, setHands] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [heard, setHeard] = useState('');
  const [stuck, setStuck] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [problem, setProblem] = useState<HandsProblem>(null);
  // Reading waits until the microphone question is answered, so it doesn't talk over it.
  const [ready, setReady] = useState(() => !canListen() || !(start || lastChoice().on));
  const tip = useRef(''); // said before the next step, once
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
      onStuck: setStuck,
      onCommand: (c) => onCommand.current(c),
      onFail: (why) => {
        setHands(false);
        setProblem(why);
      },
    });
    return engine.close;
  }, [engine]);

  const turnOn = useCallback(() => {
    // Only the very first time: after that, the first step can't wait.
    tip.current = lastChoice().on === undefined ? TIP : '';
    setProblem(null);
    engine.setHands(true);
    setHands(true);
    remember({ on: true });
  }, [engine]);

  // On by itself if they came in through "Hands busy?", or used it last time and the microphone
  // is still allowed.
  useEffect(() => {
    if (!Ear) return;
    if (!canListen()) {
      if (start) setProblem('phone');
      return;
    }
    if (!start && !lastChoice().on) return;
    let here = true;
    (start ? Ear.requestPermissionsAsync() : Ear.getPermissionsAsync())
      .catch(() => ({ granted: false }))
      .then((p) => {
        if (!here) return;
        if (p.granted) turnOn();
        else if (start) setProblem('permission');
        setReady(true);
      });
    return () => {
      here = false;
    };
  }, [start, turnOn]);

  const readStep = useCallback(() => {
    if (!words || !ready) return;
    setQuiet(voice && tooQuiet());
    engine.say(voice ? words : '', voice ? tip.current : '');
    tip.current = '';
  }, [engine, words, voice, ready]);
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
    turnOn();
    readStep();
  };

  return {
    /** False on builds without the microphone part, where hands-free isn't offered at all. */
    offered: !!Ear,
    hands,
    hearing,
    /** The last thing it made out, shown so they can see it hears them. Never kept. */
    heard,
    /** It keeps failing to listen. It's still trying, but they should tap for now. */
    stuck,
    quiet,
    problem,
    toggleHands,
    again: readStep,
    say: (text: string) => engine.say(text),
  };
}

const TIP = 'I’m listening.';
/** Long enough to hear whether "next" is the whole sentence or "next to him". */
const SETTLE = 450;
/** Shorter while it's reading: it should stop talking as soon as they speak. */
const SETTLE_OVER = 250;
/** One spoken word can come through twice, written differently. */
const ONCE = 900;
/** After its last word, how long what's heard may still be the phone itself. */
const TAIL = 800;
/** How long to wait for the microphone before reading anyway. */
const WAIT = 900;
/** The voice lets go of the sound just after its last word, which would cut off the microphone. */
const BREATH = 300;
/** Listening longer than this without a word gets a fresh start: iPhones go deaf after a while. */
const FRESH = 45000;
/** Listening that ends sooner than this never really worked. */
const WORKS = 3000;
/** This many failed starts in a row, and it says so. */
const GIVE_WORD = 3;
/** No answer at all from the microphone for this long counts as failing too. */
const NO_ANSWER = 6000;

type Listeners = {
  onHearing: (on: boolean) => void;
  onHeard: (words: string) => void;
  onStuck: (stuck: boolean) => void;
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
  let failed = 0; // starts in a row that didn't work
  let started = false; // this time, the microphone really opened
  let stuck = false; // the person has been told it can't listen
  let answer: ReturnType<typeof setTimeout> | undefined;
  let ear = makeHearing();
  let script = new Set<string>();
  let spoken = new Set<string>();
  let quietAt = 0; // when it stopped reading
  let actedAt = 0;
  let mixed = false; // the last thing heard had the phone's own voice in it
  let begin: (() => void) | null = null; // reading, waiting for the microphone to open
  let waiting: ReturnType<typeof setTimeout> | undefined;
  let pending: Command | null = null;
  let lastSound = 0; // when the microphone last gave any sound at all, even silence
  let lastWord = 0;
  let deaf = 0;
  let watch: ReturnType<typeof setInterval> | undefined;
  let settle: ReturnType<typeof setTimeout> | undefined;
  let restart: ReturnType<typeof setTimeout> | undefined;
  let subs: { remove: () => void }[] = [];

  const shouldListen = () => !!on && hands && !(talking && TURNS) && !away;

  function listen() {
    clearTimeout(restart);
    if (!shouldListen()) return;
    ear = makeHearing();
    setSound(true);
    open = true;
    started = false;
    clearTimeout(answer);
    answer = setTimeout(() => {
      setFailed(GIVE_WORD);
      deafen();
      retry();
    }, NO_ANSWER);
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
      open = false;
      clearTimeout(answer);
      setFailed(failed + 1);
      retry();
    }
  }

  function setFailed(n: number) {
    failed = n;
    const now = n >= GIVE_WORD;
    // One good start isn't proof: once told, they hear otherwise only when it has kept working.
    if (now === stuck || (n > 0 && !now)) return;
    stuck = now;
    on?.onStuck(now);
  }

  function forget() {
    clearTimeout(settle);
    pending = null;
  }

  function deafen() {
    clearTimeout(restart);
    clearTimeout(answer);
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
    if (now - since > WORKS) setFailed(0);
    const silent = now - Math.max(lastSound, since) > 1500;
    if (silent && deaf < 3) deaf++;
    else if (now - Math.max(lastWord, since) < FRESH) return;
    deafen();
    retry();
  }

  /** `tip` is said first, and counts as the phone's own words like the rest. */
  function say(words: string, tip = '') {
    const mine = ++turn;
    const text = tip ? `${tip} ${words}` : words;
    clearTimeout(waiting);
    begin = null;
    forget();
    if (TURNS) deafen();
    Speech.stop().catch(() => {});
    // What the old step said may still be coming back.
    const late = talking || Date.now() - quietAt < TAIL;
    script = new Set([...(late ? script : []), ...wordsOf(text)]);
    spoken = new Set(late ? spoken : []);
    ear.cut();
    if (talking) quietAt = Date.now();
    talking = !!text;
    if (!text) {
      if (!open) listen();
      return;
    }
    const over = () => {
      if (mine !== turn || !talking) return;
      talking = false;
      quietAt = Date.now();
      if (!shouldListen()) return;
      // A small tap to say "your turn", for someone not looking at the phone.
      if (Platform.OS !== 'web' && !stuck)
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      clearTimeout(waiting);
      waiting = setTimeout(
        () => {
          // The voice may have taken the microphone's sound with it: open it again.
          if (open && started && deaf < 3 && lastSound < quietAt + BREATH) {
            deaf++;
            deafen();
          }
          if (!open) listen();
        },
        TURNS ? BREATH : TAIL,
      );
    };
    const read = () => {
      clearTimeout(waiting);
      begin = null;
      if (mine !== turn) return;
      if (!open) setSound(hands);
      Speech.speak(text, {
        rate: 0.92,
        language: 'en-US',
        onBoundary: (e: { charIndex?: number; charLength?: number }) => {
          if (mine !== turn || e.charIndex === undefined) return;
          for (const word of wordsOf(text.slice(0, e.charIndex + (e.charLength ?? 0))))
            spoken.add(word);
        },
        onDone: over,
        onStopped: over,
        onError: over,
      });
    };
    // The microphone first: opening it in the middle of a word would cut the voice off.
    if (hands && !TURNS && !open) {
      begin = read;
      waiting = setTimeout(read, WAIT);
      listen();
    } else read();
  }

  function hush() {
    turn++;
    clearTimeout(waiting);
    begin = null;
    talking = false;
    deafen();
    Speech.stop().catch(() => {});
  }

  function echo(now: number): Echo | undefined {
    if (!talking && now - quietAt > TAIL) return undefined;
    return { script, spoken };
  }

  function onResult(e: ExpoSpeechRecognitionResultEvent) {
    if (!shouldListen()) return;
    setFailed(0);
    const now = Date.now();
    lastWord = now;
    const mix = echo(now);
    // It has stopped reading: what it said itself is behind us.
    if (mixed && !mix) ear.cut();
    mixed = !!mix;
    const { command, said } = ear.hear(
      e.results.map((r) => r.transcript),
      now,
      e.isFinal,
      mix,
    );
    // Nothing new, which is how a phone often ends a sentence: "next" still counts.
    if (!said) return;
    // Over its own voice only a command is worth showing, not the step it's reading.
    if (!mix) on?.onHeard(said);
    else if (command) on?.onHeard(command === 'restart' ? 'start over' : command);
    if (!command) return forget(); // it was the start of something longer
    if (now - actedAt < ONCE || (command === pending && !e.isFinal)) return;
    forget();
    pending = command;
    settle = setTimeout(
      () => {
        pending = null;
        if (!shouldListen()) return;
        actedAt = Date.now();
        ear.cut();
        on?.onCommand(command);
      },
      e.isFinal ? 0 : mix ? SETTLE_OVER : SETTLE,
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
          clearTimeout(answer);
          open = true;
          started = true;
          since = Date.now();
          // Started late, after the voice began again or the guide closed.
          if (!shouldListen()) return deafen();
          on?.onHearing(true);
          clearInterval(watch);
          watch = setInterval(check, 1000);
          begin?.();
        }),
        Ear.addListener('volumechange', () => {
          lastSound = Date.now();
          deaf = 0;
        }),
        Ear.addListener('end', () => {
          // Stopping by itself right after it started means something is in the way: wait longer
          // each time. (Not `open`: we stopped it ourselves.)
          clearTimeout(answer);
          if (open) setFailed(started && Date.now() - since > WORKS ? 0 : failed + 1);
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
      setFailed(0);
      if (!next) deafen();
    },
    listen,
    say,
    hush,
  };
}
