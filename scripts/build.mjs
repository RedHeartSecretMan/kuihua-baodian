import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderBook } from '../src/template.mjs';

const rootDir = fileURLToPath(new URL('..', import.meta.url));
const outPath = path.join(rootDir, 'index.html');
const checkOnly = process.argv.includes('--check');

const generated = renderBook(rootDir);

if (checkOnly) {
  const current = readFileSync(outPath, 'utf8');
  if (current !== generated) {
    console.error('index.html is out of date with src/. Run `node scripts/build.mjs` and commit the result.');
    process.exit(1);
  }
  console.log('Build check passed: index.html matches src/.');
} else {
  writeFileSync(outPath, generated, 'utf8');
  console.log(`Built index.html (${Buffer.byteLength(generated, 'utf8').toLocaleString()} bytes).`);
}
