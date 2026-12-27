import { useEffect } from 'react';

function findScrollableAncestor(
  target: EventTarget | null,
  axis: 'y' | 'x'
): HTMLElement | null {
  let el = target instanceof HTMLElement ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    // Never hijack scrolling inside interactive form elements, sliders, or canvas viewports
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'CANVAS') {
      return null;
    }
    if (el.classList.contains('touch-none') || el.dataset.noDragScroll === 'true') {
      return null;
    }

    const style = window.getComputedStyle(el);
    if (axis === 'y') {
      const canScrollY =
        (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
        el.scrollHeight > el.clientHeight + 2;
      if (canScrollY) return el;
    } else {
      const canScrollX =
        (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
        el.scrollWidth > el.clientWidth + 2;
      if (canScrollX) return el;
    }
    el = el.parentElement;
  }
  return null;
}

/**
 * Enables smooth click-and-drag scrolling on PC mouse for every overflowing panel,
 * modal, list, tab strip, and main menu without affecting touch scroll or map panning.
 */
export function useGlobalDragScroll(): void {
  useEffect(() => {
    let activeEl: HTMLElement | null = null;
    let activeY = false;
    let activeX = false;
    let startX = 0;
    let startY = 0;
    let startScrollLeft = 0;
    let startScrollTop = 0;
    let dragged = false;
    let pointerId = -1;

    const onPointerDown = (e: PointerEvent) => {
      // Touch devices use native momentum scrolling; only attach drag-scroll for mouse/pen
      if (e.pointerType === 'touch' || e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('canvas, input, textarea, select, [data-no-drag-scroll="true"]')) {
        return;
      }

      const scrollYEl = findScrollableAncestor(target, 'y');
      const scrollXEl = findScrollableAncestor(target, 'x');
      if (!scrollYEl && !scrollXEl) return;

      // Prefer whichever axis actually overflows closest to the pointer
      activeEl = scrollYEl || scrollXEl;
      activeY = Boolean(scrollYEl && activeEl === scrollYEl);
      activeX = Boolean(scrollXEl && activeEl === scrollXEl);
      startX = e.clientX;
      startY = e.clientY;
      startScrollLeft = activeEl ? activeEl.scrollLeft : 0;
      startScrollTop = activeEl ? activeEl.scrollTop : 0;
      dragged = false;
      pointerId = e.pointerId;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activeEl || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!dragged) {
        if (Math.hypot(dx, dy) < 6) return;
        dragged = true;
        activeEl.classList.add('vic-dragging-scroll');
      }

      if (activeY) {
        activeEl.scrollTop = startScrollTop - dy;
      }
      if (activeX) {
        activeEl.scrollLeft = startScrollLeft - dx;
      }
    };

    const endDrag = (e: PointerEvent) => {
      if (!activeEl || e.pointerId !== pointerId) return;
      const el = activeEl;
      const didDrag = dragged;
      el.classList.remove('vic-dragging-scroll');
      activeEl = null;
      dragged = false;
      pointerId = -1;

      if (didDrag) {
        // Suppress accidental click right after dragging a scrollable list
        const suppressClick = (ev: MouseEvent) => {
          ev.stopPropagation();
          ev.preventDefault();
        };
        window.addEventListener('click', suppressClick, { capture: true, once: true });
        window.setTimeout(() => {
          window.removeEventListener('click', suppressClick, { capture: true });
        }, 50);
      }
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', endDrag, { passive: true });
    window.addEventListener('pointercancel', endDrag, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
    };
  }, []);
}
