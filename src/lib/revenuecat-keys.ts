// RevenueCat "public app-specific API keys" (RevenueCat dashboard > Project > API keys).
// These are meant to ship inside the app, so it's fine that they're in the code.
// Never put the SECRET key (starts with sk_) here.
//
//   ios      starts with appl_
//   android  starts with goog_
//
// Until the iPhone key is filled in, purchases on the phone can't start (buying shows
// "That didn't go through"), so don't ship a build with it empty.
export const REVENUECAT_KEYS = {
  ios: '',
  android: '',
};
