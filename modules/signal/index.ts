import { NativeModule, requireOptionalNativeModule } from 'expo';

declare class SignalNative extends NativeModule<Record<never, never>> {
  /** The flashlight on the back. */
  light(on: boolean): void;
  /** A loud, high tone. Plays with the phone on silent too. */
  sound(on: boolean): void;
  /** Everything off, and the sound given back to whatever was playing. */
  end(): void;
}

/** Flashlight and alarm on iPhone; null where it isn't built in (Android, web, older builds). */
export const Signal = requireOptionalNativeModule<SignalNative>('Signal');
