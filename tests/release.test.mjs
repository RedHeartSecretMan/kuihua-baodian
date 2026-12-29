import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const readme = read('README.md');
const readmeEn = read('README.en.md');
const html = read('index.html');
const changelog = read('CHANGELOG.md');
const version = read('VERSION').trim();
const workflow = read('.github/workflows/deploy.yml');
const license = read('LICENSE');
const notice = read('NOTICE');
const favicon = read('favicon.svg');

test('release version matches VERSION, page metadata, changelog and both READMEs', () => {
  assert.equal(version, '0.1.1');
  assert.match(html, new RegExp(`<meta name="version" content="${version.replace(/\./g, '\\.')}">`));
  assert.match(changelog, new RegExp(`^## ${version.replace(/\./g, '\\.')} —`, 'm'));
  assert.match(readme, /当前版本是 \*\*0\.1\.1\*\*/);
  assert.match(readmeEn, /current release is \*\*0\.1\.1\*\*/i);
  assert.match(readme, /\[`CHANGELOG\.md`\]\(CHANGELOG\.md\)/);
  assert.match(readmeEn, /\[`CHANGELOG\.md`\]\(CHANGELOG\.md\)/);
  assert.doesNotMatch(changelog, /发布于|2026-12-\d{2}/);
});

test('Chinese and English READMEs mirror the edition and link each other', () => {
  assert.match(readme, /href="README\.en\.md"[^>]*>English<\/a>/);
  assert.match(readmeEn, /href="README\.md"[^>]*>简体中文<\/a>/);
  for (const text of [readme, readmeEn]) {
    assert.match(text, /25 (?:位宗师|masters)/);
    assert.match(text, /81 (?:式|prompts|esoteric moves|秘技)/);
    assert.match(text, /67/);
  }
  assert.match(readme, /\[`docs\/architecture\.md`\]\(docs\/architecture\.md\)/);
  assert.match(readmeEn, /\[`docs\/architecture\.md`\]\(docs\/architecture\.md\)/);
  assert.match(readme, /docs\/sources\.md/);
  assert.match(readmeEn, /docs\/sources\.md/);
  assert.match(readme, /redheartsecretman\.github\.io\/kuihua-baodian\//);
  assert.match(readmeEn, /redheartsecretman\.github\.io\/kuihua-baodian\//);
  assert.match(readme, /javascript|JavaScript/i);
  assert.match(readmeEn, /JavaScript/);
  assert.match(readme, /页面不请求外部|无运行时请求/);
  assert.match(readmeEn, /makes no external requests/);
  assert.doesNotMatch(readmeEn, /\(Chinese\)/);
});

test('preview images, favicon and guides exist and are substantive', () => {
  for (const image of ['docs/preview.jpg', 'docs/preview-zh-CN.jpg', 'docs/preview-master.jpg']) {
    const bytes = statSync(new URL(`../${image}`, import.meta.url)).size;
    assert.ok(bytes > 20000, `${image} should be a real preview`);
    assert.equal(readFileSync(new URL(`../${image}`, import.meta.url)).subarray(0, 2).toString('hex'), 'ffd8');
  }
  for (const [name, text] of [['README.md', readme], ['README.en.md', readmeEn]]) {
    const coverIdx = text.indexOf('docs/preview.jpg');
    const dirIdx = text.indexOf('docs/preview-zh-CN.jpg');
    const masterIdx = text.indexOf('docs/preview-master.jpg');
    assert.ok(coverIdx >= 0 && dirIdx >= 0 && masterIdx >= 0, `${name} should reference all three preview images`);
    assert.ok(coverIdx < dirIdx && coverIdx < masterIdx, `${name} should show the cover preview before inner-page previews`);
  }
  assert.ok(statSync(new URL('../favicon.svg', import.meta.url)).size > 800);
  assert.match(favicon, /#982f22/);
  assert.match(favicon, /#f7dc99/);
  for (const doc of ['docs/architecture.md', 'docs/sources.md']) {
    const text = read(doc);
    assert.ok(text.length > 2500, `${doc} should carry real documentation`);
  }
  const sources = read('docs/sources.md');
  assert.match(sources, /25 位宗师、81 式秘技/);
  assert.doesNotMatch(sources, /sources-base|sources-kol/);
  const promptIds = [...html.matchAll(/<article class="prompt(?:\s+is-folded)?" id="prompt-([^"]+)"/g)].map((m) => m[1]);
  assert.equal(promptIds.length, 81);
  for (const id of promptIds) {
    assert.ok(sources.includes(`\`${id}\``), `docs/sources.md is missing ${id}`);
  }
});

test('README local links resolve inside the repository', () => {
  for (const [name, text] of [['README.md', readme], ['README.en.md', readmeEn], ['docs/architecture.md', read('docs/architecture.md')]]) {
    for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
      let target = match[1].trim();
      if (/^(?:https?:|mailto:|#)/.test(target)) continue;
      target = target.split('#')[0];
      if (!target || target.endsWith('.jpg') && name.startsWith('README')) {
        // previews are checked separately; they still must exist
      }
      const resolved = name.startsWith('docs/') ? path.resolve(root, 'docs', target) : path.resolve(root, target);
      assert.ok(existsSync(resolved), `${name} has a missing local link: ${target}`);
    }
  }
});

test('Pages workflow runs tests, publishes only the static book, and scopes permissions', () => {
  assert.match(workflow, /push:\s*\n\s*branches: \[main\]/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /^permissions:\n  contents: read/m);
  assert.match(workflow, /concurrency:[\s\S]*?group: pages[\s\S]*?cancel-in-progress: false/);
  assert.match(workflow, /actions\/checkout@v6/);
  assert.match(workflow, /actions\/setup-node@v6/);
  assert.match(workflow, /node-version: 24/);
  assert.match(workflow, /node --test tests\/\*\.test\.mjs/);
  assert.match(workflow, /cp index\.html favicon\.svg licenses\.html LICENSE NOTICE \.nojekyll _site\//);
  assert.match(workflow, /cp fonts\/\* _site\/fonts\//);
  assert.match(workflow, /cp docs\/preview\.jpg docs\/preview-zh-CN\.jpg docs\/preview-master\.jpg _site\/docs\//);
  assert.match(workflow, /cp docs\/sources\.md _site\/docs\//);
  assert.doesNotMatch(workflow, /sources-base|sources-kol/);
  assert.match(workflow, /actions\/upload-pages-artifact@v4/);
  assert.match(workflow, /actions\/deploy-pages@v4/);
  assert.match(workflow, /pages: write/);
  assert.match(workflow, /id-token: write/);
  assert.match(workflow, /environment:\s*\n\s*name: github-pages/);
  assert.match(workflow, /needs: test[\s\S]*?needs: build/);
  assert.ok(!read('.gitignore').includes('index.html'));
  assert.match(read('.gitignore'), /_site\//);
  assert.ok(existsSync(new URL('../.nojekyll', import.meta.url)));
});

test('MIT code licence and third-party prompt boundaries are documented', () => {
  assert.match(license, /^MIT License/);
  assert.match(license, /Copyright \(c\) 2026 Wang Hao/);
  assert.match(license, /source code only/);
  assert.match(notice, /Third-party prompt texts/);
  assert.match(notice, /not relicensed by this repository/i);
  assert.match(notice, /Original editorial work/);
  assert.match(notice, /favicon\.svg/);
  assert.match(notice, /STIX Two Text/);
  assert.match(notice, /LXGW Neo ZhiSong/);
  assert.match(notice, /no third-party fonts, scripts, styles, images or models at/i);
  assert.match(readme, /\[MIT\]\(LICENSE\)/);
  assert.match(readme, /\[`NOTICE`\]\(NOTICE\)/);
  const licenses = read('licenses.html');
  for (const m of licenses.matchAll(/href="\.\/([^"]+)"/g)) {
    assert.ok(existsSync(path.resolve(root, m[1])), `licenses.html has missing local link: ${m[1]}`);
  }
});
