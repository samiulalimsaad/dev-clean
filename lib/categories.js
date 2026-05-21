export const CATEGORIES = {
  node: [
    'node_modules',
    '.next',
    '.turbo',
    '.cache',
    '.parcel-cache',
    '.vite',
    '.swc',
    '.eslintcache',
    '.npm',
    '.yarn',
    '.pnpm-store',
  ],
  build: ['dist', 'build', 'out', 'coverage', '.nyc_output'],
  framework: [
    '.nuxt',
    '.output',
    '.angular',
    '.svelte-kit',
    '.vercel',
    '.webpack',
    '.storybook',
  ],
  temp: ['tmp', 'temp'],
};

export const CATEGORY_LABELS = {
  node: 'Node / JS',
  build: 'Build output',
  framework: 'Framework cache',
  temp: 'Temp',
};

export const TARGETS = new Map();
for (const [cat, names] of Object.entries(CATEGORIES)) {
  for (const name of names) TARGETS.set(name, cat);
}

export const IGNORE_WALK = new Set(['.git']);
