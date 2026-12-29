/** Helpers for keeping scroll and resize work cheap. */

/** Run `fn` at most once per animation frame. */
export function throttleFrame(fn) {
  let queued = false;
  return (...args) => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      fn(...args);
    });
  };
}

/** Run `fn` once `wait` ms have passed since the last call. */
export function debounce(fn, wait) {
  let timer = 0;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

const listeners = new Set();
const dispatch = throttleFrame(() => listeners.forEach((fn) => fn()));

window.addEventListener('scroll', dispatch, { passive: true });
window.addEventListener('resize', dispatch);

/** Subscribe to one shared, frame-throttled scroll/resize stream. Returns an unsubscribe function. */
export function onViewportChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
