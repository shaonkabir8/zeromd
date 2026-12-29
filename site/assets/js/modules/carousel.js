import { reducedMotion } from './motion.js';
import { debounce, throttleFrame } from './scheduler.js';

const AUTO_DELAY_MS = 5200;
const RESUME_DELAY_MS = 3000;

/** Package-card carousel: scroll-snap track, dots, prev/next, autoplay that pauses on interaction. */
export function initCarousel() {
  const track = document.querySelector('.carousel-track');
  const dotsEl = document.querySelector('.carousel-dots');
  const cards = track ? [...track.querySelectorAll('.pkg-card')] : [];
  if (!track || !dotsEl || cards.length === 0) return;

  const prev = document.querySelector('.carousel-btn.prev');
  const next = document.querySelector('.carousel-btn.next');
  let index = 0;
  let timer = 0;

  const cssNumber = (name, fallback) => {
    const value = parseFloat(getComputedStyle(track).getPropertyValue(name));
    return Number.isFinite(value) && value > 0 ? value : fallback;
  };
  const visible = () => Math.max(1, Math.round(cssNumber('--visible', 3)));
  const stops = () => Math.max(1, cards.length - visible() + 1);
  const clampIndex = (i) => Math.min(Math.max(i, 0), stops() - 1);

  const goTo = (i) => {
    const card = cards[clampIndex(i)];
    track.scrollTo({
      left: card.offsetLeft,
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
    });
  };

  const indexFromScroll = () => {
    const step = cards[0].offsetWidth + cssNumber('--gap', 16);
    return clampIndex(Math.round(track.scrollLeft / step));
  };

  const updateActive = () => {
    index = indexFromScroll();
    [...dotsEl.children].forEach((dot, i) => {
      const on = i === index;
      dot.classList.toggle('active', on);
      dot.setAttribute('aria-current', String(on));
    });
  };

  const stop = () => {
    clearInterval(timer);
    timer = 0;
  };

  const start = () => {
    if (reducedMotion.matches || timer) return;
    timer = setInterval(() => goTo((index + 1) % stops()), AUTO_DELAY_MS);
  };

  const renderDots = () => {
    const dots = Array.from({ length: stops() }, (_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'dot';
      dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
      dot.addEventListener('click', () => {
        stop();
        goTo(i);
        start();
      });
      return dot;
    });
    dotsEl.replaceChildren(...dots);
    updateActive();
  };

  prev?.addEventListener('click', () => { stop(); goTo(index - 1); start(); });
  next?.addEventListener('click', () => { stop(); goTo(index + 1); start(); });

  track.addEventListener('mouseenter', stop);
  track.addEventListener('mouseleave', start);
  track.addEventListener('focusin', stop);
  track.addEventListener('focusout', start);
  track.addEventListener('touchstart', stop, { passive: true });
  track.addEventListener('touchend', () => setTimeout(start, RESUME_DELAY_MS), { passive: true });
  track.addEventListener('scroll', throttleFrame(updateActive), { passive: true });

  window.addEventListener('resize', debounce(() => {
    renderDots();
    goTo(index);
  }, 200));

  renderDots();
  start();
}
