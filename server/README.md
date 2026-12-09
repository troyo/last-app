# Last App friend codes server

Hands each app install 3 of its own App Store offer codes (one-time use, Large pack discount).
Runs on Vercel as project `last-app-codes`, with a private Vercel Blob store for the code pool
and the record of who got which code. See `api/codes.js` for how it works and
`tools/upload-pool.mjs` for loading a new batch of codes (they expire, at most 6 months out).

Deploy: `cd server && vercel deploy --prod`. Needs env `ADMIN_KEY` (long random string) and a
connected private Blob store (`BLOB_READ_WRITE_TOKEN`).
