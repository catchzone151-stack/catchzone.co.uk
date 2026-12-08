/**
 * Keeps an element at the same on-screen position while content above it
 * collapses (an exclusive accordion closing its previous item), so the
 * visitor doesn't lose their place. Follows the collapse animation frame by
 * frame for `ms`, scrolling the window or the given scroll container.
 */
export function keepInPlace(el: Element | null | undefined, scroller?: HTMLElement | null, ms = 450) {
  if (!el || typeof window === "undefined") return;
  const top = el.getBoundingClientRect().top;
  const start = performance.now();
  const tick = () => {
    const delta = el.getBoundingClientRect().top - top;
    if (Math.abs(delta) > 0.5) {
      if (scroller) scroller.scrollTop += delta;
      else window.scrollBy({ top: delta, behavior: "instant" as ScrollBehavior });
    }
    if (performance.now() - start < ms) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
