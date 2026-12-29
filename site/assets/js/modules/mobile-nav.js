export function initMobileNav() {
  const button = document.querySelector('.mobile-menu-toggle');
  const nav = document.getElementById('mobile-nav');
  if (!button || !nav) return;

  const setOpen = (open) => {
    nav.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  };

  button.addEventListener('click', () => {
    setOpen(!nav.classList.contains('open'));
  });

  nav.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) setOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });
}
