import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import http from 'node:http';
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

test('real-browser regression', { timeout: 240000 }, async (t) => {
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

    await t.test('cover axis, home button, 3-col book bar, optical alignment, single-line footers and touch targets', async () => {
      const cover = await evaluate(`(() => {
        const rect = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, width: r.width, height: r.height, center: r.left + r.width / 2 }; };
        const buttons = [...document.querySelectorAll('.cover-tools button')].map((b) => ({ text: b.textContent.trim(), cls: b.className, ...rect(b) }));
        const ps = document.querySelector('#cover .page-scroll');
        return {
          bookCenter: rect(document.getElementById('book')).center,
          middleCenter: buttons[1].center,
          buttons,
          visibleNavControls: [...document.querySelectorAll('.book-bar .page-btn, #page-progress, #index-link, #bar-search')].filter((b) => getComputedStyle(b).display !== 'none').length,
          visibleLangOpts: [...document.querySelectorAll('#lang-switch .lang-opt')].filter((b) => getComputedStyle(b).display !== 'none').length,
          pageScrollGap: ps.offsetWidth - ps.clientWidth,
          docGap: document.documentElement.offsetWidth - document.documentElement.clientWidth,
        };
      })()`);
      assert.deepEqual(cover.buttons.map((b) => b.text), ['宗师名录', '开卷研读', '检索全书']);
      assert.equal(cover.buttons[1].cls, 'open-book');
      assert.ok(Math.abs(cover.middleCenter - cover.bookCenter) < 0.6, JSON.stringify(cover));
      assert.ok(Math.abs(cover.buttons[0].width - cover.buttons[2].width) < 0.6, JSON.stringify(cover));
      assert.ok(cover.buttons.every((button) => Math.abs(button.top - cover.buttons[0].top) < 0.6));
      assert.equal(cover.visibleNavControls, 0);
      assert.equal(cover.visibleLangOpts, 2);
      assert.equal(cover.pageScrollGap, 0);
      assert.equal(cover.docGap, 0);

      // Check Home button visibility, far-edge coordinate stability and .bar-end order across cover, directory, theo & alexalbert
      const coverLangRect = await evaluate(`(() => { const r = document.getElementById('lang-switch').getBoundingClientRect(); return { left: r.left, right: r.right }; })()`);
      const barStates = [];
      for (const id of ['directory', 'theo', 'alexalbert']) {
        await evaluate(`window.Kuihua.showPage(${JSON.stringify(id)}, { push: false, direction: 0, animate: false }); true`);
        await sleep(30);
        const st = await evaluate(`(() => {
          const b = document.getElementById('book').getBoundingClientRect();
          const p = document.querySelector('.book-position').getBoundingClientRect();
          const home = document.getElementById('home-page').getBoundingClientRect();
          const next = document.getElementById('next-page').getBoundingClientRect();
          const lang = document.getElementById('lang-switch').getBoundingClientRect();
          return {
            delta: Math.abs((p.left + p.width / 2) - (b.left + b.width / 2)),
            homeHidden: document.getElementById('home-page').hidden,
            prevHidden: document.getElementById('prev-page').hidden,
            indexHidden: document.getElementById('index-link').hidden,
            searchHidden: document.getElementById('bar-search').hidden,
            homeLeft: home.left,
            nextRight: next.right,
            langLeft: lang.left,
            langRight: lang.right,
          };
        })()`);
        barStates.push({ id, ...st });
      }
      assert.ok(barStates.every((item) => item.delta < 0.6), JSON.stringify(barStates));
      assert.ok(barStates.every((item) => item.nextRight < item.langLeft), JSON.stringify(barStates));
      assert.ok(barStates.every((item) => Math.abs(item.langLeft - coverLangRect.left) < 0.6 && Math.abs(item.langRight - coverLangRect.right) < 0.6), JSON.stringify({ coverLangRect, barStates }));
      assert.ok(barStates.every((item) => Math.abs(item.homeLeft - barStates[0].homeLeft) < 0.6), JSON.stringify(barStates));
      assert.equal(barStates[0].homeHidden, false);
      assert.equal(barStates[0].prevHidden, true);
      assert.equal(barStates[0].indexHidden, true);
      assert.equal(barStates[0].searchHidden, false);
      assert.equal(barStates[1].homeHidden, false);
      assert.equal(barStates[1].prevHidden, false);
      assert.equal(barStates[1].indexHidden, false);

      // Clicking #home-page returns to #cover from any master page
      await evaluate(`document.getElementById('home-page').click(); true`);
      await sleep(60);
      assert.equal(await evaluate(`document.getElementById('book').dataset.page`), 'cover');

      // ArrowLeft on #directory still returns to #cover even though #prev-page is hidden
      await evaluate(`window.Kuihua.showPage('directory', { push: false, direction: 0, animate: false }); true`);
      await sleep(40);
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
      await sleep(60);
      assert.equal(await evaluate(`document.getElementById('book').dataset.page`), 'cover');

      // Optical vertical alignment checks inside emilkowalski, directory, theo & search-bar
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
          foot.querySelector('time'),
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

      // English optical alignment on emilkowalski and Chinese-original master kazik
      await evaluate(`window.Kuihua.setLang('en', { persist: false, announce: false }); true`);
      await sleep(40);
      const emilEnAlign = await evaluate(`(() => {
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
          foot.querySelector('time'),
          foot.querySelector('.foot-dot'),
          foot.querySelector('a'),
          foot.querySelector('a .icon'),
          foot.querySelector('.prompt-signal'),
        ].map(cy);
        const footSpread = Math.max(...footItems) - Math.min(...footItems);
        return { creedDy, noDy, copyDy, footSpread };
      })()`);
      assert.ok(emilEnAlign.creedDy < 1.0, JSON.stringify(emilEnAlign));
      assert.ok(emilEnAlign.noDy < 1.0, JSON.stringify(emilEnAlign));
      assert.ok(emilEnAlign.copyDy < 1.0, JSON.stringify(emilEnAlign));
      assert.ok(emilEnAlign.footSpread < 1.0, JSON.stringify(emilEnAlign));

      await evaluate(`window.Kuihua.showPage('kazik', { push: false, direction: 0, animate: false }); true`);
      await sleep(40);
      const kazikEnLabels = await evaluate(`(() => {
        const cy = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
        const card = document.querySelector('#prompt-kazik-01');
        return ['zh', 'en'].map((lang) => {
          const label = card.querySelector('.version.' + lang + ' .lang-label');
          const tag = label.querySelector('.lang-tag');
          return { lang, paddingTop: getComputedStyle(tag).paddingTop, dy: Math.abs(cy(label) - cy(tag)) };
        });
      })()`);
      assert.ok(kazikEnLabels.every((x) => x.paddingTop === '0px' && x.dy < 1.0), JSON.stringify(kazikEnLabels));
      await evaluate(`window.Kuihua.setLang('zh', { persist: false, announce: false }); true`);
      await sleep(40);

      await evaluate(`window.Kuihua.showPage('directory', { push: false, direction: 0, animate: false }); true`);
      await sleep(40);
      const dirAlign = await evaluate(`(() => {
        const cy = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
        const btn = document.querySelector('.directory-search-btn');
        const kbd = btn.querySelector('kbd');
        return {
          headDy: Math.abs(cy(document.getElementById('directory-title')) - cy(btn)),
          kbdDy: Math.abs(cy(kbd) - cy(btn)),
        };
      })()`);
      assert.ok(dirAlign.headDy < 1.0, JSON.stringify(dirAlign));
      assert.ok(dirAlign.kbdDy < 1.0, JSON.stringify(dirAlign));

      // Verify voice figcaption 2-part flex footer alignment and no overflow at 1440px and 1280px (zh & en)
      for (const width of [1440, 1280]) {
        await setViewport(width, 900, { mobile: false });
        for (const lang of ['zh', 'en']) {
          await evaluate(`window.Kuihua.setLang(${JSON.stringify(lang)}, { persist: false, announce: false }); true`);
          await sleep(25);
          const badVoices = await evaluate(`[...document.querySelectorAll('.voice-item figcaption')].map((fc, i) => {
            const fcRect = fc.getBoundingClientRect();
            const spRects = [...fc.querySelector('span').getClientRects()];
            const lastSpBottom = spRects[spRects.length - 1].bottom;
            const a = fc.querySelector('a');
            const aRect = a.getBoundingClientRect();
            return {
              i,
              overflow: aRect.right > fcRect.right + 1,
              wrappedLink: a.getClientRects().length !== 1,
              bottomDy: +(Math.abs(aRect.bottom - lastSpBottom)).toFixed(2),
            };
          }).filter((x) => x.overflow || x.wrappedLink || x.bottomDy >= 2)`);
          assert.deepEqual(badVoices, [], `voice figcaption issue at ${width}px ${lang}: ${JSON.stringify(badVoices)}`);
        }
      }
      await evaluate(`window.Kuihua.setLang('zh', { persist: false, announce: false }); true`);
      await setViewport(1440, 900, { mobile: false });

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
        const searchDy = Math.abs(cy(document.getElementById('search-close')) - cy(document.getElementById('search-input')));
        document.getElementById('search-close').click();
        return { noDy, navDy, searchDy, ellipsisStyleOk, ellipsisTruncated };
      })()`);
      assert.ok(align.noDy < 1.0, JSON.stringify(align));
      assert.ok(align.navDy < 1.0, JSON.stringify(align));
      assert.ok(align.searchDy < 1.0, JSON.stringify(align));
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

      // Verify ALL 81 prompt-foot rows stay single-line at 1440px and 1024px in BOTH zh and en
      for (const lang of ['zh', 'en']) {
        await evaluate(`window.Kuihua.setLang(${JSON.stringify(lang)}, { persist: false, announce: false }); true`);
        for (const width of [1440, 1024]) {
          await setViewport(width, 900, { mobile: false });
          const wrapped = [];
          for (const key of MASTER_KEYS) {
            await evaluate(`window.Kuihua.showPage(${JSON.stringify(key)}, { push: false, direction: 0, animate: false }); true`);
            const rows = await evaluate(`[...document.querySelectorAll('#${key} footer.prompt-foot')].map((f) => ({ id: f.closest('.prompt').id, h: Math.round(f.getBoundingClientRect().height * 10) / 10 }))`);
            rows.forEach((row) => { if (row.h > 46) wrapped.push({ lang, width, ...row }); });
          }
          assert.deepEqual(wrapped, [], `prompt-foot wrapped (${lang}, ${width}px): ${JSON.stringify(wrapped)}`);
        }
      }
      await evaluate(`window.Kuihua.setLang('zh', { persist: false, announce: false }); true`);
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
        button.click();
        const heights = {
          copy: h(button),
          option: optionHeight,
          home: h(document.getElementById('home-page')),
          prev: h(document.getElementById('prev-page')),
          index: h(document.getElementById('index-link')),
          search: h(document.getElementById('bar-search')),
          next: h(document.getElementById('next-page')),
        };
        return { heights, psGap: ps.offsetWidth - ps.clientWidth, navGap: nav.offsetWidth - nav.clientWidth, progress: document.getElementById('page-progress').textContent };
      })()`);
      assert.ok(Object.values(touch.heights).every((height) => height >= 44), JSON.stringify(touch));
      assert.equal(touch.psGap, 0);
      assert.equal(touch.navGap, 0);
      assert.equal(touch.progress, '20 / 25');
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
      assert.match(state.meta, /81 式/);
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
        input.value = 'ab'; input.setSelectionRange(2, 2);
        const left = new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true });
        input.dispatchEvent(left);
        const caret = !left.defaultPrevented;
        const last = document.querySelector('.search-result:last-child');
        last.focus();
        const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
        last.dispatchEvent(tab);
        const wrapForward = tab.defaultPrevented && document.activeElement === input;
        input.focus();
        const back = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
        input.dispatchEvent(back);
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
      assert.deepEqual(state, { page: 'theo', progress: '1 / 25', next: '下一页' });

      await evaluate(`document.getElementById('next-page').click(); true`);
      await sleep(80);
      assert.equal(await evaluate(`document.getElementById('book').dataset.page`), 'steipete');
      await evaluate(`document.getElementById('prev-page').click(); true`);
      await sleep(80);
      await evaluate(`document.getElementById('prev-page').click(); true`);
      await sleep(80);
      state = await evaluate(`({ page: document.getElementById('book').dataset.page, progress: document.getElementById('page-progress').textContent, next: document.getElementById('next-label').textContent, indexHidden: document.getElementById('index-link').hidden, listBeforeTrend: Boolean(document.querySelector('.directory-groups').compareDocumentPosition(document.querySelector('.trend-board')) & Node.DOCUMENT_POSITION_FOLLOWING) })`);
      assert.deepEqual(state, { page: 'directory', progress: '目录', next: '开始研读', indexHidden: true, listBeforeTrend: true });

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
      for (let i = 0; i < 20; i++) {
        await sleep(80);
        if (await evaluate(`!document.getElementById('back-top').hidden`)) break;
      }
      state = await evaluate(`({ scroll: document.querySelector('#kazik .page-scroll').scrollTop, target: document.querySelectorAll('#kazik .prompt.is-target').length, backTopVisible: !document.getElementById('back-top').hidden })`);
      assert.ok(state.scroll > 500);
      assert.equal(state.target, 1);
      assert.equal(state.backTopVisible, true);
      await evaluate(`document.getElementById('back-top').click(); true`);
      for (let i = 0; i < 40; i++) {
        await sleep(100);
        if (await evaluate(`document.querySelector('#kazik .page-scroll').scrollTop < 5 && document.getElementById('back-top').hidden`)) break;
      }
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

      await evaluate(`document.getElementById('home-page').click(); true`);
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

    await t.test('full-site English switch updates cover, directory, masters, copy, fold, search and persistence', async () => {
      await navigate(`${target}#cover`);
      await sleep(80);
      await evaluate(`document.querySelector('#lang-switch .lang-opt[data-lang-choice="en"]').click(); true`);
      await sleep(80);
      const enCover = await evaluate(`(() => ({
        htmlLang: document.documentElement.lang,
        bookLang: document.getElementById('book').dataset.lang,
        title: document.title,
        h1: document.getElementById('book-title').textContent,
        meta: document.querySelector('.cover-meta').textContent,
        buttons: [...document.querySelectorAll('.cover-tools button')].map((b) => b.textContent.trim()),
        vol0: document.querySelector('.volume-card-title').textContent,
        stored: localStorage.getItem('kuihua:lang'),
      }))()`);
      assert.deepEqual(enCover, {
        htmlLang: 'en',
        bookLang: 'en',
        title: 'Kuihua Baodian · The Sunflower Manual',
        h1: 'Kuihua Baodian',
        meta: '25 Masters · 81 Prompts · Bilingual',
        buttons: ['Directory', 'Open Book', 'Search'],
        vol0: 'Engineering Delivery',
        stored: 'en',
      });

      // Directory switches cleanly to English
      await evaluate(`window.Kuihua.showPage('directory', { push: false, direction: 0, animate: false }); true`);
      await sleep(50);
      const enDir = await evaluate(`(() => ({
        title: document.title,
        h2: document.getElementById('directory-title').textContent,
        progress: document.getElementById('page-progress').textContent,
        home: document.getElementById('home-page').textContent.trim(),
        kazik: document.querySelector('#directory a[data-goto="kazik"] .directory-name-text').textContent,
        trendTitle: document.getElementById('trend-title').textContent,
        voicesTitle: document.getElementById('voices-title').textContent,
      }))()`);
      assert.deepEqual(enDir, {
        title: 'Kuihua Baodian · Master Directory',
        h2: 'Master Directory',
        progress: 'Directory',
        home: 'Home',
        kazik: 'Kazik',
        trendTitle: 'Recent Currents',
        voicesTitle: 'Field Notes',
      });

      // Master leaf switches fully: columns, borders, copy feedback, menu order, tab title
      await evaluate(`window.Kuihua.showPage('theo', { push: false, direction: 0, animate: false }); true`);
      await sleep(60);
      const enMaster = await evaluate(`(async () => {
        const card = document.getElementById('prompt-theo-01');
        const zh = card.querySelector('.version.zh');
        const en = card.querySelector('.version.en');
        const btn = document.getElementById('copy-btn-theo-01');
        btn.click();
        const menu = document.getElementById('copy-menu-theo-01');
        const firstOpt = menu.querySelector('.copy-option').dataset.copyLang;
        const focusedOpt = document.activeElement.dataset.copyLang;
        menu.querySelector('.copy-option[data-copy-lang="en"]').click();
        await new Promise((r) => setTimeout(r, 30));
        return {
          title: document.title,
          creedTag: document.querySelector('#theo .creed-tag').textContent,
          movesLabel: document.querySelector('#theo .moves-nav-label').textContent,
          moveNo: card.querySelector('.prompt-no').textContent,
          moveTitle: card.querySelector('.prompt-title').textContent,
          zhLeft: zh.getBoundingClientRect().left,
          enLeft: en.getBoundingClientRect().left,
          enBorderLeft: getComputedStyle(en).borderLeftWidth,
          zhBorderLeft: getComputedStyle(zh).borderLeftWidth,
          firstOpt,
          focusedOpt,
          copiedLabel: btn.querySelector('.copy-label').textContent,
          status: document.getElementById('copy-feedback').textContent,
          sourceLabel: card.querySelector('.prompt-foot a span').textContent,
          signalText: card.querySelector('.prompt-signal').textContent,
        };
      })()`);
      assert.equal(enMaster.title, 'Kuihua Baodian · Theo');
      assert.equal(enMaster.creedTag, 'Creed');
      assert.equal(enMaster.movesLabel, 'Moves');
      assert.equal(enMaster.moveNo, 'Move 01');
      assert.match(enMaster.moveTitle, /retention/i);
      assert.ok(enMaster.enLeft < enMaster.zhLeft, JSON.stringify(enMaster));
      assert.equal(enMaster.enBorderLeft, '0px');
      assert.equal(enMaster.zhBorderLeft, '1px');
      assert.equal(enMaster.firstOpt, 'en');
      assert.equal(enMaster.focusedOpt, 'en');
      assert.equal(enMaster.copiedLabel, 'Copied');
      assert.match(enMaster.status, /Copied English prompt/i);
      assert.equal(enMaster.sourceLabel, 'Original Post');
      assert.match(enMaster.signalText, /views.*likes.*bookmarks/i);

      // Foldable long card toggle labels in English
      await evaluate(`window.Kuihua.showPage('baoyu', { push: false, direction: 0, animate: false }); true`);
      const foldEn = await evaluate(`(() => {
        const btn = document.querySelector('#prompt-baoyu-02 .prompt-fold-btn');
        const closed = btn.textContent;
        btn.click();
        const open = btn.textContent;
        btn.click();
        return { closed, open, title: document.title };
      })()`);
      assert.deepEqual(foldEn, { closed: 'Expand full prompt', open: 'Collapse', title: 'Kuihua Baodian · Baoyu' });

      // Reload directly into persisted English mode and verify BOTH en & zh searches work!
      await navigate(`${target}#theo`);
      await sleep(80);
      const reloadedEn = await evaluate(`(() => {
        document.getElementById('bar-search').click();
        const input = document.getElementById('search-input');
        input.value = 'retention';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        const enCount = document.querySelectorAll('.search-result').length;
        const enTitle = document.querySelector('.search-result .search-result-title')?.textContent || '';
        const enMeta = document.getElementById('search-meta').textContent;
        input.value = '人生意义';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        const zhCount = document.querySelectorAll('.search-result').length;
        document.getElementById('search-close').click();
        return {
          bookLang: document.getElementById('book').dataset.lang,
          enCount,
          enTitle,
          enMeta,
          zhCount,
        };
      })()`);
      assert.equal(reloadedEn.bookLang, 'en');
      assert.ok(reloadedEn.enCount >= 1 && /retention/i.test(reloadedEn.enTitle), JSON.stringify(reloadedEn));
      assert.match(reloadedEn.enMeta, /result/i);
      assert.ok(reloadedEn.zhCount >= 1, JSON.stringify(reloadedEn));

      // Switch back to default Chinese mode
      await evaluate(`document.querySelector('#lang-switch .lang-opt[data-lang-choice="zh"]').click(); true`);
      await sleep(60);
      const restored = await evaluate(`({ htmlLang: document.documentElement.lang, bookLang: document.getElementById('book').dataset.lang, title: document.title, home: document.getElementById('home-page').textContent.trim(), stored: localStorage.getItem('kuihua:lang') })`);
      assert.deepEqual(restored, { htmlLang: 'zh-CN', bookLang: 'zh', title: '葵花宝典 · Theo', home: '首页', stored: 'zh' });
    });

    await t.test('seven viewports in zh and en, 320px bar fit, touch targets, print and invalid hashes', async () => {
      const widths = [[1440, 900], [1366, 768], [1024, 1000], [768, 1024], [390, 844], [360, 800], [320, 700]];
      for (const lang of ['zh', 'en']) {
        await evaluate(`window.Kuihua.setLang(${JSON.stringify(lang)}, { persist: false, announce: false }); true`);
        for (const [width, height] of widths) {
          await setViewport(width, height, { mobile: width <= 768 });
          await evaluate(`window.Kuihua.showPage('cover', { push: false, direction: 0, animate: false }); true`);
          await sleep(60);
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
              pageScrollGap: ps.offsetWidth - ps.clientWidth,
            };
          })()`);
          assert.equal(metrics.sw, width, `${lang} ${width}: horizontal overflow ${JSON.stringify(metrics)}`);
          assert.ok(metrics.bookBottom <= height + 1 && metrics.barBottom <= height + 1, `${lang} ${width}: book fits`);
          assert.equal(metrics.cards, 4);
          assert.equal(metrics.clipped, 0, `${lang} ${width}: clipped cards ${JSON.stringify(metrics)}`);
          assert.equal(metrics.sameRow, true, `${lang} ${width}: buttons row ${JSON.stringify(metrics)}`);
          assert.equal(metrics.outerEqual, true, `${lang} ${width}: outer equal ${JSON.stringify(metrics)}`);
          assert.ok(metrics.middleDelta < 0.6, `${lang} ${width}: cover axis ${JSON.stringify(metrics)}`);
          assert.equal(metrics.pageScrollGap, 0);

          await evaluate(`window.Kuihua.showPage('directory', { push: false, direction: 0, animate: false }); true`);
          await sleep(50);
          const dir = await evaluate(`(() => ({ sw: document.documentElement.scrollWidth, count: document.querySelectorAll('.directory-item').length, clipped: [...document.querySelectorAll('.directory-item')].filter((a) => a.scrollWidth > a.clientWidth + 1 || a.getBoundingClientRect().right > innerWidth + 1).length }))()`);
          assert.deepEqual(dir, { sw: width, count: 25, clipped: 0 }, `${lang} ${width}: directory ${JSON.stringify(dir)}`);

          if (width === 390) {
            await evaluate(`window.Kuihua.showPage('kazik', { push: false, direction: 0, animate: false }); true`);
            await sleep(40);
            const bar390 = await evaluate(`(() => {
              const dotsVisible = [...document.querySelectorAll('.book-position .bar-dot')].every((d) => getComputedStyle(d).display !== 'none');
              const bar = document.querySelector('.book-bar');
              return {
                sw: document.documentElement.scrollWidth,
                dotsVisible,
                barScrollOverflow: bar.scrollWidth > bar.clientWidth + 1,
              };
            })()`);
            assert.deepEqual(bar390, { sw: 390, dotsVisible: true, barScrollOverflow: false }, `${lang} 390px: ${JSON.stringify(bar390)}`);
          }

          if (width === 320) {
            for (const id of ['directory', 'kazik', 'alexalbert']) {
              await evaluate(`window.Kuihua.showPage(${JSON.stringify(id)}, { push: false, direction: 0, animate: false }); true`);
              await sleep(40);
              const bar320 = await evaluate(`(() => {
                const bar = document.querySelector('.book-bar').getBoundingClientRect();
                const items = [...document.querySelectorAll('.book-bar > *, .bar-start > *, .bar-end > *')]
                  .filter((el) => getComputedStyle(el).display !== 'none')
                  .map((el) => ({ id: el.id || el.className, right: el.getBoundingClientRect().right, h: el.getBoundingClientRect().height }));
                return {
                  sw: document.documentElement.scrollWidth,
                  barRight: bar.right,
                  overflow: items.filter((i) => i.right > bar.right + 1),
                  barScrollOverflow: document.querySelector('.book-bar').scrollWidth > document.querySelector('.book-bar').clientWidth + 1,
                };
              })()`);
              assert.equal(bar320.sw, 320, `${lang} ${id}: ${JSON.stringify(bar320)}`);
              assert.deepEqual(bar320.overflow, [], `${lang} ${id}: ${JSON.stringify(bar320)}`);
              assert.equal(bar320.barScrollOverflow, false, `${lang} ${id}: ${JSON.stringify(bar320)}`);
            }
          }
        }
      }
      await evaluate(`window.Kuihua.setLang('zh', { persist: false, announce: false }); true`);

      await setViewport(1440, 900, { mobile: false });
      await navigate(`${target}#cover`);
      await send('Emulation.setEmulatedMedia', { media: 'print' });
      const printable = await evaluate(`({ leaves: [...document.querySelectorAll('.leaf')].filter((p) => getComputedStyle(p).display === 'block').length, bar: getComputedStyle(document.querySelector('.book-bar')).display, tools: getComputedStyle(document.querySelector('.cover-tools')).display, search: getComputedStyle(document.querySelector('.search-layer')).display, baoyuUnfolded: getComputedStyle(document.querySelector('#prompt-baoyu-02 .pair')).maxHeight })`);
      await send('Emulation.setEmulatedMedia', { media: '' });
      assert.equal(printable.leaves, 27);
      assert.equal(printable.bar, 'none');
      assert.equal(printable.tools, 'none');
      assert.equal(printable.search, 'none');
      assert.equal(printable.baoyuUnfolded, 'none');

      await navigate(`${target}#nonexistent-master`);
      let state = await evaluate(`({ visible: [...document.querySelectorAll('.leaf')].filter((p) => !p.hidden).map((p) => p.id), hash: location.hash, title: document.title })`);
      assert.deepEqual(state, { visible: ['cover'], hash: '#cover', title: '葵花宝典 · 群侠心法录' });
      await navigate(`${target}#alexalbert`);
      state = await evaluate(`({ visible: [...document.querySelectorAll('.leaf')].filter((p) => !p.hidden).map((p) => p.id), label: document.getElementById('next-label').textContent, progress: document.getElementById('page-progress').textContent })`);
      assert.deepEqual(state, { visible: ['alexalbert'], label: '合卷', progress: '25 / 25' });
      await evaluate(`document.getElementById('next-page').click(); true`);
      await sleep(80);
      state = await evaluate(`({ page: document.getElementById('book').dataset.page, prev: getComputedStyle(document.getElementById('prev-page')).display, next: getComputedStyle(document.getElementById('next-page')).display })`);
      assert.deepEqual(state, { page: 'cover', prev: 'none', next: 'none' });
    });

    await t.test('self-hosted fonts load over file:// and support IPA font-source override', async () => {
      await navigate(`${target}#directory`);
      await sleep(250);
      const fontInfo = await evaluate(`(async () => {
        await document.fonts.ready;
        return [...document.fonts].map((f) => ({ family: f.family.replace(/^"|"$/g, ''), status: f.status }));
      })()`);
      assert.ok(fontInfo.some((f) => f.family === 'STIX Two Text' && f.status === 'loaded'), JSON.stringify(fontInfo));
      assert.ok(fontInfo.some((f) => f.family === 'LXGW Neo ZhiSong' && f.status === 'loaded'), JSON.stringify(fontInfo));

      await send('DOM.enable');
      await send('CSS.enable');
      const doc = await send('DOM.getDocument');
      const figSpan = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '.voice-item:nth-child(3) figcaption span' });
      const pf = await send('CSS.getPlatformFontsForNode', { nodeId: figSpan.nodeId });
      const families = pf.fonts.map((f) => f.familyName);
      assert.ok(families.includes('STIX Two Text'), JSON.stringify(pf));
      assert.ok(families.includes('LXGW Neo ZhiSong'), JSON.stringify(pf));
      assert.ok(!families.includes('Songti SC'), JSON.stringify(pf));

      // IPA font source override persisted in localStorage across full reload
      await evaluate(`localStorage.setItem('kuihua:font-source', 'ipa'); true`);
      await send('Page.reload');
      await sleep(300);
      assert.equal(await evaluate(`document.documentElement.dataset.fontSource`), 'ipa');
      await evaluate(`localStorage.removeItem('kuihua:font-source'); delete document.documentElement.dataset.fontSource; true`);
    });

    await t.test('licenses.html offers a single Back link that restores reading state and prefs', async () => {
      const waitForPath = async (suffix) => {
        for (let i = 0; i < 40; i++) {
          try {
            const ready = await evaluate(`location.pathname.endsWith(${JSON.stringify(suffix)}) && document.readyState === 'complete'`);
            if (ready) return;
          } catch {}
          await sleep(100);
        }
        throw new Error(`timed out waiting for ${suffix}`);
      };

      await navigate(`${target}#directory`);
      await sleep(150);
      const savedScroll = await evaluate(`(() => {
        const ps = document.querySelector('#directory .page-scroll');
        ps.scrollTop = ps.scrollHeight;
        return Math.round(ps.scrollTop);
      })()`);
      assert.ok(savedScroll > 800, `expected scrolled directory, got ${savedScroll}`);

      await evaluate(`document.querySelector('.directory-foot a[href="./licenses.html"]').click(); true`);
      await waitForPath('/licenses.html');
      await sleep(150);

      const backInfo = await evaluate(`(() => {
        const cy = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
        const links = [...document.querySelectorAll('.back-link')];
        const opts = [...document.querySelectorAll('.lang-opt')];
        return {
          count: links.length,
          text: links[0]?.textContent,
          en: links[0]?.dataset.en,
          optDisplays: opts.map((o) => getComputedStyle(o).display),
          optDy: opts.length === 2 ? Math.abs(cy(opts[0]) - cy(opts[1])) : 99,
        };
      })()`);
      assert.equal(backInfo.count, 1);
      assert.equal(backInfo.text, '返回');
      assert.equal(backInfo.en, 'Back');
      assert.deepEqual(backInfo.optDisplays, ['flex', 'flex']);
      assert.ok(backInfo.optDy < 0.6, JSON.stringify(backInfo));

      await evaluate(`document.querySelector('[data-lang-choice="en"]').click(); true`);
      assert.equal(await evaluate(`document.querySelector('.back-link').textContent`), 'Back');
      await evaluate(`document.querySelector('[data-lang-choice="zh"]').click(); true`);
      assert.equal(await evaluate(`document.querySelector('.back-link').textContent`), '返回');

      await evaluate(`document.querySelector('[data-font-choice="ipa"]').click(); true`);
      assert.equal(await evaluate(`document.documentElement.dataset.fontSource`), 'ipa');
      assert.equal(await evaluate(`localStorage.getItem('kuihua:font-source')`), 'ipa');
      await sleep(80);
      await evaluate(`document.querySelector('.back-link').click(); true`);
      await waitForPath('/index.html');
      await evaluate('document.fonts.ready');
      await sleep(200);

      const restored = await evaluate(`(() => ({
        hash: location.hash,
        page: document.getElementById('book')?.dataset.page,
        scrollTop: Math.round(document.querySelector('#directory .page-scroll')?.scrollTop || 0),
        maxScroll: (() => { const ps = document.querySelector('#directory .page-scroll'); return Math.round(ps.scrollHeight - ps.clientHeight); })(),
        backTopHidden: document.getElementById('back-top')?.hidden,
        fontSource: document.documentElement.dataset.fontSource,
      }))()`);
      assert.equal(restored.hash, '#directory', JSON.stringify(restored));
      assert.equal(restored.page, 'directory', JSON.stringify(restored));
      // The IPA font source may reflow the page on machines without IPA fonts, so compare against the clamped target.
      const expectedScroll = Math.min(savedScroll, restored.maxScroll);
      assert.ok(restored.scrollTop > 800 && Math.abs(restored.scrollTop - expectedScroll) <= 40, `expected ~${expectedScroll}, got ${JSON.stringify(restored)}`);
      assert.equal(restored.backTopHidden, false, JSON.stringify(restored));
      assert.equal(restored.fontSource, 'ipa', JSON.stringify(restored));

      await evaluate(`localStorage.removeItem('kuihua:font-source'); localStorage.removeItem('kuihua:lang'); delete document.documentElement.dataset.fontSource; sessionStorage.removeItem('kuihua:return'); true`);

      // Direct visit fallback (no sessionStorage return state, no referrer under file://) falls back to index.html cover.
      const licensesUrl = target.replace(/index\.html$/, 'licenses.html');
      await navigate(licensesUrl);
      await waitForPath('/licenses.html');
      await sleep(100);
      await evaluate(`document.querySelector('.back-link').click(); true`);
      await waitForPath('/index.html');
      await sleep(200);
      const fallback = await evaluate(`({ path: location.pathname, hash: location.hash, page: document.getElementById('book')?.dataset.page })`);
      assert.ok(fallback.path.endsWith('/index.html'), JSON.stringify(fallback));
      assert.ok(fallback.hash === '' || fallback.hash === '#cover', JSON.stringify(fallback));
      assert.equal(fallback.page, 'cover', JSON.stringify(fallback));
    });

    await t.test('reload and delayed-font load stay layout-stable with zero stuck pre-paint flags', async () => {
      const mime = { '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
      let fontDelayMs = 200;
      const server = http.createServer((req, res) => {
        const reqPath = (req.url || '/').split('?')[0];
        const filePath = path.join(root, reqPath === '/' ? 'index.html' : reqPath);
        if (!filePath.startsWith(root) || !existsSync(filePath)) {
          res.writeHead(404); res.end('Not found'); return;
        }
        const ext = path.extname(filePath);
        const body = readFileSync(filePath);
        const sendBody = () => {
          res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream', 'Cache-Control': 'max-age=600' });
          res.end(body);
        };
        if (ext === '.woff2' && fontDelayMs > 0) setTimeout(sendBody, fontDelayMs);
        else sendBody();
      });
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
      const baseUrl = `http://127.0.0.1:${server.address().port}/index.html`;

      const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', {
        source: `
          window.__reloadCls = [];
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
              if (!e.hadRecentInput) window.__reloadCls.push({ t: Math.round(e.startTime), v: e.value });
            }
          }).observe({ type: 'layout-shift', buffered: true });
        `,
      });
      await send('Network.enable');

      try {
        // Detect whether host OS has a real CJK font matching "LXGW Fallback"
        fontDelayMs = 0;
        await setViewport(1440, 900, { mobile: false });
        await send('Network.setCacheDisabled', { cacheDisabled: false });
        await evaluate(`localStorage.setItem('kuihua:lang', 'zh'); true`);
        await navigate(`${baseUrl}#cover`);
        await evaluate('document.fonts.ready');
        const hasLocalCjkFallback = await evaluate(`(async () => {
          const box = document.createElement('div');
          box.style.cssText = 'position:fixed;left:-9999px;top:0;font-size:40px;white-space:nowrap;visibility:hidden;';
          const real = document.createElement('span');
          real.style.fontFamily = '"LXGW Neo ZhiSong"';
          real.textContent = '葵花宝典';
          const fb = document.createElement('span');
          fb.style.fontFamily = '"LXGW Fallback"';
          fb.textContent = '葵花宝典';
          box.append(real, fb);
          document.body.appendChild(box);
          await document.fonts.ready;
          const rr = real.getBoundingClientRect();
          const fr = fb.getBoundingClientRect();
          const fbLoaded = [...document.fonts].some((f) => f.family.replace(/^"|"$/g, '') === 'LXGW Fallback' && f.status === 'loaded');
          box.remove();
          return fbLoaded && Math.abs(fr.width - rr.width) / rr.width < 0.1 && Math.abs(fr.height - rr.height) <= 2;
        })()`);

        // 1. Within-block reload (40ms < 100ms block period): CLS must be 0 on ALL OSes
        fontDelayMs = 40;
        await send('Network.setCacheDisabled', { cacheDisabled: true });
        for (const scenario of [
          { hash: '#cover', lang: 'zh' },
          { hash: '#theo', lang: 'zh' },
          { hash: '#cover', lang: 'en' },
        ]) {
          await navigate(`${baseUrl}${scenario.hash}`);
          await evaluate(`localStorage.setItem('kuihua:lang', ${JSON.stringify(scenario.lang)}); true`);
          await send('Page.reload', { ignoreCache: true });
          await sleep(400);
          await evaluate('document.fonts.ready');
          await sleep(150);
          const res = await evaluate(`({
            cls: window.__reloadCls.reduce((s, e) => s + e.v, 0),
            entries: window.__reloadCls,
            initialRoute: document.documentElement.dataset.initialRoute,
            pendingLang: document.documentElement.dataset.pendingLang,
            bookLang: document.getElementById('book').dataset.lang,
          })`);
          assert.equal(res.initialRoute, undefined, `40ms ${scenario.lang} ${scenario.hash}: stuck initialRoute`);
          assert.equal(res.pendingLang, undefined, `40ms ${scenario.lang} ${scenario.hash}: stuck pendingLang`);
          assert.equal(res.bookLang, scenario.lang, `40ms ${scenario.lang} ${scenario.hash}: wrong lang`);
          assert.equal(res.cls, 0, `40ms ${scenario.lang} ${scenario.hash}: CLS=${res.cls.toFixed(5)} ${JSON.stringify(res.entries)}`);
        }

        // 2. Delayed-font swap (200ms > 100ms block period) at desktop (1440x900) and mobile (390x844)
        fontDelayMs = 200;
        for (const [w, h, mobile] of [[1440, 900, false], [390, 844, true]]) {
          await setViewport(w, h, { mobile });
          for (const scenario of [
            { hash: '#cover', lang: 'zh' },
            { hash: '#theo', lang: 'zh' },
            { hash: '#cover', lang: 'en' },
          ]) {
            await navigate(`${baseUrl}${scenario.hash}`);
            await evaluate(`localStorage.setItem('kuihua:lang', ${JSON.stringify(scenario.lang)}); true`);
            await send('Page.reload', { ignoreCache: true });
            await sleep(450);
            await evaluate('document.fonts.ready');
            await sleep(250);
            const res = await evaluate(`({
              cls: window.__reloadCls.reduce((s, e) => s + e.v, 0),
              entries: window.__reloadCls,
              initialRoute: document.documentElement.dataset.initialRoute,
              pendingLang: document.documentElement.dataset.pendingLang,
              bookLang: document.getElementById('book').dataset.lang,
              page: document.getElementById('book').dataset.page,
            })`);
            assert.equal(res.initialRoute, undefined, `${w}px ${scenario.lang} ${scenario.hash}: stuck initialRoute`);
            assert.equal(res.pendingLang, undefined, `${w}px ${scenario.lang} ${scenario.hash}: stuck pendingLang`);
            assert.equal(res.bookLang, scenario.lang, `${w}px ${scenario.lang} ${scenario.hash}: wrong lang`);
            if (scenario.lang === 'en') {
              assert.ok(res.cls < 0.01, `${w}px en ${scenario.hash}: CLS=${res.cls.toFixed(5)} ${JSON.stringify(res.entries)}`);
            } else if (hasLocalCjkFallback) {
              assert.ok(res.cls < 0.002, `${w}px zh ${scenario.hash}: CLS=${res.cls.toFixed(5)} ${JSON.stringify(res.entries)}`);
            }
          }
        }

        // 3. Warm reload (cache enabled) must produce 0 CLS on #cover and #theo on ALL OSes
        fontDelayMs = 0;
        await setViewport(1440, 900, { mobile: false });
        await send('Network.setCacheDisabled', { cacheDisabled: false });
        await evaluate(`localStorage.setItem('kuihua:lang', 'zh'); true`);
        for (const hash of ['#cover', '#theo']) {
          await navigate(`${baseUrl}${hash}`);
          await evaluate('document.fonts.ready');
          await sleep(150);
          await send('Page.reload', { ignoreCache: false });
          await sleep(450);
          await evaluate('document.fonts.ready');
          await sleep(150);
          const warm = await evaluate(`({ cls: window.__reloadCls.reduce((s, e) => s + e.v, 0), entries: window.__reloadCls })`);
          assert.equal(warm.cls, 0, `warm reload ${hash}: CLS=${warm.cls} ${JSON.stringify(warm.entries)}`);
        }
      } finally {
        await send('Page.removeScriptToEvaluateOnNewDocument', { identifier }).catch(() => {});
        await send('Network.setCacheDisabled', { cacheDisabled: false }).catch(() => {});
        await setViewport(1440, 900, { mobile: false });
        server.close();
      }
    });

    await t.test('no runtime exceptions or console errors', () => {
      assert.deepEqual(runtimeErrors, []);
      assert.deepEqual(consoleErrors, []);
    });
  } finally {
    await session.close();
  }
});
