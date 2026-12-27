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
