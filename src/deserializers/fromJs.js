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
