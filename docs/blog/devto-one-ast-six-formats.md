---
title: "One AST, Six Formats: Converting Markdown with Zero Dependencies"
published: false
description: "zeromd parses Markdown into one canonical tree, then writes JSON, CSV, HTML, YAML, JavaScript, or Markdown again. No runtime dependencies, and the round trip is tested."
tags: javascript, node, opensource, markdown
cover_image: https://raw.githubusercontent.com/shaonkabir8/zeromd/main/docs/assets/devto-cover.png
---

Most Markdown converters pull in a dependency tree before they convert a single line. I wanted the opposite: a small library that reads Markdown, understands its structure, and writes it out in other formats, with nothing else installed.

That library is **zeromd**. This article explains how it works, how to use it, and where it stops.

![zeromd converts Markdown to JSON, CSV, HTML, YAML, and JavaScript, then back to Markdown](https://raw.githubusercontent.com/shaonkabir8/zeromd/main/docs/assets/zeromd.gif)

## What zeromd does

zeromd takes Markdown, converts it to a single internal tree called the AST (abstract syntax tree), and writes that tree in six formats:

- Markdown
- JSON
- CSV
- HTML
- YAML
- JavaScript

It also reads each of those formats back into the same tree. That means any format can become any other format, through one shared representation.

It has no runtime dependencies. The package uses only built-in Node.js modules, and the browser runtime is about 2.6 KB gzipped.

## Why one tree

The obvious way to support N formats is to write a converter for every pair. That is N × (N − 1) converters, and each one has its own bugs.

zeromd writes one parser and one serializer per format. Every format meets in the middle, at the tree:

```mermaid
flowchart LR
  MD[Markdown] --> P[Parser]
  P --> AST((AST))
  AST --> S[Serializers]
  S --> J[JSON]
  S --> C[CSV]
  S --> H[HTML]
  S --> Y[YAML]
  S --> JS[JavaScript]
  S --> MD2[Markdown]
  J2[JSON, CSV, HTML, YAML, JS] --> D[Deserializers]
  D --> AST
```

Adding a format means writing one serializer and one deserializer, two files. Every existing format gains the new one for free, and the parser and the other formats don't change.

The tree also makes testing easier. A test can compare two trees, instead of two formatted strings that differ only in whitespace.

## Install and first conversion

The package is published as a scoped name, `@shaonkabir8/zeromd`:

```bash
npm install @shaonkabir8/zeromd
```

Convert Markdown to JSON, or JSON back to Markdown:

```js
import { convert } from '@shaonkabir8/zeromd';

const json = convert('# Hello **world**', 'json');
const markdown = convert(json, 'md');
```

The input format is detected automatically. Pass `fromFormat` when you want to be explicit.

## Use it from the command line

The `mdcz` command reads a file, infers the format from the extension, and writes the result:

```bash
mdcz notes.md --to html --full --out page.html
mdcz notes.md --to json --pretty
mdcz data.json --to md
```

Use `-` to read from standard input:

```bash
cat notes.md | mdcz - --to yml
```

## Use it in the browser

The browser runtime needs no build step. Load it with a script tag, then mark up Markdown directly in the page:

```html
<script src="node_modules/@shaonkabir8/zeromd/src/runtime/md-render.zero.js"></script>

<div data-md="# Hello **world**"></div>
<div data-md-src="./notes.md"></div>
```

Elements with `data-md` or `data-md-src` render when the page loads. The renderer builds DOM nodes rather than parsing HTML strings, so it never runs markup that came from the Markdown.

## Round trips, and when they are exact

A round trip is Markdown → format → Markdown. It is the strictest test of a converter, because any loss shows up in the result.

```mermaid
sequenceDiagram
  participant You
  participant zeromd
  You->>zeromd: convert(markdown, 'json', { lossless: true })
  zeromd-->>You: JSON with the original source embedded
  You->>zeromd: convert(json, 'md')
  zeromd-->>You: Markdown equal to the canonical form of the original
```

The `lossless` option embeds the original source in the output, for JSON, YAML, and HTML. Without it, the output carries the structure but not the exact original text.

The round trip is checked for each format that supports `lossless`. The check below uses a sample document, and in each case the Markdown that comes back matches the canonical form of the input:

| Format | Round trip with `lossless` |
| --- | --- |
| JSON | Equal to canonical Markdown |
| HTML | Equal to canonical Markdown |
| YAML | Equal to canonical Markdown |

"Canonical" means the form zeromd writes for the tree. Spacing and emphasis markers may differ from the original file, but the content and structure match.

## Under the hood

The code is organized in three layers:

- **Parser** (`src/parser/`). A block parser finds headings, lists, quotes, code, and tables. An inline parser handles emphasis, code spans, links, and images inside each block.
- **Serializers and deserializers** (`src/serializers/`, `src/deserializers/`). One file per format. Each serializer walks the tree and returns a string. Each deserializer reads a string back into the same tree shape.
- **Utilities** (`src/utils/`). Escaping for HTML and CSV, a small YAML reader and writer that covers the subset zeromd produces, and a minimal HTML parser for the subset zeromd produces.

The public API is small. Most work uses `convert`, `parse`, `serialize`, and `deserialize`. The full reference is in the repository's API document.

## The limits

A tool that hides its limits causes trouble later, so here they are.

- **It is not a full CommonMark implementation.** It handles the common syntax: headings, lists, block quotes, code, tables, emphasis, links, and images. Edge cases in the specification may not match.
- **CSV is a flat format.** Nested structure, such as list items inside a list, doesn't map cleanly onto rows and columns. Treat CSV as a summary, not a full copy.
- **YAML support is a subset.** It reads and writes what zeromd produces. It is not a general YAML parser, so do not feed it arbitrary YAML from other tools.
- **Lossless output is opt-in.** Without `lossless`, you get the structure but not the original text.

If one of these matters for your use case, open an issue. Knowing the failure mode is more useful than a vague promise.

## Testing

The repository has 25 tests in four suites:

- `parser.test.js` covers block and inline parsing.
- `serializer.test.js` checks the output of each format.
- `roundtrip.test.js` converts Markdown to each format and back.
- `unicode.test.js` covers non-ASCII text.

Run them with `npm test`. The suites use Node's built-in test runner, so there is nothing extra to install.

## Contributing

zeromd stays small on purpose. The contribution guide explains the rules: no runtime dependencies, tests with every behavior change, and Conventional Commits for every change.

The repository is at [github.com/shaonkabir8/zeromd](https://github.com/shaonkabir8/zeromd). Issue templates for bugs, feature requests, and documentation are ready to use, and security reports go through a private advisory.

If you try it and something breaks, I want to hear about it. Round-trip failures are the most valuable reports, because they show exactly where information was lost.

## Summary

- zeromd turns Markdown into one tree and writes six formats from it.
- It has no runtime dependencies, and the browser runtime is about 2.6 KB gzipped.
- Every format can convert to every other format, through the shared tree.
- The round trip is tested, and `lossless` makes it exact for JSON, YAML, and HTML.
- Its limits are documented, including CSV's flatness and the CommonMark gap.

Install it with `npm install @shaonkabir8/zeromd`, and read the source. It is small enough to read in an afternoon.
