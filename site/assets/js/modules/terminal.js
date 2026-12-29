/** Install-command tabs (npm / CLI / API / Browser). */
export function initTerminal() {
  const tabs = [...document.querySelectorAll('.pkg-tab')];
  const command = document.getElementById('terminal-command');
  const prompt = document.getElementById('terminal-prompt');
  const path = prompt?.querySelector('.path');
  if (!tabs.length || !command) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((other) => other.setAttribute('aria-pressed', String(other === tab)));

      command.textContent = tab.dataset.cmd ?? '';

      if (prompt && path) {
        const folder = tab.dataset.prompt ?? '';
        prompt.hidden = folder === '';
        if (folder) path.textContent = folder;
      }
    });
  });
}
