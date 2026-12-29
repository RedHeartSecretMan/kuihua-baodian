// Delegated bilingual copy menu and Markdown-faithful plain-text extraction.
const copyStatus = document.getElementById("copy-feedback");
const leavesEl = document.getElementById("leaves");
let openControl = null;

function blockText(root) {
  const blocks = [];
  for (const node of root.children) {
    if (node.tagName === "P") {
      const text = node.textContent.trim();
      if (!text) continue;
      if (node.classList.contains("prompt-heading")) {
        if (/^#{1,6}\s/.test(text)) {
          blocks.push(text);
        } else if (node.classList.contains("prompt-heading-h1")) {
          blocks.push(`# ${text}`);
        } else if (node.classList.contains("prompt-heading-h3")) {
          blocks.push(`### ${text}`);
        } else {
          blocks.push(`## ${text}`);
        }
      } else {
        blocks.push(text);
      }
    } else if (node.tagName === "OL" || node.tagName === "UL") {
      blocks.push(listText(node, 0));
    } else if (node.classList.contains("prompt-code")) {
      const text = node.textContent.trim();
      if (text) blocks.push(text);
    }
  }
  return blocks.join("\n\n");
}

function listText(list, depth) {
  const lines = [];
  [...list.children].forEach((item, index) => {
    if (item.tagName !== "LI") return;
    const indent = "  ".repeat(depth);
    const marker = list.tagName === "OL" ? `${index + 1}. ` : "- ";
    let ownText = "";
    const children = [];
    for (const node of item.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) ownText += node.textContent;
      else if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.tagName === "OL" || node.tagName === "UL") children.push(node);
        else ownText += node.textContent;
      }
    }
    lines.push(indent + marker + ownText.trim());
    children.forEach((child) => lines.push(listText(child, depth + 1)));
  });
  return lines.join("\n");
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {}
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.focus();
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    return copied;
  } catch (_) {
    return false;
  }
}

function getDefaultCopyAria(button) {
  return getLang() === "en" ? (button.dataset.enAria || "") : (button.dataset.zhAria || "");
}

function getControl(wrap) {
  if (!wrap) return null;
  const button = wrap.querySelector(".copy-btn");
  const menu = wrap.querySelector(".copy-menu");
  if (!button || !menu) return null;
  return { wrap, button, menu, options: [...menu.querySelectorAll(".copy-option")] };
}

function hasOpenMenu() {
  return Boolean(openControl);
}

function closeMenu(returnFocus) {
  if (!openControl) return;
  const { button, menu } = openControl;
  menu.hidden = true;
  button.setAttribute("aria-expanded", "false");
  openControl = null;
  if (returnFocus) button.focus({ preventScroll: true });
}

function resetFeedback(button) {
  window.clearTimeout(button._copyReset);
  button.classList.remove("is-copied", "is-error");
  const label = button.querySelector(".copy-label");
  if (label) label.textContent = getLang() === "en" ? "Copy" : "复制";
  button.setAttribute("aria-label", getDefaultCopyAria(button));
}

function openMenu(control) {
  resetFeedback(control.button);
  closeMenu(false);
  control.menu.hidden = false;
  const wrapRect = control.wrap.getBoundingClientRect();
  const scroller = control.wrap.closest(".page-scroll");
  const clip = scroller ? scroller.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
  const menuHeight = control.menu.offsetHeight;
  const roomBelow = clip.bottom - wrapRect.bottom - 7;
  const roomAbove = wrapRect.top - clip.top - 7;
  control.menu.classList.toggle("is-up", roomBelow < menuHeight && roomAbove > roomBelow);
  control.button.setAttribute("aria-expanded", "true");
  openControl = control;
  if (control.options[0]) control.options[0].focus({ preventScroll: true });
}

