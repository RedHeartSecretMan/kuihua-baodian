import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('..', import.meta.url));
const fontsDir = path.join(rootDir, 'fonts');
const outWoff2 = path.join(fontsDir, 'lxgw-neo-zhisong-400.woff2');
const outCharset = path.join(fontsDir, 'charset.txt');
const sourceFont = process.argv[2] || process.env.LXGW_SOURCE_TTF;

if (!sourceFont || !existsSync(sourceFont)) {
  console.error('Usage: node scripts/subset-fonts.mjs <path-to-LXGWNeoZhiSong.ttf>');
  console.error('Download from https://github.com/lxgw/LxgwNeoZhiSong/releases/latest');
  process.exit(1);
}

const files = [
  path.join(rootDir, 'src/template.mjs'),
  path.join(rootDir, 'licenses.html'),
  path.join(rootDir, 'src/data/book.json'),
  path.join(rootDir, 'src/data/en/book.json'),
];

for (const dir of ['src/data/masters', 'src/data/en', 'src/scripts']) {
  const full = path.join(rootDir, dir);
  for (const name of readdirSync(full)) {
    if (name.endsWith('.json') || name.endsWith('.js')) files.push(path.join(full, name));
  }
}

const extraChars = '零壹贰叁肆伍陆柒捌玖拾·—–…“”‘’（），。：；！？《》【】、★✅→←↑↓×÷±¥€$%&@#';
const charSet = new Set([...extraChars]);

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp > 0x7f) charSet.add(ch);
  }
}

// Include printable ASCII punctuation/digits so mixed runs never hit missing fallback glyphs if STIX is absent.
for (let cp = 0x20; cp <= 0x7e; cp += 1) {
  charSet.add(String.fromCodePoint(cp));
}

const sorted = [...charSet].sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
const charsetText = sorted.join('');
mkdirSync(fontsDir, { recursive: true });
writeFileSync(outCharset, `${charsetText}\n`, 'utf8');

execFileSync(
  'uvx',
  [
    '--from',
    'fonttools[woff]',
    'pyftsubset',
    sourceFont,
    `--text-file=${outCharset}`,
    '--flavor=woff2',
    '--layout-features=*',
    '--no-hinting',
    '--desubroutinize',
    `--output-file=${outWoff2}`,
  ],
  { stdio: 'inherit' },
);

console.log(
  `Wrote fonts/lxgw-neo-zhisong-400.woff2 (${statSync(outWoff2).size.toLocaleString()} bytes) covering ${sorted.length.toLocaleString()} chars.`,
);
