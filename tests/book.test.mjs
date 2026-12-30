import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { renderBook } from '../src/template.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const html = read('index.html');
const count = (pattern) => [...html.matchAll(pattern)].length;
const masterKeys = [
  'theo', 'steipete', 'dhh', 'addyosmani', 'brunovolpato', 'emilkowalski',
  'poteto', 'tibo', 'dexhorthy', 'mattpocock', 'voxyz', 'steveruizok',
  'boris', 'catwu', 'thariq', 'coreyganim', 'davidattisaas', 'rileybrown',
  'karpathy', 'kazik', 'emollick', 'baoyu', 'guizang', 'janestreet', 'alexalbert',
];

test('generated index.html matches src/ byte-for-byte', () => {
  assert.equal(html, renderBook(root), 'index.html is out of date with src/; run npm run build');
});

test('the book is one cover, one directory and 25 one-master leaves', () => {
  const leaves = [...html.matchAll(/<section class="leaf[^"]*" id="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(leaves, ['cover', 'directory', ...masterKeys]);
  assert.equal(count(/<section class="leaf master-leaf"/g), 25);
  assert.equal(count(/<section class="leaf editorial-leaf"/g), 1);
  assert.equal(count(/<section class="leaf cover-leaf"/g), 1);
  assert.equal(count(/<article class="prompt(?:\s+is-folded)?"/g), 81);
  assert.equal(count(/class="master-dossier"/g), 25);
  assert.equal(count(/class="page-scroll[^"]*" tabindex="-1"/g), 27);
});

test('the cover keeps its streamlined copy, volume guide and centered primary CTA', () => {
  assert.match(html, /<h1 id="book-title" data-en="Kuihua Baodian">葵花宝典<\/h1>/);
  assert.match(html, /<p class="cover-meta" data-en="25 Masters · 81 Prompts · Bilingual">25 位宗师 · 81 式秘技 · 中英对照<\/p>/);
  assert.doesNotMatch(html, /class="cover-sub"/);
  const cards = [...html.matchAll(/class="volume-card"[^>]*>([\s\S]*?)<\/a>/g)].map((match) => match[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  assert.equal(cards.length, 4);
  assert.match(cards[0], /工程交付/);
  assert.match(cards[0], /6 位 · 23 式/);
  assert.match(cards[1], /上下文与验证/);
  assert.match(cards[1], /6 位 · 21 式/);
  assert.match(cards[2], /产品与协作/);
  assert.match(cards[2], /6 位 · 14 式/);
  assert.match(cards[3], /知识与表达/);
  assert.match(cards[3], /7 位 · 23 式/);
  const tools = html.match(/<div class="cover-tools">[\s\S]*?<\/div>/)[0];
  assert.deepEqual([...tools.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map((match) => match[1].trim()), ['宗师名录', '开卷研读', '检索全书']);
  assert.match(html, /<button class="front-link" type="button" data-goto="directory" data-en="Directory">宗师名录<\/button>/);
  assert.match(html, /<button class="open-book" type="button" data-goto="theo" data-en="Open Book">开卷研读<\/button>/);
  assert.match(html, /<button class="search-link" id="open-search" type="button" data-open-search data-en="Search">检索全书<\/button>/);
  assert.match(html, /Equal outer widths keep the centered Open Book CTA on the page axis/);
  assert.match(html, /\.cover-tools \.front-link, \.cover-tools \.search-link \{ min-width: 124px; \}/);
  assert.match(html, /\.book\[data-lang="en"\] \.cover-tools \.front-link,\s*\.book\[data-lang="en"\] \.cover-tools \.search-link \{ min-width: 132px; \}/);
});

test('every prompt has both languages, original tags, copy choices, date, source and unified footer signal', () => {
  assert.equal(count(/<article class="prompt(?:\s+is-folded)?"/g), 81);
  assert.equal(count(/class="body zh"/g), 81);
  assert.equal(count(/class="body en"/g), 81);
  assert.equal(count(/class="lang-tag is-orig"[^>]*>原文<\/span>/g), 81);
  assert.equal(count(/class="copy-btn"/g), 81);
  assert.equal(count(/class="copy-menu"/g), 81);
  assert.equal(count(/class="copy-option"/g), 162);
  assert.equal(count(/<time datetime="\d{4}-\d{2}-\d{2}">/g), 81);
  assert.equal(count(/class="prompt-foot"/g), 81);
  assert.equal(count(/class="prompt-note"/g), 54);
  assert.equal(count(/class="prompt-signal"/g), 81);
  assert.equal(count(/class="prompt-recent"/g), 67);
  assert.equal(count(/class="prompt-warning"/g), 1);
  assert.equal(count(/class="prompt-fold-btn"/g), 5);
  assert.equal(count(/data-copy-lang="zh"/g), 81);
  assert.equal(count(/data-copy-lang="en"/g), 81);
  assert.doesNotMatch(html, /发布于 <time/);
  assert.equal(new Set([...html.matchAll(/id="(prompt-[^"]+)"/g)].map((match) => match[1])).size, 81);
  assert.equal(new Set([...html.matchAll(/id="(copy-btn-[^"]+)"/g)].map((match) => match[1])).size, 81);
});

test('dossiers, in-page nav, directory, trends and authority voices are streamlined and intact', () => {
  assert.equal(count(/class="master-dossier"/g), 25);
  assert.equal(count(/class="dossier-principles"/g), 25);
  assert.equal(count(/class="dossier-bio"/g), 25);
  assert.equal(count(/class="dossier-school"/g), 25);
  assert.equal(count(/class="dossier-count"/g), 25);
  assert.doesNotMatch(html, /class="origin-note"|class="dossier-label"|class="dossier-recent"/);
  assert.doesNotMatch(html, /class="directory-kicker"|class="directory-lead"|class="trend-kicker"|class="search-kicker"/);
  assert.equal(count(/class="moves-nav"/g), 16);
  assert.equal(count(/class="move-jump"/g), 72);
  assert.match(html, /class="moves-nav-label" data-en="Moves">招式目录</);
  assert.doesNotMatch(html, /本页招式/);
  assert.equal(count(/class="directory-item"/g), 25);
  assert.equal(count(/class="trend-card"/g), 5);
  assert.equal(count(/class="voice-item"/g), 6);
  assert.equal(count(/class="leaf editorial-leaf" id="directory"/g), 1);
  assert.equal(count(/id="home-page"/g), 1);
  assert.equal(count(/id="back-top"/g), 1);
  assert.ok(html.indexOf('class="directory-groups"') < html.indexOf('class="trend-board"'), 'directory names precede the trend board');
  assert.match(html, /Anthropic 官方文档/);
  assert.match(html, /OpenAI 开发者体验/);
  assert.match(html, /Google DeepMind/);
  assert.match(html, /Microsoft Research/);
});

test('English locale has 100% parity and no leaked CJK text in data-en attributes', () => {
  const book = JSON.parse(read('src/data/book.json'));
  const enBook = JSON.parse(read('src/data/en/book.json'));
  assert.equal(Object.keys(enBook.volumes).length, book.volumes.length);
  assert.equal(Object.keys(enBook.trends).length, book.trends.length);
  assert.equal(enBook.voices.length, book.voices.length);

  for (const vol of book.volumes) {
    const masters = JSON.parse(read(`src/data/masters/${vol.file}`));
    const enMasters = JSON.parse(read(`src/data/en/${vol.file}`));
    assert.equal(Object.keys(enMasters).length, masters.length);
    for (const m of masters) {
      const em = enMasters[m.id];
      assert.ok(em, `missing en master ${m.id}`);
      assert.equal(em.bio.length, m.bio.length);
      assert.equal(em.principles.length, m.principles.length);
      assert.equal(Boolean(em.quote), Boolean(m.quote));
      assert.equal(Object.keys(em.moves).length, m.moves.length);
      for (const mv of m.moves) {
        assert.ok(em.moves[mv.id]?.title, `missing en title for ${mv.id}`);
        if (mv.note) assert.ok(em.moves[mv.id]?.note, `missing en note for ${mv.id}`);
      }
    }
  }

  const allowedNames = /数字生命卡兹克|宝玉的分享|宝玉|歸藏|AIZ小朱/g;
  const attrRe = /\bdata-en(?:-(?:aria|placeholder|title))?="([^"]*)"/g;
  const leaked = [];
  for (const match of html.matchAll(attrRe)) {
    const cleaned = match[1].replace(allowedNames, '');
    if (/[\u4e00-\u9fff]/.test(cleaned)) leaked.push(match[1].slice(0, 80));
  }
  assert.deepEqual(leaked, [], `unexpected CJK in data-en attributes: ${JSON.stringify(leaked)}`);
});

test('browser tab titles put the book name first in both languages', () => {
  assert.match(html, /isEn \? `Kuihua Baodian · \$\{page\.dataset\.titleEn \|\| page\.dataset\.title\}` : `葵花宝典 · \$\{page\.dataset\.title\}`/);
  assert.match(html, /<title>葵花宝典 · 群侠心法录<\/title>/);
  assert.match(html, /data-tab-title="葵花宝典 · 群侠心法录"/);
  assert.match(html, /data-tab-title-en="Kuihua Baodian · The Sunflower Manual"/);
  assert.match(html, /data-title="Thibault Sottiaux"/);
  assert.match(html, /data-title-en="Kazik"/);
});

test('the approved silent UI, token-based language fonts, and clean CSS are preserved', () => {
  assert.equal(count(/<use href="#i-arrow-(?:left|right)"/g), 0);
  assert.equal(count(/<symbol id="i-arrow-(?:left|right)"/g), 0);
  assert.equal(count(/class="creed-tag" data-en="Creed">心法</g), 25);
  assert.doesNotMatch(html, /\.cover-roster\b/);
  assert.match(html, /html\[lang="en"\] \{\s*--font-serif: var\(--font-english\);\s*\}/);
  assert.match(html, /id="book" data-page="cover" data-lang="zh"/);
  assert.match(html, /id="lang-switch"/);
  assert.match(html, /data-lang-choice="zh" aria-pressed="true"/);
  assert.match(html, /data-lang-choice="en" lang="en" aria-pressed="false"/);
  assert.match(html, /\.book\[data-page="cover"\] \.book-bar \.bar-start,\s*\.book\[data-page="cover"\] \.book-bar \.page-btn \{ display: none; \}/);
  assert.match(html, /scrollbar-width: none !important/);
  assert.match(html, /\.page-scroll::-webkit-scrollbar/);
  assert.match(html, /\.moves-nav-list::-webkit-scrollbar/);
  assert.match(html, /\.search-results::-webkit-scrollbar/);
  assert.match(html, /id="bar-search"[^>]*data-open-search/);
  assert.doesNotMatch(html, /text-decoration-style:\s*dotted/);
  assert.doesNotMatch(html, /dataset\.enHtml|innerHTML/);
});

test('attribution corrections, clipboard hygiene and editorial cleanup are not lost', () => {
  assert.match(html, /由卡兹克与 AIZ小朱共同署名/);
  assert.match(html, /本条属团队整理/);
  assert.doesNotMatch(html, /入册时请标|建议长文折叠|本轮未抓取|多位 AI 作者误记|本页十条来自/);
  assert.doesNotMatch(html, /David Attia(?!s)/);
  assert.doesNotMatch(html, /PRE 1，4,328|PRE 2，935|\*The Peach Blossom Spring\*|\*Life Meaning Design\*/);
  assert.match(html, /概念来自 poteto/);
  assert.match(html, /改编自 lauren（@poteto/);
  assert.match(html, /不是心理咨询/);
  assert.match(html, /Thibault Sottiaux/);
  assert.doesNotMatch(html, /Thibault “Tibo” Sottiaux/);
  assert.match(html, /Anthropic 研究员 · Inside Anthropic 播客主持人/);
  assert.doesNotMatch(html, /Anthropic 预训练团队/);
});

test('the book is self-contained and has a centered branded favicon', () => {
  const favicon = read('favicon.svg');
  assert.match(html, /<link rel="icon" href="\.\/favicon\.svg" type="image\/svg\+xml">/);
  assert.match(html, /<meta name="version" content="0\.1\.1">/);
  assert.match(html, /<link rel="canonical" href="https:\/\/redheartsecretman\.github\.io\/kuihua-baodian\/">/);
  assert.match(html, /property="og:title" content="葵花宝典 · 群侠心法录"/);
  assert.match(html, /property="og:image" content="https:\/\/redheartsecretman\.github\.io\/kuihua-baodian\/docs\/preview\.jpg"/);
  assert.match(favicon, /<svg[^>]*viewBox="0 0 64 64"/);
  assert.match(favicon, /#982f22/i);
  assert.match(favicon, /#f7dc99/i);
  assert.doesNotMatch(favicon, /translate\(0 3\)/);
  assert.ok(statSync(new URL('../favicon.svg', import.meta.url)).size > 800);
  assert.equal(count(/<script[^>]+src=/g), 0);
  assert.equal(count(/<link[^>]+rel="stylesheet"/g), 0);
  assert.equal(count(/<img\b/g), 0);
  assert.doesNotMatch(html, /fonts\.googleapis\.com|@import\s+url\(|url\(["']?https?:/i);
  assert.equal(count(/\{\{(?:PERSON|ACCOUNT|SECRET)_|@@[A-Z_]+@@/g), 0);
});

test('self-hosted fonts, licences page and 100% CJK charset coverage are present', () => {
  for (const rel of [
    'licenses.html',
    'fonts/stix-two-text-latin.woff2',
    'fonts/stix-two-text-italic-latin.woff2',
    'fonts/lxgw-neo-zhisong-400.woff2',
    'fonts/OFL-STIXTwoText.txt',
    'fonts/LICENSE-LXGWNeoZhiSong.txt',
    'fonts/charset.txt',
  ]) {
    assert.ok(statSync(new URL(`../${rel}`, import.meta.url)).size > 100, `missing or empty ${rel}`);
  }
  const charset = new Set([...read('fonts/charset.txt')]);
  const missing = new Set();
  for (const page of [html, read('licenses.html')]) {
    const visible = page
      .replace(/<style[\s\S]*?<\/style>/g, '')
      .replace(/<script[\s\S]*?<\/script>/g, '')
      .replace(/<[^>]+>/g, ' ');
    for (const ch of visible) {
      if (/[\u4e00-\u9fff]/.test(ch) && !charset.has(ch)) missing.add(ch);
    }
  }
  assert.deepEqual([...missing], [], `CJK chars missing from fonts/charset.txt: ${[...missing].join('')}`);
  assert.match(html, /rel="preload" as="font" type="font\/woff2" href="\.\/fonts\/stix-two-text-latin\.woff2"/);
  assert.match(html, /rel="preload" as="font" type="font\/woff2" href="\.\/fonts\/lxgw-neo-zhisong-400\.woff2"/);
  assert.doesNotMatch(html, /rel="preload"[^>]*stix-two-text-italic-latin\.woff2/);
  assert.doesNotMatch(read('licenses.html'), /rel="preload"[^>]*stix-two-text-italic-latin\.woff2/);
  assert.match(html, /--font-cjk: "LXGW Neo ZhiSong", "STIX Two Text", "LXGW Fallback", "STIX Fallback"/);
  assert.match(html, /font-display: fallback;/);
  assert.doesNotMatch(html, /font-display: swap;/);
  assert.doesNotMatch(read('licenses.html'), /font-display: swap;/);
  assert.match(html, /font-family: "STIX Fallback";/);
  assert.match(html, /font-family: "LXGW Fallback";/);
  assert.match(html, /ascent-override: 86%;\s*descent-override: 22%;\s*line-gap-override: 0%;/);
  assert.match(html, /ascent-override: 95%;\s*descent-override: 19%;\s*line-gap-override: 0%;/);
  assert.match(html, /unicode-range: U\+0020,/);
  assert.match(html, /href="\.\/licenses\.html"/);
  assert.doesNotMatch(html, /voice-dot|translateY\(-1\.5px\)/);

  const normalizeFontFaces = (css) => [...css.matchAll(/@font-face\s*\{[^}]*\}/g)]
    .map((m) => m[0].replaceAll("'", '"').replace(/\s+/g, ' ').trim());
  const tokensFaces = normalizeFontFaces(read('src/styles/tokens.css'));
  const licFaces = normalizeFontFaces(read('licenses.html'));
  assert.equal(tokensFaces.length, 6);
  assert.deepEqual(licFaces, tokensFaces, 'licenses.html @font-face rules drifted from src/styles/tokens.css');

  assert.doesNotMatch(html, /padding-top:\s*1\.5px|padding:\s*1\.5px|top:\s*0\.75px/);
  assert.doesNotMatch(html, /&amp;lt;|&amp;gt;/);
  assert.match(html, /&lt;important if&gt;/);
  assert.match(html, /@&lt;你的用户名&gt;/);
});
