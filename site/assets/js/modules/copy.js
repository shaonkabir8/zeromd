const status = document.getElementById('copy-status');

function fallbackCopy(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  Object.assign(area.style, { position: 'fixed', top: '-1000px', opacity: '0' });
  document.body.append(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  return fallbackCopy(text);
}

function flash(button) {
  button.classList.add('copied');
  if (status) status.textContent = 'Copied to clipboard';
  setTimeout(() => {
    button.classList.remove('copied');
    if (status) status.textContent = '';
  }, 1600);
}

/** One delegated listener handles every copy button, including any added later. */
export function initCopy() {
  document.addEventListener('click', async (event) => {
    const button = event.target instanceof Element
      ? event.target.closest('.copy-terminal, .code-copy')
      : null;
    if (!button) return;

    let text = '';
    if (button.matches('.copy-terminal')) {
      const inCta = button.closest('.cta-command');
      text = inCta
        ? inCta.querySelector('span')?.textContent ?? ''
        : document.getElementById('terminal-command')?.textContent ?? '';
    } else {
      text = button.closest('.code-window')?.querySelector('pre')?.textContent ?? '';
    }
    if (!text) return;

    try {
      if (await copyText(text)) flash(button);
    } catch {
      // Clipboard permission denied: nothing to flash.
    }
  });
}
