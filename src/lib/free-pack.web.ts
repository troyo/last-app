// The web preview has no app bundle to unpack from: it keeps the old "save the free
// guides" step, using the small demo catalog.
export const FREE_PACK_BUILT_IN = false;
export async function unpackFreePack(): Promise<boolean> {
  return false;
}
