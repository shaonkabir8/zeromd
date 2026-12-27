import { convert, detectFormat, parse } from '../../src/index.js';
import { $, $$, showToast, download, extFor, formatBytes, initDrawer, loadDraft, saveDraft, renderDrawer } from './ui.js';
import { highlightMd, syncScroll } from './highlight.js';
import { showPreview } from './preview.js';

// Inject header + drawer into <div id="shell">
const shell = document.getElementById('shell');
if (shell) shell.innerHTML = renderDrawer();
initDrawer();

const DRAFT_KEY = 'zeromd:editor:draft';
const FROM_KEY = 'zeromd:editor:from';
const TO_KEY = 'zeromd:editor:to';

const SAMPLE = `# Modern Technology Stack

zeromd is built with cutting-edge zero-dependency JavaScript to ensure fast performance, reliable functionality, and an exceptional user experience across all devices and platforms.

- AST-First Core | Modern, spec-compliant Markdown parsing
- Multi-Format Engine | Bidirectional JSON, CSV, HTML, YML & JS conversion
- 3 KB Browser Runtime | Responsive rendering and fast styling

> ## Performance & Security
> Zero runtime dependencies, strict HTML escaping, and deterministic AST serialization keep every conversion fast, safe, and portable across devices.`;

const textarea = $('#md-editor');
const highlight = $('#editor-highlight');
const livePreview = $('#live-preview');
const rawPreview = $('#raw-preview');
const editorStats = $('#editor-stats');
const previewChars = $('#preview-chars');
const formatChips = $$('.fmt-chip[data-f]');
const filePicker = $('#file-picker');

let currentTarget = 'html';
let showingRaw = false;

// --- Query params ---
function getQuery() {
  const u = new URL(window.location.href);
  return {
    to: u.searchParams.get('to'),
    from: u.searchParams.get('from'),
  };
}

// --- Init state ---
const q = getQuery();
textarea.value = loadDraft(DRAFT_KEY, SAMPLE);
currentTarget = q.to || loadDraft(TO_KEY, 'html');
let currentFrom = q.from || loadDraft(FROM_KEY, 'auto');

// --- Target format chips ---
$$('[data-tgt]').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentTarget = btn.dataset.tgt;
    saveDraft(TO_KEY, currentTarget);
    updateTargetActive();
    convertNow();
  });
});
function updateTargetActive() {
  $$('[data-tgt]').forEach((b) => {
    b.classList.toggle('active', b.dataset.tgt === currentTarget);
  });
}

// --- Source format chips ---
function updateSourceActive() {
  formatChips.forEach((b) => {
    b.classList.toggle('active', b.dataset.f === currentFrom);
  });
}
formatChips.forEach((b) => {
  b.addEventListener('click', () => {
    currentFrom = b.dataset.f;
    saveDraft(FROM_KEY, currentFrom);
    updateSourceActive();
    convertNow();
  });
});

// --- Toggle raw/preview ---
$('#btn-toggle-raw').addEventListener('click', () => {
  showingRaw = !showingRaw;
  if (showingRaw) {
    livePreview.hidden = true;
    rawPreview.hidden = false;
  } else {
    livePreview.hidden = false;
    rawPreview.hidden = true;
  }
  convertNow();
});

