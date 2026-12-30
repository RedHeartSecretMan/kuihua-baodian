// Default reading language switch: "zh" (Chinese primary) or "en" (English primary).
const LANG_STORAGE_KEY = "kuihua:lang";
const langBook = document.getElementById("book");
const langSwitch = document.getElementById("lang-switch");
const langButtons = langSwitch ? [...langSwitch.querySelectorAll(".lang-opt[data-lang-choice]")] : [];
const langFeedback = document.getElementById("copy-feedback");

const textNodes = [...document.querySelectorAll("[data-en]")];
const ariaNodes = [...document.querySelectorAll("[data-en-aria]")];
const placeholderNodes = [...document.querySelectorAll("[data-en-placeholder]")];
const titleNodes = [...document.querySelectorAll("[data-en-title]")];

textNodes.forEach((el) => { el.dataset.zh = el.textContent; });
ariaNodes.forEach((el) => { el.dataset.zhAria = el.getAttribute("aria-label") || ""; });
placeholderNodes.forEach((el) => { el.dataset.zhPlaceholder = el.getAttribute("placeholder") || ""; });
titleNodes.forEach((el) => { el.dataset.zhTitle = el.getAttribute("title") || ""; });

let currentLang = "zh";

function readStoredLang() {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    return saved === "en" || saved === "zh" ? saved : null;
  } catch (_) {
    return null;
  }
}

function writeStoredLang(lang) {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch (_) {}
}

function syncCopyMenuOrder(lang) {
  document.querySelectorAll(".copy-menu").forEach((menu) => {
    const primary = menu.querySelector(`.copy-option[data-copy-lang="${lang}"]`);
    const secondary = menu.querySelector(`.copy-option[data-copy-lang="${lang === "en" ? "zh" : "en"}"]`);
    if (primary && secondary && menu.firstElementChild !== primary) {
      menu.insertBefore(primary, secondary);
    }
  });
}

function applyLocale(lang) {
  const isEn = lang === "en";
  document.documentElement.lang = isEn ? "en" : "zh-CN";
  if (langBook) langBook.dataset.lang = lang;
  textNodes.forEach((el) => {
    el.textContent = isEn ? el.dataset.en : el.dataset.zh;
  });
  ariaNodes.forEach((el) => {
    el.setAttribute("aria-label", isEn ? el.dataset.enAria : el.dataset.zhAria);
  });
  placeholderNodes.forEach((el) => {
    el.setAttribute("placeholder", isEn ? el.dataset.enPlaceholder : el.dataset.zhPlaceholder);
  });
  titleNodes.forEach((el) => {
    el.setAttribute("title", isEn ? el.dataset.enTitle : el.dataset.zhTitle);
  });
  langButtons.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.langChoice === lang));
  });
  syncCopyMenuOrder(lang);
  delete document.documentElement.dataset.pendingLang;
}

function getLang() {
  return currentLang;
}

function setLang(nextLang, options = {}) {
  if (nextLang !== "zh" && nextLang !== "en") return false;
  const { persist = true, announce = true } = options;
  currentLang = nextLang;
  applyLocale(nextLang);
  if (persist) writeStoredLang(nextLang);
  if (announce && langFeedback) {
    langFeedback.textContent = nextLang === "en"
      ? "Reading language switched to English, with Chinese as secondary."
      : "默认语言已切换为中文，英文为次要语言。";
  }
  window.dispatchEvent(new CustomEvent("kuihua:lang", { detail: { lang: nextLang } }));
  return true;
}

if (langSwitch) {
  langSwitch.addEventListener("click", (event) => {
    const btn = event.target.closest(".lang-opt[data-lang-choice]");
    if (!btn) return;
    const choice = btn.dataset.langChoice;
    if (choice && choice !== currentLang) setLang(choice);
  });
}

setLang(readStoredLang() || "zh", { persist: false, announce: false });
