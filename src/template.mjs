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
const CJK_RE = /[\u4e00-\u9fff]/;

const SOURCE_LABELS_EN = {
  原帖: 'Original Post',
  Substack: 'Substack',
  作者原文: "Author's Post",
  原文仓库: 'Source Repo',
  作者博客: "Author's Blog",
  公众号原文: 'WeChat Article',
  网易号同步稿: 'Mirrored Article',
  开源技能原文: 'Open-Source Skill',
};

const SIGNAL_TITLE_MAP = {
  'X 核验快照（2026-12-28）': 'X snapshot (2026-12-28)',
  '来源平台无公开点赞/浏览计数': 'No public likes or views on source platform',
  'GitHub 仓库核验快照（2026-12-28）': 'GitHub snapshot (2026-12-28)',
  '作者博客无公开阅读/点赞计数': "No public counters on author's blog",
  '公众号原号不公开阅读/点赞计数': 'WeChat does not expose public read/like counts',
  '公众号原号不公开阅读/点赞计数（搜狐同步稿数据见编者注）': 'WeChat hides public counts (mirror stats in editor note)',
  'X 核验快照（2026-12-28），与第 8 式同帖': 'X snapshot (2026-12-28), shared with Move 08',
  'X 核验快照（2026-12-28），与第 7 式同帖': 'X snapshot (2026-12-28), shared with Move 07',
  '来源平台无公开阅读/点赞计数': 'No public read or like counts on source platform',
  '作者 X 公告帖快照（2026-12-28），非单条 prompt 独立热度': 'Announcement post snapshot (2026-12-28), not standalone prompt metrics',
  'GitHub 与 HN 核验快照（2026-12-28）': 'GitHub & HN snapshot (2026-12-28)',
};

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

