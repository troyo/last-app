import { NativeModule, requireOptionalNativeModule } from 'expo';

declare class SpeakerNative extends NativeModule<Record<never, never>> {
  /** 0 (all the way down) to 1. */
  volume(): number;
  /** iPhone stops all buzzing while the microphone is open unless it's told not to. */
  keepBuzzing(): void;
  /** Keeps the phone's own voice out of the microphone. False on iPhones that can't. Not in builds before 31. */
  cancelEcho?(): boolean;
}

/** The iPhone's volume and buzzing; null where it isn't built in (Android, web, older builds). */
export const Speaker = requireOptionalNativeModule<SpeakerNative>('Speaker');
