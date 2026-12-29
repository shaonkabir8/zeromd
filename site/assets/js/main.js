/**
 * zeromd site — entry point.
 * Each feature lives in its own module and is initialised in isolation,
 * so one failing feature never takes down the rest of the page.
 */
import { initTheme } from './modules/theme.js';
import { initMobileNav } from './modules/mobile-nav.js';
import { initHeader } from './modules/header.js';
import { initSectionNav } from './modules/section-nav.js';
import { initTerminal } from './modules/terminal.js';
import { initCopy } from './modules/copy.js';
import { initCarousel } from './modules/carousel.js';
import { initScrollspy } from './modules/scrollspy.js';
import { initDiagrams } from './modules/diagrams.js';
import { initPackageSpotlight } from './modules/spotlight.js';
import { initFaqAssistant } from './modules/faq-assistant.js';
import { initPwa } from './modules/pwa.js';

const features = [
  ['theme', initTheme],
  ['mobile navigation', initMobileNav],
  ['header', initHeader],
  ['section navigation', initSectionNav],
  ['terminal tabs', initTerminal],
  ['copy buttons', initCopy],
  ['package carousel', initCarousel],
  ['scrollspy', initScrollspy],
  ['diagrams', initDiagrams],
  ['package spotlight', initPackageSpotlight],
  ['FAQ assistant', initFaqAssistant],
  ['PWA', initPwa],
];

for (const [name, init] of features) {
  try {
    init();
  } catch (error) {
    console.error(`[zeromd] ${name} failed to start`, error);
  }
}

const year = document.getElementById('year');
if (year) year.textContent = String(new Date().getFullYear());
