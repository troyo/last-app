# RevenueCat setup

The app buys packs through RevenueCat (`react-native-purchases`). RevenueCat uses Apple's and
Google's normal payment sheets; it adds a sales dashboard, refund tracking, a record of who owns
what, and tools we can use later (for example referral discounts or offer codes).

The product IDs don't change: `pack_medium`, `pack_large`, `pack_large_upgrade`. The app buys
them by ID, so it does not need RevenueCat "offerings", "packages" or a paywall.

## One-time setup (Troy)

1. Make a free account at https://app.revenuecat.com (free to start; it takes a small cut once monthly sales pass a threshold, see https://www.revenuecat.com/pricing).
2. Create a project called **Last App**.
3. Add an **App Store** app: bundle ID `com.troyo.lastapp`.
4. Give RevenueCat access to App Store Connect:
   - App Store Connect → Users and Access → Integrations → **In-App Purchase** → generate a key.
     Download the `.p8` file (only downloadable once), note the Key ID and Issuer ID.
   - Upload it in RevenueCat under the iOS app's **In-app purchase key configuration**.
   - Optional but recommended: also add an App Store Connect API key so RevenueCat can import
     the products and prices by itself.
5. **Products** → import (or add) `pack_medium`, `pack_large`, `pack_large_upgrade`.
6. Optional, for nicer charts: **Entitlements** → `medium` (attach `pack_medium`) and `large`
   (attach `pack_large` + `pack_large_upgrade`). The app doesn't read these.
7. **Project settings → API keys** → copy the **public** iOS key (starts with `appl_`) into
   `src/lib/revenuecat-keys.ts`. Never paste the secret key (`sk_`) into the app.
8. Optional: App Store Connect → App Information → **App Store Server Notifications** URL from
   RevenueCat (iOS app settings), so refunds show up right away.

Android later: add a Play Store app in the same project, upload a Google service account JSON,
and paste the `goog_` key next to the iPhone one.

## People who already bought

Nothing changes for them. Their packs are saved on the phone (`purchases.json`) and stay
unlocked. On first launch of the RevenueCat build the app also runs a one-time
`syncPurchases()` (no sign-in prompt) so their purchases show up in RevenueCat and Restore.

## App Store privacy label

RevenueCat receives purchase receipts with a random install ID. Update App Privacy in App Store
Connect before submitting the first RevenueCat build (1.0.5):

- **Purchases → Purchase History**: used for App Functionality (and Analytics if you use the
  charts), **not linked** to the user's identity, **not used for tracking**.

(The Meta SDK needs its own entries too; see the Meta notes.)

## Testing

Purchases only work in a native build (Xcode / TestFlight), not the web preview or Expo Go.
In the Xcode simulator, use a StoreKit configuration file or a sandbox account. In TestFlight,
purchases are free sandbox purchases and show up in RevenueCat with "Sandbox data" switched on.
