import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../src/parser/blockParser.js';
import { toJson } from '../src/serializers/toJson.js';
import { toHtml } from '../src/serializers/toHtml.js';
import { toYml } from '../src/serializers/toYml.js';
import { toCsv } from '../src/serializers/toCsv.js';
import { toJs } from '../src/serializers/toJs.js';
import { parse as yamlParse } from '../src/utils/yamlMini.js';

const sample = '# Title\n\nA paragraph with **bold** and *italic* and `code`.\n';

test('toJson produces valid JSON', () => {
  const out = toJson(parse(sample));
  const obj = JSON.parse(out);
  assert.equal(obj.type, 'root');
});

test('toHtml produces semantic HTML', () => {
  const out = toHtml(parse('# Title\n\nA **b** paragraph with *i*.\n'));
  assert.ok(out.includes('<h1>'));
  assert.ok(out.includes('<p>'));
  assert.ok(out.includes('<strong>'));
  assert.ok(out.includes('<em>'));
});

test('toHtml escapes HTML', () => {
  const out = toHtml(parse('Text with <script>evil()</script> inside'));
  assert.ok(out.includes('&lt;script&gt;'));
  assert.ok(out.includes('&lt;/script&gt;'));
});

test('toYml produces valid YAML', () => {
  const out = toYml(parse(sample));
  const obj = yamlParse(out);
  assert.ok(obj && typeof obj === 'object');
  assert.equal(obj.type, 'root');
});

test('toCsv blocks mode', () => {
  const out = toCsv(parse(sample));
  assert.ok(out.startsWith('type,level,content,parent'));
});

test('toJs produces browser module', () => {
  const out = toJs(parse(sample));
  assert.ok(out.includes('__MD_NEXUS__'));
  assert.ok(out.includes('MDRender'));
});
