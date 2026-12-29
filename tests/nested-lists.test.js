import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../src/parser/blockParser.js';
import { toMarkdown } from '../src/index.js';
import { convert } from '../src/index.js';
import { deserialize } from '../src/index.js';

const NESTED = '- write anywhere\n  - nested idea\n- last item\n';

test('a dedent closes the nested list, so the next item stays at the top level', () => {
  const ast = parse(NESTED);
  const top = ast.children[0];
  assert.equal(top.type, 'list');
  assert.equal(top.items.length, 2, 'top list has two items');
  assert.equal(top.items[1].children.some((c) => c.type === 'list'), false, 'second item has no nested list');
});

test('toMarkdown keeps nested lists, indented two spaces per level', () => {
  assert.equal(toMarkdown(parse(NESTED)), NESTED);
});

test('CSV labels nested items so they can be told apart from top-level items', () => {
  const csv = convert(NESTED, 'csv');
  assert.match(csv, /item,0,nested idea,item/);
  assert.match(csv, /item,0,last item,list/);
});

test('CSV round trip keeps one level of nesting', () => {
  const back = toMarkdown(deserialize(convert(NESTED, 'csv'), 'csv'));
  assert.equal(back, NESTED);
});

test('CSV keeps the text of every list item', () => {
  const csv = convert('- one\n- two\n', 'csv');
  assert.match(csv, /item,0,one,list/);
  assert.match(csv, /item,0,two,list/);
});
