// Full-text search overlay across masters, handles, roles, creeds, notes and bilingual bodies.
const layer = document.getElementById("search-layer");
const input = document.getElementById("search-input");
const results = document.getElementById("search-results");
const meta = document.getElementById("search-meta");
const closeButton = document.getElementById("search-close");
const openButtons = [...document.querySelectorAll("[data-open-search]")];
let lastFocus = null;
let currentResults = [];

const dirNames = new Map();
document.querySelectorAll("#directory a.directory-item[data-goto]").forEach((anchor) => {
  const handleEl = anchor.querySelector(".directory-handle");
  const nameEl = anchor.querySelector(".directory-name");
  if (!nameEl) return;
  const handle = handleEl ? handleEl.textContent.trim() : "";
  const dirName = nameEl.textContent.replace(handle, "").trim();
  dirNames.set(anchor.dataset.goto, dirName);
});

const items = [...document.querySelectorAll(".master-leaf")].flatMap((leaf) => {
  const master = leaf.querySelector("h2").textContent.trim();
  const dirName = dirNames.get(leaf.id) || master;
  const handle = leaf.querySelector(".master-handle")?.textContent.trim() || "";
  const role = leaf.querySelector(".master-role")?.textContent.trim() || "";
  const creed = leaf.querySelector(".master-creed")?.textContent.replace(/^心法\s*/, "").trim() || "";
  return [...leaf.querySelectorAll("article.prompt")].map((card) => ({
    master,
    dirName,
    masterKey: leaf.id,
    handle,
    role,
    creed,
    id: card.id,
    title: card.querySelector(".prompt-title").textContent.trim(),
    date: card.querySelector("time").textContent.trim(),
    zh: card.querySelector(".body.zh").textContent.replace(/\s+/g, " ").trim(),
    en: card.querySelector(".body.en").textContent.replace(/\s+/g, " ").trim(),
    note: card.querySelector(".prompt-note")?.textContent.replace(/\s+/g, " ").trim() || "",
  }));
});

