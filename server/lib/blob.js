import { createHash } from 'node:crypto';
// Small helpers over the private Vercel Blob store, shared by the api/ routes.
import { get, put } from '@vercel/blob';

export async function readText(path) {
  const r = await get(path, { access: 'private', useCache: false });
  if (!r) return null;
  return new Response(r.stream).text();
}

export async function readJson(path) {
  const t = await readText(path);
  return t == null ? null : JSON.parse(t);
}

export const writeJson = (path, value) =>
  put(path, JSON.stringify(value), {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
  });

// Creates `path` only if it doesn't exist yet. True = it's ours.
export async function claim(path, body) {
  try {
    await put(path, body, { access: 'private', allowOverwrite: false, addRandomSuffix: false });
    return true;
  } catch (e) {
    if (/exist/i.test(String(e?.message))) return false;
    throw e;
  }
}

export const ID_OK = /^[a-zA-Z0-9-]{16,64}$/;
// RevenueCat ids: "$RCAnonymousID:<hex>" or our own. Used in blob paths, so keep it tight.
export const RC_OK = /^[$a-zA-Z0-9:_.-]{8,100}$/;
export const CODE_OK = /^[A-Z0-9]{6,64}$/;
/** A safe file name for any id (RevenueCat ids hold "$" and ":"). Same id, same name. */
export const key = (s) => createHash('sha256').update(`last-app:${s}`).digest('hex').slice(0, 32);
