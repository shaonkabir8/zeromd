import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../src/parser/blockParser.js';
import { toPlainText } from '../src/parser/ast.js';

test('parse heading', () => {
  const ast = parse('# Hello');
  assert.equal(ast.type, 'root');
  const h = ast.children[0];
  assert.equal(h.type, 'heading');
  assert.equal(h.depth, 1);
  assert.equal(h.children[0].type, 'text');
  assert.equal(h.children[0].value, 'Hello');
});

test('parse paragraph with inline', () => {
  const ast = parse('Hello **world** and *you*');
  const p = ast.children[0];
  assert.equal(p.type, 'paragraph');
  assert.ok(p.children.some((c) => c.type === 'strong'));
  assert.ok(p.children.some((c) => c.type === 'em'));
});

test('parse fenced code', () => {
  const ast = parse('```js\nconst x=1;\n```');
  const cb = ast.children[0];
  assert.equal(cb.type, 'codeBlock');
  assert.equal(cb.lang, 'js');
  assert.equal(cb.value, 'const x=1;');
});

test('parse unordered list', () => {
  const ast = parse('- a\n- b');
  const l = ast.children[0];
  assert.equal(l.type, 'list');
  assert.equal(l.ordered, false);
  assert.equal(l.items.length, 2);
});

test('parse ordered list', () => {
  const ast = parse('1. a\n2. b');
  const l = ast.children[0];
  assert.equal(l.type, 'list');
  assert.equal(l.ordered, true);
  assert.equal(l.items.length, 2);
});

test('parse blockquote', () => {
  const ast = parse('> quote');
  const bq = ast.children[0];
  assert.equal(bq.type, 'blockquote');
  assert.ok(bq.children.some((c) => c.type === 'paragraph'));
});

test('parse table', () => {
  const ast = parse('| a | b |\n|---|---|\n| 1 | 2 |');
  const t = ast.children[0];
  assert.equal(t.type, 'table');
  assert.deepEqual(t.header, ['a', 'b']);
  assert.deepEqual(t.rows, [['1', '2']]);
});

test('parse hr', () => {
  const ast = parse('---');
  assert.equal(ast.children[0].type, 'hr');
});

test('parse link', () => {
  const ast = parse('[text](https://x.com)');
  const p = ast.children[0];
  const link = p.children[0];
  assert.equal(link.type, 'link');
  assert.equal(link.href, 'https://x.com');
});

test('parse image', () => {
  const ast = parse('![alt](img.png)');
  const img = ast.children[0].children[0];
  assert.equal(img.type, 'image');
  assert.equal(img.src, 'img.png');
  assert.equal(img.alt, 'alt');
});

test('parse strikethrough', () => {
  const ast = parse('~~gone~~');
  const p = ast.children[0];
  assert.equal(p.children[0].type, 'del');
  assert.equal(toPlainText(p.children[0]), 'gone');
});
