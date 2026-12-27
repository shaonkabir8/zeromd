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
