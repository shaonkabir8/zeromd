const STORAGE_KEY = 'zeromd-theme';

export function initTheme() {
  const root = document.documentElement;
  const button = document.querySelector('.theme-toggle');

  const apply = (theme) => {
    root.dataset.theme = theme;
    button?.setAttribute(
      'aria-label',
      theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
    );
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Storage unavailable: the theme still applies for this visit.
    }
  };

  button?.addEventListener('click', () => {
    apply(root.dataset.theme === 'dark' ? 'light' : 'dark');
  });

  apply(root.dataset.theme || 'light');
}
