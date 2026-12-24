import { NativeModule, requireOptionalNativeModule } from 'expo';

declare class TrailNative extends NativeModule<{ onPoint: () => void }> {
  /** Adds a line to this file for every few steps: latitude, longitude, meters it could be off, time. */
  start(fileUri: string): boolean;
  stop(): void;
  isRunning(): boolean;
}

/** Records a walk on iPhone, also with the screen locked; null where it isn't built in. */
export const Trail = requireOptionalNativeModule<TrailNative>('Trail');
