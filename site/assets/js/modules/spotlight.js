import { finePointer, reducedMotion } from './motion.js';

/** Package cards get a glow that follows the pointer. Mouse and trackpad only. */
export function initPackageSpotlight() {
  if (!finePointer.matches || reducedMotion.matches) return;

  document.addEventListener('pointermove', (event) => {
    const card = event.target instanceof Element ? event.target.closest('.pkg-card') : null;
    if (!card) return;

    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    card.style.setProperty('--my', `${event.clientY - rect.top}px`);
  }, { passive: true });
}
