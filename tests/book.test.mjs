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

test('the cover keeps its approved copy, volume guide and aligned actions', () => {
  assert.match(html, /<p class="cover-sub">群侠 · 心法录<\/p>/);
  assert.match(html, /<p class="cover-meta">收录 贰拾伍 位宗师 · 捌拾壹 式秘技 · 中英对照<\/p>/);
  assert.match(html, /<h1 id="book-title">葵花宝典<\/h1>/);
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
  assert.deepEqual([...tools.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map((match) => match[1].trim()), ['开卷研读', '宗师名录', '检索全书']);
  assert.match(html, /<button class="open-book" type="button" data-goto="theo">开卷研读<\/button>/);
  assert.match(html, /<button class="front-link" type="button" data-goto="directory">宗师名录<\/button>/);
  assert.match(html, /<button class="search-link" id="open-search" type="button" data-open-search>检索全书<\/button>/);
  assert.match(html, /Equal outer widths keep the middle directory action on the page axis/);
  assert.match(html, /\.cover-tools \.open-book, \.cover-tools \.search-link \{ min-width: 124px; \}/);
  assert.match(html, /\.cover-tools \.open-book, \.cover-tools \.search-link \{ min-width: 102px;/);
  assert.match(html, /\.cover-tools \.open-book, \.cover-tools \.search-link \{ min-width: 90px;/);
});

test('every prompt has both languages, original tags, copy choices, date, source and unified footer signal', () => {
  assert.equal(count(/<article class="prompt(?:\s+is-folded)?"/g), 81);
  assert.equal(count(/class="body zh"/g), 81);
  assert.equal(count(/class="body en"/g), 81);
  assert.equal(count(/class="lang-tag is-orig">原文<\/span>/g), 81);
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
  assert.equal(new Set([...html.matchAll(/id="(prompt-[^"]+)"/g)].map((match) => match[1])).size, 81);
  assert.equal(new Set([...html.matchAll(/id="(copy-btn-[^"]+)"/g)].map((match) => match[1])).size, 81);
});

test('dossiers, in-page nav, directory, trends and authority voices are present', () => {
  assert.equal(count(/class="master-dossier"/g), 25);
  assert.equal(count(/class="dossier-principles"/g), 25);
  assert.equal(count(/class="dossier-bio"/g), 25);
  assert.equal(count(/class="moves-nav"/g), 16);
  assert.equal(count(/class="move-jump"/g), 72);
  assert.match(html, /class="moves-nav-label">招式目录</);
  assert.doesNotMatch(html, /本页招式/);
  assert.equal(count(/class="directory-item"/g), 25);
  assert.equal(count(/class="trend-card"/g), 5);
  assert.equal(count(/class="voice-item"/g), 6);
  assert.equal(count(/class="leaf editorial-leaf" id="directory"/g), 1);
  assert.equal(count(/id="back-top"/g), 1);
  assert.ok(html.indexOf('class="directory-groups"') < html.indexOf('class="trend-board"'), 'directory names precede the trend board');
  assert.match(html, /Anthropic 官方文档/);
  assert.match(html, /OpenAI 开发者体验/);
  assert.match(html, /Google DeepMind/);
  assert.match(html, /Microsoft Research/);
});

test('browser tab titles put the book name first', () => {
  assert.match(html, /document\.title = isCover \? coverTitle : `葵花宝典 · \$\{page\.dataset\.title\}`;/);
  assert.doesNotMatch(html, /\$\{page\.dataset\.title\} · 葵花宝典/);
  assert.match(html, /<title>葵花宝典 · 群侠心法录<\/title>/);
  assert.match(html, /const coverTitle = "葵花宝典 · 群侠心法录";/);
  assert.match(html, /data-title="Thibault Sottiaux"/);
});

test('the approved silent UI, grid axis geometry and clean CSS are preserved', () => {
  assert.equal(count(/<use href="#i-arrow-(?:left|right)"/g), 0);
  assert.equal(count(/<symbol id="i-arrow-(?:left|right)"/g), 0);
  assert.equal(count(/class="creed-tag">心法</g), 25);
  assert.doesNotMatch(html, /\.cover-roster\b/);
  assert.match(html, /id="book" data-page="cover" data-lang="zh"/);
  assert.match(html, /id="lang-switch"/);
  assert.match(html, /data-lang-choice="zh" aria-pressed="true"/);
  assert.match(html, /data-lang-choice="en" lang="en" aria-pressed="false"/);
  assert.match(html, /\.book\[data-page="cover"\] \.book-bar \{[^}]*justify-content: center;/);
  assert.match(html, /\.book\[data-page="cover"\] \.book-bar \.page-btn \{ display: none; \}/);
  assert.match(html, /scrollbar-width: none !important/);
  assert.match(html, /\.page-scroll::-webkit-scrollbar/);
  assert.match(html, /\.moves-nav-list::-webkit-scrollbar/);
  assert.match(html, /\.search-results::-webkit-scrollbar/);
  assert.match(html, /id="bar-search"[^>]*data-open-search/);
  assert.match(html, /@media \(min-width: 641px\)[\s\S]*?min-width: 124px/);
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
  assert.match(html, /<meta name="version" content="0\.1\.0">/);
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