// --- Convert ---
function convertNow() {
  const src = textarea.value;
  const opts = {
    lossless: $('#opt-lossless')?.checked || false,
    full: $('#opt-full')?.checked || false,
    pretty: $('#opt-pretty')?.checked || true,
    originalMarkdown: src,
  };
  if (currentFrom !== 'auto') opts.fromFormat = currentFrom;

  // Update editor stats
  const words = src.trim() ? src.trim().split(/\s+/).length : 0;
  const chars = src.length;
  editorStats.textContent = `${words.toLocaleString()} words · ${chars.toLocaleString()} characters`;

  try {
    const t0 = performance.now();
    const output = convert(src, currentTarget, opts);
    const elapsed = (performance.now() - t0).toFixed(1);

    previewChars.textContent = `${output.length.toLocaleString()} characters · ${elapsed} ms`;

    if (currentTarget === 'html' || currentTarget === 'md' || currentTarget === 'markdown') {
      const html = currentTarget === 'html'
        ? output
        : convert(output, 'html');
      if (showingRaw) {
        rawPreview.textContent = output;
      } else {
        showPreview(livePreview, html);
      }
    } else if (currentTarget === 'json') {
      if (showingRaw) {
        rawPreview.textContent = output;
      } else {
        const pretty = JSON.stringify(JSON.parse(output), null, 2);
        livePreview.innerHTML = '<pre class="raw-body" style="min-height:auto;padding:14px;border-radius:8px;">' + pretty.replace(/&/g,'&amp;').replace(/</g,'&lt;') + '</pre>';
      }
    } else {
      // csv, yml, js
      if (showingRaw) {
        rawPreview.textContent = output;
      } else {
        livePreview.innerHTML = '<pre class="raw-body" style="min-height:auto;padding:14px;border-radius:8px;">' + output.replace(/&/g,'&amp;').replace(/</g,'&lt;') + '</pre>';
      }
    }
  } catch (err) {
    previewChars.textContent = 'error';
    if (showingRaw) {
      rawPreview.textContent = 'Error: ' + err.message;
    } else {
      livePreview.innerHTML = '<div class="error-banner">⚠ ' + (err.message || 'conversion failed').replace(/</g, '&lt;') + '</div>';
    }
  }
}

// --- Editor highlight sync ---
function refreshHighlight() {
  highlight.innerHTML = highlightMd(textarea.value);
  syncScroll(textarea, highlight);
}
textarea.addEventListener('scroll', () => syncScroll(textarea, highlight));
textarea.addEventListener('input', () => {
  refreshHighlight();
  saveDraft(DRAFT_KEY, textarea.value);
  clearTimeout(window.__zeromdConvT);
  window.__zeromdConvT = setTimeout(convertNow, 150);
});

// --- Toolbar actions ---
$('#btn-clear')?.addEventListener('click', () => {
  textarea.value = '';
  refreshHighlight();
  saveDraft(DRAFT_KEY, '');
  convertNow();
});
$('#btn-copy-editor')?.addEventListener('click', () => {
  navigator.clipboard.writeText(textarea.value).then(() => showToast('✓ Copied Markdown'));
});
$('#btn-save-editor')?.addEventListener('click', () => {
  download('document.md', textarea.value, 'text/markdown');
  showToast('✓ Downloaded document.md');
});
$('#btn-open-file')?.addEventListener('click', () => filePicker?.click());
filePicker?.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    textarea.value = reader.result;
    refreshHighlight();
    saveDraft(DRAFT_KEY, textarea.value);
    const ext = file.name.split('.').pop().toLowerCase();
    const map = { md:'md', markdown:'md', json:'json', csv:'csv', html:'html', htm:'html', yml:'yml', yaml:'yml', js:'js' };
    if (map[ext]) { currentFrom = map[ext]; updateSourceActive(); }
    convertNow();
    showToast('✓ Loaded ' + file.name);
  };
  reader.readAsText(file);
  e.target.value = '';
});

$('#btn-copy-preview')?.addEventListener('click', () => {
  const out = showingRaw ? rawPreview.textContent : livePreview.textContent;
  navigator.clipboard.writeText(out).then(() => showToast('✓ Copied output'));
});
$('#btn-download-preview')?.addEventListener('click', () => {
  const out = showingRaw ? rawPreview.textContent : livePreview.textContent;
  const ext = extFor(currentTarget);
  download('output.' + ext, out);
  showToast('✓ Downloaded output.' + ext);
});
$('#btn-export-html')?.addEventListener('click', () => {
  const html = convert(textarea.value, 'html', { full: true, lossless: true, originalMarkdown: textarea.value });
  download('document.html', html);
  showToast('✓ Exported HTML');
});

// Top bar pills
$('#btn-top-html')?.addEventListener('click', () => {
  const html = convert(textarea.value, 'html', { full: true, lossless: true, originalMarkdown: textarea.value });
  download('document.html', html);
  showToast('✓ Exported HTML');
});
$('#btn-top-json')?.addEventListener('click', () => {
  const json = convert(textarea.value, 'json', { pretty: true, lossless: true, originalMarkdown: textarea.value });
  download('document.json', json);
  showToast('✓ Exported JSON');
});

// Ctrl+Enter to convert
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); convertNow(); }
});

// Initial render
updateTargetActive();
updateSourceActive();
refreshHighlight();
convertNow();
