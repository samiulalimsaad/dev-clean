import chalk from 'chalk';
import { CATEGORIES, CATEGORY_LABELS } from './categories.js';

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

export function humanSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < UNITS.length - 1) {
    n /= 1024;
    i++;
  }
  const decimals = i >= 3 ? 2 : i === 2 ? 1 : 0;
  return `${n.toFixed(decimals)} ${UNITS[i]}`;
}

export function groupResults(results) {
  const groups = {};
  for (const cat of Object.keys(CATEGORIES)) groups[cat] = [];
  for (const r of results) groups[r.category].push(r);
  for (const cat of Object.keys(groups)) {
    groups[cat].sort((a, b) => b.size - a.size);
  }
  return groups;
}

export function renderGrouped(results) {
  const groups = groupResults(results);
  const widest = Math.max(8, ...results.map((r) => humanSize(r.size).length));
  const lines = [];
  for (const cat of Object.keys(CATEGORIES)) {
    const rows = groups[cat];
    if (rows.length === 0) continue;
    lines.push(chalk.bold.cyan(`\n${CATEGORY_LABELS[cat]}`));
    for (const r of rows) {
      const size = humanSize(r.size).padStart(widest);
      lines.push(`  ${chalk.yellow(size)}  ${r.path}`);
    }
  }
  return lines.join('\n');
}

export function renderTotal(bytes) {
  return chalk.bold.green(`\nTotal reclaimable: ${humanSize(bytes)}`);
}
