// Recreate a small set of Markdown elements instead of inserting user HTML.
const tags = new Set('a b blockquote br code del div em h1 h2 h3 h4 h5 h6 hr i img li ol p pre s span strong table tbody td th thead tr ul'.split(' '));
const ns = 'http://www.w3.org/1999/xhtml';
function webUrl(value) {
  try {
    const url = new URL(value, document.baseURI);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch { return null; }
}
export function showPreview(target, html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  function append(source, parent) {
    for (const node of source.childNodes) {
      if (node.nodeType === 3) { parent.append(document.createTextNode(node.nodeValue)); continue; }
      if (node.namespaceURI !== ns || !tags.has(node.localName)) continue;
      const el = document.createElement(node.localName);
      const title = node.getAttribute('title');
      if (title !== null) el.title = title;
      if (el.localName === 'a') {
        const href = node.getAttribute('href');
        const url = href && webUrl(href);
        if (url) { el.href = url; el.target = '_blank'; el.rel = 'noopener noreferrer'; }
      }
      if (el.localName === 'img') {
        const src = node.getAttribute('src');
        const url = src && webUrl(src);
        el.alt = node.getAttribute('alt') ?? '';
        el.referrerPolicy = 'no-referrer';
        if (url) el.src = url;
      }
      append(node, el);
      parent.append(el);
    }
  }
  const fragment = document.createDocumentFragment();
  append(template.content, fragment);
  target.replaceChildren(fragment);
}
