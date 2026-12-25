# Last App friend codes server

Hands each app install 3 of its own App Store offer codes (one-time use, Large pack discount).
Runs on Vercel as project `last-app-codes`, with a private Vercel Blob store for the code pool
and the record of who got which code. See `api/codes.js` for how it works and
`tools/upload-pool.mjs` for loading a new batch of codes (they expire, at most 6 months out).

Deploy: `cd server && vercel deploy --prod`. Needs env `ADMIN_KEY` (long random string) and a
connected private Blob store (`BLOB_READ_WRITE_TOKEN`).

## Deploying

This server is deployed by hand from this folder (`vercel --prod` inside `server/`).
Git pushes do not deploy it: the `vercel.json` at the repo root turns git deploys off,
because a deploy from the repo root has no `api/` folder and takes the live codes
address down (this happened on 2026-12-09).

## Invite a friend (`api/invite.js`, `api/i.js`)

Each install gets a 6-letter invite code. Every friend who joins with it and then starts
their free trial (or buys Unlimited) earns the inviter 30 days of Unlimited, and the 10th friend tops it up to a full year (12 months). The app reads the end date from here and keeps it on
the phone. `/i/<CODE>` is the page an invite link opens (get the app, then use the invite).

- A phone can join with one invite, ever, and only within 30 days of first opening the app.
- At most 20 joins per network address per day.
- A friend is only counted once they start Unlimited (free trial or paid). Until then they are
  on the inviter's waiting list. `REVENUECAT_SECRET` (Vercel env): a RevenueCat secret API key.
  When set, the server checks with RevenueCat that the friend really has Unlimited, and one
  store customer can count for one person only. Without it the phone's word is taken, so set it.
- `FRIEND_TRIAL_CODE` (Vercel env, optional): an Apple offer code for `unlimited_yearly`
  (new subscribers, free for 1 month). When set, a friend who joins is offered it and the app
  says "Your friend gets 30 days free". Leave it unset until the code exists in App Store Connect.

## Buy Lifetime, gift Lifetime (`api/gift.js`, `api/g.js`)

Everyone who paid for Lifetime until January 10, 2027 gets one link with a free Lifetime for a
friend. `/g/<token>` is the friend's page: get the app, then open the gift. The gift is an Apple
one-time offer code (free, on `unlimited_lifetime`).

To turn it on, in this order:

1. App Store Connect: make the free offer and its one-time codes. New codes can fail for the first
   two or three days, so make them early.
2. RevenueCat: a secret **v2** key that can only read customer purchases and product configuration.
   Vercel env: `RC_V2_KEY`, and `RC_PROJECT` (`proj...`).
3. Load the codes: `ADMIN_KEY=... node tools/upload-pool.mjs <file> <expiry> --gift`
4. Test with `GIFT_ON=1` and `GIFT_SANDBOX=1` (accepts TestFlight purchases, each uses a real
   code). Check that a redeemed gift answers `no gift`. Then remove `GIFT_SANDBOX`.
5. The app: `"features": { "gift": 1 }` in `config/paywall.json`.

The live server holds BOTH this and the trusted circle. A deploy replaces everything, so never deploy
from a branch that is missing one of them.

## Trusted circle (`api/plan.js`, `api/plan-sweep.js`)

Phones in a trusted circle leave each other locked notes here: an invite, or one person's home.
The app locks each note on the phone (AES-256-GCM, `src/lib/circle-share.ts`). An
invite link is `trylastapp.com/p#<key>`, and the part after the `#` never reaches a server, so this
server cannot read a note. The spot a note is parked at is a one-way sum of its key.

- Stored: the locked note, a hash of the write pass, and a time. No names, numbers or accounts.
- Only a phone that holds the key can replace or wipe a note.
- A note is wiped 90 days after it was last saved: on read, and by the daily `plan-sweep` cron
  (see `vercel.json`). Set env `CRON_SECRET` so only Vercel can trigger the sweep.
- Per network address per day: 120 new notes, 600 saves, 60 wrong codes.
- The website needs its rewrite (`site/vercel.json`: `/p` to `/plan/`) published too.

## One-tap invite texts (`api/text.js`)

The app can ask this server to text each person their invite from Last App's own number, so nobody
has to press Send per person. It is OFF until these env variables are set in Vercel; while off, the
app opens the phone's own Messages.

- `TEXT_PROVIDER`: `telnyx` (Troy's pick, 2026-12-22) or `twilio`
- `TEXT_FROM`: the sending number (`+1...`), or a Twilio Messaging Service id (`MG...`)
- `TELNYX_KEY`, or `TWILIO_SID` + `TWILIO_TOKEN`
- `TEXT_SALT`: a long random string (phone numbers are only ever stored as a salted hash)
- `TEXT_DAILY_MAX` (optional): most texts a day for everyone together, 300 if unset

Before turning it on: verify the number with the carriers (toll-free verification, or A2P 10DLC
brand + campaign), and turn on message redaction at the provider, because each text holds an invite
link. The limits (one text per invite, 3 a month per number, daily caps) are at the top of
`api/text.js`. US numbers only. The real provider calls have not been run yet: send a test first.
