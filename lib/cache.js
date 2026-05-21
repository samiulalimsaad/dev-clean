import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CACHE_DIR = path.join(os.homedir(), '.cache', 'dev-clean');
const CACHE_FILE = path.join(CACHE_DIR, 'scan-cache.json');
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

let store = null;
let dirty = false;

async function load() {
  if (store) return store;
  try {
    const raw = await fs.readFile(CACHE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    store = parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    store = {};
  }
  return store;
}

export async function get(absPath, mtimeMs) {
  const s = await load();
  const entry = s[absPath];
  if (!entry) return null;
  if (entry.mtimeMs !== mtimeMs) return null;
  if (Date.now() - entry.ts > MAX_AGE_MS) return null;
  return entry.size;
}

export async function set(absPath, mtimeMs, size) {
  const s = await load();
  s[absPath] = { mtimeMs, size, ts: Date.now() };
  dirty = true;
}

export async function flush() {
  if (!dirty || !store) return;
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(CACHE_FILE, JSON.stringify(store), 'utf8');
    dirty = false;
  } catch {
    // tolerate cache write failure
  }
}

export function cacheFilePath() {
  return CACHE_FILE;
}
