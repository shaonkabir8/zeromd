import { onViewportChange } from './scheduler.js';

const MIN_DELTA = 6;   // ignore tiny jitters
const TOP_ZONE = 120;  // always show the header near the top of the page

/** Hide the sticky header while scrolling down; reveal it while scrolling up. */
export function initHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  const nav = document.getElementById('mobile-nav');

  let lastY = window.scrollY;

  onViewportChange(() => {
    const y = window.scrollY;
    const delta = y - lastY;

    if (nav?.classList.contains('open') || y < TOP_ZONE) {
      header.classList.remove('is-hidden');
    } else if (delta > MIN_DELTA) {
      header.classList.add('is-hidden');
    } else if (delta < -MIN_DELTA) {
      header.classList.remove('is-hidden');
    }

    if (Math.abs(delta) > MIN_DELTA) lastY = y;
  });
}
