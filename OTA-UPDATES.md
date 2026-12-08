# Over-the-air (OTA) updates

Last App uses Expo EAS Update (`expo-updates`).

## What an OTA update can change
- Screens, text, guides bundled in JS, colors, layout, bug fixes in our own code
- Images and other assets imported by the JS

## What still needs an App Store build
- Adding or upgrading a package with native code (anything installed with `npx expo install` that has iOS code)
- Changes to `app.json` native settings: icon, splash, permissions, bundle id, plugins
- A new app version number

## How it's wired
- `runtimeVersion.policy = appVersion`: an update made from version 1.0.5 only reaches 1.0.5 installs.
  Bump `version` in app.json whenever native code changes.
- `updates.requestHeaders` pins store builds to the `production` channel (needed because we build in Xcode, not EAS Build).
- The app checks for an update on launch and applies it on the next launch. With no signal it just keeps running the version it has.
- Only builds that include `expo-updates` can receive updates (1.0.5 and later).

## Publishing (needs Troy's OK every time)
```bash
npx eas-cli@latest update --channel production --message "what changed"
```
Test first on `preview`: `npx eas-cli@latest update --channel preview --message "..."`.
Roll back: `npx eas-cli@latest update:republish` or `update:rollback` from expo.dev.
