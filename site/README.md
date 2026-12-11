# Last App website

The marketing homepage plus about 100 guide pages, built as plain HTML.

- `build.mjs` writes everything into `dist/`. The guide, disaster and prep pages are made
  from the app's own content in `../src/lib`, so the site always matches the app.
- `src/scene.mjs` draws the cabin on the hill. `src/styles.css` changes the time of day.
- `src/site.js` cycles the sky and swaps the headline words.

Run it: `cd site && npm install && npm run build`, then open `dist/index.html` through any
static server (for example `npx serve dist`).

Hosting: Vercel project with Root Directory set to `site`. The address is https://trylastapp.com. Set `SITE_URL` if the
address changes (it is used for canonical links, the sitemap and llms.txt).
