import { promises as fs } from 'node:fs';
import path from 'node:path';
import { TARGETS, IGNORE_WALK } from './categories.js';
import * as cache from './cache.js';

async function drainQueue(queue, concurrency, processOne) {
  let inflight = 0;
  let done;
  const finished = new Promise((r) => (done = r));

  const pump = () => {
    if (queue.length === 0 && inflight === 0) {
      done();
      return;
    }
    while (inflight < concurrency && queue.length > 0) {
      const item = queue.shift();
      inflight++;
      Promise.resolve()
        .then(() => processOne(item))
        .catch(() => {})
        .finally(() => {
          inflight--;
          pump();
        });
    }
  };

  pump();
  await finished;
}

export async function walk(root, { concurrency = 16 } = {}) {
  const seen = new Set();
  const results = [];
  const queue = [path.resolve(root)];

  await drainQueue(queue, concurrency, async (dir) => {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      if (ent.isSymbolicLink()) continue;
      if (!ent.isDirectory()) continue;
      const name = ent.name;
      if (IGNORE_WALK.has(name)) continue;
      const full = path.join(dir, name);
      if (TARGETS.has(name)) {
        if (seen.has(full)) continue;
        seen.add(full);
        results.push({ path: full, name, category: TARGETS.get(name) });
        continue;
      }
      queue.push(full);
    }
  });

  return results;
}

export async function sizeOf(target, { concurrency = 32, useCache = true } = {}) {
  let rootStat;
  try {
    rootStat = await fs.lstat(target);
  } catch {
    return 0;
  }
  if (rootStat.isSymbolicLink()) return 0;
  if (rootStat.isFile()) return rootStat.size;
  if (!rootStat.isDirectory()) return 0;

  if (useCache) {
    const hit = await cache.get(target, rootStat.mtimeMs);
    if (hit != null) return hit;
  }

  let total = 0;
  const queue = [target];

  await drainQueue(queue, concurrency, async (dir) => {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      if (ent.isSymbolicLink()) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        queue.push(full);
      } else if (ent.isFile()) {
        try {
          const st = await fs.lstat(full);
          total += st.size;
        } catch {
          /* skip */
        }
      }
    }
  });

  if (useCache) await cache.set(target, rootStat.mtimeMs, total);
  return total;
}

export async function remove(target) {
  try {
    await fs.rm(target, { recursive: true, force: true });
    return { path: target, ok: true };
  } catch (error) {
    return { path: target, ok: false, error: error.message };
  }
}
