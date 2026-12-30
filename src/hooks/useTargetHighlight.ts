import { useEffect } from 'react';
import { getScrollBehavior } from '../lib/scroll';

/**
 * Scrolls to and briefly pulses an element by DOM `id` when a deep link activates.
 * Waits until `ready` is true (useful for lazily loaded encyclopedia views & auto-expanded pages).
 */
export function useTargetHighlight(
  targetId: string | undefined,
  nonce: number | undefined,
  ready = true,
): void {
  useEffect(() => {
    if (!targetId || !ready || typeof document === 'undefined') return;

    let pulseTimer: number | null = null;
    let highlightedEl: HTMLElement | null = null;

    const rafId = window.requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      if (!el) return;
      highlightedEl = el;
      el.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' });
      el.classList.remove('ff10-target-highlight');
      // Force reflow so consecutive jumps to the same anchor replay the pulse cleanly
      void el.offsetWidth;
      el.classList.add('ff10-target-highlight');
      pulseTimer = window.setTimeout(() => {
        el.classList.remove('ff10-target-highlight');
      }, 2800);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      if (pulseTimer !== null) {
        window.clearTimeout(pulseTimer);
      }
      if (highlightedEl) {
        highlightedEl.classList.remove('ff10-target-highlight');
      }
    };
  }, [targetId, nonce, ready]);
}
