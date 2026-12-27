#!/usr/bin/env bash
set -euo pipefail

PROJECT="md-nexus-zero"

echo "==> Removing old $PROJECT (idempotent)"
rm -rf "$PROJECT"

echo "==> Creating directory tree"
mkdir -p "$PROJECT/bin"
mkdir -p "$PROJECT/src/parser"
mkdir -p "$PROJECT/src/serializers"
mkdir -p "$PROJECT/src/deserializers"
mkdir -p "$PROJECT/src/utils"
mkdir -p "$PROJECT/src/runtime"
mkdir -p "$PROJECT/tests"

echo "==> Writing package.json"
cat > "$PROJECT/package.json" << 'EOF_PKG'
{
  "name": "md-nexus-zero",
  "version": "1.0.0",
  "description": "Zero-dependency bidirectional Markdown converter (JSON/CSV/HTML/YML/JS)",
  "type": "module",
  "main": "./src/index.js",
  "exports": {
    ".": "./src/index.js",
    "./browser": "./src/runtime/md-render.zero.js"
  },
  "bin": { "mdcz": "./bin/mdcz.js" },
  "files": ["src", "bin", "README.md"],
  "engines": { "node": ">=18" },
  "scripts": { "test": "node --test" },
  "dependencies": {},
  "devDependencies": {},
  "license": "MIT"
}
EOF_PKG

echo "==> Writing .gitignore"
cat > "$PROJECT/.gitignore" << 'EOF_GITIGNORE'
node_modules/
*.log
.DS_Store
coverage/
EOF_GITIGNORE

echo "==> Writing src/parser/ast.js"
cat > "$PROJECT/src/parser/ast.js" << 'EOF_AST'
export function node(type, props = {}, children = null) {
  const out = { type, ...props };
  if (children !== null) out.children = children;
  return out;
}

export const root = (children) => node('root', {}, children);
export const heading = (depth, children) => node('heading', { depth }, children);
export const paragraph = (children) => node('paragraph', {}, children);
export const list = (ordered, items) => {
  const n = node('list', { ordered });
  if (items !== null && items !== undefined) n.items = items;
  return n;
};
export const listItem = (children) => node('listItem', {}, children);
export const codeBlock = (lang, value) => node('codeBlock', { lang, value });
export const blockquote = (children) => node('blockquote', {}, children);
export const table = (header, rows) => node('table', { header, rows });
export const hr = () => node('hr', {});
export const text = (value) => node('text', { value });
export const strong = (children) => node('strong', {}, children);
export const em = (children) => node('em', {}, children);
export const code = (value) => node('code', { value });
export const link = (href, title, children) => node('link', { href, title }, children);
export const image = (src, alt, title) => node('image', { src, alt, title });
export const del = (children) => node('del', {}, children);
export const br = () => node('br', {});

export function walk(n, fn, parent = null) {
  fn(n, parent);
  if (n && Array.isArray(n.children)) {
    for (const c of n.children) walk(c, fn, n);
  }
  if (n && Array.isArray(n.items)) {
    for (const c of n.items) walk(c, fn, n);
  }
}

export function toPlainText(nodeArg) {
  const parts = [];
  walk(nodeArg, (n) => {
    if (n.type === 'text' && typeof n.value === 'string') parts.push(n.value);
    else if (n.type === 'code' && typeof n.value === 'string') parts.push(n.value);
    else if (n.type === 'image' && typeof n.alt === 'string') parts.push(n.alt);
  });
  return parts.join('');
}
EOF_AST

echo "==> Writing src/parser/inlineParser.js"
cat > "$PROJECT/src/parser/inlineParser.js" << 'EOF_INLINE'
import { text, code, strong, em, del, br, link, image } from './ast.js';

const PUNCT = '\\`*_{}[]()#+-.!|~<>"\'';

function runLength(src, i, ch) {
  let j = i;
  while (j < src.length && src[j] === ch) j++;
  return j - i;
}

function findMatchingBackticks(src, start, n) {
  let i = start;
  while (i < src.length) {
    if (src[i] === '`') {
      const len = runLength(src, i, '`');
      if (len === n) return { open: i, close: i + n };
      i += len;
    } else {
      i++;
    }
  }
  return null;
}

function parseDest(raw) {
  const s = raw.trim();
  const m = /^([\s\S]*?)\s+"([^"]*)"\s*$/.exec(s);
  if (m) return { href: m[1].trim(), title: m[2] };
  return { href: s, title: null };
}

export function parseInline(src) {
  const nodes = [];
  let buf = '';
  let i = 0;
  const flush = () => {
    if (buf !== '') {
      nodes.push(text(buf));
      buf = '';
    }
  };
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\' && i + 1 < src.length && PUNCT.includes(src[i + 1])) {
      buf += src[i + 1];
      i += 2;
      continue;
    }
    if (ch === '`') {
      const n = runLength(src, i, '`');
      const m = findMatchingBackticks(src, i + n, n);
      if (m) {
        flush();
        nodes.push(code(src.slice(i + n, m.open)));
        i = m.close;
        continue;
      }
      buf += '`';
      i++;
      continue;
    }
    if (ch === '\n') {
      if (buf.endsWith('  ')) {
        buf = buf.slice(0, -2);
        flush();
        nodes.push(br());
        i++;
        continue;
      }
      buf += '\n';
      i++;
      continue;
    }
    if (src.slice(i, i + 4).toLowerCase() === '<br>') {
      flush();
      nodes.push(br());
      i += 4;
      continue;
    }
    if (src.startsWith('~~', i)) {
      const end = src.indexOf('~~', i + 2);
      if (end !== -1) {
        flush();
        nodes.push(del(parseInline(src.slice(i + 2, end))));
        i = end + 2;
        continue;
      }
    }
    if (src.startsWith('**', i) || src.startsWith('__', i)) {
      const d = src.substr(i, 2);
      const end = src.indexOf(d, i + 2);
      if (end !== -1) {
        flush();
        nodes.push(strong(parseInline(src.slice(i + 2, end))));
        i = end + 2;
        continue;
      }
    }
    if (ch === '!' && src[i + 1] === '[') {
      const close = src.indexOf('](', i + 2);
      if (close !== -1) {
        const rp = src.indexOf(')', close + 2);
        if (rp !== -1) {
          const alt = src.slice(i + 2, close);
          const dest = parseDest(src.slice(close + 2, rp));
          flush();
          nodes.push(image(dest.href, alt, dest.title));
          i = rp + 1;
          continue;
        }
      }
    }
    if (ch === '[') {
      const close = src.indexOf('](', i + 1);
      if (close !== -1) {
        const rp = src.indexOf(')', close + 2);
        if (rp !== -1) {
          const inner = src.slice(i + 1, close);
          const dest = parseDest(src.slice(close + 2, rp));
          flush();
          nodes.push(link(dest.href, dest.title, parseInline(inner)));
          i = rp + 1;
          continue;
        }
      }
    }
    if (ch === '*' || ch === '_') {
      const end = src.indexOf(ch, i + 1);
      if (end !== -1 && end !== i + 1) {
        flush();
        nodes.push(em(parseInline(src.slice(i + 1, end))));
        i = end + 1;
        continue;
      }
    }
    buf += ch;
    i++;
  }
  flush();
  return nodes;
}
EOF_INLINE

