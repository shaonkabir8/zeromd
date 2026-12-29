import { toPlainText } from '../parser/ast.js';
import { escapeCsvCell } from '../utils/escape.js';

function blockRows(ast) {
  const rows = [];
  const walk = (n, parent) => {
    switch (n.type) {
      case 'heading':
        rows.push(['heading', String(n.depth), toPlainText(n), parent || '']);
        break;
      case 'paragraph':
        rows.push(['paragraph', '0', toPlainText(n), parent || '']);
        break;
      case 'codeBlock':
        rows.push(['code', '0', n.value, parent || '']);
        break;
      case 'list':
        rows.push(['list', '0', '', parent || '']);
        // Items of a nested list are labeled 'item' so the reader can tell them apart from top-level items.
        (n.items || []).forEach((it) => walk(it, parent === 'item' ? 'item' : 'list'));
        break;
      case 'listItem': {
        // Item text lives in its paragraphs. Nested lists get their own rows below this one.
        const text = (n.children || []).filter((c) => c.type !== 'list').map(toPlainText).join(' ');
        rows.push(['item', '0', text, parent || '']);
        (n.children || []).filter((c) => c.type === 'list').forEach((c) => walk(c, 'item'));
        break;
      }
      case 'hr':
        rows.push(['hr', '0', '', parent || '']);
        break;
      case 'table':
        rows.push(['table', '0', String((n.rows || []).length), parent || '']);
        break;
      case 'blockquote':
        rows.push(['blockquote', '0', toPlainText(n), parent || '']);
        (n.children || []).forEach((c) => walk(c, 'blockquote'));
        break;
      case 'root':
        (n.children || []).forEach((c) => walk(c, ''));
        break;
      default:
        break;
    }
  };
  walk(ast, '');
  return rows;
}

function tableRows(ast) {
  const rows = [];
  const walk = (n) => {
    if (n.type === 'table') {
      (n.header || []).forEach((c, ci) => rows.push(['0', 'header', String(ci), c]));
      (n.rows || []).forEach((r, ri) => r.forEach((c, ci) => rows.push([String(ri + 1), 'data', String(ci), c])));
    }
    if (Array.isArray(n.children)) n.children.forEach(walk);
    if (Array.isArray(n.items)) n.items.forEach(walk);
  };
  walk(ast);
  return rows;
}

export function toCsv(ast, opts = {}) {
  const mode = opts.mode || 'blocks';
  let lines;
  if (mode === 'tablesOnly') {
    lines = ['table,row,col,value'].concat(tableRows(ast).map((r) => r.map(escapeCsvCell).join(',')));
  } else {
    lines = ['type,level,content,parent'].concat(blockRows(ast).map((r) => r.map(escapeCsvCell).join(',')));
  }
  return lines.join('\n') + '\n';
}
