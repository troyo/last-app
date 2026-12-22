# Last App website

The marketing homepage plus about 100 guide pages, built as plain HTML.

- `build.mjs` writes everything into `dist/`. The guide, disaster and prep pages are made
  from the app's own content in `../src/lib`, so the site always matches the app.
- `src/hero/` holds the cabin photographed at five times of day. `src/styles.css` fades between them.
- `src/site.js` cycles the sky and swaps the headline words.

Run it: `cd site && npm install && npm run build`, then open `dist/index.html` through any
static server (for example `npx serve dist`).

Hosting: Vercel project with Root Directory set to `site`. The address is https://trylastapp.com. Set `SITE_URL` if the
address changes (it is used for canonical links, the sitemap and llms.txt).

## After each publish: tell Bing (IndexNow)

Run `node indexnow.mjs` from `site/` after a production deploy. It sends every URL in `dist/sitemap.xml` to IndexNow so Bing (which also feeds Copilot and ChatGPT search) re-crawls within minutes. The key file lives in `src/static/` and is served at the site root; keep it.

## Page dates

Each page shows the day its own content last changed (the "Updated" line, `dateModified` in the structured data and `lastmod` in the sitemap), not the day the site was published. `src/page-dates.json` remembers a fingerprint and a date for every page, and the build rewrites it. After any change to the site or the app's guides, run `npm run build` and commit `src/page-dates.json`. If two branches both changed it, keep either copy, rebuild and commit.

## Printable checklists

The one-page PDFs in `src/pdf` are drawn from the same lists as the pages. After changing a list that has one, run `npm run build && node make-pdf.mjs && npm run build`. The build warns when a PDF is out of date.
