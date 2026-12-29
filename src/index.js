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
  // Renders a list, then its nested lists indented two spaces per level.
  const renderList = (n, depth) => (n.items || []).map((it, idx) => {
    const pad = '  '.repeat(depth);
    const prefix = n.ordered ? (idx + 1) + '. ' : '- ';
    const kids = it.children || [];
    const text = kids
      .filter((c) => c.type !== 'list')
      .map((c) => (c.type === 'paragraph' ? (c.children || []).map(inlineSer).join('') : inlineSer(c)))
      .join('');
    const nested = kids.filter((c) => c.type === 'list').map((c) => renderList(c, depth + 1)).join('');
    return pad + prefix + text + '\n' + nested;
  }).join('');

  const ser = (n) => {
    switch (n.type) {
      case 'root': return (n.children || []).map(ser).join('');
      case 'heading': return '#'.repeat(n.depth) + ' ' + (n.children || []).map(inlineSer).join('') + '\n\n';
      case 'paragraph': return (n.children || []).map(inlineSer).join('') + '\n\n';
      case 'codeBlock': return '```' + (n.lang || '') + '\n' + n.value + '\n```\n\n';
      case 'list': return renderList(n, 0) + '\n';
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
