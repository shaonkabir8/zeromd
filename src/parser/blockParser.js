import { root, heading, paragraph, list, listItem, codeBlock, blockquote, table, hr } from './ast.js';
import { parseInline } from './inlineParser.js';

const FENCE_OPEN = /^```(\w*)\s*$/;
const FENCE_CLOSE = /^```\s*$/;
const ATX = /^(#{1,6})\s+(.*)$/;
const HR = /^\s*([-*_])\1{2,}\s*$/;
const QUOTE = /^>\s?(.*)$/;
const UL = /^\s*[-*+]\s+(.*)$/;
const OL = /^\s*\d+\.\s+(.*)$/;
const TABLE_SEP = /^\s*\|?[\s:|-]+\|[\s:|-]+\s*$/;

function splitRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  return s.split('|').map((c) => c.trim());
}

function parseList(lines, i, isOrdered, pat, minIndent = 0) {
  const items = [];
  while (i < lines.length) {
    const m = pat.exec(lines[i]);
    if (!m) break;
    // A nested list ends at the first line indented less than its own items.
    if (lines[i].length - lines[i].replace(/^ +/, '').length < minIndent) break;
    let content = m[1];
    const next = lines[i + 1];
    if (next !== undefined) {
      const indentNext = next.length - next.replace(/^ +/, '').length;
      const indentCur = lines[i].length - lines[i].replace(/^ +/, '').length;
      const mm = pat.exec(next);
      if (mm && indentNext >= indentCur + 2 && indentNext > 0) {
        const rest = next.trim();
        const nestedPat = /^\d+\.\s+/.test(rest) ? OL : UL;
        const [sub, ni] = parseList(lines.slice(i + 1), 0, /^\d+\.\s+/.test(rest), nestedPat, indentNext);
        items.push(listItem([paragraph(parseInline(content)), sub]));
        i = i + 1 + ni;
        continue;
      }
    }
    items.push(listItem(parseInline(content)));
    i++;
  }
  return [list(isOrdered, items), i];
}

export function parse(source) {
  const lines = String(source).replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '') { i++; continue; }
    const fence = FENCE_OPEN.exec(line);
    if (fence) {
      const lang = fence[1] || '';
      i++;
      const buf = [];
      while (i < lines.length && !FENCE_CLOSE.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(codeBlock(lang, buf.join('\n')));
      continue;
    }
    const atx = ATX.exec(line);
    if (atx) {
      blocks.push(heading(atx[1].length, parseInline(atx[2].trim())));
      i++;
      continue;
    }
    if (HR.test(line)) {
      blocks.push(hr());
      i++;
      continue;
    }
    const q = QUOTE.exec(line);
    if (q) {
      const buf = [q[1]];
      i++;
      while (i < lines.length) {
        const m2 = QUOTE.exec(lines[i]);
        if (!m2) break;
        buf.push(m2[1]);
        i++;
      }
      blocks.push(blockquote(parse(buf.join('\n')).children));
      continue;
    }
    const ul = UL.exec(line);
    if (ul) {
      const [node, ni] = parseList(lines, i, false, UL);
      blocks.push(node);
      i = ni;
      continue;
    }
    const ol = OL.exec(line);
    if (ol) {
      const [node, ni] = parseList(lines, i, true, OL);
      blocks.push(node);
      i = ni;
      continue;
    }
    if (line.includes('|') && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1])) {
      const header = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        rows.push(splitRow(lines[i]));
        i++;
      }
      blocks.push(table(header, rows));
      continue;
    }
    const buf = [line];
    i++;
    while (i < lines.length && lines[i].trim() !== '' && !FENCE_OPEN.test(lines[i]) &&
           !ATX.test(lines[i]) && !HR.test(lines[i]) && !QUOTE.test(lines[i]) &&
           !UL.test(lines[i]) && !OL.test(lines[i])) {
      buf.push(lines[i]);
      i++;
    }
    blocks.push(paragraph(parseInline(buf.join('\n'))));
  }
  return root(blocks);
}
