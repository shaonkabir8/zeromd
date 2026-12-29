// Run with: node examples/basic.mjs
// Converts one Markdown document into every supported format, then back to Markdown.

import { convert, toMarkdown, parse } from '@shaonkabir8/zeromd';

const markdown = `# Release notes

Fast **and** tiny.

- parse once
- write anywhere
`;

const formats = ['json', 'csv', 'html', 'yml', 'js'];

for (const format of formats) {
  const output = convert(markdown, format, { originalMarkdown: markdown });
  console.log(`--- ${format} (${output.length} characters) ---`);
  console.log(output.split('\n').slice(0, 4).join('\n'));
  console.log();
}

// Round trip: JSON back to Markdown.
const json = convert(markdown, 'json', { lossless: true });
const back = convert(json, 'md');
const same = back.trim() === toMarkdown(parse(markdown)).trim();
console.log(`round trip matches canonical Markdown: ${same}`);

if (!same) {
  process.exitCode = 1;
}
