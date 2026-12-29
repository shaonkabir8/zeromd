import { debounce } from './scheduler.js';

/** Offline support, install button, and the offline notice. */
export function initPwa() {
  registerServiceWorker();
  initInstallButton();
  initOfflineNotice();
}

function registerServiceWorker() {
  // Service workers need https or localhost. Skip silently on file://.
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.warn('[zeromd] service worker registration failed', error);
    });
  });
}

function initInstallButton() {
  const button = document.getElementById('install-btn');
  if (!button) return;

  const standalone = window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true;
  if (standalone) {
    button.remove();
    return;
  }

  let deferredPrompt = null;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    button.hidden = false;
  });

  button.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    const prompt = deferredPrompt;
    deferredPrompt = null;
    button.hidden = true;
    await prompt.prompt();
    await prompt.userChoice;
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    button.hidden = true;
  });
}

function initOfflineNotice() {
  const pill = document.getElementById('offline-pill');
  if (!pill) return;

  const sync = () => pill.classList.toggle('is-visible', !navigator.onLine);
  window.addEventListener('online', debounce(sync, 150));
  window.addEventListener('offline', sync);
  sync();
}
