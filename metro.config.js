// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The free guides ship inside the app as .pack files (see tools/bundle-free-pack.mjs).
// Listing the extension here makes Metro copy them as plain files, not read them as code.
config.resolver.assetExts.push('pack');

module.exports = config;
