// Shared UI helpers — drawer, toast, download, autosave, format chips

export function $ (sel, root = document) { return root.querySelector(sel); }
export function $$ (sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

export function showToast(msg) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window.__zeromdToastT);
  window.__zeromdToastT = setTimeout(() => el.classList.remove('show'), 1800);
}

export function download(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function extFor(fmt) {
  switch (fmt) {
    case 'md': case 'markdown': return 'md';
    case 'html': return 'html';
    case 'json': return 'json';
    case 'csv': return 'csv';
    case 'yml': case 'yaml': return 'yml';
    case 'js': return 'js';
    default: return 'txt';
  }
}

export function formatBytes(n) {
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / 1024 / 1024).toFixed(2) + ' MB';
}

// ---- Drawer ----
export function initDrawer() {
  const menuBtn = document.getElementById('btn-menu');
  const drawer = document.getElementById('drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  if (!menuBtn || !drawer || !backdrop) return;

  function open() {
    drawer.classList.add('open');
    backdrop.classList.add('open');
    menuBtn.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
  }
  function close() {
    drawer.classList.remove('open');
    backdrop.classList.remove('open');
    menuBtn.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  }
  function toggle() {
    if (drawer.classList.contains('open')) close(); else open();
  }

  menuBtn.addEventListener('click', toggle);
  backdrop.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  // Tools submenu toggle
  const toolsToggle = document.getElementById('btn-tools-toggle');
  const toolsSubmenu = document.getElementById('tools-submenu');
  const toolsChevron = document.getElementById('tools-chevron');
  if (toolsToggle && toolsSubmenu) {
    toolsToggle.addEventListener('click', (e) => {
      e.preventDefault();
      toolsSubmenu.classList.toggle('collapsed');
      if (toolsChevron) toolsChevron.classList.toggle('rot');
    });
  }
}

// ---- Autosave ----
export function loadDraft(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch { return fallback; }
}
export function saveDraft(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}

// ---- Drawer HTML injection ----
export function renderDrawer() {
  return `
  <header class="topbar">
    <div class="brand">
      <div class="brand-title">zeromd</div>
      <div class="brand-sub">Markdown Live Editor</div>
    </div>
    <div class="topbar-right">
      <button class="pill pill-blue" id="btn-top-html" title="Download HTML">
        <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>
        HTML
      </button>
      <button class="pill pill-green" id="btn-top-json" title="Download JSON">
        <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-2 16H8v-2h4v2zm3-4H8v-2h7v2zm0-4H8v-2h7v2zm-2-5V3.5L18.5 9H13z"/></svg>
        JSON
      </button>
      <button class="menu-toggle" id="btn-menu" aria-label="Menu">
        <span class="bar"></span><span class="bar"></span><span class="bar"></span>
      </button>
    </div>
  </header>

  <div class="drawer-backdrop" id="drawer-backdrop"></div>
  <aside class="drawer" id="drawer" aria-hidden="true">
    <div class="drawer-panel">
      <a class="drawer-item" href="./index.html">
        <svg viewBox="0 0 24 24"><path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5z"/></svg>
        <span>Editor</span>
      </a>
      <a class="drawer-item" href="./viewer.html">
        <svg viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>
        <span>Viewer</span>
      </a>
      <a class="drawer-item" href="./cheatsheet.html">
        <svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
        <span>Cheat Sheet</span>
      </a>
      <a class="drawer-item" href="./examples.html">
        <svg viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
        <span>Examples</span>
      </a>
      <button class="drawer-item" id="btn-tools-toggle">
        <svg viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
        <span>Tools</span>
        <span class="chevron" id="tools-chevron">▾</span>
      </button>
      <div class="tools-submenu" id="tools-submenu">
        <a class="submenu-item" href="./tool.html">All Tools</a>
        <a class="submenu-item" href="./index.html?to=html">HTML Converter</a>
        <a class="submenu-item" href="./index.html?to=json">JSON Converter</a>
        <a class="submenu-item" href="./index.html?to=csv">CSV Converter</a>
        <a class="submenu-item" href="./index.html?to=yml">YML Converter</a>
        <a class="submenu-item" href="./index.html?to=js">JS Converter</a>
        <a class="submenu-item" href="./ast-inspector.html">AST Inspector</a>
        <a class="submenu-item" href="./index.html?to=md">Markdown Formatter</a>
        <a class="submenu-item" href="./js-embed.html">JS Embed Generator</a>
        <a class="submenu-item" href="./tool.html?mode=table">Table Generator</a>
        <a class="submenu-item" href="./tool.html?mode=toc">TOC Generator</a>
        <a class="submenu-item" href="./tool.html?mode=readme">README Generator</a>
      </div>
    </div>
  </aside>
  <div id="toast" class="toast"></div>
  `;
}
