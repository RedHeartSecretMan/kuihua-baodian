import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findChrome, launchCdpSession, sleep } from '../tests/lib/cdp.mjs';

const rootDir = fileURLToPath(new URL('..', import.meta.url));
const docsDir = path.join(rootDir, 'docs');
const target = pathToFileURL(path.join(rootDir, 'index.html')).href;

const chrome = findChrome();
if (!chrome) {
  console.error('No Chrome executable found. Set CHROME_PATH to regenerate previews.');
  process.exit(1);
}

mkdirSync(docsDir, { recursive: true });
const session = await launchCdpSession(chrome, {
  width: 1280,
  height: 800,
  deviceScaleFactor: 1,
  mobile: false,
  prefix: 'kuihua-preview-',
});

try {
  await session.navigate(`${target}#cover`);
  await sleep(300);
  const coverBuf = await session.screenshot({ format: 'jpeg', quality: 90 });
  writeFileSync(path.join(docsDir, 'preview.jpg'), coverBuf);
  console.log(`Wrote docs/preview.jpg (${coverBuf.length.toLocaleString()} bytes).`);

  await session.evaluate("window.Kuihua.showPage('directory', { push: false, direction: 0, animate: false }); true");
  await sleep(250);
  const dirBuf = await session.screenshot({ format: 'jpeg', quality: 90 });
  writeFileSync(path.join(docsDir, 'preview-zh-CN.jpg'), dirBuf);
  console.log(`Wrote docs/preview-zh-CN.jpg (${dirBuf.length.toLocaleString()} bytes).`);

  await session.evaluate(`(() => {
    window.Kuihua.showPage('theo', { push: false, direction: 0, animate: false });
    const sc = document.querySelector('#theo .page-scroll');
    const nav = document.querySelector('#theo .moves-nav');
    if (sc && nav) {
      const top = nav.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop;
      sc.scrollTop = Math.max(0, Math.round(top - 18));
    }
    return true;
  })()`);
  await sleep(250);
  await session.evaluate("(() => { const bt = document.getElementById('back-top'); if (bt) bt.hidden = true; return true; })()");
  await sleep(50);
  const masterBuf = await session.screenshot({ format: 'jpeg', quality: 90 });
  writeFileSync(path.join(docsDir, 'preview-master.jpg'), masterBuf);
  console.log(`Wrote docs/preview-master.jpg (${masterBuf.length.toLocaleString()} bytes).`);
} finally {
  await session.close();
}
