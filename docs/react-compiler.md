# React Compiler and inline requires (1.0.8)

Two build settings that make the app faster without changing what it shows.

## Inline requires (metro.config.js)

Each file's code runs the first time something uses it, instead of every file running while
the app opens. Big lists (towns, emergency places, guide cards, sources) wait until a screen
needs them.

Files that do something the moment they load must still load at launch. They are imported
plainly (`import '../lib/x';`) at the top of `src/app/_layout.tsx`:

- `LibraryContext`: loads the saved guide list and starts the store.
- `paywall`, `invite`: listen for sales (paywall results, friend invites).
- `offline-maps`: sets the map downloader's name tag and tile limit.

If you add a file with top-level code that must run early (a listener, a setting), add it
to that list.

## React Compiler (app.json `experiments.reactCompiler`)

The compiler remembers what each screen drew and skips redrawing parts whose inputs didn't
change. It only does that safely when a screen gets everything it shows from props, state
or hooks.

Some screens read saved data straight from a file module while drawing (prices, ticks, the
saved place) and redraw with a "bump" counter. The compiler can't see those reads, so it
would keep showing the first answer (a tick that doesn't appear, an old price). Those opt out
with `'use no memo';`:

- Files: `UpgradeCard.tsx`, `PackPopup.tsx`, `SharePrompt.tsx`, `app/packs.tsx`,
  `app/give.tsx`, `app/checklist/[id].tsx`, `app/plan.tsx`, `app/place.tsx`.
- Hooks: `useMyCodes` (friend-codes), `useWalkState` (walk-routes), `useAreas` (offline-maps).

The compiler also skips, on its own, any component that breaks React's rules or has an
`eslint-disable` for the hooks rules.

When you write a new screen: read changing data through a hook (`useSyncExternalStore`,
context) rather than calling a getter while drawing, or add `'use no memo';` to it.

To turn either setting off: set `reactCompiler` to `false` in app.json, or delete the
`getTransformOptions` block in metro.config.js.
