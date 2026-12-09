// RevenueCat "public app-specific API keys" (RevenueCat dashboard > Project > API keys).
// These are meant to ship inside the app, so it's fine that they're in the code.
// Never put the SECRET key (starts with sk_) here.
//
//   ios      starts with appl_
//   android  starts with goog_
//
// If a key is empty, purchases on that platform can't start (buying shows
// "That didn't go through"), so don't ship that platform with it empty.
export const REVENUECAT_KEYS = {
  ios: 'appl_dXTFTEOrZVNBEgcdEsJZrJQDvbu',
  android: '',
};
