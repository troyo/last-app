// Where the app looks for the published pack catalog.
// "releases/latest/download/..." always points at the newest pack release
// on GitHub, so publishing new packs needs no app update.
export const CATALOG_URL =
  'https://github.com/troyo/last-app/releases/latest/download/catalog.json';

// Meta (Facebook) ad tracking. Fill both in from Meta's App Dashboard
// (App settings > Basic, and App settings > Advanced > Client token), and put
// the same two values in app.json under the react-native-fbsdk-next plugin.
// While they are empty, the app never loads Meta's SDK or asks about tracking.
export const META_APP_ID = '';
export const META_CLIENT_TOKEN = '';