echo "==> Writing src/parser/blockParser.js"
cat > "$PROJECT/src/parser/blockParser.js" << 'EOF_BLOCK'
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

function parseList(lines, i, isOrdered, pat) {
  const items = [];
  while (i < lines.length) {
    const m = pat.exec(lines[i]);
    if (!m) break;
    let content = m[1];
    const next = lines[i + 1];
    if (next !== undefined) {
      const indentNext = next.length - next.replace(/^ +/, '').length;
      const indentCur = lines[i].length - lines[i].replace(/^ +/, '').length;
      const mm = pat.exec(next);
      if (mm && indentNext >= indentCur + 2 && indentNext > 0) {
        const rest = next.trim();
        const nestedPat = /^\d+\.\s+/.test(rest) ? OL : UL;
        const [sub, ni] = parseList(lines.slice(i + 1), 0, /^\d+\.\s+/.test(rest), nestedPat);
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
EOF_BLOCK

echo "==> Writing src/utils/escape.js"
cat > "$PROJECT/src/utils/escape.js" << 'EOF_ESCAPE'
export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function unescapeHtml(str) {
  return String(str)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

const YAML_SPECIAL = /[:#\-?\[\]{},&*!|>'"%]/;

export function escapeYaml(str) {
  const s = String(str);
  if (s === '' || YAML_SPECIAL.test(s) || /^\s|\s$/.test(s)) {
    return "'" + s.replace(/'/g, "''") + "'";
  }
  return s;
}

export function escapeCsvCell(str) {
  const s = String(str);
  if (/[",\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}
EOF_ESCAPE

echo "==> Writing src/utils/yamlMini.js"
cat > "$PROJECT/src/utils/yamlMini.js" << 'EOF_YAMLM'
import { escapeYaml } from './escape.js';

function dumpValue(v, indent) {
  const pad = ' '.repeat(indent);
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (typeof v === 'string') return escapeYaml(v);
  if (Array.isArray(v)) {
    if (v.length === 0) return '[]';
    return v.map((item) => {
      if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
        const inner = dumpValue(item, indent + 2).replace(/^ +/, '');
        return pad + '- ' + inner;
      }
      return pad + '- ' + dumpValue(item, 0).replace(/^ +/, '');
    }).join('\n');
  }
  if (typeof v === 'object') {
    const keys = Object.keys(v);
    if (keys.length === 0) return '{}';
    return keys.map((k) => {
      const val = v[k];
      if (val !== null && typeof val === 'object' && Object.keys(val).length > 0) {
        return pad + escapeYaml(k) + ':\n' + dumpValue(val, indent + 2);
      }
      if (Array.isArray(val) && val.length > 0) {
        return pad + escapeYaml(k) + ':\n' + dumpValue(val, indent + 2);
      }
      const scalar = (val === null || typeof val !== 'object') ? dumpValue(val, 0) : (Array.isArray(val) ? '[]' : '{}');
      return pad + escapeYaml(k) + ': ' + scalar;
    }).join('\n');
  }
  return String(v);
}

export function dump(obj) {
  return dumpValue(obj, 0);
}

function parseScalar(s) {
  const t = s.trim();
  if (t === '' || t === 'null' || t === '~') return null;
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    const inner = t.slice(1, -1);
    if (t[0] === "'") return inner.replace(/''/g, "'");
    try { return JSON.parse(t); } catch { return inner; }
  }
  return t;
}

function stripComment(line) {
  let out = '';
  let inS = false;
  let inD = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'" && !inD) inS = !inS;
    else if (c === '"' && !inS) inD = !inD;
    if (c === '#' && !inS && !inD && (i === 0 || line[i - 1] === ' ' || line[i - 1] === '\t')) break;
    out += c;
  }
  return out;
}

function stripCommentLine(line) {
  const s = stripComment(line);
  return s.replace(/(^|\s)#.*$/, (m, pre) => {
    return m.startsWith('#') ? '' : pre;
  });
}

function parseBlock(lines, i, indent) {
  const result = {};
  const arr = [];
  let isArr = null;
  while (i < lines.length) {
    const raw = lines[i];
    if (raw.trim() === '') { i++; continue; }
    const cur = raw.length - raw.replace(/^ +/, '').length;
    if (cur < indent) break;
    const line = stripComment(raw.trim());
    if (line.startsWith('- ') || line === '-') {
      if (isArr === null) isArr = true;
      if (!isArr) break;
      const rest = line === '-' ? '' : line.slice(2).trim();
      if (rest === '') {
        const [v, ni] = parseBlock(lines, i + 1, cur + 2);
        arr.push(v);
        i = ni;
      } else if (/^[\w.-]+:\s*/.test(rest)) {
        const sub = parseInlineMap(lines, i, cur + 2, rest);
        arr.push(sub.value);
        i = sub.i;
      } else {
        arr.push(parseScalar(rest));
        i++;
      }
      continue;
    }
    if (isArr) break;
    isArr = false;
    const m = /^([\w.-]+):\s*(.*)$/.exec(line);
    if (!m) { i++; continue; }
    const key = m[1];
    const val = m[2];
    if (val === '') {
      const [v, ni] = parseBlock(lines, i + 1, cur + 2);
      result[key] = v;
      i = ni;
    } else {
      result[key] = parseScalar(val);
      i++;
    }
  }
  const out = isArr ? arr : result;
  return [out, i];
}

function parseInlineMap(lines, i, indent, first) {
  const obj = {};
  const m = /^([\w.-]+):\s*(.*)$/.exec(first);
  if (m) {
    if (m[2] === '') {
      const [v, ni] = parseBlock(lines, i + 1, indent);
      obj[m[1]] = v;
      return { value: obj, i: ni };
    }
    obj[m[1]] = parseScalar(m[2]);
  }
  i++;
  while (i < lines.length) {
    const raw = lines[i];
    if (raw.trim() === '') { i++; continue; }
    const cur = raw.length - raw.replace(/^ +/, '').length;
    if (cur < indent) break;
    const line = stripComment(raw.trim());
    const m2 = /^([\w.-]+):\s*(.*)$/.exec(line);
    if (!m2) break;
    if (m2[2] === '') {
      const [v, ni] = parseBlock(lines, i + 1, cur + 2);
      obj[m2[1]] = v;
      i = ni;
    } else {
      obj[m2[1]] = parseScalar(m2[2]);
      i++;
    }
  }
  return { value: obj, i };
}

export function parse(str) {
  const lines = String(str).replace(/\r\n?/g, '\n').split('\n')
    .map((l) => stripCommentLine(l))
    .filter((l) => l.trim() !== '');
  if (lines.length === 0) return null;
  const [v] = parseBlock(lines, 0, 0);
  return v;
}
EOF_YAMLM

echo "==> Writing src/utils/domMini.js"
cat > "$PROJECT/src/utils/domMini.js" << 'EOF_DOMM'
import { unescapeHtml } from './escape.js';

const VOID = new Set(['br', 'hr', 'img', 'input', 'meta', 'link']);

export function parseHtml(html) {
  let src = String(html);
  src = src.replace(/<!DOCTYPE[^>]*>/gi, '');
  src = src.replace(/<!--[\s\S]*?-->/g, (m) => (m.startsWith('<!--MD_SOURCE') ? m : ''));
  src = src.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  src = src.replace(/<script([^>]*)>([\s\S]*?)<\/script>/gi, (m, attrs, body) => '<script' + attrs + '>' + body.replace(/</g, '\\u003c') + '</script>');
  const rootNode = { tag: '#root', attrs: {}, children: [] };
  const stack = [rootNode];
  let i = 0;
  let textBuf = '';
  const flushText = () => {
    if (textBuf !== '') {
      stack[stack.length - 1].children.push(unescapeHtml(textBuf));
      textBuf = '';
    }
  };
  while (i < src.length) {
    if (src[i] === '<' && /[a-zA-Z\/!]/.test(src[i + 1] || '')) {
      const lt = src.indexOf('>', i);
      if (lt === -1) { textBuf += src[i]; i++; continue; }
      const tagSrc = src.slice(i, lt + 1);
      i = lt + 1;
      if (tagSrc.startsWith('</')) {
        flushText();
        const name = tagSrc.slice(2, -1).trim().toLowerCase();
        for (let s = stack.length - 1; s > 0; s--) {
          if (stack[s].tag === name) {
            stack.length = s;
            break;
          }
        }
        continue;
      }
      const selfClosing = tagSrc.endsWith('/>');
      const m = /^<([a-zA-Z][a-zA-Z0-9]*)/.exec(tagSrc);
      if (!m) { textBuf += tagSrc; continue; }
      flushText();
      const tag = m[1].toLowerCase();
      const attrs = {};
      const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'=<>`]+))|([a-zA-Z_:][-a-zA-Z0-9_:.]*)/g;
      let rest = tagSrc.slice(m[0].length).replace(/\/>$/, '').replace(/>$/, '');
      let am;
      while ((am = attrRe.exec(rest)) !== null) {
        if (am[1]) {
          attrs[am[1].toLowerCase()] = unescapeHtml(am[3] !== undefined ? am[3] : (am[4] !== undefined ? am[4] : (am[5] || '')));
        } else if (am[6]) {
          attrs[am[6].toLowerCase()] = '';
        }
      }
      const node = { tag, attrs, children: [] };
      stack[stack.length - 1].children.push(node);
      if (!selfClosing && !VOID.has(tag)) stack.push(node);
      continue;
    }
    textBuf += src[i];
    i++;
  }
  flushText();
  return rootNode;
}
EOF_DOMM

echo "==> Writing src/serializers/toJson.js"
cat > "$PROJECT/src/serializers/toJson.js" << 'EOF_TOJSON'
function sortedReplacer(key, value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const out = {};
    for (const k of Object.keys(value).sort()) out[k] = value[k];
    return out;
  }
  return value;
}

export function toJson(ast, opts = {}) {
  const pretty = opts.pretty !== false;
  const body = pretty ? JSON.stringify(ast, sortedReplacer, 2) : JSON.stringify(ast, sortedReplacer);
  if (opts.lossless) {
    const wrapper = { _meta: { source: 'md', format: 'json', version: '1.0.0' }, ast };
    return pretty ? JSON.stringify(wrapper, sortedReplacer, 2) : JSON.stringify(wrapper, sortedReplacer);
  }
  return body;
}
EOF_TOJSON

echo "==> Writing src/serializers/toHtml.js"
cat > "$PROJECT/src/serializers/toHtml.js" << 'EOF_TOHTML'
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
EOF_TOHTML

echo "==> Writing src/serializers/toYml.js"
cat > "$PROJECT/src/serializers/toYml.js" << 'EOF_TOYML'
import { dump } from '../utils/yamlMini.js';

export function toYml(ast, opts = {}) {
  let obj = ast;
  if (opts.lossless) {
    obj = { _meta: { source: 'md', format: 'yml', version: '1.0.0' }, ast };
  }
  return '# md-nexus-zero yaml\n' + dump(obj) + '\n';
}
EOF_TOYML

echo "==> Writing src/serializers/toCsv.js"
cat > "$PROJECT/src/serializers/toCsv.js" << 'EOF_TOCSV'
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
        rows.push(['list', '0', String((n.items || []).length), parent || '']);
        (n.items || []).forEach((it) => walk(it, 'list'));
        break;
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
EOF_TOCSV

echo "==> Writing src/serializers/toJs.js"
cat > "$PROJECT/src/serializers/toJs.js" << 'EOF_TOJS'
export function toJs(ast, opts = {}) {
  const id = opts.id || ('md-' + Date.now());
  const astJson = JSON.stringify(ast);
  const rawJson = JSON.stringify(opts.originalMarkdown || '');
  return `// auto-generated by md-nexus-zero
(function (g) {
  g.__MD_NEXUS__ = g.__MD_NEXUS__ || {};
  g.__MD_NEXUS__.data = g.__MD_NEXUS__.data || {};
  g.__MD_NEXUS__.data["${id}"] = {
    ast: ${astJson},
    raw: ${rawJson}
  };
  if (g.MDRender && typeof g.MDRender.autoMount === "function") {
    g.MDRender.autoMount();
  }
})(typeof window !== "undefined" ? window : globalThis);
`;
}
EOF_TOJS

echo "==> Writing src/deserializers/fromJson.js"
cat > "$PROJECT/src/deserializers/fromJson.js" << 'EOF_FROMJSON'
export function fromJson(input) {
  const obj = typeof input === 'string' ? JSON.parse(input) : input;
  if (obj && typeof obj === 'object' && obj._meta && obj.ast) return obj.ast;
  if (obj && typeof obj === 'object' && obj.type) return obj;
  throw new Error('fromJson: not a valid AST document');
}
EOF_FROMJSON

echo "==> Writing src/deserializers/fromCsv.js"
cat > "$PROJECT/src/deserializers/fromCsv.js" << 'EOF_FROMCSV'
import { root, heading, paragraph, list, codeBlock, hr, table, blockquote } from '../parser/ast.js';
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
        case 'list': blocks.push(list(false, [])); break;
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
EOF_FROMCSV

echo "==> Writing src/deserializers/fromHtml.js"
cat > "$PROJECT/src/deserializers/fromHtml.js" << 'EOF_FROMHTML'
import { root, heading, paragraph, list, listItem, codeBlock, blockquote, table, hr, text, strong, em, code, link, image, del, br } from '../parser/ast.js';
import { parseHtml } from '../utils/domMini.js';
import { parse as parseMarkdown } from '../parser/blockParser.js';

function textContent(n) {
  if (typeof n === 'string') return n;
  return (n.children || []).map(textContent).join('');
}

function langFromClass(cls) {
  const m = /language-([\w+-]+)/.exec(cls || '');
  return m ? m[1] : '';
}

function mapInline(n) {
  if (typeof n === 'string') return [text(n)];
  switch (n.tag) {
    case 'strong': case 'b': return [strong(mapChildrenInline(n))];
    case 'em': case 'i': return [em(mapChildrenInline(n))];
    case 'code': return [code(textContent(n))];
    case 'a': {
      const title = n.attrs.title || null;
      return [link(n.attrs.href || '', title, mapChildrenInline(n))];
    }
    case 'img': return [image(n.attrs.src || '', n.attrs.alt || '', n.attrs.title || null)];
    case 'del': case 's': case 'strike': return [del(mapChildrenInline(n))];
    case 'br': return [br()];
    default: {
      const kids = (n.children || []).flatMap(mapInline);
      return kids.length > 0 ? kids : [text(textContent(n))];
    }
  }
}

function mapChildrenInline(n) {
  const out = (n.children || []).flatMap(mapInline);
  if (out.length === 0) out.push(text(''));
  return out;
}

function mapBlock(n) {
  switch (n.tag) {
    case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6':
      return heading(parseInt(n.tag[1], 10), mapChildrenInline(n));
    case 'p': return paragraph(mapChildrenInline(n));
    case 'ul': return list(false, (n.children || []).filter((c) => typeof c !== 'string' && c.tag === 'li').map((c) => listItem(mapChildrenInline(c))));
    case 'ol': return list(true, (n.children || []).filter((c) => typeof c !== 'string' && c.tag === 'li').map((c) => listItem(mapChildrenInline(c))));
    case 'pre': {
      const codeEl = (n.children || []).find((c) => typeof c !== 'string' && c.tag === 'code');
      if (codeEl) return codeBlock(langFromClass(codeEl.attrs.class), textContent(codeEl));
      return codeBlock('', textContent(n));
    }
    case 'blockquote': return blockquote((n.children || []).map(mapBlock));
    case 'table': {
      let header = [];
      const rows = [];
      for (const sec of n.children || []) {
        if (typeof sec === 'string') continue;
        for (const tr of sec.children || []) {
          if (typeof tr === 'string' || tr.tag !== 'tr') continue;
          const cells = (tr.children || []).filter((c) => typeof c !== 'string' && (c.tag === 'th' || c.tag === 'td'));
          const vals = cells.map((c) => textContent(c));
          if (sec.tag === 'thead' || cells.every((c) => c.tag === 'th')) header = vals;
          else rows.push(vals);
        }
      }
      return table(header, rows);
    }
    case 'hr': return hr();
    default: return paragraph(mapChildrenInline(n));
  }
}

function findBody(n) {
  if (typeof n === 'string') return null;
  if (n.tag === 'body') return n;
  for (const c of n.children || []) {
    const r = findBody(c);
    if (r) return r;
  }
  return null;
}

export function fromHtml(htmlInput) {
  const s = String(htmlInput);
  const m = /<!--MD_SOURCE\n([\s\S]*?)\nMD_SOURCE-->/.exec(s);
  if (m) {
    return parseMarkdown(m[1]);
  }
  const dom = parseHtml(s);
  const body = findBody(dom) || dom;
  const blocks = (body.children || []).map(mapBlock);
  return root(blocks);
}
EOF_FROMHTML

echo "==> Writing src/deserializers/fromYml.js"
cat > "$PROJECT/src/deserializers/fromYml.js" << 'EOF_FROMYML'
import { parse } from '../utils/yamlMini.js';

export function fromYml(yaml) {
  const obj = parse(String(yaml));
  if (obj && typeof obj === 'object' && obj._meta && obj.ast) return obj.ast;
  if (obj && typeof obj === 'object' && obj.type) return obj;
  throw new Error('fromYml: not a valid AST document');
}
EOF_FROMYML

echo "==> Writing src/deserializers/fromJs.js"
cat > "$PROJECT/src/deserializers/fromJs.js" << 'EOF_FROMJS'
import { parse } from '../parser/blockParser.js';

function readJsonString(src, startIdx) {
  let i = startIdx + 1;
  let out = '';
  while (i < src.length) {
    const c = src[i];
    if (c === '\\') {
      const n = src[i + 1];
      if (n === undefined) break;
      switch (n) {
        case 'n': out += '\n'; break;
        case 't': out += '\t'; break;
        case 'r': out += '\r'; break;
        case 'b': out += '\b'; break;
        case 'f': out += '\f'; break;
        case 'u': {
          const hex = src.slice(i + 2, i + 6);
          if (/^[0-9a-fA-F]{4}$/.test(hex)) { out += String.fromCharCode(parseInt(hex, 16)); i += 4; }
          else out += 'u';
          break;
        }
        default: out += n;
      }
      i += 2;
      continue;
    }
    if (c === '"') return { value: out, end: i };
    out += c;
    i++;
  }
  throw new Error('fromJs: unterminated string');
}

function extractJsonAt(src, openIdx) {
  const open = src[openIdx];
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  let i = openIdx;
  while (i < src.length) {
    const c = src[i];
    if (c === '"') {
      const r = readJsonString(src, i);
      i = r.end + 1;
      continue;
    }
    if (c === open) depth++;
    else if (c === close) {
      depth--;
      if (depth === 0) return src.slice(openIdx, i + 1);
    }
    i++;
  }
  throw new Error('fromJs: unbalanced JSON');
}

export function fromJs(jsSource) {
  const src = String(jsSource);
  const rawIdx = src.indexOf('raw:');
  if (rawIdx !== -1) {
    let i = rawIdx + 4;
    while (i < src.length && /\s/.test(src[i])) i++;
    if (src[i] === '"') {
      const r = readJsonString(src, i);
      if (r.value !== '') return parse(r.value);
    }
  }
  const astIdx = src.indexOf('ast:');
  if (astIdx !== -1) {
    let i = astIdx + 4;
    while (i < src.length && /\s/.test(src[i])) i++;
    if (src[i] === '{' || src[i] === '[') {
      const jsonStr = extractJsonAt(src, i);
      const obj = JSON.parse(jsonStr);
      if (obj && obj.type) return obj;
    }
  }
  throw new Error('fromJs: no __MD_NEXUS__ data found');
}
EOF_FROMJS

echo "==> Writing src/index.js"
cat > "$PROJECT/src/index.js" << 'EOF_INDEX'
import { parse } from './parser/blockParser.js';
import { toPlainText } from './parser/ast.js';
import { parseInline } from './parser/inlineParser.js';
import { toJson } from './serializers/toJson.js';
import { toCsv } from './serializers/toCsv.js';
import { toHtml } from './serializers/toHtml.js';
import { toYml } from './serializers/toYml.js';
import { toJs } from './serializers/toJs.js';
import { fromJson } from './deserializers/fromJson.js';
import { fromCsv } from './deserializers/fromCsv.js';
import { fromHtml } from './deserializers/fromHtml.js';
import { fromYml } from './deserializers/fromYml.js';
import { fromJs } from './deserializers/fromJs.js';
import { node, root, heading, paragraph, list, listItem, codeBlock, blockquote, table, hr, text, strong, em, code, link, image, del, br, walk } from './parser/ast.js';

export { parse, node, root, heading, paragraph, list, listItem, codeBlock, blockquote, table, hr, text, strong, em, code, link, image, del, br, walk, toPlainText, parseInline, fromJs };

function inlineSer(n) {
  switch (n.type) {
    case 'text': return n.value;
    case 'strong': return '**' + (n.children || []).map(inlineSer).join('') + '**';
    case 'em': return '*' + (n.children || []).map(inlineSer).join('') + '*';
    case 'del': return '~~' + (n.children || []).map(inlineSer).join('') + '~~';
    case 'code': return '`' + n.value + '`';
    case 'link': {
      const t = (n.children || []).map(inlineSer).join('');
      const title = n.title ? ' "' + n.title + '"' : '';
      return '[' + t + '](' + (n.href || '') + title + ')';
    }
    case 'image': {
      const title = n.title ? ' "' + n.title + '"' : '';
      return '![' + (n.alt || '') + '](' + (n.src || '') + title + ')';
    }
    case 'br': return '  \n';
    default: {
      if (Array.isArray(n.children)) return n.children.map(inlineSer).join('');
      return '';
    }
  }
}

export function toMarkdown(ast) {
  const ser = (n) => {
    switch (n.type) {
      case 'root': return (n.children || []).map(ser).join('');
      case 'heading': return '#'.repeat(n.depth) + ' ' + (n.children || []).map(inlineSer).join('') + '\n\n';
      case 'paragraph': return (n.children || []).map(inlineSer).join('') + '\n\n';
      case 'codeBlock': return '```' + (n.lang || '') + '\n' + n.value + '\n```\n\n';
      case 'list': {
        const items = (n.items || []).map((it, idx) => {
          const prefix = n.ordered ? (idx + 1) + '. ' : '- ';
          return prefix + (it.children || []).map(inlineSer).join('') + '\n';
        }).join('');
        return items + '\n';
      }
      case 'blockquote': {
        const inner = (n.children || []).map(ser).join('').trimEnd();
        return inner.split('\n').map((l) => '> ' + l).join('\n') + '\n\n';
      }
      case 'table': {
        const head = '| ' + (n.header || []).join(' | ') + ' |';
        const sep = '|' + (n.header || []).map(() => '---').join('|') + '|';
        const rows = (n.rows || []).map((r) => '| ' + r.join(' | ') + ' |').join('\n');
        return head + '\n' + sep + '\n' + (rows ? rows + '\n' : '') + '\n';
      }
      case 'hr': return '---\n\n';
      default: return '';
    }
  };
  let out = ser(ast);
  out = out.replace(/\s+$/, '');
  return out + '\n';
}

export function serialize(ast, format, opts = {}) {
  switch (format) {
    case 'md': case 'markdown': return toMarkdown(ast);
    case 'json': return toJson(ast, opts);
    case 'csv': return toCsv(ast, opts);
    case 'html': return toHtml(ast, opts);
    case 'yml': case 'yaml': return toYml(ast, opts);
    case 'js': return toJs(ast, opts);
    default: throw new Error('serialize: unknown format "' + format + '"');
  }
}

export function deserialize(input, fromFormat) {
  switch (fromFormat) {
    case 'md': case 'markdown': return parse(input);
    case 'json': return fromJson(input);
    case 'csv': return fromCsv(input);
    case 'html': return fromHtml(input);
    case 'yml': case 'yaml': return fromYml(input);
    case 'js': return fromJs(input);
    default: throw new Error('deserialize: unknown format "' + fromFormat + '"');
  }
}

export function detectFormat(input) {
  const s = String(input).replace(/^\s+/, '');
  if (s === '') return 'md';
  const firstChar = s[0];
  if (firstChar === '{' || firstChar === '[') return 'json';
  if (firstChar === '<') return 'html';
  const firstLine = s.split('\n')[0].trim();
  const firstNonEmpty = s.split('\n').find((l) => l.trim() !== '') || '';
  if (/^(#|>|\*|-|\d+\.|```)/.test(firstNonEmpty.trim())) return 'md';
  if (firstLine.includes(',') && !/^[\w-]+:/.test(firstLine)) return 'csv';
  if (/^[\w-]+:/.test(firstLine)) return 'yml';
  return 'md';
}

export function convert(input, toFormat, opts = {}) {
  const fromFormat = opts.fromFormat || detectFormat(input);
  const ast = deserialize(input, fromFormat);
  return serialize(ast, toFormat, {
    ...opts,
    originalMarkdown: fromFormat === 'md' ? input : opts.originalMarkdown,
  });
}
EOF_INDEX

echo "==> Writing src/runtime/md-render.zero.js"
cat > "$PROJECT/src/runtime/md-render.zero.js" << 'EOF_RENDER'
(function (g) {
  function el(tag, attrs, children) {
    var e = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== '') e.setAttribute(k, String(attrs[k]));
      }
    }
    (children || []).forEach(function (c) {
      if (typeof c === 'string') e.appendChild(document.createTextNode(c));
      else e.appendChild(c);
    });
    return e;
  }

  function inline(md) {
    var nodes = [];
    var buf = '';
    var i = 0;
    function flush() { if (buf !== '') { nodes.push(buf); buf = ''; } }
    while (i < md.length) {
      if (md.startsWith('**', i)) {
        var end = md.indexOf('**', i + 2);
        if (end !== -1) { flush(); nodes.push(el('strong', null, inline(md.slice(i + 2, end)))); i = end + 2; continue; }
      }
      if (md[i] === '`') {
        var e2 = md.indexOf('`', i + 1);
        if (e2 !== -1) { flush(); nodes.push(el('code', null, [md.slice(i + 1, e2)])); i = e2 + 1; continue; }
      }
      if (md[i] === '!' && md[i + 1] === '[') {
        var c1 = md.indexOf('](', i + 2);
        var rp = c1 !== -1 ? md.indexOf(')', c1 + 2) : -1;
        if (rp !== -1) { flush(); nodes.push(el('img', { src: md.slice(c1 + 2, rp), alt: md.slice(i + 2, c1) })); i = rp + 1; continue; }
      }
      if (md[i] === '[') {
        var c2 = md.indexOf('](', i + 1);
        var rp2 = c2 !== -1 ? md.indexOf(')', c2 + 2) : -1;
        if (rp2 !== -1) { flush(); nodes.push(el('a', { href: md.slice(c2 + 2, rp2) }, inline(md.slice(i + 1, c2)))); i = rp2 + 1; continue; }
      }
      if (md[i] === '*') {
        var e3 = md.indexOf('*', i + 1);
        if (e3 !== -1 && e3 !== i + 1) { flush(); nodes.push(el('em', null, inline(md.slice(i + 1, e3)))); i = e3 + 1; continue; }
      }
      buf += md[i];
      i++;
    }
    flush();
    return nodes;
  }

  function renderToDom(ast, target) {
    while (target.firstChild) target.removeChild(target.firstChild);
    (ast.children || []).forEach(function (n) { target.appendChild(blockDom(n)); });
    return target;
  }

  function blockDom(n) {
    switch (n.type) {
      case 'heading': return el('h' + Math.min(6, n.depth || 1), null, inlineDom(n.children));
      case 'paragraph': return el('p', null, inlineDom(n.children));
      case 'codeBlock': {
        var code = el('code', null, [n.value]);
        if (n.lang) code.setAttribute('class', 'language-' + n.lang);
        return el('pre', null, [code]);
      }
      case 'blockquote': return el('blockquote', null, (n.children || []).map(blockDom));
      case 'list': {
        var tag = n.ordered ? 'ol' : 'ul';
        return el(tag, null, (n.items || []).map(function (it) {
          return el('li', null, inlineDom(it.children));
        }));
      }
      case 'table': {
        var thead = el('thead', null, [el('tr', null, (n.header || []).map(function (c) { return el('th', null, [c]); }))]);
        var tbody = el('tbody', null, (n.rows || []).map(function (r) {
          return el('tr', null, r.map(function (c) { return el('td', null, [c]); }));
        }));
        return el('table', null, [thead, tbody]);
      }
      case 'hr': return el('hr', null, []);
      default: return el('p', null, [String(n.value || '')]);
    }
  }

  function inlineDom(children) {
    var out = [];
    (children || []).forEach(function (c) {
      switch (c.type) {
        case 'text': out.push(c.value); break;
        case 'strong': out.push(el('strong', null, inlineDom(c.children))); break;
        case 'em': out.push(el('em', null, inlineDom(c.children))); break;
        case 'del': out.push(el('del', null, inlineDom(c.children))); break;
        case 'code': out.push(el('code', null, [c.value])); break;
        case 'link': out.push(el('a', { href: c.href, title: c.title || null }, inlineDom(c.children))); break;
        case 'image': out.push(el('img', { src: c.src, alt: c.alt || '', title: c.title || null })); break;
        case 'br': out.push(el('br', null, [])); break;
        default: if (Array.isArray(c.children)) out = out.concat(inlineDom(c.children));
      }
    });
    return out;
  }

  function splitRow(l) {
    var s = l.trim();
    if (s.charAt(0) === '|') s = s.slice(1);
    if (s.charAt(s.length - 1) === '|') s = s.slice(0, -1);
    return s.split('|').map(function (c) { return c.trim(); });
  }

  function parse(md) {
    var lines = String(md).replace(/\r\n?/g, '\n').split('\n');
    var blocks = [];
    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      if (line.trim() === '') { i++; continue; }
      var f = /^```(\w*)\s*$/.exec(line);
      if (f) {
        i++;
        var buf = [];
        while (i < lines.length && !/^```\s*$/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        blocks.push({ type: 'codeBlock', lang: f[1] || '', value: buf.join('\n') });
        continue;
      }
      var h = /^(#{1,6})\s+(.*)$/.exec(line);
      if (h) { blocks.push({ type: 'heading', depth: h[1].length, children: inline(h[2]) }); i++; continue; }
      if (/^\s*([-*_])\1{2,}\s*$/.test(line)) { blocks.push({ type: 'hr' }); i++; continue; }
      var q = /^>\s?(.*)$/.exec(line);
      if (q) {
        var qb = [q[1]];
        i++;
        while (i < lines.length && /^>\s?/.test(lines[i])) { qb.push(lines[i].replace(/^>\s?/, '')); i++; }
        blocks.push({ type: 'blockquote', children: parse(qb.join('\n')).children });
        continue;
      }
      var ul = /^\s*[-*+]\s+(.*)$/.exec(line);
      if (ul) {
        var items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          items.push({ type: 'listItem', children: inline(lines[i].replace(/^\s*[-*+]\s+/, '')) });
          i++;
        }
        blocks.push({ type: 'list', ordered: false, items: items });
        continue;
      }
      var ol = /^\s*\d+\.\s+(.*)$/.exec(line);
      if (ol) {
        var oitems = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          oitems.push({ type: 'listItem', children: inline(lines[i].replace(/^\s*\d+\.\s+/, '')) });
          i++;
        }
        blocks.push({ type: 'list', ordered: true, items: oitems });
        continue;
      }
      if (line.indexOf('|') !== -1 && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]+\s*$/.test(lines[i + 1])) {
        var header = splitRow(line);
        i += 2;
        var rows = [];
        while (i < lines.length && lines[i].indexOf('|') !== -1 && lines[i].trim() !== '') { rows.push(splitRow(lines[i])); i++; }
        blocks.push({ type: 'table', header: header, rows: rows });
        continue;
      }
      var pb = [line];
      i++;
      while (i < lines.length && lines[i].trim() !== '' && !/^(#{1,6})\s/.test(lines[i]) && !/^```/.test(lines[i]) && !/^>/.test(lines[i]) && !/^\s*[-*+]\s+/.test(lines[i]) && !/^\s*\d+\.\s+/.test(lines[i])) { pb.push(lines[i]); i++; }
      blocks.push({ type: 'paragraph', children: inline(pb.join('\n')) });
    }
    return { type: 'root', children: blocks };
  }

  function resolveTarget(selector) {
    return typeof selector === 'string' ? document.querySelector(selector) : selector;
  }

  function mount(selector, opts) {
    opts = opts || {};
    var target = resolveTarget(selector);
    if (!target) return;
    if (opts.data) { renderToDom(opts.data, target); return; }
    var src = opts.src;
    if (src) {
      if (/\.js$/.test(src)) {
        var s = document.createElement('script');
        s.src = src;
        s.onload = function () {
          var data = g.__MD_NEXUS__ && g.__MD_NEXUS__.data;
          if (data) {
            var first = data[Object.keys(data)[0]];
            if (first && first.ast) renderToDom(first.ast, target);
          }
        };
        document.head.appendChild(s);
      } else {
        fetch(src).then(function (r) { return r.text(); }).then(function (t) { renderToDom(parse(t), target); });
      }
    }
  }

  function autoMount() {
    var srcEls = document.querySelectorAll('[data-md-src]');
    Array.prototype.forEach.call(srcEls, function (e) { mount(e, { src: e.getAttribute('data-md-src') }); });
    var inlineEls = document.querySelectorAll('[data-md]');
    Array.prototype.forEach.call(inlineEls, function (e) {
      renderToDom(parse(e.getAttribute('data-md')), e);
    });
  }

  var MDRender = {
    mount: mount,
    autoMount: autoMount,
    renderToDom: renderToDom,
    parse: parse
  };

  g.MDRender = MDRender;
  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      MDRender.autoMount();
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
EOF_RENDER

echo "==> Writing bin/mdcz.js"
cat > "$PROJECT/bin/mdcz.js" << 'EOF_CLI'
#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import { convert } from '../src/index.js';

const EXT_MAP = {
  '.md': 'md',
  '.markdown': 'md',
  '.json': 'json',
  '.csv': 'csv',
  '.html': 'html',
  '.htm': 'html',
  '.yml': 'yml',
  '.yaml': 'yml',
  '.js': 'js',
};

function usage() {
  console.log('Usage: mdcz <input> --to <format> [--out <file>] [--pretty] [--full] [--lossless]');
  console.log('       mdcz --demo');
}

function demo() {
  const sample = [
    '# Demo Title',
    '',
    'A paragraph with **bold** and *italic* and `code`.',
    '',
    '- item one',
    '- item two',
    '',
    '> a quote',
    '',
    '---',
  ].join('\n');
  const formats = ['md', 'json', 'csv', 'html', 'yml', 'js'];
  for (const f of formats) {
    console.log('===== ' + f.toUpperCase() + ' =====');
    console.log(convert(sample, f, { originalMarkdown: sample }));
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--demo')) { demo(); return; }
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) { usage(); process.exit(args.length === 0 ? 1 : 0); }
  const inputPath = args[0];
  let toFormat = null;
  let out = null;
  const opts = {};
  for (let i = 1; i < args.length; i++) {
    if (args[i] === '--to') toFormat = args[++i];
    else if (args[i] === '--out') out = args[++i];
    else if (args[i] === '--pretty') opts.pretty = true;
    else if (args[i] === '--full') opts.full = true;
    else if (args[i] === '--lossless') opts.lossless = true;
  }
  if (!toFormat) {
    console.error('mdcz: missing --to <format>');
    usage();
    process.exit(1);
  }
  let input;
  if (inputPath === '-') {
    input = readFileSync(0, 'utf8');
  } else {
    input = readFileSync(inputPath, 'utf8');
    const ext = extname(inputPath).toLowerCase();
    if (EXT_MAP[ext]) opts.fromFormat = EXT_MAP[ext];
  }
  const result = convert(input, toFormat, opts);
  if (out) {
    writeFileSync(out, result, 'utf8');
    console.log('mdcz: wrote ' + out);
  } else {
    process.stdout.write(result);
    if (!result.endsWith('\n')) process.stdout.write('\n');
  }
}

main();
EOF_CLI

echo "==> Writing README.md"
cat > "$PROJECT/README.md" << 'EOF_README'
# md-nexus-zero

Zero-dependency bidirectional Markdown converter (JSON / CSV / HTML / YML / JS).

## Install

```bash
npm install md-nexus-zero
```

## Usage (JS API)

```js
import { convert, parse, toMarkdown } from 'md-nexus-zero';

const html = convert('# Hello\n\nWorld **bold**', 'html', { full: true });
const ast = parse('# Hello');
const md = toMarkdown(ast);
```

## Usage (Browser)

```html
<script src="node_modules/md-nexus-zero/src/runtime/md-render.zero.js"></script>
<div data-md="# Inline **markdown**"></div>
```

## Usage (CLI)

```bash
mdcz input.md --to html --full --out page.html
mdcz --demo
```

## Formats

| Format | Serialize | Deserialize |
|--------|-----------|-------------|
| md     | yes       | yes         |
| json   | yes       | yes (lossless with `_meta`) |
| csv    | yes (lossy) | yes (best-effort) |
| html   | yes       | yes (lossless via `MD_SOURCE` comment) |
| yml    | yes       | yes         |
| js     | yes       | yes (lossless via `raw`) |

## Zero dependencies

Built entirely on Node.js core modules. No runtime deps, no dev deps.

## License

MIT
EOF_README

echo "==> Writing tests/parser.test.js"
cat > "$PROJECT/tests/parser.test.js" << 'EOF_TEST_PARSER'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../src/parser/blockParser.js';
import { toPlainText } from '../src/parser/ast.js';

test('parse heading', () => {
  const ast = parse('# Hello');
  assert.equal(ast.type, 'root');
  const h = ast.children[0];
  assert.equal(h.type, 'heading');
  assert.equal(h.depth, 1);
  assert.equal(h.children[0].type, 'text');
  assert.equal(h.children[0].value, 'Hello');
});

test('parse paragraph with inline', () => {
  const ast = parse('Hello **world** and *you*');
  const p = ast.children[0];
  assert.equal(p.type, 'paragraph');
  assert.ok(p.children.some((c) => c.type === 'strong'));
  assert.ok(p.children.some((c) => c.type === 'em'));
});

test('parse fenced code', () => {
  const ast = parse('```js\nconst x=1;\n```');
  const cb = ast.children[0];
  assert.equal(cb.type, 'codeBlock');
  assert.equal(cb.lang, 'js');
  assert.equal(cb.value, 'const x=1;');
});

test('parse unordered list', () => {
  const ast = parse('- a\n- b');
  const l = ast.children[0];
  assert.equal(l.type, 'list');
  assert.equal(l.ordered, false);
  assert.equal(l.items.length, 2);
});

test('parse ordered list', () => {
  const ast = parse('1. a\n2. b');
  const l = ast.children[0];
  assert.equal(l.type, 'list');
  assert.equal(l.ordered, true);
  assert.equal(l.items.length, 2);
});

test('parse blockquote', () => {
  const ast = parse('> quote');
  const bq = ast.children[0];
  assert.equal(bq.type, 'blockquote');
  assert.ok(bq.children.some((c) => c.type === 'paragraph'));
});

test('parse table', () => {
  const ast = parse('| a | b |\n|---|---|\n| 1 | 2 |');
  const t = ast.children[0];
  assert.equal(t.type, 'table');
  assert.deepEqual(t.header, ['a', 'b']);
  assert.deepEqual(t.rows, [['1', '2']]);
});

test('parse hr', () => {
  const ast = parse('---');
  assert.equal(ast.children[0].type, 'hr');
});

test('parse link', () => {
  const ast = parse('[text](https://x.com)');
  const p = ast.children[0];
  const link = p.children[0];
  assert.equal(link.type, 'link');
  assert.equal(link.href, 'https://x.com');
});

test('parse image', () => {
  const ast = parse('![alt](img.png)');
  const img = ast.children[0].children[0];
  assert.equal(img.type, 'image');
  assert.equal(img.src, 'img.png');
  assert.equal(img.alt, 'alt');
});

test('parse strikethrough', () => {
  const ast = parse('~~gone~~');
  const p = ast.children[0];
  assert.equal(p.children[0].type, 'del');
  assert.equal(toPlainText(p.children[0]), 'gone');
});
EOF_TEST_PARSER

echo "==> Writing tests/serializer.test.js"
cat > "$PROJECT/tests/serializer.test.js" << 'EOF_TEST_SER'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../src/parser/blockParser.js';
import { toJson } from '../src/serializers/toJson.js';
import { toHtml } from '../src/serializers/toHtml.js';
import { toYml } from '../src/serializers/toYml.js';
import { toCsv } from '../src/serializers/toCsv.js';
import { toJs } from '../src/serializers/toJs.js';
import { parse as yamlParse } from '../src/utils/yamlMini.js';

const sample = '# Title\n\nA paragraph with **bold** and *italic* and `code`.\n';

test('toJson produces valid JSON', () => {
  const out = toJson(parse(sample));
  const obj = JSON.parse(out);
  assert.equal(obj.type, 'root');
});

test('toHtml produces semantic HTML', () => {
  const out = toHtml(parse('# Title\n\nA **b** paragraph with *i*.\n'));
  assert.ok(out.includes('<h1>'));
  assert.ok(out.includes('<p>'));
  assert.ok(out.includes('<strong>'));
  assert.ok(out.includes('<em>'));
});

test('toHtml escapes HTML', () => {
  const out = toHtml(parse('Text with <script>evil()</script> inside'));
  assert.ok(out.includes('&lt;script&gt;'));
  assert.ok(out.includes('&lt;/script&gt;'));
});

test('toYml produces valid YAML', () => {
  const out = toYml(parse(sample));
  const obj = yamlParse(out);
  assert.ok(obj && typeof obj === 'object');
  assert.equal(obj.type, 'root');
});

test('toCsv blocks mode', () => {
  const out = toCsv(parse(sample));
  assert.ok(out.startsWith('type,level,content,parent'));
});

test('toJs produces browser module', () => {
  const out = toJs(parse(sample));
  assert.ok(out.includes('__MD_NEXUS__'));
  assert.ok(out.includes('MDRender'));
});
EOF_TEST_SER

echo "==> Writing tests/roundtrip.test.js"
cat > "$PROJECT/tests/roundtrip.test.js" << 'EOF_TEST_RT'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toMarkdown, convert, deserialize, fromJs } from '../src/index.js';

const sample = [
  '# Title',
  '',
  'A paragraph with bold and italic and code.',
  '',
  '- item one',
  '- item two',
  '',
  'js',
  "console.log('hi');",
  '',
  '',
  '> a quote',
].join('\n');

function normalize(md) {
  return md
    .split('\n')
    .map((l) => l.replace(/[ \t]+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

test('md -> json -> md', () => {
  const json = convert(sample, 'json');
  const ast2 = deserialize(json, 'json');
  const md2 = toMarkdown(ast2);
  assert.equal(normalize(md2), normalize(sample));
});

test('md -> html -> md (lossless)', () => {
  const html = convert(sample, 'html', { lossless: true });
  const ast = deserialize(html, 'html');
  const md2 = toMarkdown(ast);
  assert.equal(normalize(md2), normalize(sample));
});

test('md -> yml -> md', () => {
  const yml = convert(sample, 'yml');
  const ast = deserialize(yml, 'yml');
  const md2 = toMarkdown(ast);
  assert.equal(normalize(md2), normalize(sample));
});

test('md -> js -> md (lossless)', () => {
  const js = convert(sample, 'js', { originalMarkdown: sample });
  const ast = fromJs(js);
  const md2 = toMarkdown(ast);
  assert.equal(normalize(md2), normalize(sample));
});
EOF_TEST_RT

echo "==> Writing tests/unicode.test.js"
cat > "$PROJECT/tests/unicode.test.js" << 'EOF_TEST_UNI'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../src/parser/blockParser.js';
import { toPlainText } from '../src/parser/ast.js';
import { convert, toMarkdown } from '../src/index.js';

test('Bengali heading', () => {
  const ast = parse('# বাংলা শিরোনাম');
  const h = ast.children[0];
  assert.equal(h.type, 'heading');
  assert.equal(h.depth, 1);
  assert.equal(toPlainText(h), 'বাংলা শিরোনাম');
});

test('Bengali round-trip md -> json -> md', () => {
  const src = '# বাংলা শিরোনাম\n\nএকটি **প্যারাগ্রাফ**।';
  const json = convert(src, 'json');
  const ast = JSON.parse(json);
  const md2 = toMarkdown(ast);
  assert.equal(md2, src + '\n');
});

test('Bengali inline bold', () => {
  const ast = parse('**বাংলা**');
  const p = ast.children[0];
  assert.equal(p.children[0].type, 'strong');
  assert.equal(toPlainText(p.children[0]), 'বাংলা');
});

test('emoji round-trip', () => {
  const src = '# 🚀 launch';
  const json = convert(src, 'json');
  const ast = JSON.parse(json);
  const md2 = toMarkdown(ast);
  assert.equal(md2, src + '\n');
});
EOF_TEST_UNI

echo "==> Making CLI executable"
chmod +x "$PROJECT/bin/mdcz.js"

echo "==> Running test suite"
cd "$PROJECT"
node --test

echo ""
echo "SUCCESS: md-nexus-zero scaffolded at ./$PROJECT"
echo "Next steps:"
echo "  cd $PROJECT"
echo "  node --test"
echo "  node bin/mdcz.js --demo"
