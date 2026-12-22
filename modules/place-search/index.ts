import { requireOptionalNativeModule } from 'expo';

/** One Apple Maps match, in parts, so callers can build their own labels. */
export type AppleHit = {
  name: string;
  street: string;
  city: string;
  state: string;
  /** Borough or neighborhood, and ZIP code. Missing in builds before 1.0.10. */
  area?: string;
  zip?: string;
  lat: number;
  lon: number;
};

type Native = {
  search(query: string, lat?: number, lon?: number): Promise<AppleHit[]>;
  /** The street address at a spot, or null with no internet. */
  addressAt(lat: number, lon: number): Promise<AppleHit | null>;
};

/** Apple Maps search on iPhone; null where it isn't built in (Android, web, older builds). */
export const ApplePlaceSearch = requireOptionalNativeModule<Native>('PlaceSearch');
