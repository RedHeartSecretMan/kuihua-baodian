import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findChrome, launchCdpSession, sleep } from './lib/cdp.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const target = pathToFileURL(path.join(root, 'index.html')).href;
const MASTER_KEYS = [
  'theo', 'steipete', 'dhh', 'addyosmani', 'brunovolpato', 'emilkowalski',
  'poteto', 'tibo', 'dexhorthy', 'mattpocock', 'voxyz', 'steveruizok',
  'boris', 'catwu', 'thariq', 'coreyganim', 'davidattisaas', 'rileybrown',
  'karpathy', 'kazik', 'emollick', 'baoyu', 'guizang', 'janestreet', 'alexalbert',
];

test('real-browser regression', { timeout: 180000 }, async (t) => {
  const chrome = findChrome();
  if (!chrome) {
    t.skip('No system Chrome found; set CHROME_PATH to run the browser regression.');
    return;
  }

  const session = await launchCdpSession(chrome, {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
    prefix: 'kuihua-browser-',
  });
  const { send, evaluate, navigate, setViewport, runtimeErrors, consoleErrors } = session;

  try {
    await navigate(`${target}#cover`);

    await t.test('structure and tab titles', async () => {
      const result = await evaluate(`(() => ({
        leaves: [...document.querySelectorAll('.leaf')].map((p) => p.id),
        visible: [...document.querySelectorAll('.leaf')].filter((p) => !p.hidden).map((p) => p.id),
        masters: document.querySelectorAll('.master-leaf').length,
        prompts: document.querySelectorAll('article.prompt').length,
        buttons: document.querySelectorAll('.copy-btn').length,
        options: document.querySelectorAll('.copy-option').length,
        directory: document.querySelectorAll('.directory-item').length,
        recent: document.querySelectorAll('.prompt-recent').length,
        signals: document.querySelectorAll('.prompt-signal').length,
        dossiers: document.querySelectorAll('.master-dossier').length,
        folded: document.querySelectorAll('article.prompt.is-folded').length,
        title: document.title,
        viewportWidth: innerWidth,
        bookCenter: (() => { const r = document.getElementById('book').getBoundingClientRect(); return r.left + r.width / 2; })(),
      }))()`);
      assert.deepEqual(result.leaves, ['cover', 'directory', ...MASTER_KEYS]);
      assert.deepEqual(result.visible, ['cover']);
      assert.equal(result.masters, 25);
      assert.equal(result.prompts, 81);
      assert.equal(result.buttons, 81);
      assert.equal(result.options, 162);
      assert.equal(result.directory, 25);
      assert.equal(result.recent, 67);
      assert.equal(result.signals, 81);
      assert.equal(result.dossiers, 25);
      assert.equal(result.folded, 5);
      assert.equal(result.title, '葵花宝典 · 群侠心法录');
      assert.equal(result.bookCenter, result.viewportWidth / 2);
      await evaluate(`window.Kuihua.showPage('theo', { push: false, direction: 0, animate: false }); true`);
      await sleep(80);
      assert.equal(await evaluate('document.title'), '葵花宝典 · Theo');
      await evaluate(`window.Kuihua.showPage('directory', { push: false, direction: 0, animate: false }); true`);
      await sleep(80);
      assert.equal(await evaluate('document.title'), '葵花宝典 · 宗师名录');
      await evaluate(`window.Kuihua.showPage('cover', { push: false, direction: 0, animate: false }); true`);
      await sleep(80);
    });

    await t.test('cover axis, 3-col book bar, optical alignment, single-line footers and touch targets', async () => {
      const cover = await evaluate(`(() => {
        const rect = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, width: r.width, height: r.height, center: r.left + r.width / 2, cy: r.top + r.height / 2 }; };
        const range = document.createRange(); range.selectNodeContents(document.getElementById('page-progress'));
        const tr = range.getBoundingClientRect();
        const buttons = [...document.querySelectorAll('.cover-tools button')].map((b) => ({ text: b.textContent.trim(), ...rect(b) }));
        const ps = document.querySelector('#cover .page-scroll');
        return {
          bookCenter: rect(document.getElementById('book')).center,
          labelCenter: tr.left + tr.width / 2,
          middleCenter: buttons[1].center,
          buttons,
          progressDisplay: getComputedStyle(document.getElementById('page-progress')).display,
          progressText: document.getElementById('page-progress').textContent,
          visibleNavButtons: [...document.querySelectorAll('.book-bar .page-btn, #index-link, #bar-search')].filter((b) => getComputedStyle(b).display !== 'none').length,
          visibleLangOpts: [...document.querySelectorAll('#lang-switch .lang-opt')].filter((b) => getComputedStyle(b).display !== 'none').length,
          pageScrollGap: ps.offsetWidth - ps.clientWidth,
          docGap: document.documentElement.offsetWidth - document.documentElement.clientWidth,
        };
      })()`);
      assert.ok(Math.abs(cover.middleCenter - cover.labelCenter) < 0.6, JSON.stringify(cover));
      assert.ok(Math.abs(cover.middleCenter - cover.bookCenter) < 0.6);
      assert.ok(Math.abs(cover.buttons[0].width - cover.buttons[2].width) < 0.6);
      assert.ok(cover.buttons.every((button) => Math.abs(button.top - cover.buttons[0].top) < 0.6));
      assert.equal(cover.progressDisplay, 'block');
      assert.equal(cover.progressText, '卷首 · 群侠名录');
      assert.equal(cover.visibleNavButtons, 0);
      assert.equal(cover.visibleLangOpts, 2);
      assert.equal(cover.pageScrollGap, 0);
      assert.equal(cover.docGap, 0);

      // Check 3-col book-bar exact center across directory, theo, and alexalbert
      const barDeltas = [];
      for (const id of ['directory', 'theo', 'alexalbert']) {
        await evaluate(`window.Kuihua.showPage(${JSON.stringify(id)}, { push: false, direction: 0, animate: false }); true`);
        await sleep(30);
        const delta = await evaluate(`(() => {
          const b = document.getElementById('book').getBoundingClientRect();
          const p = document.querySelector('.book-position').getBoundingClientRect();
          return Math.abs((p.left + p.width / 2) - (b.left + b.width / 2));
        })()`);
        barDeltas.push({ id, delta });
      }
      assert.ok(barDeltas.every((item) => item.delta < 0.6), JSON.stringify(barDeltas));

      // Check optical vertical alignment inside prompt-head, moves-nav, search-head, master-creed, prompt-foot, directory-tools and ellipsis
      await evaluate(`window.Kuihua.showPage('emilkowalski', { push: false, direction: 0, animate: false }); true`);
      await sleep(40);
      const emilAlign = await evaluate(`(() => {
        const cy = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
        const creedTag = document.querySelector('#emilkowalski .creed-tag');
        const creedText = document.querySelector('#emilkowalski .creed-text');
        const creedRg = document.createRange();
        creedRg.setStart(creedText.firstChild, 0);
        creedRg.setEnd(creedText.firstChild, Math.min(8, creedText.firstChild.length));
        const cr = creedRg.getBoundingClientRect();
        const creedDy = Math.abs(cy(creedTag) - (cr.top + cr.height / 2));
        const pHead = document.querySelector('#prompt-emilkowalski-01 .prompt-head');
        const noDy = Math.abs(cy(pHead.querySelector('.prompt-no')) - cy(pHead.querySelector('.prompt-title')));
        const copyDy = Math.abs(cy(pHead.querySelector('.copy-btn')) - cy(pHead.querySelector('.prompt-title')));
        const foot = document.querySelector('#prompt-emilkowalski-01 .prompt-foot');
        const footItems = [
          foot.querySelector('.prompt-recent'),
          foot.querySelector('span:not(.prompt-recent):not(.foot-dot):not(.prompt-signal)'),
          foot.querySelector('.foot-dot'),
          foot.querySelector('a'),
          foot.querySelector('a .icon'),
          foot.querySelector('.prompt-signal'),
        ].map(cy);
        const footSpread = Math.max(...footItems) - Math.min(...footItems);
        return { creedDy, noDy, copyDy, footSpread };
      })()`);
      assert.ok(emilAlign.creedDy < 1.0, JSON.stringify(emilAlign));
      assert.ok(emilAlign.noDy < 1.0, JSON.stringify(emilAlign));
      assert.ok(emilAlign.copyDy < 1.0, JSON.stringify(emilAlign));
      assert.ok(emilAlign.footSpread < 1.0, JSON.stringify(emilAlign));

      await evaluate(`window.Kuihua.showPage('directory', { push: false, direction: 0, animate: false }); true`);
      await sleep(40);
      const dirAlign = await evaluate(`(() => {
        const cy = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
        const ts = document.querySelector('.directory-tools > span');
        const kbd = ts.querySelector('kbd');
        const rg = document.createRange();
        rg.setStart(ts.firstChild, 0);
        rg.setEnd(ts.firstChild, ts.firstChild.length);
        const tr = rg.getBoundingClientRect();
        return {
          kbdDisplay: getComputedStyle(kbd).display,
          kbdDy: Math.abs(cy(kbd) - (tr.top + tr.height / 2)),
        };
      })()`);
      assert.equal(dirAlign.kbdDisplay, 'inline-flex', JSON.stringify(dirAlign));
      assert.ok(dirAlign.kbdDy < 1.2, JSON.stringify(dirAlign));

      await evaluate(`window.Kuihua.showPage('theo', { push: false, direction: 0, animate: false }); true`);
      await sleep(40);
      const align = await evaluate(`(() => {
        const cy = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
        const pHead = document.querySelector('#prompt-theo-11 .prompt-head');
        const noDy = Math.abs(cy(pHead.querySelector('.prompt-no')) - cy(pHead.querySelector('.prompt-title')));
        const navDy = Math.abs(cy(document.querySelector('#theo .moves-nav-label')) - cy(document.querySelector('#theo .move-jump')));
        const jumpTexts = [...document.querySelectorAll('#theo .move-jump-text')];
        const ellipsisStyleOk = jumpTexts.length > 0 && jumpTexts.every((el) => getComputedStyle(el).textOverflow === 'ellipsis');
        const ellipsisTruncated = jumpTexts.some((el) => el.scrollWidth > el.clientWidth);
        document.getElementById('bar-search').click();
        const closeDy = Math.abs(cy(document.getElementById('search-close')) - cy(document.querySelector('.search-head')));
        document.getElementById('search-close').click();
        return { noDy, navDy, closeDy, ellipsisStyleOk, ellipsisTruncated };
      })()`);
      assert.ok(align.noDy < 1.0, JSON.stringify(align));
      assert.ok(align.navDy < 1.0, JSON.stringify(align));
      assert.ok(align.closeDy < 1.0, JSON.stringify(align));
      assert.equal(align.ellipsisStyleOk, true, JSON.stringify(align));
      assert.equal(align.ellipsisTruncated, true, JSON.stringify(align));

      // Verify move directory slide controls on overflowing #theo list
      const navSlide = await evaluate(`(async () => {
        const rail = document.querySelector('#theo .moves-nav-rail');
        const list = rail.querySelector('.moves-nav-list');
        const prev = rail.querySelector('.moves-nav-arrow.is-prev');
        const next = rail.querySelector('.moves-nav-arrow.is-next');
        const init = { prevHidden: prev.hidden, nextHidden: next.hidden, scrollLeft: list.scrollLeft };
        next.click();
        await new Promise((r) => setTimeout(r, 450));
        const afterNext = { prevHidden: prev.hidden, scrollLeft: list.scrollLeft };
        prev.click();
        await new Promise((r) => setTimeout(r, 450));
        const afterPrev = { scrollLeft: list.scrollLeft };
        return { init, afterNext, afterPrev };
      })()`);
      assert.equal(navSlide.init.prevHidden, true, JSON.stringify(navSlide));
      assert.equal(navSlide.init.nextHidden, false, JSON.stringify(navSlide));
      assert.ok(navSlide.afterNext.scrollLeft > 100 && !navSlide.afterNext.prevHidden, JSON.stringify(navSlide));
      assert.ok(navSlide.afterPrev.scrollLeft < navSlide.afterNext.scrollLeft, JSON.stringify(navSlide));

      // Verify ALL 81 prompt-foot rows stay single-line at 1440px and 1024px
      for (const width of [1440, 1024]) {
        await setViewport(width, 900, { mobile: false });
        const wrapped = [];
        for (const key of MASTER_KEYS) {
          await evaluate(`window.Kuihua.showPage(${JSON.stringify(key)}, { push: false, direction: 0, animate: false }); true`);
          const rows = await evaluate(`[...document.querySelectorAll('#${key} footer.prompt-foot')].map((f) => ({ id: f.closest('.prompt').id, h: Math.round(f.getBoundingClientRect().height * 10) / 10 }))`);
          rows.forEach((row) => { if (row.h > 46) wrapped.push({ width, ...row }); });
        }
        assert.deepEqual(wrapped, [], `prompt-foot wrapped at ${width}px: ${JSON.stringify(wrapped)}`);
      }
      await setViewport(1440, 900, { mobile: false });

      // Mobile touch targets at 390x844
      await setViewport(390, 844, { mobile: true });
      await evaluate(`window.Kuihua.showPage('emilkowalski', { push: false, direction: 0, animate: false }); true`);
      await sleep(80);
      const mobileCreedDy = await evaluate(`(() => {
        const cy = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
        const tag = document.querySelector('#emilkowalski .creed-tag');
        const txt = document.querySelector('#emilkowalski .creed-text');
        const rg = document.createRange();
        rg.setStart(txt.firstChild, 0);
        rg.setEnd(txt.firstChild, Math.min(8, txt.firstChild.length));
        const r = rg.getBoundingClientRect();
        return Math.abs(cy(tag) - (r.top + r.height / 2));
      })()`);
      assert.ok(mobileCreedDy < 1.2, `mobile creed alignment delta: ${mobileCreedDy}`);
      await evaluate(`window.Kuihua.showPage('kazik', { push: false, direction: 0, animate: false }); true`);
      await sleep(100);
      const touch = await evaluate(`(() => {
        const h = (el) => Math.round(el.getBoundingClientRect().height * 10) / 10;
        const ps = document.querySelector('#kazik .page-scroll');
        const nav = document.querySelector('#kazik .moves-nav-list');
        const button = document.querySelector('#kazik .copy-btn');
        button.click();
        const option = document.querySelector('#kazik .copy-option');
        const optionHeight = h(option);
        const menuUp = option.closest('.copy-menu').classList.contains('is-up');
        button.click();
        const heights = { copy: h(button), option: optionHeight, index: h(document.getElementById('index-link')), search: h(document.getElementById('bar-search')), next: h(document.getElementById('next-page')) };
        return { heights, psGap: ps.offsetWidth - ps.clientWidth, navGap: nav.offsetWidth - nav.clientWidth, progress: document.getElementById('page-progress').textContent, menuUp };
      })()`);
      assert.ok(Object.values(touch.heights).every((height) => height >= 44), JSON.stringify(touch));
      assert.equal(touch.psGap, 0);
      assert.equal(touch.navGap, 0);
      assert.match(touch.progress, /20 \/ 25/);
      await setViewport(1440, 900, { mobile: false });
      await evaluate(`window.Kuihua.showPage('cover', { push: false, direction: 0, animate: false }); true`);
      await sleep(80);
    });

    await t.test('all 162 language copies (incl. folded long cards) match Markdown-faithful bodies', async () => {
      await evaluate(`(() => {
        window.__clip = '';
        Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => { window.__clip = text; } } });
        window.__expect = function(id, lang) {
          function listText(list, depth) {
            const lines = [];
            [...list.children].forEach((item, index) => {
              if (item.tagName !== 'LI') return;
              const indent = '  '.repeat(depth);
              const marker = list.tagName === 'OL' ? (index + 1) + '. ' : '- ';
              let ownText = '';
              const children = [];
              for (const node of item.childNodes) {
                if (node.nodeType === Node.TEXT_NODE) ownText += node.textContent;
                else if (node.nodeType === Node.ELEMENT_NODE) {
                  if (node.tagName === 'OL' || node.tagName === 'UL') children.push(node);
                  else ownText += node.textContent;
                }
              }
              lines.push(indent + marker + ownText.trim());
              children.forEach((child) => lines.push(listText(child, depth + 1)));
            });
            return lines.join('\\n');
          }
          const root = document.querySelector('#' + id + ' .body.' + lang);
          if (!root) return null;
          const blocks = [];
          for (const node of root.children) {
            if (node.tagName === 'P') {
              const t = node.textContent.trim();
              if (!t) continue;
              if (node.classList.contains('prompt-heading')) {
                if (/^#{1,6}\\s/.test(t)) blocks.push(t);
                else if (node.classList.contains('prompt-heading-h1')) blocks.push('# ' + t);
                else if (node.classList.contains('prompt-heading-h3')) blocks.push('### ' + t);
                else blocks.push('## ' + t);
              } else blocks.push(t);
            } else if (node.tagName === 'OL' || node.tagName === 'UL') blocks.push(listText(node, 0));
            else if (node.classList.contains('prompt-code')) { const t = node.textContent.trim(); if (t) blocks.push(t); }
          }
          return blocks.join('\\n\\n');
        };
        return true;
      })()`);
      const mismatches = [];
      let copies = 0;
      for (const key of MASTER_KEYS) {
        const ids = await evaluate(`(() => { window.Kuihua.showPage(${JSON.stringify(key)}, { push: false, direction: 0, animate: false }); return [...document.querySelectorAll('#${key} article.prompt')].map((a) => a.id); })()`);
        await sleep(25);
        for (const id of ids) {
          const suffix = id.replace(/^prompt-/, '');
          const btn = `copy-btn-${suffix}`;
          for (const lang of ['zh', 'en']) {
            await evaluate(`document.getElementById(${JSON.stringify(btn)}).click(); true`);
            await sleep(14);
            const opened = await evaluate(`(() => { const b = document.getElementById(${JSON.stringify(btn)}); const m = document.getElementById(b.getAttribute('aria-controls')); return { expanded: b.getAttribute('aria-expanded'), hidden: m.hidden, focus: document.activeElement.dataset.copyLang || '' }; })()`);
            await evaluate(`(() => { const b = document.getElementById(${JSON.stringify(btn)}); const m = document.getElementById(b.getAttribute('aria-controls')); m.querySelector('.copy-option[data-copy-lang="${lang}"]').click(); return true; })()`);
            await sleep(24);
            const got = await evaluate(`(() => { const b = document.getElementById(${JSON.stringify(btn)}); const m = document.getElementById(b.getAttribute('aria-controls')); return { clip: window.__clip || '', expected: window.__expect(${JSON.stringify(id)}, ${JSON.stringify(lang)}), label: b.querySelector('.copy-label').textContent, copied: b.classList.contains('is-copied'), menuHidden: m.hidden, expanded: b.getAttribute('aria-expanded'), focus: document.activeElement.id, status: document.getElementById('copy-feedback').textContent }; })()`);
            copies++;
            const langName = lang === 'zh' ? '中文' : '英文';
            const ok = got.clip === got.expected && got.clip.length > 0 && got.label === '已复制' && got.copied && got.menuHidden && got.expanded === 'false' && got.focus === btn && got.status.includes('已复制' + langName) && !got.clip.includes('编者注') && !got.clip.includes('发布于');
            if (!ok || opened.expanded !== 'true' || opened.hidden || opened.focus !== 'zh') mismatches.push({ id, lang, chars: got.clip.length, expected: got.expected?.length, label: got.label, focus: got.focus, status: got.status });
          }
        }
      }
      assert.equal(copies, 162);
      assert.deepEqual(mismatches, []);

      // Verify long card fold/unfold interaction on #prompt-baoyu-02
      await evaluate(`window.Kuihua.showPage('baoyu', { push: false, direction: 0, animate: false }); true`);
      const foldState = await evaluate(`(() => {
        const card = document.getElementById('prompt-baoyu-02');
        const btn = card.querySelector('.prompt-fold-btn');
        const foldedH = Math.round(card.querySelector('.pair').getBoundingClientRect().height);
        const startFolded = card.classList.contains('is-folded');
        btn.click();
        const expandedH = Math.round(card.querySelector('.pair').getBoundingClientRect().height);
        const expandedLabel = btn.textContent;
        btn.click();
        return { startFolded, foldedH, expandedH, expandedLabel, backFolded: card.classList.contains('is-folded') };
      })()`);
      assert.equal(foldState.startFolded, true);
      assert.ok(foldState.foldedH <= 630, JSON.stringify(foldState));
      assert.ok(foldState.expandedH > 4000, JSON.stringify(foldState));
      assert.equal(foldState.expandedLabel, '收起长文');
      assert.equal(foldState.backFolded, true);
    });

    await t.test('search index, keyboard nav, exact jump offset and popstate close', async () => {
      await navigate(`${target}#cover`);
      await evaluate(`document.getElementById('open-search').click(); true`);
      await sleep(100);
      let state = await evaluate(`({ hidden: document.getElementById('search-layer').hidden, focus: document.activeElement.id, results: document.querySelectorAll('.search-result').length, meta: document.getElementById('search-meta').textContent, inert: document.getElementById('book').inert })`);
      assert.equal(state.hidden, false);
      assert.equal(state.focus, 'search-input');
      assert.equal(state.results, 81);
      assert.match(state.meta, /全书 81 式/);
      assert.equal(state.inert, true);

      // Expanded index hits directory aliases, handles and roles
      const aliasHits = await evaluate(`(() => {
        const i = document.getElementById('search-input');
        const out = {};
        for (const kw of ['Tibo', 'steipete', '@theo', 'tldraw']) {
          i.value = kw; i.dispatchEvent(new Event('input', { bubbles: true }));
          out[kw] = document.querySelectorAll('.search-result').length;
        }
        i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true }));
        return out;
      })()`);
      assert.ok(aliasHits.Tibo >= 1 && aliasHits.steipete >= 1 && aliasHits['@theo'] >= 1 && aliasHits.tldraw >= 1, JSON.stringify(aliasHits));

      // ArrowDown / ArrowUp navigation across results
      await evaluate(`document.getElementById('search-input').focus(); true`);
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
      await sleep(40);
      assert.equal(await evaluate(`document.activeElement.dataset.index`), '0');
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
      await sleep(40);
      assert.equal(await evaluate(`document.activeElement.dataset.index`), '1');
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
      await sleep(40);
      assert.equal(await evaluate(`document.activeElement.dataset.index`), '0');
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
      await sleep(40);
      assert.equal(await evaluate(`document.activeElement.id`), 'search-input');

      const keyboard = await evaluate(`(() => {
        const input = document.getElementById('search-input');
        const close = document.getElementById('search-close');
        input.value = 'ab'; input.setSelectionRange(2, 2);
        const left = new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true });
        input.dispatchEvent(left);
        const caret = !left.defaultPrevented;
        const last = document.querySelector('.search-result:last-child');
        last.focus();
        const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
        last.dispatchEvent(tab);
        const wrapForward = tab.defaultPrevented && document.activeElement === close;
        close.focus();
        const back = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
        close.dispatchEvent(back);
        const wrapBackward = back.defaultPrevented && document.activeElement === last;
        input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true }));
        return { caret, wrapForward, wrapBackward };
      })()`);
      assert.deepEqual(keyboard, { caret: true, wrapForward: true, wrapBackward: true });

      await evaluate(`(() => { const i = document.getElementById('search-input'); i.value = '人生意义'; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      await sleep(60);
      state = await evaluate(`({ count: document.querySelectorAll('.search-result').length, first: document.querySelector('.search-result .search-result-title')?.textContent || '', marks: document.querySelectorAll('.search-hit').length })`);
      assert.ok(state.count >= 1);
      assert.match(state.first, /人生意义/);
      assert.ok(state.marks >= 1);
      await evaluate(`document.querySelector('.search-result').click(); true`);
      await sleep(120);
      state = await evaluate(`({ page: document.getElementById('book').dataset.page, hash: location.hash, hidden: document.getElementById('search-layer').hidden, target: document.querySelectorAll('.prompt.is-target').length, inert: document.getElementById('book').inert })`);
      assert.deepEqual(state, { page: 'kazik', hash: '#kazik', hidden: true, target: 1, inert: false });

      // Transform-immune jump landing offset for mid-page card #prompt-kazik-06 and bottom card #prompt-kazik-10
      await evaluate(`(() => { document.getElementById('bar-search').click(); const i = document.getElementById('search-input'); i.value = '最爱说的 10 句'; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('.search-result').click(); })()`);
      await sleep(500);
      const midJump = await evaluate(`(() => {
        const card = document.getElementById('prompt-kazik-06');
        const sc = card.closest('.page-scroll');
        return Math.round(card.getBoundingClientRect().top - sc.getBoundingClientRect().top);
      })()`);
      assert.ok(midJump >= 0 && midJump <= 24, `expected mid-page jump offset <= 24px, got ${midJump}px`);

      await evaluate(`(() => { document.getElementById('bar-search').click(); const i = document.getElementById('search-input'); i.value = '拍立得'; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('.search-result').click(); })()`);
      await sleep(500);
      const bottomJump = await evaluate(`(() => {
        const card = document.getElementById('prompt-kazik-10');
        const sc = card.closest('.page-scroll');
        const offset = Math.round(card.getBoundingClientRect().top - sc.getBoundingClientRect().top);
        const atBottom = Math.abs(sc.scrollTop - (sc.scrollHeight - sc.clientHeight)) <= 2;
        return { offset, atBottom };
      })()`);
      assert.ok((bottomJump.offset >= 0 && bottomJump.offset <= 24) || bottomJump.atBottom, `expected bottom jump to hit top or maxScroll, got ${JSON.stringify(bottomJump)}`);

      // Browser Back while search modal is open closes modal and clears book.inert
      await evaluate(`window.Kuihua.showPage('theo', { push: true, animate: false }); true`);
      await sleep(50);
      await evaluate(`document.getElementById('bar-search').click(); true`);
      await sleep(50);
      await evaluate(`history.back(); true`);
      await sleep(180);
      const afterBack = await evaluate(`({ searchHidden: document.getElementById('search-layer').hidden, inert: document.getElementById('book').inert })`);
      assert.deepEqual(afterBack, { searchHidden: true, inert: false });

      // Slash opens search, ArrowRight doesn't flip page, Escape closes
      await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true })); true`);
      await sleep(60);
      const curPage = await evaluate(`document.getElementById('book').dataset.page`);
      await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })); true`);
      await sleep(60);
      assert.equal(await evaluate(`document.getElementById('book').dataset.page`), curPage);
      await evaluate(`document.getElementById('search-input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); true`);
      await sleep(60);
      assert.equal(await evaluate(`document.getElementById('search-layer').hidden`), true);
    });

    await t.test('keyboard scroll after flip, deep link, directory back-to-top and history', async () => {
      await navigate(`${target}#cover`);
      // Flip with ArrowRight twice to #theo, then PageDown must scroll immediately!
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
      await sleep(80);
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
      await sleep(550);
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'PageDown', code: 'PageDown', windowsVirtualKeyCode: 34 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'PageDown', code: 'PageDown', windowsVirtualKeyCode: 34 });
      await sleep(300);
      const kbScroll = await evaluate(`({ page: document.getElementById('book').dataset.page, scrollTop: document.querySelector('#theo .page-scroll').scrollTop })`);
      assert.equal(kbScroll.page, 'theo');
      assert.ok(kbScroll.scrollTop > 0, `expected PageDown to scroll #theo, got ${JSON.stringify(kbScroll)}`);

      await navigate(`${target}#cover`);
      await evaluate(`document.querySelector('.open-book').click(); true`);
      await sleep(120);
      let state = await evaluate(`({ page: document.getElementById('book').dataset.page, progress: document.getElementById('page-progress').textContent, next: document.getElementById('next-label').textContent })`);
      assert.deepEqual(state, { page: 'theo', progress: '宗师谱 · 1 / 25', next: '下一页' });

      await evaluate(`document.getElementById('next-page').click(); true`);
      await sleep(80);
      assert.equal(await evaluate(`document.getElementById('book').dataset.page`), 'steipete');
      await evaluate(`document.getElementById('prev-page').click(); true`);
      await sleep(80);
      await evaluate(`document.getElementById('prev-page').click(); true`);
      await sleep(80);
      state = await evaluate(`({ page: document.getElementById('book').dataset.page, progress: document.getElementById('page-progress').textContent, next: document.getElementById('next-label').textContent, indexHidden: document.getElementById('index-link').hidden, listBeforeTrend: Boolean(document.querySelector('.directory-groups').compareDocumentPosition(document.querySelector('.trend-board')) & Node.DOCUMENT_POSITION_FOLLOWING) })`);
      assert.deepEqual(state, { page: 'directory', progress: '目录 · 25 位宗师 · 81 式', next: '开始研读', indexHidden: true, listBeforeTrend: true });

      // Directory back-to-top appears after scrolling > 520px
      const dirBt = await evaluate(`(() => {
        const sc = document.querySelector('#directory .page-scroll');
        sc.scrollTop = 700;
        sc.dispatchEvent(new Event('scroll'));
        return !document.getElementById('back-top').hidden;
      })()`);
      assert.equal(dirBt, true);

      await evaluate(`document.querySelector('#directory a[data-goto="kazik"]').click(); true`);
      await sleep(100);
      await evaluate(`document.querySelector('#kazik [data-move-target="prompt-kazik-10"]').click(); true`);
      await sleep(160);
      state = await evaluate(`({ scroll: document.querySelector('#kazik .page-scroll').scrollTop, target: document.querySelectorAll('#kazik .prompt.is-target').length, backTopVisible: !document.getElementById('back-top').hidden })`);
      assert.ok(state.scroll > 500);
      assert.equal(state.target, 1);
      assert.equal(state.backTopVisible, true);
      await evaluate(`document.getElementById('back-top').click(); true`);
      await sleep(1800);
      state = await evaluate(`({ scroll: document.querySelector('#kazik .page-scroll').scrollTop, backTopHidden: document.getElementById('back-top').hidden })`);
      assert.ok(state.scroll < 5, JSON.stringify(state));
      assert.equal(state.backTopHidden, true);

      await evaluate(`document.getElementById('index-link').click(); true`);
      await sleep(80);
      assert.equal(await evaluate(`document.getElementById('book').dataset.page`), 'directory');
      await evaluate(`history.back(); true`);
      await sleep(150);
      assert.equal(await evaluate(`document.getElementById('book').dataset.page`), 'kazik');
      await evaluate(`history.forward(); true`);
      await sleep(150);
      assert.equal(await evaluate(`document.getElementById('book').dataset.page`), 'directory');

      await evaluate(`document.getElementById('prev-page').click(); true`);
      await sleep(80);
      await evaluate(`document.querySelector('.volume-card[data-volume="expression"]').click(); true`);
      await sleep(120);
      state = await evaluate(`(() => { const sc = document.querySelector('#directory .page-scroll').getBoundingClientRect(); const group = document.getElementById('volume-expression').closest('.directory-group').getBoundingClientRect(); return { page: document.getElementById('book').dataset.page, inView: group.top >= sc.top - 5 && group.top <= sc.top + 70 }; })()`);
      assert.deepEqual(state, { page: 'directory', inView: true });

      // Deep-link to a specific prompt
      await navigate(`${target}#prompt-kazik-05`);
      await sleep(120);
      const deep = await evaluate(`({ page: document.getElementById('book').dataset.page, hash: location.hash, offset: Math.round(document.getElementById('prompt-kazik-05').getBoundingClientRect().top - document.querySelector('#kazik .page-scroll').getBoundingClientRect().top), target: document.querySelectorAll('#prompt-kazik-05.is-target').length })`);
      assert.equal(deep.page, 'kazik');
      assert.equal(deep.hash, '#prompt-kazik-05');
      assert.ok(deep.offset >= 0 && deep.offset <= 24, JSON.stringify(deep));
      assert.equal(deep.target, 1);
    });

    await t.test('default reading language switch (zh/en) updates order, borders, copy focus, search and persistence', async () => {
      await navigate(`${target}#theo`);
      await sleep(80);
      const initial = await evaluate(`(() => {
        const card = document.getElementById('prompt-theo-01');
        const zh = card.querySelector('.version.zh');
        const en = card.querySelector('.version.en');
        const btn = document.getElementById('copy-btn-theo-01');
        btn.click();
        const menu = document.getElementById('copy-menu-theo-01');
        const firstOpt = menu.querySelector('.copy-option').dataset.copyLang;
        const focusedOpt = document.activeElement.dataset.copyLang;
        btn.click();
        document.getElementById('bar-search').click();
        const input = document.getElementById('search-input');
        input.value = 'Claude Code';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        const snippet = document.querySelector('.search-result .search-result-snippet')?.textContent || '';
        document.getElementById('search-close').click();
        return {
          lang: document.getElementById('book').dataset.lang,
          zhLeft: zh.getBoundingClientRect().left,
          enLeft: en.getBoundingClientRect().left,
          firstOpt,
          focusedOpt,
          hasZhSnippet: /[\u4e00-\u9fff]/.test(snippet),
        };
      })()`);
      assert.equal(initial.lang, 'zh');
      assert.ok(initial.zhLeft < initial.enLeft, JSON.stringify(initial));
      assert.equal(initial.firstOpt, 'zh');
      assert.equal(initial.focusedOpt, 'zh');
      assert.equal(initial.hasZhSnippet, true, JSON.stringify(initial));

      await evaluate(`document.querySelector('#lang-switch .lang-opt[data-lang-choice="en"]').click(); true`);
      await sleep(60);
      const switched = await evaluate(`(() => {
        const card = document.getElementById('prompt-theo-01');
        const zh = card.querySelector('.version.zh');
        const en = card.querySelector('.version.en');
        const btn = document.getElementById('copy-btn-theo-01');
        btn.click();
        const menu = document.getElementById('copy-menu-theo-01');
        const firstOpt = menu.querySelector('.copy-option').dataset.copyLang;
        const focusedOpt = document.activeElement.dataset.copyLang;
        btn.click();
        document.getElementById('bar-search').click();
        const input = document.getElementById('search-input');
        input.value = '6 months';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        const snippet = document.querySelector('.search-result .search-result-snippet')?.textContent || '';
        document.getElementById('search-close').click();
        return {
          lang: document.getElementById('book').dataset.lang,
          zhPressed: document.querySelector('#lang-switch .lang-opt[data-lang-choice="zh"]').getAttribute('aria-pressed'),
          enPressed: document.querySelector('#lang-switch .lang-opt[data-lang-choice="en"]').getAttribute('aria-pressed'),
          zhLeft: zh.getBoundingClientRect().left,
          enLeft: en.getBoundingClientRect().left,
          enBorderLeft: getComputedStyle(en).borderLeftWidth,
          zhBorderLeft: getComputedStyle(zh).borderLeftWidth,
          firstOpt,
          focusedOpt,
          snippet,
          stored: localStorage.getItem('kuihua:lang'),
        };
      })()`);
      assert.equal(switched.lang, 'en');
      assert.equal(switched.zhPressed, 'false');
      assert.equal(switched.enPressed, 'true');
      assert.ok(switched.enLeft < switched.zhLeft, JSON.stringify(switched));
      assert.equal(switched.enBorderLeft, '0px');
      assert.equal(switched.zhBorderLeft, '1px');
      assert.equal(switched.firstOpt, 'en');
      assert.equal(switched.focusedOpt, 'en');
      assert.match(switched.snippet, /6 months/i);
      assert.equal(switched.stored, 'en');

      // Mobile 390x844 stacked order and border-top in English-primary mode
      await setViewport(390, 844, { mobile: true });
      await sleep(60);
      const mobileEn = await evaluate(`(() => {
        const card = document.getElementById('prompt-theo-01');
        const zh = card.querySelector('.version.zh');
        const en = card.querySelector('.version.en');
        const opts = [...document.querySelectorAll('#lang-switch .lang-opt')].map((el) => el.getBoundingClientRect().height);
        return {
          enTop: en.getBoundingClientRect().top,
          zhTop: zh.getBoundingClientRect().top,
          enBorderTop: getComputedStyle(en).borderTopWidth,
          zhBorderTop: getComputedStyle(zh).borderTopWidth,
          optHeights: opts,
        };
      })()`);
      assert.ok(mobileEn.enTop < mobileEn.zhTop, JSON.stringify(mobileEn));
      assert.equal(mobileEn.enBorderTop, '0px');
      assert.equal(mobileEn.zhBorderTop, '1px');
      assert.ok(mobileEn.optHeights.every((h) => h >= 44), JSON.stringify(mobileEn));
      await setViewport(1440, 900, { mobile: false });

      // Reload persists English primary mode
      await navigate(`${target}#theo`);
      await sleep(80);
      assert.equal(await evaluate(`document.getElementById('book').dataset.lang`), 'en');

      // Switch back to default Chinese primary mode
      await evaluate(`document.querySelector('#lang-switch .lang-opt[data-lang-choice="zh"]').click(); true`);
      await sleep(40);
      assert.equal(await evaluate(`document.getElementById('book').dataset.lang`), 'zh');
      assert.equal(await evaluate(`localStorage.getItem('kuihua:lang')`), 'zh');
    });

    await t.test('seven viewports, touch targets, print and invalid hashes', async () => {
      const widths = [[1440, 900], [1366, 768], [1024, 1000], [768, 1024], [390, 844], [360, 800], [320, 700]];
      for (const [width, height] of widths) {
        await setViewport(width, height, { mobile: width <= 768 });
        await evaluate(`window.Kuihua.showPage('cover', { push: false, direction: 0, animate: false }); true`);
        await sleep(90);
        const metrics = await evaluate(`(() => {
          const rect = (sel) => document.querySelector(sel).getBoundingClientRect();
          const book = rect('#book');
          const bar = rect('.book-bar');
          const btns = [...document.querySelectorAll('.cover-tools button')].map((b) => b.getBoundingClientRect());
          const cards = [...document.querySelectorAll('.volume-card')].map((c) => ({ clipped: c.scrollWidth > c.clientWidth + 1 || c.scrollHeight > c.clientHeight + 1, right: c.getBoundingClientRect().right }));
          const ps = document.querySelector('#cover .page-scroll');
          return {
            sw: document.documentElement.scrollWidth,
            bookBottom: book.bottom,
            barBottom: bar.bottom,
            cards: cards.length,
            clipped: cards.filter((c) => c.clipped || c.right > innerWidth + 1).length,
            sameRow: btns.every((b) => Math.abs(b.top - btns[0].top) < 0.6),
            outerEqual: Math.abs(btns[0].width - btns[2].width) < 0.6,
            middleDelta: Math.abs((btns[1].left + btns[1].width / 2) - innerWidth / 2),
            labelDelta: Math.abs((() => { const r = document.createRange(); r.selectNodeContents(document.getElementById('page-progress')); const t = r.getBoundingClientRect(); return t.left + t.width / 2; })() - innerWidth / 2),
            progressVisible: getComputedStyle(document.getElementById('page-progress')).display !== 'none',
            pageScrollGap: ps.offsetWidth - ps.clientWidth,
          };
        })()`);
        assert.ok(metrics.sw === width, `${width}: horizontal overflow ${JSON.stringify(metrics)}`);
        assert.ok(metrics.bookBottom <= height + 1 && metrics.barBottom <= height + 1, `${width}: book fits`);
        assert.equal(metrics.cards, 4);
        assert.equal(metrics.clipped, 0);
        assert.equal(metrics.sameRow, true);
        assert.equal(metrics.outerEqual, true);
        assert.ok(metrics.middleDelta < 0.6 && metrics.labelDelta < 0.6, `${width}: axis ${JSON.stringify(metrics)}`);
        assert.equal(metrics.progressVisible, true);
        assert.equal(metrics.pageScrollGap, 0);
        await evaluate(`window.Kuihua.showPage('directory', { push: false, direction: 0, animate: false }); true`);
        await sleep(70);
        const dir = await evaluate(`(() => ({ sw: document.documentElement.scrollWidth, count: document.querySelectorAll('.directory-item').length, clipped: [...document.querySelectorAll('.directory-item')].filter((a) => a.scrollWidth > a.clientWidth + 1 || a.getBoundingClientRect().right > innerWidth + 1).length }))()`);
        assert.deepEqual(dir, { sw: width, count: 25, clipped: 0 }, `${width}: directory ${JSON.stringify(dir)}`);
        if (width === 320) {
          await evaluate(`window.Kuihua.showPage('kazik', { push: false, direction: 0, animate: false }); true`);
          await sleep(70);
          const bar320 = await evaluate(`(() => {
            const bar = document.querySelector('.book-bar').getBoundingClientRect();
            const items = [...document.querySelectorAll('.book-bar > *, .bar-end > *')].map((el) => ({ id: el.id || el.className, right: el.getBoundingClientRect().right, h: el.getBoundingClientRect().height }));
            return {
              sw: document.documentElement.scrollWidth,
              barRight: bar.right,
              overflow: items.filter((i) => i.right > bar.right + 1),
              barScrollOverflow: document.querySelector('.book-bar').scrollWidth > document.querySelector('.book-bar').clientWidth + 1,
            };
          })()`);
          assert.equal(bar320.sw, 320, JSON.stringify(bar320));
          assert.deepEqual(bar320.overflow, [], JSON.stringify(bar320));
          assert.equal(bar320.barScrollOverflow, false, JSON.stringify(bar320));
        }
        if (width === 390) {
          await evaluate(`window.Kuihua.showPage('kazik', { push: false, direction: 0, animate: false }); true`);
          await sleep(70);
          const touch = await evaluate(`(() => {
            const h = (el) => Math.round(el.getBoundingClientRect().height * 10) / 10;
            const ps = document.querySelector('#kazik .page-scroll');
            const nav = document.querySelector('#kazik .moves-nav-list');
            const button = document.querySelector('#kazik .copy-btn');
            button.click();
            const heights = { copy: h(button), option: h(document.querySelector('#kazik .copy-option')), index: h(document.getElementById('index-link')), search: h(document.getElementById('bar-search')), next: h(document.getElementById('next-page')) };
            button.click();
            document.getElementById('bar-search').click();
            heights.close = h(document.getElementById('search-close'));
            document.getElementById('search-close').click();
            return { heights, ps: ps.offsetWidth - ps.clientWidth, nav: nav.offsetWidth - nav.clientWidth };
          })()`);
          assert.ok(Object.values(touch.heights).every((h) => h >= 44), JSON.stringify(touch));
          assert.equal(touch.ps, 0);
          assert.equal(touch.nav, 0);
        }
      }

      await setViewport(1440, 900, { mobile: false });
      await navigate(`${target}#cover`);
      await send('Emulation.setEmulatedMedia', { media: 'print' });
      const printable = await evaluate(`({ leaves: [...document.querySelectorAll('.leaf')].filter((p) => getComputedStyle(p).display === 'block').length, bar: getComputedStyle(document.querySelector('.book-bar')).display, tools: [...document.querySelectorAll('.cover-tools button')].map((b) => getComputedStyle(b).display), search: getComputedStyle(document.querySelector('.search-layer')).display, baoyuUnfolded: getComputedStyle(document.querySelector('#prompt-baoyu-02 .pair')).maxHeight })`);
      await send('Emulation.setEmulatedMedia', { media: '' });
      assert.equal(printable.leaves, 27);
      assert.equal(printable.bar, 'none');
      assert.deepEqual(printable.tools, ['none', 'none', 'none']);
      assert.equal(printable.search, 'none');
      assert.equal(printable.baoyuUnfolded, 'none');

      await navigate(`${target}#nonexistent-master`);
      let state = await evaluate(`({ visible: [...document.querySelectorAll('.leaf')].filter((p) => !p.hidden).map((p) => p.id), hash: location.hash, title: document.title })`);
      assert.deepEqual(state, { visible: ['cover'], hash: '#cover', title: '葵花宝典 · 群侠心法录' });
      await navigate(`${target}#alexalbert`);
      state = await evaluate(`({ visible: [...document.querySelectorAll('.leaf')].filter((p) => !p.hidden).map((p) => p.id), label: document.getElementById('next-label').textContent, progress: document.getElementById('page-progress').textContent })`);
      assert.deepEqual(state, { visible: ['alexalbert'], label: '合卷', progress: '宗师谱 · 25 / 25' });
      await evaluate(`document.getElementById('next-page').click(); true`);
      await sleep(80);
      state = await evaluate(`({ page: document.getElementById('book').dataset.page, prev: getComputedStyle(document.getElementById('prev-page')).display, next: getComputedStyle(document.getElementById('next-page')).display })`);
      assert.deepEqual(state, { page: 'cover', prev: 'none', next: 'none' });
    });

    await t.test('no runtime exceptions or console errors', () => {
      assert.deepEqual(runtimeErrors, []);
      assert.deepEqual(consoleErrors, []);
    });
  } finally {
    await session.close();
  }
});
