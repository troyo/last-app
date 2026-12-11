// Where the app looks for the published pack catalog.
// "releases/latest/download/..." always points at the newest pack release
// on GitHub, so publishing new packs needs no app update.
export const CATALOG_URL =
  'https://github.com/troyo/last-app/releases/latest/download/catalog.json';

// The odds for the pack pop-up experiment (see pack-popup.ts). Read from the repo itself, so
// changing config/pack-popup.json on GitHub changes what phones show, with no app update.
export const POPUP_CONFIG_URL =
  'https://raw.githubusercontent.com/troyo/last-app/main/config/pack-popup.json';

// The odds for the paywall A/B tests (see paywall.ts). Same idea: edit config/paywall.json on
// GitHub to start, stop or settle a test with no app update.
export const PAYWALL_CONFIG_URL =
  'https://raw.githubusercontent.com/troyo/last-app/main/config/paywall.json';

// The small server that gives each phone its own friend codes (see server/ in this repo).
export const CODES_URL = 'https://last-app-codes.vercel.app/api/codes';

// The same server keeps score for "invite 3 friends, get a year free" (see lib/referrals.ts).
export const FRIEND_URL = 'https://last-app-codes.vercel.app/api/friend';
export const REFERRALS_URL = 'https://last-app-codes.vercel.app/api/referrals';
/** The web page a friend's code link opens: it hands the code to the app. */
export const FRIEND_LINK = 'https://last-app-codes.vercel.app/api/f';
