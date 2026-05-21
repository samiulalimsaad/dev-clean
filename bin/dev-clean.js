#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import { confirm } from '@inquirer/prompts';
import path from 'node:path';
import { promises as fs } from 'node:fs';
import { walk, sizeOf, remove } from '../lib/scanner.js';
import * as cache from '../lib/cache.js';
import { humanSize, renderGrouped, renderTotal } from '../lib/format.js';

const program = new Command();

program
  .name('dev-clean')
  .description('Safely scan and remove dev junk dirs (node_modules, caches, builds).')
  .option('--path <dir>', 'base scan directory', process.cwd())
  .option('--dry-run', 'show what would be deleted; do not delete', false)
  .option('--yes', 'skip confirmation prompt', false)
  .option('--json', 'output results as JSON', false)
  .option('--no-cache', 'disable size cache')
  .parse(process.argv);

const opts = program.opts();

async function main() {
  const root = path.resolve(opts.path);

  try {
    const st = await fs.stat(root);
    if (!st.isDirectory()) {
      console.error(chalk.red(`Error: ${root} is not a directory`));
      process.exit(1);
    }
  } catch (e) {
    console.error(chalk.red(`Error: cannot access ${root}: ${e.message}`));
    process.exit(1);
  }

  if (!opts.json) {
    console.log(chalk.bold(`\n🔍 Scanning ${root}...`));
  }

  const useCache = opts.cache !== false;
  const found = await walk(root);

  const sized = await Promise.all(
    found.map(async (r) => ({
      ...r,
      size: await sizeOf(r.path, { useCache }),
    })),
  );

  const totalBytes = sized.reduce((s, r) => s + r.size, 0);

  if (opts.json) {
    process.stdout.write(
      JSON.stringify(
        {
          root,
          dryRun: !!opts.dryRun,
          items: sized.map((r) => ({
            path: r.path,
            name: r.name,
            category: r.category,
            size: r.size,
          })),
          totalBytes,
        },
        null,
        2,
      ) + '\n',
    );
    await cache.flush();
    return;
  }

  if (sized.length === 0) {
    console.log(chalk.green('\n✓ Nothing to clean.'));
    await cache.flush();
    return;
  }

  console.log('\n🧹 Found directories:');
  console.log(renderGrouped(sized));
  console.log(renderTotal(totalBytes));

  if (opts.dryRun) {
    console.log(chalk.dim('\nDry run — no files deleted.'));
    await cache.flush();
    return;
  }

  let ok = opts.yes;
  if (!ok) {
    try {
      ok = await confirm({
        message: `Delete ${sized.length} director${sized.length === 1 ? 'y' : 'ies'} (${humanSize(totalBytes)})?`,
        default: false,
      });
    } catch {
      ok = false;
    }
  }
  if (!ok) {
    console.log(chalk.yellow('Aborted.'));
    await cache.flush();
    return;
  }

  let freed = 0;
  let failed = 0;
  for (const r of sized) {
    const res = await remove(r.path);
    if (res.ok) {
      freed += r.size;
      console.log(chalk.green(`✔ deleted`) + `  ${r.path}`);
    } else {
      failed++;
      console.log(chalk.red(`✖ failed `) + `  ${r.path}  ${chalk.dim(res.error)}`);
    }
  }
  console.log(
    chalk.bold(`\nReclaimed ${humanSize(freed)}${failed ? chalk.red(`  (${failed} failed)`) : ''}.`),
  );
  await cache.flush();
}

main().catch((e) => {
  console.error(chalk.red(`Fatal: ${e.message}`));
  process.exit(1);
});
