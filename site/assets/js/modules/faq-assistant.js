import { reducedMotion } from './motion.js';

const DISMISS_KEY = 'zeromd-faq-dismissed';
const AUTO_OPEN_MS = 30_000;
const MIN_SCORE = 3;
const TYPING_MS = 650;
const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'what', 'does', 'that', 'this', 'how', 'can', 'you',
  'are', 'is', 'its', 'zeromd', 'about', 'from', 'into', 'your', 'have', 'use',
]);
const GREETING = "Hi, I'm the zeromd FAQ assistant. Pick a question below or type your own.";
const FALLBACK = 'I can only answer from the FAQ on this page. Try one of these:';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function storageGet(key) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}
function storageSet(key, value) {
  try { sessionStorage.setItem(key, value); } catch { /* storage blocked */ }
}

/** The FAQ is the single source of truth: read it from the page rather than duplicating it. */
function readFaqs() {
  return [...document.querySelectorAll('#faq .faq-item')]
    .map((item) => ({
      q: item.querySelector('.faq-q span')?.textContent.trim() ?? '',
      a: item.querySelector('.faq-a')?.textContent.replace(/\s+/g, ' ').trim() ?? '',
    }))
    .filter((faq) => faq.q && faq.a);
}

function tokenize(text) {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

/** Keyword scoring: question matches weigh more than answer matches. */
function bestMatch(faqs, query) {
  const words = tokenize(query);
  if (words.length === 0) return null;

  let best = null;
  let bestScore = 0;
  for (const faq of faqs) {
    const inQuestion = new Set(tokenize(faq.q));
    const inAnswer = new Set(tokenize(faq.a));
    const score = words.reduce((sum, word) => {
      if (inQuestion.has(word)) return sum + 3;
      if (inAnswer.has(word)) return sum + 1;
      return sum;
    }, 0);
    if (score > bestScore) {
      best = faq;
      bestScore = score;
    }
  }
  return bestScore >= MIN_SCORE ? best : null;
}

export function initFaqAssistant() {
  const panel = document.getElementById('chat-panel');
  const launch = document.getElementById('chat-launch');
  const closeBtn = document.getElementById('chat-close');
  const log = document.getElementById('chat-log');
  const chips = document.getElementById('chat-chips');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-input');
  const faqs = readFaqs();

  if (!panel || !launch || faqs.length === 0) {
    if (launch) launch.hidden = true;
    return;
  }

  let greeted = false;
  let replying = false;

  const isOpen = () => panel.classList.contains('is-open');

  const addMessage = (text, who) => {
    const el = document.createElement('div');
    el.className = `msg ${who}`;
    el.textContent = text; // textContent only: FAQ text is never parsed as HTML
    log.append(el);
    log.scrollTop = log.scrollHeight;
  };

  const renderChips = (showAll) => {
    const list = showAll ? faqs : faqs.slice(0, 4);
    chips.replaceChildren(...list.map((faq) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chat-chip';
      chip.textContent = faq.q;
      chip.addEventListener('click', () => ask(faq.q));
      return chip;
    }));
  };

  const botReply = async (text) => {
    const typing = document.createElement('div');
    typing.className = 'msg bot typing';
    typing.setAttribute('aria-label', 'Typing');
    typing.innerHTML = '<span></span><span></span><span></span>';
    log.append(typing);
    log.scrollTop = log.scrollHeight;

    await wait(reducedMotion.matches ? 0 : TYPING_MS);
    typing.remove();
    addMessage(text, 'bot');
  };

  const ask = async (query) => {
    const text = query.trim();
    if (!text || replying) return;
    replying = true;
    addMessage(text, 'user');

    const match = bestMatch(faqs, text);
    if (match) {
      await botReply(match.a);
    } else {
      await botReply(FALLBACK);
      renderChips(true);
    }
    replying = false;
  };

  const open = () => {
    if (isOpen()) return;
    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
    launch.classList.add('is-open');
    launch.setAttribute('aria-expanded', 'true');

    if (!greeted) {
      greeted = true;
      addMessage(GREETING, 'bot');
      renderChips(false);
    }
    setTimeout(() => input.focus({ preventScroll: true }), 380);
  };

  const close = ({ remember }) => {
    panel.classList.remove('is-open');
    panel.setAttribute('aria-hidden', 'true');
    launch.classList.remove('is-open');
    launch.setAttribute('aria-expanded', 'false');
    if (remember) storageSet(DISMISS_KEY, '1');
  };

  launch.addEventListener('click', open);
  closeBtn?.addEventListener('click', () => close({ remember: true }));

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = input.value;
    input.value = '';
    ask(value);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) close({ remember: true });
  });

  // Open once, 30 seconds after the page renders, unless the visitor already dismissed it this session.
  if (storageGet(DISMISS_KEY) !== '1') {
    setTimeout(() => {
      if (!isOpen()) open();
    }, AUTO_OPEN_MS);
  }
}