function plural(count, singular, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function translateSourceLabel(label) {
  const mapped = SOURCE_LABELS_EN[label];
  if (!mapped) throw new Error(`Missing English source label mapping for: ${label}`);
  return mapped;
}

function translateSignalText(text) {
  let out = null;
  let m;
  if ((m = text.match(/^X · ([\d,]+) 浏览 · ([\d,]+) 赞 · ([\d,]+) 书签（同帖）$/))) {
    out = `X · ${m[1]} views · ${m[2]} likes · ${m[3]} bookmarks (same post)`;
  } else if ((m = text.match(/^X · ([\d,]+) 浏览 · ([\d,]+) 赞 · ([\d,]+) 书签$/))) {
    out = `X · ${m[1]} views · ${m[2]} likes · ${m[3]} bookmarks`;
  } else if ((m = text.match(/^X 公告帖 · ([\d,]+) 浏览 · ([\d,]+) 赞 · ([\d,]+) 书签$/))) {
    out = `X post · ${m[1]} views · ${m[2]} likes · ${m[3]} bookmarks`;
  } else if ((m = text.match(/^GitHub · ([\d,]+) 星 · HN ([\d,]+) 分$/))) {
    out = `GitHub · ${m[1]} stars · HN ${m[2]} pts`;
  } else if ((m = text.match(/^GitHub · ([\d,]+) 星$/))) {
    out = `GitHub · ${m[1]} stars`;
  } else if (text === 'Substack · 无公开计数') {
    out = 'Substack · No public counter';
  } else if (text === '作者博客 · 无公开计数') {
    out = "Author's blog · No public counter";
  } else if (text === '公众号原文 · 无公开计数') {
    out = 'WeChat · No public counter';
  } else if (text === '网易号同步稿 · 无公开计数') {
    out = 'Mirror · No public counter';
  }
  if (!out || CJK_RE.test(out)) {
    throw new Error(`Missing or incomplete English signal mapping for: ${text}`);
  }
  return out;
}

function translateSignalTitle(title) {
  if (!title) return '';
  const mapped = SIGNAL_TITLE_MAP[title];
  if (!mapped || CJK_RE.test(mapped)) {
    throw new Error(`Missing English signal title mapping for: ${title}`);
  }
  return mapped;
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
  return `选择语言并复制${spaced}的第 ${numeric} 式 prompt`;
}

function renderCopyLabelEn(masterEnName, moveNum) {
  const numeric = Number.parseInt(moveNum, 10);
  return `Choose language and copy ${masterEnName}'s Move ${numeric} prompt`;
}

function renderMove(master, enMaster, move, enMove, recentCutoff) {
  const suffix = move.id.replace(/^prompt-/, '');
  const numeric = Number.parseInt(move.number, 10);
  const padded = String(numeric).padStart(2, '0');
  const moveLabel = `第${toFinancialChinese(numeric)}式`;
  const moveLabelEn = `Move ${padded}`;
  const isRecent = move.date >= recentCutoff;
  const isZhOrig = master.originalLang === 'zh';
  const zhTag = isZhOrig
    ? '<span class="lang-tag is-orig" data-en="Original">原文</span>'
    : '<span class="lang-tag" data-en="Translation">译文</span>';
  const enTag = isZhOrig
    ? '<span class="lang-tag" data-en="Translation">译校</span>'
    : '<span class="lang-tag is-orig" data-en="Original">原文</span>';
  const zhBody = move.zh.map(renderBlock).map((line) => `              ${line}`).join('\n');
  const enBody = move.en.map(renderBlock).map((line) => `              ${line}`).join('\n');
  const foldClass = move.foldable ? ' is-folded' : '';
  const foldBar = move.foldable
    ? '\n            <div class="prompt-fold-bar"><button class="prompt-fold-btn" type="button" aria-expanded="false">展开全文</button></div>'
    : '';
  const warningHtml = move.warning
    ? `\n            <aside class="prompt-warning" aria-label="${escapeHtml(move.warning.label)}" data-en-aria="Author Warning">
              <span class="warning-label" data-en="Author Warning">${escapeHtml(move.warning.label)}</span>
              <div><span class="warning-en" lang="en">${escapeHtml(move.warning.en)}</span><span class="warning-zh">${escapeHtml(move.warning.zh)}</span></div>
            </aside>`
    : '';
  if (move.note && !enMove.note) {
    throw new Error(`Missing English note for ${move.id}`);
  }
  const noteHtml = move.note
    ? `\n            <p class="prompt-note"><strong data-en="Editor's Note">编者注</strong><span class="note-sep" data-en=" — ">　</span><span class="note-body" data-en="${escapeHtml(enMove.note)}">${escapeHtml(move.note)}</span></p>`
    : '';
  const recentBadge = isRecent ? '<span class="prompt-recent" data-en="Recent">近三月</span>' : '';
  const enSourceLabel = translateSourceLabel(move.source.label);
  const enSignalText = translateSignalText(move.signal.text);
  const enSignalTitle = translateSignalTitle(move.signal.title);
  const signalTitleAttr = move.signal.title ? ` title="${escapeHtml(move.signal.title)}"` : '';
  const enSignalTitleAttr = enSignalTitle ? ` data-en-title="${escapeHtml(enSignalTitle)}"` : '';
  const copyAriaZh = renderCopyLabel(master.fullName, move.number);
  const copyAriaEn = renderCopyLabelEn(enMaster.fullName || master.fullName, move.number);

  return `          <article class="prompt${foldClass}" id="${escapeHtml(move.id)}" aria-labelledby="title-${escapeHtml(suffix)}">
            <header class="prompt-head">
              <span class="prompt-no" aria-hidden="true" data-en="${escapeHtml(moveLabelEn)}">${moveLabel}</span>
              <h3 class="prompt-title" id="title-${escapeHtml(suffix)}" data-en="${escapeHtml(enMove.title)}">${escapeHtml(move.title)}</h3>
              <div class="copy-wrap">
                <button class="copy-btn" type="button" id="copy-btn-${escapeHtml(suffix)}" data-copy-prompt="${escapeHtml(move.number)}" aria-haspopup="menu" aria-expanded="false" aria-controls="copy-menu-${escapeHtml(suffix)}" aria-label="${escapeHtml(copyAriaZh)}" data-en-aria="${escapeHtml(copyAriaEn)}">
                  <svg class="icon icon-copy" aria-hidden="true"><use href="#i-copy"></use></svg>
                  <svg class="icon icon-check" aria-hidden="true"><use href="#i-check"></use></svg>
                  <span class="copy-label" data-en="Copy">复制</span>
                  <svg class="icon icon-chevron" aria-hidden="true"><use href="#i-chevron"></use></svg>
                </button>
                <div class="copy-menu" id="copy-menu-${escapeHtml(suffix)}" role="menu" aria-labelledby="copy-btn-${escapeHtml(suffix)}" hidden>
                  <button class="copy-option" type="button" role="menuitem" tabindex="-1" data-copy-lang="zh">中文</button>
                  <button class="copy-option" type="button" role="menuitem" tabindex="-1" data-copy-lang="en" lang="en">English</button>
                </div>
              </div>
            </header>
            <div class="pair">
              <section class="version zh" lang="zh-CN" aria-label="第 ${numeric} 式中文" data-en-aria="Move ${numeric} in Chinese">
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
              ${recentBadge}<time datetime="${escapeHtml(move.date)}">${escapeHtml(move.date)}</time>
              <span class="foot-dot" aria-hidden="true"></span>
              <a href="${escapeHtml(move.source.url)}" target="_blank" rel="noopener"><span data-en="${escapeHtml(enSourceLabel)}">${escapeHtml(move.source.label)}</span><svg class="icon" aria-hidden="true"><use href="#i-external"></use></svg></a>
              <span class="prompt-signal" data-en="${escapeHtml(enSignalText)}"${signalTitleAttr}${enSignalTitleAttr}>${escapeHtml(move.signal.text)}</span>
            </footer>
          </article>`;
}

function renderMasterLeaf(master, enMaster, index, totalMasters, recentCutoff) {
  if (!enMaster) throw new Error(`Missing English locale entry for master: ${master.id}`);
  for (const field of ['role', 'creed', 'school']) {
    if (!enMaster[field]) throw new Error(`Missing English ${field} for master: ${master.id}`);
  }
  if (!Array.isArray(enMaster.bio) || enMaster.bio.length !== master.bio.length) {
    throw new Error(`English bio length mismatch for master: ${master.id}`);
  }
  if (!Array.isArray(enMaster.principles) || enMaster.principles.length !== master.principles.length) {
    throw new Error(`English principles length mismatch for master: ${master.id}`);
  }
  if (master.quote && (!enMaster.quote || !enMaster.quote.text || !enMaster.quote.cite)) {
    throw new Error(`Missing English quote for master: ${master.id}`);
  }

  const rank = index + 1;
  const seal = toFinancialChinese(rank);
  const sealClass = seal.length >= 3 ? 'master-seal seal-long' : 'master-seal';
  const moveCount = master.moves.length;
  const nameEnAttr = enMaster.fullName ? ` data-en="${escapeHtml(enMaster.fullName)}"` : '';
  const bioHtml = master.bio
    .map((p, idx) => `<p data-en="${escapeHtml(enMaster.bio[idx])}">${escapeHtml(p)}</p>`)
    .join('');
  const principlesHtml = master.principles
    .map((p, idx) => `<li data-en="${escapeHtml(enMaster.principles[idx])}">${escapeHtml(p)}</li>`)
    .join('');
  const quoteHtml = master.quote
    ? `<blockquote class="dossier-quote"><span data-en="${escapeHtml(enMaster.quote.text)}">${escapeHtml(master.quote.text)}</span><cite data-en="${escapeHtml(enMaster.quote.cite)}">${escapeHtml(master.quote.cite)}</cite></blockquote>`
    : '';
  const movesNavHtml = moveCount >= 2
    ? `\n            <nav class="moves-nav" aria-label="招式目录" data-en-aria="Moves">
              <span class="moves-nav-label" data-en="Moves">招式目录</span>
              <div class="moves-nav-rail">
                <button class="moves-nav-arrow is-prev" type="button" aria-label="向左滑动招式目录" data-en-aria="Scroll moves left" hidden><svg class="icon" aria-hidden="true"><use href="#i-chevron"></use></svg></button>
                <div class="moves-nav-list">${master.moves.map((m) => {
      const enMove = enMaster.moves?.[m.id];
      if (!enMove?.title) throw new Error(`Missing English move title for: ${m.id}`);
      const num = Number.parseInt(m.number, 10);
      const label = `第${toFinancialChinese(num)}式 · ${m.title}`;
      const labelEn = `Move ${String(num).padStart(2, '0')} · ${enMove.title}`;
      return `<button class="move-jump" type="button" data-move-target="${escapeHtml(m.id)}"><span class="move-jump-text" data-en="${escapeHtml(labelEn)}">${escapeHtml(label)}</span></button>`;
    }).join('')}</div>
                <button class="moves-nav-arrow is-next" type="button" aria-label="向右滑动招式目录" data-en-aria="Scroll moves right" hidden><svg class="icon" aria-hidden="true"><use href="#i-chevron"></use></svg></button>
              </div>
            </nav>`
    : '';
  const movesHtml = master.moves
    .map((m) => {
      const enMove = enMaster.moves?.[m.id];
      if (!enMove?.title) throw new Error(`Missing English move for: ${m.id}`);
      return renderMove(master, enMaster, m, enMove, recentCutoff);
    })
    .join('\n\n');

  return `      <section class="leaf master-leaf" id="${escapeHtml(master.id)}" data-page="${escapeHtml(master.id)}" data-title="${escapeHtml(master.fullName)}" data-title-en="${escapeHtml(enMaster.tabTitle || master.fullName)}" data-progress="${rank} / ${totalMasters}" aria-labelledby="master-${escapeHtml(master.id)}" tabindex="-1" hidden>
        <div class="page-scroll" tabindex="-1">
          <div class="page-inner">
            <div class="folio-line"><span class="folio-brand" data-en="Kuihua Baodian">葵花宝典</span><span class="folio-position">${rank} / ${totalMasters}</span></div>
            <header class="master-head">
              <div class="${sealClass}" aria-hidden="true">${seal}</div>
              <div class="master-info">
                <div class="master-name-row"><h2 id="master-${escapeHtml(master.id)}"${nameEnAttr}>${escapeHtml(master.fullName)}</h2><span class="master-handle">${escapeHtml(master.handle)}</span></div>
                <p class="master-role" data-en="${escapeHtml(enMaster.role)}">${escapeHtml(master.role)}</p>
                <p class="master-creed"><span class="creed-tag" data-en="Creed">心法</span><span class="creed-text" data-en="${escapeHtml(enMaster.creed)}">${escapeHtml(master.creed)}</span></p>
              </div>
            </header>
            <aside class="master-dossier" aria-label="宗师简介" data-en-aria="Master dossier">
              <div class="dossier-head"><span class="dossier-school" data-en="${escapeHtml(enMaster.school)}">${escapeHtml(master.school)}</span><span class="dossier-count" data-en="${plural(moveCount, 'move')}">${moveCount} 式</span></div>
              <div class="dossier-bio">${bioHtml}</div>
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
  const enBook = JSON.parse(read('src/data/en/book.json'));
  if (!enBook.title || !enBook.coverTitle || !enBook.recentWindowLabel) {
    throw new Error('src/data/en/book.json is missing required top-level fields');
  }
  const volumes = book.volumes.map((vol) => {
    const enVol = enBook.volumes?.[vol.id];
    if (!enVol?.numeral || !enVol?.title || !enVol?.blurb) {
      throw new Error(`Missing English locale for volume: ${vol.id}`);
    }
    const masters = JSON.parse(read(`src/data/masters/${vol.file}`));
    const enMasters = JSON.parse(read(`src/data/en/${vol.file}`));
    const movesCount = masters.reduce((sum, m) => sum + m.moves.length, 0);
    return { ...vol, enVol, masters, enMasters, movesCount };
  });

  const allEntries = volumes.flatMap((v) => v.masters.map((m) => ({ master: m, enMaster: v.enMasters[m.id] })));
  const totalMasters = allEntries.length;
  const totalMoves = allEntries.reduce((sum, e) => sum + e.master.moves.length, 0);
  const firstMasterId = allEntries[0].master.id;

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
                  <span class="volume-card-top"><span class="volume-eyebrow" data-en="${escapeHtml(v.enVol.numeral)}">${escapeHtml(v.numeral)}</span><span class="volume-count" data-en="${plural(v.masters.length, 'master')} · ${plural(v.movesCount, 'move')}">${v.masters.length} 位 · ${v.movesCount} 式</span></span>
                  <strong class="volume-card-title" data-en="${escapeHtml(v.enVol.title)}">${escapeHtml(v.title)}</strong>
                  <span class="volume-card-blurb" data-en="${escapeHtml(v.enVol.blurb)}">${escapeHtml(v.blurb)}</span>
                </a>`,
    )
    .join('\n');

  let runningNo = 0;
  const directoryGroupsHtml = volumes
    .map((v) => {
      const itemsHtml = v.masters
        .map((m) => {
          runningNo += 1;
          const enMaster = v.enMasters[m.id];
          if (!enMaster?.role) throw new Error(`Missing English directory role for: ${m.id}`);
          const padded = String(runningNo).padStart(2, '0');
          const nameHtml = enMaster.displayName && enMaster.displayName !== m.displayName
            ? `<span class="directory-name-text" data-en="${escapeHtml(enMaster.displayName)}">${escapeHtml(m.displayName)}</span>`
            : escapeHtml(m.displayName);
          return `              <a class="directory-item" href="#${escapeHtml(m.id)}" data-goto="${escapeHtml(m.id)}">
                <span class="directory-no">${padded}</span>
                <span class="directory-main"><span class="directory-name">${nameHtml}<span class="directory-handle">${escapeHtml(m.handle)}</span></span><span class="directory-role" data-en="${escapeHtml(enMaster.role)}">${escapeHtml(m.role)}</span></span>
                <span class="directory-stats"><strong data-en="${plural(m.moves.length, 'move')}">${m.moves.length} 式</strong></span>
              </a>`;
        })
        .join('\n');
      return `              <section class="directory-group" aria-labelledby="volume-${escapeHtml(v.id)}">
                <header class="directory-group-head">
                  <div><span class="directory-volume" data-en="${escapeHtml(v.enVol.numeral)}">${escapeHtml(v.numeral)}</span><h3 id="volume-${escapeHtml(v.id)}" data-en="${escapeHtml(v.enVol.title)}">${escapeHtml(v.title)}</h3></div>
                  <span class="directory-group-count" data-en="${plural(v.masters.length, 'master')} · ${plural(v.movesCount, 'move')}">${v.masters.length} 位 · ${v.movesCount} 式</span>
                </header>
                <p class="directory-blurb" data-en="${escapeHtml(v.enVol.blurb)}">${escapeHtml(v.blurb)}</p>
                <div class="directory-list">
${itemsHtml}
                </div>
              </section>`;
    })
    .join('\n');

  const trendsHtml = book.trends
    .map((t) => {
      const enTrend = enBook.trends?.[t.no];
      if (!enTrend?.title || !enTrend?.text) throw new Error(`Missing English trend: ${t.no}`);
      return `<article class="trend-card"><span class="trend-no">${escapeHtml(t.no)}</span><h4 data-en="${escapeHtml(enTrend.title)}">${escapeHtml(t.title)}</h4><p data-en="${escapeHtml(enTrend.text)}">${escapeHtml(t.text)}</p></article>`;
    })
    .join('');

  if (!Array.isArray(enBook.voices) || enBook.voices.length !== book.voices.length) {
    throw new Error('src/data/en/book.json voices length mismatch');
  }
  const voicesHtml = book.voices
    .map((v, idx) => {
      const enVoice = enBook.voices[idx];
      if (!enVoice?.quote || !enVoice?.attribution) throw new Error(`Missing English voice at index ${idx}`);
      return `<figure class="voice-item"><blockquote data-en="${escapeHtml(enVoice.quote)}">${escapeHtml(v.quote)}</blockquote><figcaption><span data-en="${escapeHtml(enVoice.attribution)}">${escapeHtml(v.attribution)}</span><a href="${escapeHtml(v.sourceUrl)}" target="_blank" rel="noopener" data-en="Source">${escapeHtml(v.sourceLabel)}</a></figcaption></figure>`;
    })
    .join('');

  const masterLeavesHtml = allEntries
    .map((e, idx) => renderMasterLeaf(e.master, e.enMaster, idx, totalMasters, book.recentCutoff))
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
  <link rel="preload" as="font" type="font/woff2" href="./fonts/stix-two-text-latin.woff2" crossorigin>
  <link rel="preload" as="font" type="font/woff2" href="./fonts/lxgw-neo-zhisong-400.woff2" crossorigin>
  <script>
    (function () {
      var root = document.documentElement;
      try {
        if (localStorage.getItem('kuihua:font-source') === 'ipa') {
          root.dataset.fontSource = 'ipa';
        }
        if (localStorage.getItem('kuihua:lang') === 'en') {
          root.lang = 'en';
          root.dataset.pendingLang = 'en';
        }
      } catch (e) {}
      if (location.hash && location.hash !== '#cover') {
        root.dataset.initialRoute = 'inner';
      }
    })();
  </script>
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
    <main class="leaves" id="leaves" aria-label="葵花宝典正文" data-en-aria="Kuihua Baodian content">
      <section class="leaf cover-leaf" id="cover" data-page="cover" data-title="${escapeHtml(book.title)}" data-title-en="${escapeHtml(enBook.title)}" data-tab-title="${escapeHtml(book.coverTitle)}" data-tab-title-en="${escapeHtml(enBook.coverTitle)}" aria-labelledby="book-title" tabindex="-1">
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
              <h1 id="book-title" data-en="${escapeHtml(enBook.title)}">${escapeHtml(book.title)}</h1>
              <p class="cover-meta" data-en="${totalMasters} Masters · ${totalMoves} Prompts · Bilingual">${totalMasters} 位宗师 · ${totalMoves} 式秘技 · 中英对照</p>
              <nav class="volume-guide" aria-label="四卷导览" data-en-aria="Four-volume guide">
${volumeCardsHtml}
              </nav>
              <div class="cover-tools">
                <button class="front-link" type="button" data-goto="directory" data-en="Directory">宗师名录</button>
                <button class="open-book" type="button" data-goto="${escapeHtml(firstMasterId)}" data-en="Open Book">开卷研读</button>
                <button class="search-link" id="open-search" type="button" data-open-search data-en="Search">检索全书</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="leaf editorial-leaf" id="directory" data-page="directory" data-title="宗师名录" data-title-en="Master Directory" data-progress="目录" aria-labelledby="directory-title" tabindex="-1" hidden>
        <div class="page-scroll" tabindex="-1">
          <div class="page-inner">
            <div class="folio-line"><span class="folio-brand" data-en="Kuihua Baodian">葵花宝典</span><span class="folio-position" data-en="${totalMasters} Masters · ${totalMoves} Prompts">${totalMasters} 位宗师 · ${totalMoves} 式</span></div>
            <header class="directory-head">
              <h2 id="directory-title" data-en="Master Directory">宗师名录</h2>
              <button class="directory-search-btn" type="button" data-open-search><span data-en="Search">检索全书</span><kbd>/</kbd></button>
            </header>
            <div class="directory-groups">
${directoryGroupsHtml}
            </div>
            <section class="trend-board" aria-labelledby="trend-title">
              <div class="trend-head"><h3 id="trend-title" data-en="Recent Currents">近三月风向</h3><span class="trend-window" data-en="${escapeHtml(enBook.recentWindowLabel)}">${escapeHtml(book.recentWindowLabel)}</span></div>
              <div class="trend-grid">${trendsHtml}</div>
            </section>
            <section class="editorial-voices" aria-labelledby="voices-title">
              <h3 id="voices-title" data-en="Field Notes">名家按语</h3>
              <div class="voices-grid">${voicesHtml}</div>
            </section>
            <p class="directory-foot"><span data-en="Verified ${escapeHtml(book.verifiedDate)} · Recent: ${escapeHtml(enBook.recentWindowLabel)} · Metrics are verification-day snapshots.">核验于 ${escapeHtml(book.verifiedDate)} · 近三月指 ${escapeHtml(book.recentWindowLabel)} · 热度为核验日公开快照</span><span class="foot-dot" aria-hidden="true"></span><a href="./licenses.html" data-en="Licences">许可</a></p>
          </div>
        </div>
      </section>

${masterLeavesHtml}
    </main>

    <footer class="book-bar" aria-label="翻页控制" data-en-aria="Page navigation">
      <div class="bar-start">
        <button class="page-btn home-btn" id="home-page" type="button" aria-label="返回首页" data-en-aria="Return to cover">
          <span data-en="Home">首页</span>
        </button>
        <button class="page-btn" id="prev-page" type="button" aria-label="上一页" data-en-aria="Previous page">
          <span data-en="Prev">上一页</span>
        </button>
      </div>
      <div class="book-position">
        <span id="page-progress" aria-live="polite"></span>
        <span class="bar-dot" id="bar-dot-index" aria-hidden="true"></span>
        <button class="index-link" id="index-link" type="button" data-en="Index">目录</button>
        <span class="bar-dot" id="bar-dot-search" aria-hidden="true"></span>
        <button class="bar-search-btn" id="bar-search" type="button" data-open-search data-en="Search">检索</button>
      </div>
      <div class="bar-end">
        <button class="page-btn" id="next-page" type="button" aria-label="下一页" data-en-aria="Next page">
          <span id="next-label">下一页</span>
        </button>
        <div class="lang-switch" id="lang-switch" role="group" aria-label="默认阅读语言" data-en-aria="Default reading language">
          <button class="lang-opt" type="button" data-lang-choice="zh" aria-pressed="true">中</button>
          <button class="lang-opt" type="button" data-lang-choice="en" lang="en" aria-pressed="false">EN</button>
        </div>
      </div>
    </footer>
    <button class="back-top" id="back-top" type="button" aria-label="回到本页顶部" data-en-aria="Back to top" data-en="Back to Top" hidden>回到顶部</button>
  </div>

  <span class="sr-only" id="copy-feedback" role="status" aria-live="polite"></span>
  <div class="search-layer" id="search-layer" hidden>
    <div class="search-panel" role="dialog" aria-modal="true" aria-labelledby="search-title">
      <h2 class="sr-only" id="search-title" data-en="Search prompts">检索全书</h2>
      <div class="search-bar">
        <label class="sr-only" for="search-input" data-en="Search prompts">检索全书</label>
        <input class="search-input" id="search-input" type="search" autocomplete="off" spellcheck="false" placeholder="检索 81 式招式、宗师或正文…" data-en-placeholder="Search 81 prompts, masters, or text…">
        <button class="search-close" id="search-close" type="button" data-en="Close">关闭</button>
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