function appendHighlighted(target, text, tokens) {
  if (!tokens.length || !text) {
    target.textContent = text;
    return;
  }
  const escaped = tokens
    .slice()
    .sort((a, b) => b.length - a.length)
    .map((tok) => tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  let lastIndex = 0;
  for (const match of text.matchAll(regex)) {
    const start = match.index;
    if (start > lastIndex) target.appendChild(document.createTextNode(text.slice(lastIndex, start)));
    const mark = document.createElement("mark");
    mark.className = "search-hit";
    mark.textContent = match[0];
    target.appendChild(mark);
    lastIndex = start + match[0].length;
  }
  if (lastIndex < text.length) target.appendChild(document.createTextNode(text.slice(lastIndex)));
}

function buildSnippet(item, tokens) {
  const primaryEn = getLang() === "en";
  const fallback = primaryEn ? (item.en || item.zh) : (item.zh || item.en);
  if (!tokens.length) {
    return fallback.length > 120 ? fallback.slice(0, 120) + "…" : fallback;
  }
  const candidates = primaryEn
    ? [item.en, item.zh, item.note, item.creed, item.role]
    : [item.zh, item.en, item.note, item.creed, item.role];
  for (const source of candidates) {
    if (!source) continue;
    const lower = source.toLowerCase();
    const hitIdx = tokens.reduce((best, tok) => {
      const i = lower.indexOf(tok);
      return i >= 0 && (best < 0 || i < best) ? i : best;
    }, -1);
    if (hitIdx >= 0) {
      const win = 120;
      const start = Math.max(0, hitIdx - 32);
      const end = Math.min(source.length, start + win);
      return (start > 0 ? "…" : "") + source.slice(start, end) + (end < source.length ? "…" : "");
    }
  }
  return fallback.length > 120 ? fallback.slice(0, 120) + "…" : fallback;
}

function renderSearch() {
  const query = input.value.trim().toLowerCase();
  const tokens = query.split(/\s+/).filter(Boolean);
  const scored = [];
  for (const item of items) {
    const title = item.title.toLowerCase();
    const master = item.master.toLowerCase();
    const dirName = item.dirName.toLowerCase();
    const handle = item.handle.toLowerCase();
    const role = item.role.toLowerCase();
    const creed = item.creed.toLowerCase();
    const zh = item.zh.toLowerCase();
    const en = item.en.toLowerCase();
    const note = item.note.toLowerCase();
    const haystack = `${master} ${dirName} ${handle} ${role} ${creed} ${title} ${item.date} ${zh} ${en} ${note}`;
    if (tokens.some((token) => !haystack.includes(token))) continue;
    let score = 0;
    if (!query) score = item.date >= "2026-09-27" ? 20 : 0;
    else {
      if (title.includes(query)) score += 12;
      if (master.includes(query) || dirName.includes(query) || handle.includes(query)) score += 9;
      if (role.includes(query) || creed.includes(query)) score += 4;
      for (const token of tokens) {
        if (title.includes(token)) score += 4;
        if (master.includes(token) || dirName.includes(token) || handle.includes(token)) score += 3;
        if (role.includes(token) || creed.includes(token)) score += 2;
        if (zh.includes(token)) score += 1;
        if (en.includes(token)) score += 1;
        if (note.includes(token)) score += 1;
      }
    }
    scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score || b.item.date.localeCompare(a.item.date) || a.item.title.localeCompare(b.item.title, "zh-CN"));
  currentResults = scored.slice(0, 100).map((entry) => entry.item);
  results.replaceChildren();
  if (!query) meta.textContent = `全书 ${items.length} 式 · 以下按近三月优先列出全部招式；输入关键词可过滤`;
  else meta.textContent = scored.length ? `找到 ${scored.length} 式；点击结果或按 Enter 直达原页` : "没有找到相合招式，换一个更短的关键词试试。";
  if (!scored.length) {
    const empty = document.createElement("p");
    empty.className = "search-empty";
    empty.textContent = "可试「上下文」「验证」「采访」「学习」「写作」「网页」「谈判」或宗师名/账号（如 Tibo、@theo）。";
    results.appendChild(empty);
    return;
  }
  currentResults.forEach((item, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "search-result";
    button.dataset.index = String(index);
    const titleEl = document.createElement("span");
    titleEl.className = "search-result-title";
    appendHighlighted(titleEl, item.title, tokens);
    const detail = document.createElement("span");
    detail.className = "search-result-meta";
    const displayLabel = item.dirName && item.dirName !== item.master ? `${item.master}（${item.dirName}）` : item.master;
    appendHighlighted(detail, `${displayLabel} · ${item.date}`, tokens);
    const snippetEl = document.createElement("span");
    snippetEl.className = "search-result-snippet";
    appendHighlighted(snippetEl, buildSnippet(item, tokens), tokens);
    button.append(titleEl, detail, snippetEl);
    button.addEventListener("click", () => openSearchResult(item));
    results.appendChild(button);
  });
}

function openSearch() {
  lastFocus = document.activeElement;
  book.inert = true;
  layer.hidden = false;
  input.value = "";
  renderSearch();
  window.setTimeout(() => input.focus({ preventScroll: true }), 0);
}

function closeSearch(restoreFocus = true) {
  if (layer.hidden) return;
  layer.hidden = true;
  book.inert = false;
  if (restoreFocus && lastFocus && typeof lastFocus.focus === "function") lastFocus.focus({ preventScroll: true });
}

function openSearchResult(item) {
  const card = document.getElementById(item.id);
  closeSearch(false);
  showPage(item.masterKey, { push: true, direction: 0, animate: false });
  if (card) {
    scrollElementIntoView(card, 16);
    highlightCard(card);
  }
}

openButtons.forEach((button) => button.addEventListener("click", openSearch));
closeButton.addEventListener("click", () => closeSearch(true));
input.addEventListener("input", renderSearch);
layer.addEventListener("pointerdown", (event) => {
  if (event.target === layer) closeSearch(true);
});

layer.addEventListener("keydown", (event) => {
  if (event.key === "Tab") {
    const focusable = [closeButton, input, ...results.querySelectorAll(".search-result")];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
    return;
  }

  const resultButtons = [...results.querySelectorAll(".search-result")];
  const activeIdx = resultButtons.indexOf(document.activeElement);
  if (activeIdx >= 0) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (activeIdx < resultButtons.length - 1) resultButtons[activeIdx + 1].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (activeIdx > 0) resultButtons[activeIdx - 1].focus();
      else input.focus({ preventScroll: true });
    } else if (event.key === "Home") {
      event.preventDefault();
      resultButtons[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      resultButtons[resultButtons.length - 1]?.focus();
    }
  }
});

window.addEventListener("popstate", () => closeSearch(false));
window.addEventListener("kuihua:lang", renderSearch);

window.addEventListener("keydown", (event) => {
  if (layer.hidden) {
    const target = event.target;
    const editing = target instanceof Element && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
    if (event.key === "/" && !editing && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      openSearch();
    }
    return;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopImmediatePropagation();
    closeSearch(true);
  } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    const editingInput = document.activeElement === input;
    event.stopImmediatePropagation();
    if (!editingInput) event.preventDefault();
  } else if (event.key === "ArrowDown" && document.activeElement === input) {
    event.preventDefault();
    event.stopImmediatePropagation();
    const first = results.querySelector(".search-result");
    if (first) first.focus();
  } else if (event.key === "Enter" && document.activeElement === input && currentResults.length) {
    event.preventDefault();
    event.stopImmediatePropagation();
    openSearchResult(currentResults[0]);
  }
}, true);

renderSearch();