async function copyPrompt(control, lang) {
  const { button, wrap } = control;
  const card = wrap.closest(".prompt");
  const label = button.querySelector(".copy-label");
  const number = button.dataset.copyPrompt;
  const body = card.querySelector(lang === "zh" ? ".body.zh" : ".body.en");
  const uiEn = getLang() === "en";
  const languageName = uiEn ? (lang === "zh" ? "Chinese" : "English") : (lang === "zh" ? "中文" : "英文");
  const text = blockText(body);

  window.clearTimeout(button._copyReset);
  button.disabled = true;
  let copied = false;
  try {
    copied = await copyText(text);
  } catch (_) {
    copied = false;
  }
  button.disabled = false;
  button.classList.toggle("is-copied", copied);
  button.classList.toggle("is-error", !copied);
  label.textContent = copied ? (uiEn ? "Copied" : "已复制") : (uiEn ? "Retry" : "重试");
  if (uiEn) {
    button.setAttribute("aria-label", copied ? `Copied Move ${number} in ${languageName}` : `Failed to copy Move ${number} in ${languageName}; click to retry`);
    copyStatus.textContent = copied ? `Copied ${languageName} prompt.` : `Could not copy ${languageName} prompt. Select text manually.`;
  } else {
    button.setAttribute("aria-label", copied ? `已复制招式 ${number} 的${languageName} prompt` : `复制招式 ${number} 的${languageName} prompt 失败，点击重试`);
    copyStatus.textContent = copied ? `已复制${languageName} prompt。` : `${languageName} prompt 复制失败，请手动选择文本后复制。`;
  }
  button.focus({ preventScroll: true });
  button._copyReset = window.setTimeout(() => resetFeedback(button), 1800);
}

leavesEl.addEventListener("click", (event) => {
  const option = event.target.closest(".copy-option");
  if (option) {
    const control = getControl(option.closest(".copy-wrap"));
    if (!control) return;
    const lang = option.dataset.copyLang;
    closeMenu(true);
    copyPrompt(control, lang);
    return;
  }
  const btn = event.target.closest(".copy-btn");
  if (btn) {
    const control = getControl(btn.closest(".copy-wrap"));
    if (!control) return;
    if (openControl && openControl.wrap === control.wrap) closeMenu(true);
    else openMenu(control);
  }
});

leavesEl.addEventListener("keydown", (event) => {
  const btn = event.target.closest(".copy-btn");
  if (btn && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
    const control = getControl(btn.closest(".copy-wrap"));
    if (!control) return;
    event.preventDefault();
    openMenu(control);
    return;
  }
  const menu = event.target.closest(".copy-menu");
  if (!menu) return;
  const control = getControl(menu.closest(".copy-wrap"));
  if (!control) return;
  const index = control.options.indexOf(document.activeElement);
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    closeMenu(true);
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const direction = event.key === "ArrowDown" ? 1 : -1;
    control.options[(index + direction + control.options.length) % control.options.length].focus({ preventScroll: true });
  } else if (event.key === "Home") {
    event.preventDefault();
    control.options[0].focus({ preventScroll: true });
  } else if (event.key === "End") {
    event.preventDefault();
    control.options[control.options.length - 1].focus({ preventScroll: true });
  } else if (event.key === "Tab") {
    closeMenu(false);
  }
});

leavesEl.addEventListener("focusout", (event) => {
  const wrap = event.target.closest(".copy-wrap");
  if (!wrap || !openControl || openControl.wrap !== wrap) return;
  window.setTimeout(() => {
    if (openControl && openControl.wrap === wrap && !wrap.contains(document.activeElement)) {
      closeMenu(false);
    }
  }, 0);
});

leavesEl.addEventListener("scroll", (event) => {
  if (openControl && event.target.classList?.contains("page-scroll")) {
    closeMenu(false);
  }
}, { capture: true, passive: true });

document.addEventListener("pointerdown", (event) => {
  if (openControl && !openControl.wrap.contains(event.target)) closeMenu(false);
});

window.addEventListener("kuihua:lang", () => {
  document.querySelectorAll(".copy-btn.is-copied, .copy-btn.is-error").forEach(resetFeedback);
});
