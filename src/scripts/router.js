// Paged reading router: one master per leaf plus #prompt-* deep links.
const pages = [...document.querySelectorAll(".leaf")];
const pageIds = new Map(pages.map((page, index) => [page.id, index]));
const book = document.getElementById("book");
const homeButton = document.getElementById("home-page");
const prevButton = document.getElementById("prev-page");
const nextButton = document.getElementById("next-page");
const nextLabel = document.getElementById("next-label");
const progress = document.getElementById("page-progress");
const indexLink = document.getElementById("index-link");
const barDotIndex = document.getElementById("bar-dot-index");
const barDotSearch = document.getElementById("bar-dot-search");
const barSearch = document.getElementById("bar-search");
const coverTitleZh = "葵花宝典 · 群侠心法录";
const coverTitleEn = "Kuihua Baodian · The Sunflower Manual";
let current = -1;

function syncFoldButtons() {
  const isEn = getLang() === "en";
  document.querySelectorAll(".prompt-fold-btn").forEach((btn) => {
    const card = btn.closest(".prompt");
    const isFolded = Boolean(card && card.classList.contains("is-folded"));
    btn.setAttribute("aria-expanded", String(!isFolded));
    btn.textContent = isFolded
      ? (isEn ? "Expand full prompt" : "展开全文")
      : (isEn ? "Collapse" : "收起长文");
  });
}

function updateBar() {
  const page = pages[current];
  const isEn = getLang() === "en";
  const isCover = page.id === "cover";
  const isDirectory = page.id === "directory";
  const isLast = current === pages.length - 1;

  homeButton.hidden = isCover;
  prevButton.hidden = isCover || isDirectory;
  prevButton.disabled = current === 0;
  nextButton.hidden = isCover;
  nextButton.disabled = false;

  progress.hidden = isCover;
  barDotIndex.hidden = isCover || isDirectory;
  indexLink.hidden = isCover || isDirectory;
  barDotSearch.hidden = isCover;
  barSearch.hidden = isCover;

  if (isCover) {
    progress.textContent = "";
    nextLabel.textContent = isEn ? "Start" : "开卷";
    nextButton.setAttribute("aria-label", isEn ? "Open book: read the first master" : "开卷：阅读第一位宗师");
  } else if (isDirectory) {
    progress.textContent = isEn ? "Directory" : "目录";
    nextLabel.textContent = isEn ? "Start" : "开始研读";
    nextButton.setAttribute("aria-label", isEn ? "Next: start reading" : "下一页：开始研读");
  } else if (isLast) {
    progress.textContent = page.dataset.progress;
    nextLabel.textContent = isEn ? "Close" : "合卷";
    nextButton.setAttribute("aria-label", isEn ? "Close book: return to cover" : "合卷：返回封面");
  } else {
    progress.textContent = page.dataset.progress;
    nextLabel.textContent = isEn ? "Next" : "下一页";
    nextButton.setAttribute("aria-label", isEn ? "Next page" : "下一页");
  }

  document.title = isCover
    ? (isEn ? coverTitleEn : coverTitleZh)
    : (isEn ? `Kuihua Baodian · ${page.dataset.titleEn || page.dataset.title}` : `葵花宝典 · ${page.dataset.title}`);
}

function showPage(id, options = {}) {
  const targetIndex = pageIds.get(id);
  if (targetIndex === undefined) return false;
  const { push = false, direction = 0, animate = true } = options;
  const target = pages[targetIndex];
  const scroll = target.querySelector(".page-scroll");
  if (targetIndex === current) {
    if (push) history.replaceState({ page: id }, "", "#" + id);
    return true;
  }
  const previous = current >= 0 ? pages[current] : null;
  const dir = direction || (current < 0 || targetIndex > current ? 1 : -1);
  closeMenu(false);
  for (const page of pages) {
    if (page === target) continue;
    page.hidden = true;
    page.classList.remove("turn-next", "turn-prev");
  }
  if (previous && previous !== target) previous.classList.remove("turn-next", "turn-prev");
  target.hidden = false;
  target.classList.remove("turn-next", "turn-prev");
  if (animate) {
    void target.offsetWidth;
    target.classList.add(dir > 0 ? "turn-next" : "turn-prev");
  }
  current = targetIndex;
  book.dataset.page = id;
  if (scroll) scroll.scrollTop = 0;
  updateBar();
  window.dispatchEvent(new Event("kuihua:page"));
  if (push) history.pushState({ page: id }, "", "#" + id);
  // Focus the scrollable container so PageDown / ArrowDown / Space scroll immediately after flipping.
  (scroll || target).focus({ preventScroll: true });
  return true;
}

