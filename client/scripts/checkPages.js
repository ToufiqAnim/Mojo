/**
 * Safety check: every page that App.jsx loads on demand must exist, be non-empty and have a default export.
 * (An empty page file is valid JavaScript, so the lint and the build do NOT catch it; the page just comes up blank.)
 *
 *   npm run check:pages
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';

const root = resolve(import.meta.dirname, '..');
const app = readFileSync(resolve(root, 'src/App.jsx'), 'utf8');

// Matches: lazy(() => import('@/pages/ShopPage'))
const targets = [...app.matchAll(/import\('@\/([^']+)'\)/g)].map((m) => m[1]);
let problems = 0;

for (const target of targets) {
  const file = ['.jsx', '.js'].map((ext) => resolve(root, 'src', target + ext)).find((p) => existsSync(p));
  if (!file) {
    console.error(`✖ ${target}: file not found`);
    problems++;
    continue;
  }
  const source = readFileSync(file, 'utf8');
  if (source.trim().length === 0) {
    console.error(`✖ ${target}: the file is EMPTY`);
    problems++;
  } else if (!/export\s+default\s/.test(source)) {
    console.error(`✖ ${target}: no default export (the page would not render)`);
    problems++;
  }
}

if (problems) {
  console.error(`\n${problems} page problem(s) found.`);
  process.exit(1);
}
console.log(`✔ all ${targets.length} lazy-loaded pages exist, are non-empty and have a default export`);
