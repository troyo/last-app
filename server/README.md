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

## Short invite links for group plans (`api/plan.js`, `api/plan-sweep.js`)

The app locks a group's emergency plan on the phone (AES-256-GCM) and parks the locked copy
here, so the invite link is short: `trylastapp.com/p#<key>`. The key rides after the `#`,
which never reaches a server, so this server cannot read a plan. The spot a copy is parked at
is a one-way sum of the key (22 letters), so the link doesn't carry it and it can't be guessed.

- Stored: the locked plan, a hash of the write pass, and a time. No names, numbers or accounts.
- Only someone holding the link can replace or wipe a copy (the write pass comes from the key).
- A copy is wiped 30 days after it was last saved: on read, and by the daily `plan-sweep` cron
  (see `vercel.json`). Set env `CRON_SECRET` so only Vercel can trigger the sweep.
- Per network address per day: 30 new plans, 300 saves, 40 wrong codes.
- The website needs its rewrite (`site/vercel.json`: `/p` to `/plan/`) published too.
