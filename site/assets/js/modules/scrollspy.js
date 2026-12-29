/** Highlights the side-rail link for the section currently on screen. */
export function initScrollspy() {
  const sections = [...document.querySelectorAll('.section[id]')];
  const links = [...document.querySelectorAll('.rail-list a')];
  if (!('IntersectionObserver' in window) || sections.length === 0 || links.length === 0) return;

  const linkFor = new Map();
  for (const link of links) {
    const id = link.getAttribute('href')?.replace(/^#/, '');
    if (id) linkFor.set(id, link);
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const link = linkFor.get(entry.target.id);
      if (!link) continue;

      for (const item of links) {
        item.classList.remove('active');
        item.removeAttribute('aria-current');
      }
      link.classList.add('active');
      link.setAttribute('aria-current', 'location');
    }
  }, { rootMargin: '-18% 0px -70% 0px', threshold: 0 });

  sections.forEach((section) => observer.observe(section));
}
