// Pulls the app's built-in content (cards, disaster guides, lists) out of src/lib
// so the website always says the same thing the app does.
import { build } from 'esbuild';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');

const entry = `
export { QUICK_HELP } from './src/lib/quick-help';
export { HAZARDS, CLIMATE_TIPS } from './src/lib/hazards';
export { getChecklists } from './src/lib/checklists';
export { sourcesFor, allCardSources } from './src/lib/card-sources';
export { SITUATIONS } from './src/lib/situations';
export { SKILL_PATHS } from './src/lib/skills';
export { YEAR_PLAN } from './src/lib/year-plan';
export { stepPicture } from './src/lib/step-pictures';
export { SHOW_ME } from './src/lib/show-me';
export { DIAGRAMS } from './src/lib/diagrams';
export { SYMBOL_NAME, SYMBOL_PATH } from './src/lib/symbol-paths';
export { GRADIENTS } from './src/lib/theme';
export { setCatalog } from './src/lib/catalog';
export { guideCount, cardLocked, cardTier } from './src/lib/card-tiers';
export { TERMS } from './src/lib/agreement';
`;

const stubs = {
  name: 'stubs',
  setup(b) {
    // Pictures become their file path, so pages can copy and show them.
    b.onResolve({ filter: /\.(png|webp|jpg|mp4)$/ }, (a) => ({
      path: path.resolve(a.resolveDir, a.path),
      namespace: 'asset',
    }));
    b.onLoad({ filter: /.*/, namespace: 'asset' }, (a) => ({
      contents: `module.exports = ${JSON.stringify(a.path)};`,
    }));
    // Phone storage: the site has no saved household, so lists use their defaults.
    b.onResolve({ filter: /\/fs$/ }, () => ({ path: 'fs-stub', namespace: 'stub' }));
    b.onResolve({ filter: /state-shapes$/ }, () => ({ path: 'shapes-stub', namespace: 'stub' }));
    b.onLoad({ filter: /fs-stub/, namespace: 'stub' }, () => ({
      contents: `
        export class File { constructor(){ this.exists = false; } text(){ return ''; } textSync(){ return ''; } write(){} create(){} delete(){} }
        export class Directory { constructor(){ this.exists = false; } create(){} list(){ return []; } }
        export const Paths = { document: '', cache: '' };`,
    }));
    // Purchases: a website visitor has the free plan, so paid cards count as locked.
    b.onResolve({ filter: /\/purchases$/ }, () => ({ path: 'buy-stub', namespace: 'stub' }));
    b.onLoad({ filter: /buy-stub/, namespace: 'stub' }, () => ({
      contents: `export const canOpen = (tier) => tier === 'small'; export const useTier = () => 'small';`,
    }));
    // Phone-only code (React Native, Expo) is never run here; it only needs to load.
    b.onResolve({ filter: /^(react|react-native|expo-.*|@expo\/.*)$/ }, () => ({ path: 'rn-stub', namespace: 'stub' }));
    b.onLoad({ filter: /rn-stub/, namespace: 'stub' }, () => ({
      // createContext is called while loading, so it has to be listed by name.
      contents: `module.exports = new Proxy({ createContext: 0 }, { get: () => () => null });`,
    }));
    b.onLoad({ filter: /shapes-stub/, namespace: 'stub' }, () => ({
      contents: `export const STATE_SHAPES = {};`,
    }));
  },
};

export async function loadData() {
  const out = path.join(here, '.cache', 'data.mjs');
  await build({
    stdin: { contents: entry, resolveDir: root, loader: 'ts' },
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: out,
    plugins: [stubs],
    logLevel: 'error',
  });
  return import(pathToFileURL(out).href + '?t=' + Date.now());
}
