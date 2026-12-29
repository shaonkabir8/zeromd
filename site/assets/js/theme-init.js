// Runs synchronously in <head>, before first paint, so the page never flashes the wrong theme.
(() => {
  const root = document.documentElement;
  let stored = null;
  try {
    stored = localStorage.getItem('zeromd-theme');
  } catch {
    // Storage can be blocked (private mode, strict settings). Fall back to the OS preference.
  }
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = (stored ?? (prefersDark ? 'dark' : 'light'));
  root.classList.add('js');
})();
