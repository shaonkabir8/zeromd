(function (g) {
  var autoMounted = new WeakSet();
  function el(tag, attrs, children) {
    var e = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if ((k === 'href' || k === 'src') && attrs[k]) {
          try {
            var url = new URL(attrs[k], document.baseURI);
            if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
          } catch (_) { continue; }
        }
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
    function flush() { if (buf !== '') { nodes.push({ type: 'text', value: buf }); buf = ''; } }
    while (i < md.length) {
      if (md.startsWith('**', i)) {
        var end = md.indexOf('**', i + 2);
        if (end !== -1) { flush(); nodes.push({ type: 'strong', children: inline(md.slice(i + 2, end)) }); i = end + 2; continue; }
      }
      if (md[i] === '`') {
        var e2 = md.indexOf('`', i + 1);
        if (e2 !== -1) { flush(); nodes.push({ type: 'code', value: md.slice(i + 1, e2) }); i = e2 + 1; continue; }
      }
      if (md[i] === '!' && md[i + 1] === '[') {
        var c1 = md.indexOf('](', i + 2);
        var rp = c1 !== -1 ? md.indexOf(')', c1 + 2) : -1;
        if (rp !== -1) { flush(); nodes.push({ type: 'image', src: md.slice(c1 + 2, rp), alt: md.slice(i + 2, c1) }); i = rp + 1; continue; }
      }
      if (md[i] === '[') {
        var c2 = md.indexOf('](', i + 1);
        var rp2 = c2 !== -1 ? md.indexOf(')', c2 + 2) : -1;
        if (rp2 !== -1) { flush(); nodes.push({ type: 'link', href: md.slice(c2 + 2, rp2), children: inline(md.slice(i + 1, c2)) }); i = rp2 + 1; continue; }
      }
      if (md[i] === '*') {
        var e3 = md.indexOf('*', i + 1);
        if (e3 !== -1 && e3 !== i + 1) { flush(); nodes.push({ type: 'em', children: inline(md.slice(i + 1, e3)) }); i = e3 + 1; continue; }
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
    Array.prototype.forEach.call(srcEls, function (e) {
      if (autoMounted.has(e)) return;
      autoMounted.add(e);
      mount(e, { src: e.getAttribute('data-md-src') });
    });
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