function openPrompt(promptId, options = {}) {
  const card = document.getElementById(promptId);
  if (!card || !card.matches("article.prompt")) return false;
  const leaf = card.closest(".master-leaf");
  if (!leaf) return false;
  const { push = false, keepPromptHash = true, highlight = true } = options;
  showPage(leaf.id, { push: false, direction: 0, animate: false });
  scrollElementIntoView(card, 16);
  if (highlight) highlightCard(card);
  if (push) {
    const hashId = keepPromptHash ? promptId : leaf.id;
    history.pushState({ page: hashId }, "", "#" + hashId);
  }
  return true;
}

function goNext() {
  if (current < pages.length - 1) showPage(pages[current + 1].id, { push: true, direction: 1 });
  else showPage("cover", { push: true, direction: -1 });
}

function goPrev() {
  if (current > 0) showPage(pages[current - 1].id, { push: true, direction: -1 });
}

homeButton.addEventListener("click", () => showPage("cover", { push: true, direction: -1 }));
prevButton.addEventListener("click", goPrev);
nextButton.addEventListener("click", goNext);
indexLink.addEventListener("click", () => showPage("directory", { push: true, direction: -1 }));

book.addEventListener("click", (event) => {
  const volumeCard = event.target.closest(".volume-card[data-volume]");
  if (volumeCard) {
    event.preventDefault();
    const target = document.getElementById("volume-" + volumeCard.dataset.volume);
    showPage("directory", { push: true, direction: 1, animate: false });
    if (target) scrollElementIntoView(target, 14);
    return;
  }

  const gotoEl = event.target.closest("[data-goto]");
  if (gotoEl) {
    event.preventDefault();
    showPage(gotoEl.dataset.goto, { push: true, direction: 1 });
    return;
  }

  const jumpBtn = event.target.closest("[data-move-target]");
  if (jumpBtn) {
    const card = document.getElementById(jumpBtn.dataset.moveTarget);
    if (!card) return;
    scrollElementIntoView(card, 14);
    highlightCard(card);
    return;
  }

  const foldBtn = event.target.closest(".prompt-fold-btn");
  if (foldBtn) {
    const card = foldBtn.closest(".prompt");
    if (!card) return;
    const isFolded = card.classList.toggle("is-folded");
    syncFoldButtons();
    if (isFolded) scrollElementIntoView(card, 16);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (hasOpenMenu()) return;
  if (event.key === "ArrowRight") {
    event.preventDefault();
    goNext();
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    goPrev();
  } else if (event.key === "Escape" && current > 0) {
    event.preventDefault();
    showPage("cover", { push: true, direction: -1 });
  }
});

function resolveHash(hash, { replaceInvalid = false } = {}) {
  const id = (hash || "#cover").slice(1);
  if (pageIds.has(id)) {
    showPage(id, { animate: false });
    return;
  }
  if (/^prompt-/.test(id) && openPrompt(id, { push: false, highlight: true })) {
    return;
  }
  showPage("cover", { animate: false });
  if (replaceInvalid || id !== "cover") {
    history.replaceState({ page: "cover" }, "", "#cover");
  }
}

window.addEventListener("popstate", () => {
  resolveHash(location.hash, { replaceInvalid: true });
});

window.addEventListener("kuihua:lang", () => {
  if (current >= 0) updateBar();
  syncFoldButtons();
});

window.Kuihua = { showPage, openPrompt, getLang, setLang };
syncFoldButtons();
resolveHash(location.hash, { replaceInvalid: !pageIds.has((location.hash || "#cover").slice(1)) });
