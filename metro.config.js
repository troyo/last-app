// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The free guides ship inside the app as .pack files (see tools/bundle-free-pack.mjs).
// Listing the extension here makes Metro copy them as plain files, not read them as code.
config.resolver.assetExts.push('pack');

// Inline requires: a file's code runs the first time something uses it, not all at once
// while the app opens. Big lists (towns, places, guide cards) then load only when needed,
// so the app opens faster. Files that must run at launch are imported plainly in
// src/app/_layout.tsx. See docs/react-compiler.md.
const getTransformOptions = config.transformer.getTransformOptions;
config.transformer.getTransformOptions = async (...args) => {
  const base = await getTransformOptions(...args);
  return { ...base, transform: { ...base.transform, inlineRequires: true } };
};

module.exports = config;
