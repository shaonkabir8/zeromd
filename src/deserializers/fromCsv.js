import { root, heading, paragraph, list, listItem, codeBlock, hr, table, blockquote } from '../parser/ast.js';
import { parseInline } from '../parser/inlineParser.js';

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else inQ = false;
      } else cell += c;
    } else if (c === '"') {
      inQ = true;
    } else if (c === ',') {
      row.push(cell); cell = '';
    } else if (c === '\n') {
      row.push(cell); rows.push(row); row = []; cell = '';
    } else if (c === '\r') {
    } else {
      cell += c;
    }
  }
  if (cell !== '' || row.length > 0) { row.push(cell); rows.push(row); }
  return rows;
}

export function fromCsv(csv) {
  const rows = parseCsv(String(csv)).filter((r) => r.length > 0 && r.some((c) => c.trim() !== ''));
  if (rows.length === 0) return root([]);
  const header = rows[0].map((c) => c.trim());
  const blocks = [];
  const isBlocks = header.join(',') === 'type,level,content,parent';
  const isTables = header.join(',') === 'table,row,col,value';
  // List state. A CSV row records only its immediate parent type, so this rebuilds one level of nesting.
  let topList = null;
  let nestedList = null;
  let lastItem = null;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (isBlocks) {
      const type = (r[0] || '').trim();
      const level = parseInt(r[1] || '0', 10) || 0;
      const content = r[2] || '';
      switch (type) {
        case 'heading': blocks.push(heading(level, parseInline(content))); break;
        case 'paragraph': blocks.push(paragraph(parseInline(content))); break;
        case 'code': blocks.push(codeBlock('', content)); break;
        case 'list':
          if ((r[3] || '').trim() === 'item' && lastItem) {
            nestedList = list(false, []);
            lastItem.children.push(nestedList);
          } else {
            topList = list(false, []);
            nestedList = null;
            blocks.push(topList);
          }
          break;
        case 'item': {
          const item = listItem([paragraph(parseInline(content))]);
          if ((r[3] || '').trim() === 'item' && nestedList) {
            nestedList.items.push(item);
          } else {
            if (!topList) { topList = list(false, []); blocks.push(topList); }
            topList.items.push(item);
            nestedList = null;
          }
          lastItem = item;
          break;
        }
        case 'hr': blocks.push(hr()); break;
        case 'table': blocks.push(table([], [])); break;
        case 'blockquote': blocks.push(blockquote([paragraph(parseInline(content))])); break;
        default: blocks.push(paragraph(parseInline(content)));
      }
    } else if (isTables) {
      const content = r[3] || '';
      blocks.push(paragraph(parseInline(content)));
    } else {
      blocks.push(paragraph(parseInline(r.join(','))));
    }
  }
  return root(blocks);
}
