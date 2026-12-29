// Shared DOM helpers for scroll positioning (transform-safe) and card highlighting.
function getOffsetTopWithin(element, container) {
  let top = 0;
  let node = element;
  while (node && node !== container) {
    top += node.offsetTop;
    node = node.offsetParent;
  }
  if (node === container) return top;
  // Fallback if offsetParent chain skips container
  const elRect = element.getBoundingClientRect();
  const cRect = container.getBoundingClientRect();
  return elRect.top - cRect.top + container.scrollTop;
}

function scrollElementIntoView(targetEl, offset = 16) {
  if (!targetEl) return;
  const scroller = targetEl.closest(".page-scroll");
  if (!scroller) return;
  const top = getOffsetTopWithin(targetEl, scroller);
  scroller.scrollTop = Math.max(0, top - offset);
}

function highlightCard(card) {
  if (!card) return;
  window.clearTimeout(card._targetTimer);
  card.classList.remove("is-target");
  void card.offsetWidth;
  card.classList.add("is-target");
  card._targetTimer = window.setTimeout(() => {
    card.classList.remove("is-target");
  }, 2000);
}
