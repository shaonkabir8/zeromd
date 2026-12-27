import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../src/parser/blockParser.js';
import { toPlainText } from '../src/parser/ast.js';
import { convert, toMarkdown } from '../src/index.js';

test('Bengali heading', () => {
  const ast = parse('# বাংলা শিরোনাম');
  const h = ast.children[0];
  assert.equal(h.type, 'heading');
  assert.equal(h.depth, 1);
  assert.equal(toPlainText(h), 'বাংলা শিরোনাম');
});

test('Bengali round-trip md -> json -> md', () => {
  const src = '# বাংলা শিরোনাম\n\nএকটি **প্যারাগ্রাফ**।';
  const json = convert(src, 'json');
  const ast = JSON.parse(json);
  const md2 = toMarkdown(ast);
  assert.equal(md2, src + '\n');
});

test('Bengali inline bold', () => {
  const ast = parse('**বাংলা**');
  const p = ast.children[0];
  assert.equal(p.children[0].type, 'strong');
  assert.equal(toPlainText(p.children[0]), 'বাংলা');
});

test('emoji round-trip', () => {
  const src = '# 🚀 launch';
  const json = convert(src, 'json');
  const ast = JSON.parse(json);
  const md2 = toMarkdown(ast);
  assert.equal(md2, src + '\n');
});
