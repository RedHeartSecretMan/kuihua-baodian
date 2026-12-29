import { readFileSync } from 'node:fs';
import path from 'node:path';

const STYLE_FILES = [
  'tokens.css',
  'base.css',
  'directory.css',
  'interactive.css',
  'responsive.css',
];

const SCRIPT_FILES = [
  'utils.js',
  'lang.js',
  'copy.js',
  'router.js',
  'search.js',
  'aids.js',
];

const DIGITS = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'];

function toFinancialChinese(n) {
  if (n < 10) return DIGITS[n];
  if (n === 10) return '拾';
  if (n < 20) return `拾${DIGITS[n - 10]}`;
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones === 0 ? `${DIGITS[tens]}拾` : `${DIGITS[tens]}拾${DIGITS[ones]}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

function renderList(block) {
  const tag = block.type === 'ol' ? 'ol' : 'ul';
  const clsAttr = block.listClass ? ` class="${escapeHtml(block.listClass)}"` : '';
  const items = block.items
    .map((item) => {
      const nested = (item.children || []).map(renderList).join('');
      return `<li>${item.html}${nested}</li>`;
    })
    .join('');
  return `<${tag}${clsAttr}>${items}</${tag}>`;
}

function renderBlock(block) {
  switch (block.type) {
    case 'p':
      return `<p>${block.html}</p>`;
    case 'heading': {
      const lvl = block.level || 2;
      return `<p class="prompt-heading prompt-heading-h${lvl}"><strong>${escapeHtml(block.text)}</strong></p>`;
    }
    case 'pre':
      return `<p class="prompt-pre">${escapeHtml(block.text)}</p>`;
    case 'ul':
    case 'ol':
      return renderList(block);
    default:
      throw new Error(`Unsupported content block type: ${block.type}`);
  }
}

function spaceAroundLatin(name) {
  return /^[A-Za-z0-9@]/.test(name) || /[A-Za-z0-9]$/.test(name) ? ` ${name} ` : name;
}

function renderCopyLabel(masterName, moveNum) {
  const numeric = Number.parseInt(moveNum, 10);
  const spaced = spaceAroundLatin(masterName);
  const prefix = spaced.startsWith(' ') ? `选择语言并复制${spaced}` : `选择语言并复制${spaced}`;
  const mid = spaced.endsWith(' ') ? `的第 ${numeric} 式 prompt` : `的第 ${numeric} 式 prompt`;
  return `${prefix}${mid}`;
}

function renderMove(master, move, recentCutoff) {
  const suffix = move.id.replace(/^prompt-/, '');
  const numeric = Number.parseInt(move.number, 10);
  const moveLabel = `第${toFinancialChinese(numeric)}式`;
  const isRecent = move.date >= recentCutoff;
  const isZhOrig = master.originalLang === 'zh';
  const zhTag = isZhOrig
    ? '<span class="lang-tag is-orig">原文</span>'
    : '<span class="lang-tag">译文</span>';
  const enTag = isZhOrig
    ? '<span class="lang-tag">译校</span>'
    : '<span class="lang-tag is-orig">原文</span>';
  const zhBody = move.zh.map(renderBlock).map((line) => `              ${line}`).join('\n');
  const enBody = move.en.map(renderBlock).map((line) => `              ${line}`).join('\n');
  const foldClass = move.foldable ? ' is-folded' : '';
  const foldBar = move.foldable
    ? '\n            <div class="prompt-fold-bar"><button class="prompt-fold-btn" type="button" aria-expanded="false">展开全文</button></div>'
    : '';
  const warningHtml = move.warning
    ? `\n            <aside class="prompt-warning" aria-label="${escapeHtml(move.warning.label)}">
              <span class="warning-label">${escapeHtml(move.warning.label)}</span>
              <div><span class="warning-en" lang="en">${escapeHtml(move.warning.en)}</span><span class="warning-zh">${escapeHtml(move.warning.zh)}</span></div>
            </aside>`
    : '';
  const noteHtml = move.note
    ? `\n            <p class="prompt-note"><strong>编者注</strong>　${move.note}</p>`
    : '';
  const recentBadge = isRecent ? '<span class="prompt-recent">近三月</span>' : '';
  const signalTitleAttr = move.signal.title ? ` title="${escapeHtml(move.signal.title)}"` : '';

  return `          <article class="prompt${foldClass}" id="${escapeHtml(move.id)}" aria-labelledby="title-${escapeHtml(suffix)}">
            <header class="prompt-head">
              <span class="prompt-no" aria-hidden="true">${moveLabel}</span>
              <h3 class="prompt-title" id="title-${escapeHtml(suffix)}">${escapeHtml(move.title)}</h3>
              <div class="copy-wrap">
                <button class="copy-btn" type="button" id="copy-btn-${escapeHtml(suffix)}" data-copy-prompt="${escapeHtml(move.number)}" aria-haspopup="menu" aria-expanded="false" aria-controls="copy-menu-${escapeHtml(suffix)}" aria-label="${escapeHtml(renderCopyLabel(master.fullName, move.number))}">
                  <svg class="icon icon-copy" aria-hidden="true"><use href="#i-copy"></use></svg>
                  <svg class="icon icon-check" aria-hidden="true"><use href="#i-check"></use></svg>
                  <span class="copy-label">复制</span>
                  <svg class="icon icon-chevron" aria-hidden="true"><use href="#i-chevron"></use></svg>
                </button>
                <div class="copy-menu" id="copy-menu-${escapeHtml(suffix)}" role="menu" aria-labelledby="copy-btn-${escapeHtml(suffix)}" hidden>
                  <button class="copy-option" type="button" role="menuitem" tabindex="-1" data-copy-lang="zh">中文</button>
                  <button class="copy-option" type="button" role="menuitem" tabindex="-1" data-copy-lang="en" lang="en">English</button>
                </div>
              </div>
            </header>
            <div class="pair">
              <section class="version zh" lang="zh-CN" aria-label="第 ${numeric} 式中文">
                <h4 class="lang-label">中文 ${zhTag}</h4>
                <div class="body zh">
${zhBody}
                </div>
              </section>
              <section class="version en" lang="en" aria-label="Move ${numeric} in English">
                <h4 class="lang-label">English ${enTag}</h4>
                <div class="body en">
${enBody}
                </div>
              </section>
            </div>${foldBar}${warningHtml}${noteHtml}
            <footer class="prompt-foot">
              ${recentBadge}<span>发布于 <time datetime="${escapeHtml(move.date)}">${escapeHtml(move.date)}</time></span>
              <span class="foot-dot" aria-hidden="true"></span>
              <a href="${escapeHtml(move.source.url)}" target="_blank" rel="noopener">${escapeHtml(move.source.label)}<svg class="icon" aria-hidden="true"><use href="#i-external"></use></svg></a>
              <span class="prompt-signal"${signalTitleAttr}>${escapeHtml(move.signal.text)}</span>
            </footer>
          </article>`;
}

function renderMasterLeaf(master, index, totalMasters, recentCutoff) {
  const rank = index + 1;
  const seal = toFinancialChinese(rank);
  const sealClass = seal.length >= 3 ? 'master-seal seal-long' : 'master-seal';
  const moveCount = master.moves.length;
  const recentCount = master.moves.filter((m) => m.date >= recentCutoff).length;
  const originHtml = master.originNote
    ? `\n                <p class="origin-note">${master.originNote}</p>`
    : '';
  const bioHtml = master.bio.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
  const recentLine = `<p class="dossier-recent">本页收录 <span class="nowrap">${moveCount} 式</span>，其中近三个月（${escapeHtml(recentCutoff)} 起）发布 <span class="nowrap">${recentCount} 式</span>。</p>`;
  const principlesHtml = master.principles.map((p) => `<li>${escapeHtml(p)}</li>`).join('');
  const quoteHtml = master.quote
    ? `<blockquote class="dossier-quote">${escapeHtml(master.quote.text)}<cite>${escapeHtml(master.quote.cite)}</cite></blockquote>`
    : '';
  const movesNavHtml = moveCount >= 2
    ? `\n            <nav class="moves-nav" aria-label="招式目录">
              <span class="moves-nav-label">招式目录</span>
              <div class="moves-nav-rail">
                <button class="moves-nav-arrow is-prev" type="button" aria-label="向左滑动招式目录" hidden><svg class="icon" aria-hidden="true"><use href="#i-chevron"></use></svg></button>
                <div class="moves-nav-list">${master.moves.map((m) => {
      const label = `第${toFinancialChinese(Number.parseInt(m.number, 10))}式 · ${m.title}`;
      return `<button class="move-jump" type="button" data-move-target="${escapeHtml(m.id)}"><span class="move-jump-text">${escapeHtml(label)}</span></button>`;
    }).join('')}</div>
                <button class="moves-nav-arrow is-next" type="button" aria-label="向右滑动招式目录" hidden><svg class="icon" aria-hidden="true"><use href="#i-chevron"></use></svg></button>
              </div>
            </nav>`
    : '';
  const movesHtml = master.moves.map((m) => renderMove(master, m, recentCutoff)).join('\n\n');

  return `      <section class="leaf master-leaf" id="${escapeHtml(master.id)}" data-page="${escapeHtml(master.id)}" data-title="${escapeHtml(master.fullName)}" data-progress="宗师谱 · ${rank} / ${totalMasters}" aria-labelledby="master-${escapeHtml(master.id)}" tabindex="-1" hidden>
        <div class="page-scroll" tabindex="-1">
          <div class="page-inner">
            <div class="folio-line"><span class="folio-brand">葵花宝典 · 宗师谱</span><span class="folio-position">第 ${rank} 位 · 共 ${totalMasters} 位</span></div>
            <header class="master-head">
              <div class="${sealClass}" aria-hidden="true">${seal}</div>
              <div class="master-info">
                <div class="master-name-row"><h2 id="master-${escapeHtml(master.id)}">${escapeHtml(master.fullName)}</h2><span class="master-handle">${escapeHtml(master.handle)}</span></div>
                <p class="master-role">${escapeHtml(master.role)}</p>
                <p class="master-creed"><span class="creed-tag">心法</span><span class="creed-text">${escapeHtml(master.creed)}</span></p>${originHtml}
              </div>
            </header>
            <aside class="master-dossier" aria-label="宗师深描">
              <div class="dossier-head"><span class="dossier-label">宗师深描</span><span class="dossier-school">${escapeHtml(master.school)}</span></div>
              <div class="dossier-bio">${bioHtml}${recentLine}</div>
              <div class="dossier-side"><ul class="dossier-principles">${principlesHtml}</ul>${quoteHtml}</div>
            </aside>${movesNavHtml}
            <div class="moves">
${movesHtml}
            </div>
          </div>
        </div>
      </section>`;
}

export function renderBook(rootDir) {
  const read = (rel) => readFileSync(path.join(rootDir, rel), 'utf8');
  const version = read('VERSION').trim();
  const book = JSON.parse(read('src/data/book.json'));
  const volumes = book.volumes.map((vol) => {
    const masters = JSON.parse(read(`src/data/masters/${vol.file}`));
    const movesCount = masters.reduce((sum, m) => sum + m.moves.length, 0);
    const recentCount = masters.reduce(
      (sum, m) => sum + m.moves.filter((mv) => mv.date >= book.recentCutoff).length,
      0,
    );
    return { ...vol, masters, movesCount, recentCount };
  });

  const allMasters = volumes.flatMap((v) => v.masters);
  const totalMasters = allMasters.length;
  const totalMoves = allMasters.reduce((sum, m) => sum + m.moves.length, 0);
  const totalRecent = allMasters.reduce(
    (sum, m) => sum + m.moves.filter((mv) => mv.date >= book.recentCutoff).length,
    0,
  );
  const firstMasterId = allMasters[0].id;

  const styles = STYLE_FILES.map((file) => read(`src/styles/${file}`).trim()).join('\n\n');
  const scripts = [
    '(() => {',
    '  "use strict";',
    '',
    ...SCRIPT_FILES.map((file) => read(`src/scripts/${file}`).trim().replace(/^(?=.)/gm, '  ')),
    '})();',
  ].join('\n');

  const volumeCardsHtml = volumes
    .map(
      (v) => `                <a class="volume-card" href="#directory" data-goto="directory" data-volume="${escapeHtml(v.id)}">
                  <span class="volume-card-top"><span class="volume-eyebrow">${escapeHtml(v.numeral)}</span><span class="volume-count">${v.masters.length} 位 · ${v.movesCount} 式</span></span>
                  <strong class="volume-card-title">${escapeHtml(v.title)}</strong>
                  <span class="volume-card-blurb">${escapeHtml(v.blurb)}</span>
                </a>`,
    )
    .join('\n');

  let runningNo = 0;
  const directoryGroupsHtml = volumes
    .map((v) => {
      const itemsHtml = v.masters
        .map((m) => {
          runningNo += 1;
          const padded = String(runningNo).padStart(2, '0');
          const mRecent = m.moves.filter((mv) => mv.date >= book.recentCutoff).length;
          const recentText = mRecent > 0 ? `近三月 ${mRecent}` : '经典收录';
          return `              <a class="directory-item" href="#${escapeHtml(m.id)}" data-goto="${escapeHtml(m.id)}">
                <span class="directory-no">${padded}</span>
                <span class="directory-main"><span class="directory-name">${escapeHtml(m.displayName)}<span class="directory-handle">${escapeHtml(m.handle)}</span></span><span class="directory-role">${escapeHtml(m.role)}</span></span>
                <span class="directory-stats"><strong>${m.moves.length} 式</strong><small>${recentText}</small></span>
              </a>`;
        })
        .join('\n');
      return `              <section class="directory-group" aria-labelledby="volume-${escapeHtml(v.id)}">
                <header class="directory-group-head">
                  <div><span class="directory-volume">${escapeHtml(v.numeral)}</span><h3 id="volume-${escapeHtml(v.id)}">${escapeHtml(v.title)}</h3></div>
                  <span class="directory-group-count">${v.masters.length} 位 · ${v.movesCount} 式 · 近三月 ${v.recentCount} 式</span>
                </header>
                <p class="directory-blurb">${escapeHtml(v.blurb)}</p>
                <div class="directory-list">
${itemsHtml}
                </div>
              </section>`;
    })
    .join('\n');

  const trendsHtml = book.trends
    .map(
      (t) => `<article class="trend-card"><span class="trend-no">${escapeHtml(t.no)}</span><h4>${escapeHtml(t.title)}</h4><p>${escapeHtml(t.text)}</p></article>`,
    )
    .join('');

  const voicesHtml = book.voices
    .map(
      (v) => `<figure class="voice-item"><blockquote>${escapeHtml(v.quote)}</blockquote><figcaption>${escapeHtml(v.attribution)} · <a href="${escapeHtml(v.sourceUrl)}" target="_blank" rel="noopener">${escapeHtml(v.sourceLabel)}</a></figcaption></figure>`,
    )
    .join('');

  const masterLeavesHtml = allMasters
    .map((m, idx) => renderMasterLeaf(m, idx, totalMasters, book.recentCutoff))
    .join('\n\n');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="theme-color" content="#2a1212">
  <title>${escapeHtml(book.coverTitle)}</title>
  <meta name="description" content="${escapeHtml(book.description)}">
  <meta name="version" content="${escapeHtml(version)}">
  <link rel="icon" href="./favicon.svg" type="image/svg+xml">
  <link rel="canonical" href="${escapeHtml(book.canonicalUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(book.coverTitle)}">
  <meta property="og:description" content="${escapeHtml(book.ogDescription)}">
  <meta property="og:url" content="${escapeHtml(book.canonicalUrl)}">
  <meta property="og:image" content="${escapeHtml(book.canonicalUrl)}docs/preview.jpg">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="800">
  <meta name="twitter:card" content="summary_large_image">
  <style>
${styles}
  </style>
  <noscript>
    <style>
      html, body { height: auto; min-height: 0; background: #f5ebd4; padding: 0; display: block; }
      .book { display: block; width: 100%; height: auto; min-height: 0; overflow: visible; border: 0; border-radius: 0; box-shadow: none; }
      .leaves { position: static; display: block; overflow: visible; perspective: none; }
      .leaf, .leaf[hidden] { display: block !important; position: static; overflow: visible; height: auto; }
      .page-scroll, .cover-scroll { overflow: visible; }
      .prompt.is-folded .pair { max-height: none; overflow: visible; }
      .prompt.is-folded .pair::after, .prompt-fold-bar, .book-bar, .copy-wrap { display: none !important; }
    </style>
  </noscript>
</head>
<body>
  <svg class="svg-defs" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <symbol id="i-copy" viewBox="0 0 24 24">
      <rect x="8.5" y="8" width="11" height="12" rx="2"></rect>
      <path d="M16.5 8V6a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"></path>
    </symbol>
    <symbol id="i-check" viewBox="0 0 24 24">
      <path d="m5 12.5 4.4 4.4L19 6.8"></path>
    </symbol>
    <symbol id="i-chevron" viewBox="0 0 24 24">
      <path d="m6 9.5 6 6 6-6"></path>
    </symbol>
    <symbol id="i-external" viewBox="0 0 24 24">
      <path d="M14 5h5v5M19 5l-8 8"></path>
      <path d="M11 7H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-5"></path>
    </symbol>
  </svg>

  <div class="book" id="book" data-page="cover" data-lang="zh">
    <main class="leaves" id="leaves" aria-label="葵花宝典正文">
      <section class="leaf cover-leaf" id="cover" data-page="cover" data-title="${escapeHtml(book.title)}" aria-labelledby="book-title" tabindex="-1">
        <div class="page-scroll cover-scroll" tabindex="-1">
          <div class="cover-frame">
            <div class="cover-content">
              <div class="cover-sigil" aria-hidden="true">
                <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <g stroke="currentColor" stroke-width="1.25">
                    <g id="petal"><path d="M100 104 C112 86 111 56 100 28 C89 56 88 86 100 104 Z"/></g>
                    <use href="#petal" transform="rotate(22.5 100 100)"/><use href="#petal" transform="rotate(45 100 100)"/><use href="#petal" transform="rotate(67.5 100 100)"/><use href="#petal" transform="rotate(90 100 100)"/><use href="#petal" transform="rotate(112.5 100 100)"/><use href="#petal" transform="rotate(135 100 100)"/><use href="#petal" transform="rotate(157.5 100 100)"/><use href="#petal" transform="rotate(180 100 100)"/><use href="#petal" transform="rotate(202.5 100 100)"/><use href="#petal" transform="rotate(225 100 100)"/><use href="#petal" transform="rotate(247.5 100 100)"/><use href="#petal" transform="rotate(270 100 100)"/><use href="#petal" transform="rotate(292.5 100 100)"/><use href="#petal" transform="rotate(315 100 100)"/><use href="#petal" transform="rotate(337.5 100 100)"/>
                    <circle cx="100" cy="100" r="20"/><circle cx="100" cy="100" r="27" opacity=".55"/><circle cx="100" cy="100" r="4" fill="currentColor" stroke="none"/>
                  </g>
                </svg>
              </div>
              <h1 id="book-title">${escapeHtml(book.title)}</h1>
              <p class="cover-sub">${escapeHtml(book.subtitle)}</p>
              <p class="cover-meta">收录 ${toFinancialChinese(totalMasters)} 位宗师 · ${toFinancialChinese(totalMoves)} 式秘技 · 中英对照</p>
              <nav class="volume-guide" aria-label="四卷导览">
${volumeCardsHtml}
              </nav>
              <div class="cover-tools">
                <button class="open-book" type="button" data-goto="${escapeHtml(firstMasterId)}">开卷研读</button>
                <button class="front-link" type="button" data-goto="directory">宗师名录</button>
                <button class="search-link" id="open-search" type="button" data-open-search>检索全书</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="leaf editorial-leaf" id="directory" data-page="directory" data-title="宗师名录" data-progress="目录 · ${totalMasters} 位宗师 · ${totalMoves} 式" aria-labelledby="directory-title" tabindex="-1" hidden>
        <div class="page-scroll" tabindex="-1">
          <div class="page-inner">
            <div class="folio-line"><span class="folio-brand">葵花宝典 · 宗师谱</span><span class="folio-position">宗师名录 · ${totalMasters} 位 · ${totalMoves} 式</span></div>
            <header class="directory-head">
              <p class="directory-kicker">宗师名录 · 取法地图</p>
              <h2 id="directory-title">群侠谱系，寻人取法</h2>
              <p class="directory-lead">全书收录 ${totalMasters} 位宗师、${totalMoves} 式秘技，其中 ${totalRecent} 式发布于近三个月。按四卷主题找到人，或直接检索身份、标题与正文；每一位宗师独占一页，中英对照可逐式复制。</p>
              <div class="directory-tools">
                <button class="directory-search-btn" type="button" data-open-search>检索全书</button>
                <span>也可在任意人物页按 <kbd>/</kbd> 搜索。热度为核验日公开快照，不是效果保证。</span>
              </div>
            </header>
            <div class="directory-groups">
${directoryGroupsHtml}
            </div>
            <section class="trend-board" aria-labelledby="trend-title">
              <div class="trend-head"><p class="trend-kicker">近三月风向 · ${escapeHtml(book.recentWindowLabel)}</p><h3 id="trend-title">江湖在往哪里变</h3></div>
              <div class="trend-grid">${trendsHtml}</div>
            </section>
            <section class="editorial-voices" aria-labelledby="voices-title">
              <p class="trend-kicker">名家按语</p>
              <h3 id="voices-title">权威人士怎么看这一轮变化</h3>
              <div class="voices-grid">${voicesHtml}</div>
            </section>
            <p class="directory-foot">版本核验：${escapeHtml(book.verifiedDate)}（Asia/Shanghai） · 共 ${totalMasters} 位宗师、${totalMoves} 式；“近三月”指 ${escapeHtml(book.recentWindowLabel)}，热度为核验日公开快照。</p>
          </div>
        </div>
      </section>

${masterLeavesHtml}
    </main>

    <footer class="book-bar" aria-label="翻页控制">
      <button class="page-btn" id="prev-page" type="button" aria-label="上一页">
        <span>上一页</span>
      </button>
      <div class="book-position">
        <span id="page-progress" aria-live="polite">卷首 · 群侠名录</span>
        <span class="bar-dot" id="bar-dot" aria-hidden="true"></span>
        <button class="index-link" id="index-link" type="button">宗师名录</button>
        <button class="bar-search-btn" id="bar-search" type="button" data-open-search>检索</button>
      </div>
      <div class="bar-end">
        <div class="lang-switch" id="lang-switch" role="group" aria-label="默认阅读语言">
          <button class="lang-opt" type="button" data-lang-choice="zh" aria-pressed="true">中</button>
          <button class="lang-opt" type="button" data-lang-choice="en" lang="en" aria-pressed="false">EN</button>
        </div>
        <button class="page-btn" id="next-page" type="button" aria-label="开卷：阅读第一位宗师">
          <span id="next-label">开卷</span>
        </button>
      </div>
    </footer>
    <button class="back-top" id="back-top" type="button" aria-label="回到本页顶部" hidden>回到顶部</button>
  </div>

  <span class="sr-only" id="copy-feedback" role="status" aria-live="polite"></span>
  <div class="search-layer" id="search-layer" hidden>
    <div class="search-panel" role="dialog" aria-modal="true" aria-labelledby="search-title">
      <div class="search-head">
        <div>
          <p class="search-kicker">藏经阁 · 招式检索</p>
          <h2 class="search-title" id="search-title">从宗师、心法或正文里找一招</h2>
        </div>
        <button class="search-close" id="search-close" type="button">关闭</button>
      </div>
      <div class="search-box">
        <label class="sr-only" for="search-input">检索全书</label>
        <input class="search-input" id="search-input" type="search" autocomplete="off" spellcheck="false" placeholder="例如：验证、上下文、采访、谈判、人生意义、HTML">
      </div>
      <p class="search-meta" id="search-meta" aria-live="polite"></p>
      <div class="search-results" id="search-results"></div>
    </div>
  </div>

  <script>
${scripts}
  </script>
</body>
</html>
`;
}
