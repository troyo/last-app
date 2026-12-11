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

## Invite 3 friends, get a year free

Each install's friend codes double as its referral codes. A friend's link
(`/api/f?code=...`) opens the app, which tells `/api/friend` whose code it is before Apple's
code screen opens. When that friend starts Unlimited (trial included), RevenueCat calls
`/api/revenuecat`; at 3 friends the inviter gets a year of Unlimited as a RevenueCat
promotional entitlement. `/api/referrals` answers the app's "1 of 3 friends" bar.
See `lib/referrals.js` for the storage layout.

To turn it on (the app keeps it hidden until `FRIEND_OFFER.ready` is true in `src/lib/share.ts`):

1. App Store Connect: on `unlimited_yearly`, make a one-time-use offer code batch giving
   1 month free (new subscribers). Upload it with `tools/upload-pool.mjs`. This replaces the
   old $5-off Large pack batch, which must not be handed out any more.
2. RevenueCat: create the entitlement `unlimited` (attach the Unlimited products). Add a
   webhook to `https://last-app-codes.vercel.app/api/revenuecat` with a long random
   Authorization value.
3. Vercel project `last-app-codes`, env: `REVENUECAT_WEBHOOK_AUTH` (that exact Authorization
   value), `REVENUECAT_SECRET_KEY` (a RevenueCat v1 secret API key). For a TestFlight test,
   also `COUNT_SANDBOX=1` (remove it afterwards). Then `vercel deploy --prod` from `server/`.
4. App: set `FRIEND_OFFER.ready = true`, ship a build.
