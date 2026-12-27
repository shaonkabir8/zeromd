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
