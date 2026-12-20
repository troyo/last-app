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
/** Invite a friend: codes, who joined, free months earned (server/api/invite.js). */
export const INVITE_URL = 'https://last-app-codes.vercel.app/api/invite';
/** The page a friend opens from an invite link: add the invite code to the end. */
export const INVITE_PAGE = 'https://last-app-codes.vercel.app/i/';
/** The page a family plan link opens. The plan itself rides after the "#", which is never sent to the site. */
export const PLAN_PAGE = 'https://trylastapp.com/plan/';
// Short invite links: the locked plan is parked on our server (server/api/plan.js) and the
// link is this page + "#" + the key.
export const PLAN_SHORT_PAGE = 'https://trylastapp.com/p';
export const PLAN_STORE_URL = 'https://last-app-codes.vercel.app/api/plan';
/** One-tap invites: our server texts each person their invite (server/api/text.js). */
export const PLAN_TEXT_URL = 'https://last-app-codes.vercel.app/api/text';

// The support form in Settings (src/app/support.tsx) posts here. Web3Forms turns the post into
// an email to the support inbox. The inbox address is set on their side and is never in the
// app or this repo: only this access key is, and a key can do nothing but send to that inbox.
// Empty key = the Support row is hidden.
export const SUPPORT_FORM_URL = 'https://api.web3forms.com/submit';
export const SUPPORT_FORM_KEY = '1fa895b2-582b-4dd3-bf50-d36cd68a7dd4';
