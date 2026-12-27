// Minimal regex-based markdown highlighter for editor overlay
export function highlightMd(text) {
  if (!text) return '';
  let s = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // Code fences (process first to skip inner highlighting)
  s = s.replace(/(^```[\w-]*\n[\s\S]*?^```)/gm, (m) => `<span class="md-code">${m}</span>`);

  // Headings per line
  s = s.replace(/^(#{1,6}\s.*)$/gm, '<span class="md-h">$1</span>');

  // Blockquotes
  s = s.replace(/^(&gt;\s.*)$/gm, '<span class="md-quote">$1</span>');

  // Bold **text** or __text__
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<span class="md-bold">**$1**</span>');
  s = s.replace(/__([^_\n]+)__/g, '<span class="md-bold">__$1__</span>');

  // Images ![alt](url) — must come before links
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<span class="md-link">![$1]($2)</span>');

  // Links [text](url)
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<span class="md-link">[$1]($2)</span>');

  // Inline code
  s = s.replace(/`([^`\n]+)`/g, '<span class="md-code">`$1`</span>');

  // Italic *text* (avoid matching bold already wrapped)
  s = s.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '<span class="md-em">*$1*</span>');
  s = s.replace(/(?<!_)_([^_\n]+)_(?!_)/g, '<span class="md-em">_$1_</span>');

  return s + '\n';
}

export function syncScroll(textarea, overlay) {
  overlay.scrollTop = textarea.scrollTop;
}
