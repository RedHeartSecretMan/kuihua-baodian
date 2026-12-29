// Full-text search overlay across masters, handles, roles, creeds, notes and bilingual bodies.
const layer = document.getElementById("search-layer");
const input = document.getElementById("search-input");
const results = document.getElementById("search-results");
const meta = document.getElementById("search-meta");
const closeButton = document.getElementById("search-close");
const openButtons = [...document.querySelectorAll("[data-open-search]")];
let lastFocus = null;
let currentResults = [];

function zhText(el) {
  return (el ? (el.dataset.zh ?? el.textContent) : "").trim();
}

function enText(el) {
  return (el ? (el.dataset.en ?? el.textContent) : "").trim();
}

const dirNamesZh = new Map();
const dirNamesEn = new Map();
document.querySelectorAll("#directory a.directory-item[data-goto]").forEach((anchor) => {
  const aliasEl = anchor.querySelector(".directory-name-text");
  if (aliasEl) {
    dirNamesZh.set(anchor.dataset.goto, zhText(aliasEl));
    dirNamesEn.set(anchor.dataset.goto, enText(aliasEl));
    return;
  }
  const handleEl = anchor.querySelector(".directory-handle");
  const nameEl = anchor.querySelector(".directory-name");
  if (!nameEl) return;
  const handle = handleEl ? handleEl.textContent.trim() : "";
  const dirName = nameEl.textContent.replace(handle, "").trim();
  dirNamesZh.set(anchor.dataset.goto, dirName);
  dirNamesEn.set(anchor.dataset.goto, dirName);
});

