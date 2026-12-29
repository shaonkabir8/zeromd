import { reducedMotion } from './motion.js';

/** Diagrams animate in once, the first time they are 25% visible. */
export function initDiagrams() {
  const diagrams = [...document.querySelectorAll('.diagram')];
  if (diagrams.length === 0) return;

  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    diagrams.forEach((el) => el.classList.add('is-in'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.25, rootMargin: '0px 0px -8% 0px' });

  diagrams.forEach((el) => observer.observe(el));
}
