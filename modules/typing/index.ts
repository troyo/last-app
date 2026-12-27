import { requireOptionalNativeModule } from 'expo';

/** Whether this build has the iPhone fix that keeps every typed letter. For checking a new build. */
export const typingFixOn = (): boolean =>
  requireOptionalNativeModule<{ on: boolean }>('Typing')?.on ?? false;