const items = [...document.querySelectorAll(".master-leaf")].flatMap((leaf) => {
  const h2 = leaf.querySelector("h2");
  const masterZh = zhText(h2);
  const masterEn = enText(h2);
  const dirNameZh = dirNamesZh.get(leaf.id) || masterZh;
  const dirNameEn = dirNamesEn.get(leaf.id) || masterEn;
  const handle = leaf.querySelector(".master-handle")?.textContent.trim() || "";
  const roleEl = leaf.querySelector(".master-role");
  const roleZh = zhText(roleEl);
  const roleEn = enText(roleEl);
  const creedEl = leaf.querySelector(".creed-text");
  const creedZh = zhText(creedEl);
  const creedEn = enText(creedEl);
  return [...leaf.querySelectorAll("article.prompt")].map((card) => {
    const titleEl = card.querySelector(".prompt-title");
    const noteBodyEl = card.querySelector(".prompt-note .note-body");
    return {
      masterZh,
      masterEn,
      dirNameZh,
      dirNameEn,
      masterKey: leaf.id,
      handle,
      roleZh,
      roleEn,
      creedZh,
      creedEn,
      id: card.id,
      isRecent: Boolean(card.querySelector(".prompt-recent")),
      titleZh: zhText(titleEl),
      titleEn: enText(titleEl),
      date: card.querySelector("time").textContent.trim(),
      zh: card.querySelector(".body.zh").textContent.replace(/\s+/g, " ").trim(),
      en: card.querySelector(".body.en").textContent.replace(/\s+/g, " ").trim(),
      noteZh: zhText(noteBodyEl).replace(/\s+/g, " "),
      noteEn: enText(noteBodyEl).replace(/\s+/g, " "),
    };
  });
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

function buildSnippet(item, tokens, isEn) {
  const fallback = isEn ? (item.en || item.zh) : (item.zh || item.en);
  if (!tokens.length) {
    return fallback.length > 120 ? fallback.slice(0, 120) + "…" : fallback;
  }
  const candidates = isEn
    ? [item.en, item.zh, item.noteEn, item.creedEn, item.roleEn, item.noteZh, item.creedZh, item.roleZh]
    : [item.zh, item.en, item.noteZh, item.creedZh, item.roleZh, item.noteEn, item.creedEn, item.roleEn];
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
  const isEn = getLang() === "en";
  const query = input.value.trim().toLowerCase();
  const tokens = query.split(/\s+/).filter(Boolean);
  const scored = [];
  for (const item of items) {
    const titleZh = item.titleZh.toLowerCase();
    const titleEn = item.titleEn.toLowerCase();
    const masterZh = item.masterZh.toLowerCase();
    const masterEn = item.masterEn.toLowerCase();
    const dirNameZh = item.dirNameZh.toLowerCase();
    const dirNameEn = item.dirNameEn.toLowerCase();
    const handle = item.handle.toLowerCase();
    const role = `${item.roleZh} ${item.roleEn}`.toLowerCase();
    const creed = `${item.creedZh} ${item.creedEn}`.toLowerCase();
    const zh = item.zh.toLowerCase();
    const en = item.en.toLowerCase();
    const note = `${item.noteZh} ${item.noteEn}`.toLowerCase();
    const haystack = `${masterZh} ${masterEn} ${dirNameZh} ${dirNameEn} ${handle} ${role} ${creed} ${titleZh} ${titleEn} ${item.date} ${zh} ${en} ${note}`;
    if (tokens.some((token) => !haystack.includes(token))) continue;
    let score = 0;
    if (!query) score = item.isRecent ? 20 : 0;
    else {
      if (titleZh.includes(query) || titleEn.includes(query)) score += 12;
      if (masterZh.includes(query) || masterEn.includes(query) || dirNameZh.includes(query) || dirNameEn.includes(query) || handle.includes(query)) score += 9;
      if (role.includes(query) || creed.includes(query)) score += 4;
      for (const token of tokens) {
        if (titleZh.includes(token) || titleEn.includes(token)) score += 4;
        if (masterZh.includes(token) || masterEn.includes(token) || dirNameZh.includes(token) || dirNameEn.includes(token) || handle.includes(token)) score += 3;
        if (role.includes(token) || creed.includes(token)) score += 2;
        if (zh.includes(token)) score += 1;
        if (en.includes(token)) score += 1;
        if (note.includes(token)) score += 1;
      }
    }
    scored.push({ item, score });
  }
  const locale = isEn ? "en" : "zh-CN";
  scored.sort((a, b) => {
    const ta = isEn ? a.item.titleEn : a.item.titleZh;
    const tb = isEn ? b.item.titleEn : b.item.titleZh;
    return b.score - a.score || b.item.date.localeCompare(a.item.date) || ta.localeCompare(tb, locale);
  });
  currentResults = scored.slice(0, 100).map((entry) => entry.item);
  results.replaceChildren();
  if (isEn) {
    if (!query) meta.textContent = `${items.length} prompts · Recent first`;
    else meta.textContent = scored.length ? `${scored.length} ${scored.length === 1 ? "result" : "results"}` : "No matches";
  } else {
    if (!query) meta.textContent = `${items.length} 式 · 近三月优先`;
    else meta.textContent = scored.length ? `找到 ${scored.length} 式` : "无匹配结果";
  }
  if (!scored.length) {
    const empty = document.createElement("p");
    empty.className = "search-empty";
    empty.textContent = isEn
      ? "Try “verify”, “context”, “interview”, “HTML”, or a master name/handle (e.g. Tibo, @theo)."
      : "可试「上下文」「验证」「采访」「HTML」或宗师名/账号（如 Tibo、@theo）。";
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
    appendHighlighted(titleEl, isEn ? item.titleEn : item.titleZh, tokens);
    const detail = document.createElement("span");
    detail.className = "search-result-meta";
    const mName = isEn ? item.masterEn : item.masterZh;
    const dName = isEn ? item.dirNameEn : item.dirNameZh;
    const displayLabel = !isEn && dName && dName !== mName ? `${mName}（${dName}）` : mName;
    appendHighlighted(detail, `${displayLabel} · ${item.date}`, tokens);
    const snippetEl = document.createElement("span");
    snippetEl.className = "search-result-snippet";
    appendHighlighted(snippetEl, buildSnippet(item, tokens, isEn), tokens);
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
    const focusable = [input, closeButton, ...results.querySelectorAll(".search-result")];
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
