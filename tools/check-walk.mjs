// Checks the offline walking directions against real streets. Needs internet (it reads the same
// map tiles the app does). Run from the repo: node tools/check-walk.mjs [lon lat miles walks]
//
// It builds a map's walking network the way the phone does, takes a lot of random walks, and
// for each one asks: does every "left" and "right" match the line on the map, does the walk ever
// double back, and is it much longer than it should be?
import { execSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [lon0 = -80.2085, lat0 = 25.805, miles = 3, walks = 400] = process.argv.slice(2).map(Number);
const load = async (name) => {
  const out = join(mkdtempSync(join(tmpdir(), 'walk-')), `${name}.mjs`);
  execSync(
    `npx --yes esbuild src/lib/${name}.ts --bundle --format=esm --platform=node --outfile=${out} --log-level=error`,
  );
  return import(pathToFileURL(out).href);
};
const { buildGraph, prepare, findRoute, pack, unpack } = await load('walk-graph');

const kx = 111320 * Math.cos((lat0 * Math.PI) / 180);
const ky = 110574;
const half = miles * 1609.344;
const bounds = [lon0 - half / kx, lat0 - half / ky, lon0 + half / kx, lat0 + half / ky];
const xy = ([lon, lat]) => [(lon - lon0) * kx, (lat - lat0) * ky];

let ways = [];
let names = [];
const marks = [];
if (process.env.FAKE)
  ({ ways, names } = (await import(pathToFileURL(process.env.FAKE).href)).default(bounds));
else {
  const { readTile, tileX, tileY, Z } = await load('walk-tiles');
  const style = await (await fetch('https://tiles.openfreemap.org/styles/liberty')).json();
  const src = Object.values(style.sources).find((s) => s.type === 'vector' && s.url);
  const url = (await (await fetch(src.url)).json()).tiles[0];
  const jobs = [];
  for (let x = tileX(bounds[0]); x <= tileX(bounds[2]); x++)
    for (let y = tileY(bounds[3]); y <= tileY(bounds[1]); y++) jobs.push([x, y]);
  const worker = async () => {
    for (let j; (j = jobs.pop()); ) {
      const res = await fetch(url.replace('{z}', Z).replace('{x}', j[0]).replace('{y}', j[1]));
      if (res.ok && res.status !== 204) readTile(await res.arrayBuffer(), ...j, ways, names, marks);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}
let t = Date.now();
const graph = await buildGraph(ways, names, bounds, marks);
const saved = JSON.stringify(pack(graph));
// What the phone reads back must be exactly what was built.
if (JSON.stringify(unpack(JSON.parse(saved))) !== JSON.stringify(graph))
  throw new Error('saving and loading changed the streets');
const g = prepare(graph);
console.log(
  `${ways.length} lines, ${graph.lon.length} points, ${graph.a.length} edges, ${(saved.length / 1e6).toFixed(1)} MB saved (${(JSON.stringify(graph).length / 1e6).toFixed(1)} MB plain), built in ${Date.now() - t} ms`,
);

// The same walks every time, so runs can be compared.
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const spot = () => [
  bounds[0] + (0.1 + 0.8 * rand()) * (bounds[2] - bounds[0]),
  bounds[1] + (0.1 + 0.8 * rand()) * (bounds[3] - bounds[1]),
];

/** The spot this many meters along a line, going forward from its start. */
const along = (pts, m) => {
  m = Math.max(0, m);
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (m <= d && d)
      return [0, 1].map((k) => pts[i - 1][k] + ((pts[i][k] - pts[i - 1][k]) * m) / d);
    m -= d;
  }
  return pts[pts.length - 1];
};
const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const turn = (a, b) => ((((b - a) * 180) / Math.PI + 540) % 360) - 180;

let copies = 0;
let ok = 0,
  none = 0,
  turns = 0,
  wrong = 0,
  backs = 0,
  long = 0,
  tied = 0;
const show = { wrong: [], backs: [], long: [] };
t = Date.now();
for (let n = 0; n < walks; n++) {
  const from = spot();
  const to = spot();
  const r = findRoute(g, from, to);
  if (!r) {
    none++;
    continue;
  }
  ok++;
  const where = `${from.map((v) => v.toFixed(5))} to ${to.map((v) => v.toFixed(5))}`;
  const pts = r.line.slice(1, -1).map(xy);
  const [ax, ay] = pts[0];
  const [bx, by] = pts[pts.length - 1];
  const block = Math.abs(ax - bx) + Math.abs(ay - by);
  const len = r.meters - r.offStart - r.offEnd;
  if (block > 400 && len > block * 1.5) {
    long++;
    show.long.push(`${where}: ${Math.round(len)} m for ${Math.round(block)} m`);
  }
  let at = 0;
  r.steps.forEach((st, i) => {
    if (i) {
      const c = along(pts, at);
      // A corner can be spread over a short crossing, so look a little further out than the app.
      const d = turn(angle(along(pts, at - 20), c), angle(c, along(pts, at + 20)));
      const wide = turn(
        angle(along(pts, at - 45), along(pts, at - 20)),
        angle(along(pts, at + 5), along(pts, at + 30)),
      );
      if (/^Turn around/.test(st.text)) {
        backs++;
        // How far the way out and the way back run on top of each other. A ramp or a switchback
        // opens up at once; a long overlap means two copies of one path that were never joined.
        let same = 0;
        while (same < 500) {
          const [ox, oy] = along(pts, at - same - 5);
          const [ix, iy] = along(pts, at + same + 5);
          if (at - same - 5 < 0 || Math.hypot(ox - ix, oy - iy) > 5) break;
          same += 5;
        }
        if (same >= 20) copies++;
        const spotAt = [c[0] / kx + lon0, c[1] / ky + lat0].map((v) => v.toFixed(5));
        show.backs.push([same, `${st.text}, at ${spotAt}, same line for ${same} m (${where})`]);
      } else if (/ (left|right) onto/.test(st.text)) {
        turns++;
        const says = / left onto/.test(st.text) ? 1 : -1;
        if (d * says < -15 && wide * says < -15) {
          wrong++;
          show.wrong.push(`${where}: "${st.text}" but the line turns ${Math.round(d)}`);
        } else if (d * says < -15) tied++;
      }
    }
    at += st.meters;
  });
}
console.log(`${ok} walks (${none} with no way), ${((Date.now() - t) / walks).toFixed(0)} ms each`);
console.log(
  `${turns} turns: ${wrong} say the wrong side, ${tied} unclear. ${backs} double back, ${copies} of them on top of the same line. ${long} much longer than the blocks.`,
);
show.backs = show.backs.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
for (const k in show) for (const l of show[k].slice(0, 14)) console.log(`  ${k}: ${l}`);
