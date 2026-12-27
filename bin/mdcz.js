#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import { convert } from '../src/index.js';

const EXT_MAP = {
  '.md': 'md',
  '.markdown': 'md',
  '.json': 'json',
  '.csv': 'csv',
  '.html': 'html',
  '.htm': 'html',
  '.yml': 'yml',
  '.yaml': 'yml',
  '.js': 'js',
};

function usage() {
  console.log('Usage: mdcz <input> --to <format> [--out <file>] [--pretty] [--full] [--lossless]');
  console.log('       mdcz --demo');
}

function demo() {
  const sample = [
    '# Demo Title',
    '',
    'A paragraph with **bold** and *italic* and `code`.',
    '',
    '- item one',
    '- item two',
    '',
    '> a quote',
    '',
    '---',
  ].join('\n');
  const formats = ['md', 'json', 'csv', 'html', 'yml', 'js'];
  for (const f of formats) {
    console.log('===== ' + f.toUpperCase() + ' =====');
    console.log(convert(sample, f, { originalMarkdown: sample }));
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--demo')) { demo(); return; }
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) { usage(); process.exit(args.length === 0 ? 1 : 0); }
  const inputPath = args[0];
  let toFormat = null;
  let out = null;
  const opts = {};
  for (let i = 1; i < args.length; i++) {
    if (args[i] === '--to') toFormat = args[++i];
    else if (args[i] === '--out') out = args[++i];
    else if (args[i] === '--pretty') opts.pretty = true;
    else if (args[i] === '--full') opts.full = true;
    else if (args[i] === '--lossless') opts.lossless = true;
  }
  if (!toFormat) {
    console.error('mdcz: missing --to <format>');
    usage();
    process.exit(1);
  }
  let input;
  if (inputPath === '-') {
    input = readFileSync(0, 'utf8');
  } else {
    input = readFileSync(inputPath, 'utf8');
    const ext = extname(inputPath).toLowerCase();
    if (EXT_MAP[ext]) opts.fromFormat = EXT_MAP[ext];
  }
  const result = convert(input, toFormat, opts);
  if (out) {
    writeFileSync(out, result, 'utf8');
    console.log('mdcz: wrote ' + out);
  } else {
    process.stdout.write(result);
    if (!result.endsWith('\n')) process.stdout.write('\n');
  }
}

main();
