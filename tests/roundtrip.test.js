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
