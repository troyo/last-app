import { NativeModule, requireOptionalNativeModule } from 'expo';

/** Degrees clockwise. `true` is -1 until the phone knows roughly where it is; `accuracy` < 0 means unreliable. */
export type HeadingEvent = { magnetic: number; true: number; accuracy: number };

declare class HeadingNative extends NativeModule<{ onHeading: (e: HeadingEvent) => void }> {
  isAvailable(): boolean;
}

/** Core Location heading on iPhone; null where it isn't built in (Android, web, older builds). */
export const NativeHeading = requireOptionalNativeModule<HeadingNative>('Heading');
