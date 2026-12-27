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
