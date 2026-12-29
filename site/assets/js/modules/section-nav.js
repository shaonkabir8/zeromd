import { onViewportChange } from './scheduler.js';
import { reducedMotion } from './motion.js';

/**
 * Floating ↑/↓ button. The arrow depends on where the reader is:
 * near the top of a section it points up to the previous one,
 * otherwise it points down to the next one.
 */
export function initSectionNav() {
  const button = document.getElementById('section-nav');
  const sections = [...document.querySelectorAll('section[id]')];
  if (!button || sections.length === 0) return;

  let target = 0;

  const currentIndex = () => {
    const line = window.innerHeight * 0.35;
    let index = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= line) index = i;
    });
    return index;
  };

  const update = () => {
    button.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.6);

    const current = currentIndex();
    const last = sections.length - 1;
    const rect = sections[current].getBoundingClientRect();
    const progress = (window.innerHeight * 0.35 - rect.top) / Math.max(rect.height, 1);

    let dir;
    if (progress < 0.2 && current > 0) {
      dir = 'up';
      target = current - 1;
    } else if (current < last) {
      dir = 'down';
      target = current + 1;
    } else {
      dir = 'up';
      target = Math.max(current - 1, 0);
    }

    if (button.dataset.dir !== dir) {
      button.dataset.dir = dir;
      button.setAttribute('aria-label', dir === 'up' ? 'Go to previous section' : 'Go to next section');
    }
  };

  button.addEventListener('click', () => {
    sections[target]?.scrollIntoView({
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
      block: 'start',
    });
  });

  onViewportChange(update);
  update();
}
