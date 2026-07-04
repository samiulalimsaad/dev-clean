# dev-clean

Cross-platform CLI that scans a project tree, lists dev junk directories with their disk usage, and safely deletes them after confirmation.

Targets `node_modules`, `.next`, `.turbo`, `.cache`, `dist`, `build`, `coverage`, `.nuxt`, `.svelte-kit`, `.vercel`, framework caches, and more.

## Install

```bash
bun install
```

Run from source:

```bash
bun run clean --path . --dry-run
```

Compile a standalone executable:

```bash
bun run build
```

The compiled binary is written to `dist/dev-clean` on macOS/Linux or `dist/dev-clean.exe` on Windows. You can copy that file into any directory on the same OS and run it directly.

Optional npm package install:

```bash
npm install -g @samiulalimsaad/dev-clean
```

## Usage

```bash
dev-clean [options]
```

### Options

| Flag           | Description                                   |
|----------------|-----------------------------------------------|
| `--path <dir>` | Base scan directory (default: cwd)            |
| `--dry-run`    | Show what would be deleted; do not delete     |
| `--yes`        | Skip confirmation prompt (CI mode)            |
| `--json`       | Output results as JSON                        |
| `--no-cache`   | Disable size cache                            |
| `-h, --help`   | Show help                                     |

### Examples

Audit a project tree without deleting anything:

```bash
dev-clean --path ~/projects --dry-run
```

Clean current directory with confirmation:

```bash
dev-clean
```

CI / scripted use:

```bash
dev-clean --path ./repo --yes
```

Machine-readable output:

```bash
dev-clean --path ./repo --json
```

## What it detects

**Node / JS:** `node_modules`, `.next`, `.turbo`, `.cache`, `.parcel-cache`, `.vite`, `.swc`, `.eslintcache`, `.npm`, `.yarn`, `.pnpm-store`

**Build:** `dist`, `build`, `out`, `coverage`, `.nyc_output`

**Framework cache:** `.nuxt`, `.output`, `.angular`, `.svelte-kit`, `.vercel`, `.webpack`, `.storybook`

**Temp:** `tmp`, `temp`

## Safety

- Never deletes without confirmation (unless `--yes`)
- `--dry-run` for safe preview
- Skips `.git` directories
- Skips symlinks (never follows or deletes them)
- Tolerates permission errors

> ⚠️ `dist`, `build`, `temp`, `tmp` are matched by name. They can collide with real source folders or PHP `vendor/*/dist` output. Run `--dry-run` first.

## Performance

- Bounded-concurrency parallel directory walk
- Skips recursing into matched targets (no nested `node_modules` walk)
- Caches size calculations at `~/.cache/dev-clean/scan-cache.json` (7-day TTL, invalidated by mtime)

## Requirements

Bun >= 1.1 for development/builds. Compiled binaries work standalone on the OS they were built for.

## License

MIT


