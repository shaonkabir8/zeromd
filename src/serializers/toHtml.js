import { escapeHtml } from '../utils/escape.js';

function ser(n) {
  switch (n.type) {
    case 'root': return (n.children || []).map(ser).join('');
    case 'heading': {
      const d = Math.min(6, Math.max(1, n.depth || 1));
      return '<h' + d + '>' + (n.children || []).map(ser).join('') + '</h' + d + '>';
    }
    case 'paragraph': return '<p>' + (n.children || []).map(ser).join('') + '</p>';
    case 'list': {
      const tag = n.ordered ? 'ol' : 'ul';
      return '<' + tag + '>' + (n.items || []).map(ser).join('') + '</' + tag + '>';
    }
    case 'listItem': return '<li>' + (n.children || []).map(ser).join('') + '</li>';
    case 'codeBlock': {
      const lang = n.lang ? ' class="language-' + escapeHtml(n.lang) + '"' : '';
      return '<pre><code' + lang + '>' + escapeHtml(n.value) + '</code></pre>';
    }
    case 'blockquote': return '<blockquote>' + (n.children || []).map(ser).join('') + '</blockquote>';
    case 'table': {
      const head = '<thead><tr>' + (n.header || []).map((c) => '<th>' + escapeHtml(c) + '</th>').join('') + '</tr></thead>';
      const body = '<tbody>' + (n.rows || []).map((r) =>
        '<tr>' + r.map((c) => '<td>' + escapeHtml(c) + '</td>').join('') + '</tr>').join('') + '</tbody>';
      return '<table>' + head + body + '</table>';
    }
    case 'hr': return '<hr>';
    case 'text': return escapeHtml(n.value);
    case 'strong': return '<strong>' + (n.children || []).map(ser).join('') + '</strong>';
    case 'em': return '<em>' + (n.children || []).map(ser).join('') + '</em>';
    case 'code': return '<code>' + escapeHtml(n.value) + '</code>';
    case 'link': {
      const title = n.title ? ' title="' + escapeHtml(n.title) + '"' : '';
      return '<a href="' + escapeHtml(n.href) + '"' + title + '>' + (n.children || []).map(ser).join('') + '</a>';
    }
    case 'image': {
      const title = n.title ? ' title="' + escapeHtml(n.title) + '"' : '';
      return '<img src="' + escapeHtml(n.src) + '" alt="' + escapeHtml(n.alt) + '"' + title + '>';
    }
    case 'del': return '<del>' + (n.children || []).map(ser).join('') + '</del>';
    case 'br': return '<br>';
    default: return '';
  }
}

export function toHtml(ast, opts = {}) {
  let frag = ser(ast);
  if (opts.lossless && opts.originalMarkdown !== undefined) {
    frag = '<!--MD_SOURCE\n' + opts.originalMarkdown + '\nMD_SOURCE-->' + frag;
  }
  if (opts.full) {
    return '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>' + frag + '</body></html>';
  }
  return frag;
}
