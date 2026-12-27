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
