# Architecture

zeromd converts between formats by passing everything through one shared tree, the AST. Each format
has a parser or deserializer on one side and a serializer on the other. Adding a format means writing
one adapter, not one converter for every other format.

## Pipeline

```
Markdown ──► parser ──► AST ──► serializer ──► JSON | CSV | HTML | YAML | JavaScript | Markdown
                         ▲
JSON | CSV | HTML | YAML | JavaScript ──► deserializer ──┘
```

1. **Parse.** `src/parser/blockParser.js` splits the source into blocks (headings, lists, code, quotes,
   tables). `src/parser/inlineParser.js` handles emphasis, code spans, links, and images inside each block.
2. **Model.** `src/parser/ast.js` defines the node shapes and the factories. Every node has a `type`.
3. **Serialize.** Each file in `src/serializers/` walks the tree and returns a string.
4. **Deserialize.** Each file in `src/deserializers/` reads a string back into the same tree shape.

## Why one AST

- Every format is reachable from every other format. `csv` to `html`, `yml` to `md`, and so on.
- Tests can check the tree directly, without comparing formatted strings.
- Lossless output works by attaching the original source to the document, not by guessing it back.

## Entry points

| Entry point | Source | Used by |
| --- | --- | --- |
| `zeromd` (default export) | `src/index.js` | Node.js and bundlers |
| `@shaonkabir8/zeromd/browser` | `src/runtime/md-render.zero.js` | Browsers, with no build step |
| `mdcz` | `bin/mdcz.js` | Terminal |
| `web/` | Static pages that import the package | The browser tool |
| `site/` | Static landing page | GitHub Pages |

## Shared utilities

- `src/utils/escape.js` escapes text for HTML and CSV output. The HTML and CSV serializers use it. The
  browser renderer builds DOM nodes instead, so it never parses HTML strings.
- `src/utils/yamlMini.js` reads and writes the YAML subset zeromd produces. It is not a general YAML parser.
- `src/utils/domMini.js` parses the HTML subset zeromd produces, so `fromHtml` needs no DOM.

## Design principles

- **No dependencies.** The package uses built-in Node.js modules only.
- **Small surface.** A few exported functions cover most work. See [API.md](API.md).
- **Round-trips are a feature.** Tests in `tests/roundtrip.test.js` check that conversions keep the content.
- **Plain output.** Serializers produce readable text, not compiled or minified output.

## Testing

`npm test` runs four suites:

| Suite | Covers |
| --- | --- |
| `tests/parser.test.js` | Block and inline parsing |
| `tests/serializer.test.js` | Output of each format |
| `tests/roundtrip.test.js` | Markdown to format and back |
| `tests/unicode.test.js` | Non-ASCII text |

## Known limits

- **Not a full CommonMark implementation.** It covers headings, lists (with one level of nesting in CSV),
  block quotes, code, tables, emphasis, links, and images. Edge cases in the specification may differ.
- **CSV is flat.** Nesting deeper than one level is flattened. Ordered lists are written as unordered rows.
- **YAML support is a subset.** It reads and writes what zeromd produces. It is not a general YAML parser.
- **Lossless output is opt-in.** Without `lossless`, the output keeps the structure but not the original text.

Report a limit you hit as a bug, with a minimal input, using the issue template.
