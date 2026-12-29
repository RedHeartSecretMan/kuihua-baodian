// Reading aids: back-to-top button (all non-cover leaves) and moves-nav edge fade + wheel scroll.
const backTop = document.getElementById("back-top");
const movesNavLists = [...document.querySelectorAll(".moves-nav-list")];

function currentLeaf() {
  return [...document.querySelectorAll(".leaf")].find((page) => !page.hidden) || null;
}

function currentScroller() {
  const leaf = currentLeaf();
  if (!leaf || leaf.id === "cover") return null;
  return leaf.querySelector(".page-scroll");
}

function updateBackTop() {
  const scroller = currentScroller();
  backTop.hidden = !(scroller && scroller.scrollTop > 520);
}

function updateMovesNavFade(list) {
  if (!list) return;
  const maxScroll = list.scrollWidth - list.clientWidth;
  const hasLeft = list.scrollLeft > 4;
  const hasRight = maxScroll > 4 && list.scrollLeft < maxScroll - 4;
  list.classList.toggle("has-left", hasLeft);
  list.classList.toggle("has-right", hasRight);
  const rail = list.closest(".moves-nav-rail");
  if (!rail) return;
  const prevBtn = rail.querySelector(".moves-nav-arrow.is-prev");
  const nextBtn = rail.querySelector(".moves-nav-arrow.is-next");
  if (prevBtn) prevBtn.hidden = !hasLeft;
  if (nextBtn) nextBtn.hidden = !hasRight;
}

function updateAllMovesNavFades() {
  movesNavLists.forEach(updateMovesNavFade);
}

document.querySelectorAll(".page-scroll").forEach((scroller) => {
  scroller.addEventListener("scroll", updateBackTop, { passive: true });
});

movesNavLists.forEach((list) => {
  const rail = list.closest(".moves-nav-rail");
  if (rail) {
    rail.querySelectorAll(".moves-nav-arrow").forEach((btn) => {
      btn.addEventListener("click", () => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const step = Math.max(180, Math.round(list.clientWidth * 0.72));
        const direction = btn.classList.contains("is-prev") ? -1 : 1;
        list.scrollBy({ left: direction * step, behavior: reduce ? "auto" : "smooth" });
      });
    });
  }
  list.addEventListener("scroll", () => updateMovesNavFade(list), { passive: true });
  list.addEventListener("wheel", (event) => {
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const maxScroll = list.scrollWidth - list.clientWidth;
    if (maxScroll <= 4) return;
    const nextLeft = Math.max(0, Math.min(maxScroll, list.scrollLeft + event.deltaY));
    if (nextLeft !== list.scrollLeft) {
      event.preventDefault();
      list.scrollLeft = nextLeft;
    }
  }, { passive: false });
});

window.addEventListener("kuihua:page", () => {
  window.setTimeout(() => {
    updateBackTop();
    updateAllMovesNavFades();
  }, 24);
});
window.addEventListener("resize", updateAllMovesNavFades, { passive: true });
window.addEventListener("kuihua:lang", () => {
  window.setTimeout(updateAllMovesNavFades, 0);
});

backTop.addEventListener("click", () => {
  const scroller = currentScroller();
  if (!scroller) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  scroller.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
});

updateBackTop();
updateAllMovesNavFades();
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(updateAllMovesNavFades).catch(() => {});
}
