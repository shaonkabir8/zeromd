# API reference

zeromd exports its public functions from the package root. The browser renderer is a separate entry
point, `@shaonkabir8/zeromd/browser`.

```js
import { convert, parse, serialize, deserialize, detectFormat, toMarkdown } from '@shaonkabir8/zeromd';

convert('# Hello', 'json');            // Markdown in, JSON out
convert(jsonString, 'md');             // JSON in, Markdown out
```

## Formats

| Name | Parse (Markdown to AST) | Serialize (AST to format) | Deserialize (format to AST) |
| --- | --- | --- | --- |
| `md` (alias `markdown`) | yes | yes (`toMarkdown`) | yes |
| `json` | yes | yes | yes |
| `csv` | yes | yes | yes |
| `html` | yes | yes | yes |
| `yml` (alias `yaml`) | yes | yes | yes |
| `js` | yes | yes | yes |

## `convert(input, toFormat, options?)`

Parses `input`, then serializes it as `toFormat`.

| Option | Type | Default | Meaning |
| --- | --- | --- | --- |
| `fromFormat` | string | detected | Input format. See `detectFormat`. |
| `originalMarkdown` | string | input, when Markdown | Source text, used by `lossless` and the `js` output. |
| `pretty` | boolean | `true` | JSON only. Pass `false` for compact output. |
| `full` | boolean | `false` | HTML only. Wrap the fragment in a complete document. |
| `lossless` | boolean | `false` | Embed the original Markdown so the document can round-trip exactly. Applies to JSON, YAML, and HTML. |

```js
convert('# Title', 'html', { full: true });
convert('# Title', 'json', { pretty: false });
convert('# Title', 'html', { lossless: true });   // embeds the source in <!--MD_SOURCE-->
```

## `parse(markdown)`

Returns the AST root for a Markdown string.

```js
import { parse, walk } from '@shaonkabir8/zeromd';

const ast = parse('# Hello **world**');
walk(ast, (node) => console.log(node.type));
```

Node factories, for building trees by hand: `root`, `heading`, `paragraph`, `list`, `listItem`,
`codeBlock`, `blockquote`, `table`, `hr`, `text`, `strong`, `em`, `code`, `link`, `image`, `del`, `br`.

## `serialize(ast, format, options?)`

Turns an AST into a string in the given format. Accepts the same options as `convert`.

## `deserialize(input, fromFormat)`

Turns a string in the given format into an AST. `fromFormat` is one of the names in the table above.

```js
import { deserialize, toMarkdown } from '@shaonkabir8/zeromd';

const ast = deserialize('{"type":"root","children":[]}', 'json');
toMarkdown(ast);
```

## `detectFormat(input)`

Guesses the format of a string: `json`, `html`, `csv`, `yml`, or `md`. Leading whitespace is ignored.
When it can't tell, it returns `md`.

## Helpers

- `toPlainText(node)` returns the text content of a node without formatting.
- `parseInline(text)` parses inline Markdown only (emphasis, code, links) and returns inline nodes.
- `fromJs(source)` reads the JavaScript output format back into an AST. It scans the string for the data it
  contains and never runs it.

## Command line

```bash
mdcz notes.md --to json --pretty --out notes.json
mdcz data.csv --to md
mdcz - --to html --full < input.md
mdcz --demo
```

| Flag | Meaning |
| --- | --- |
| `--to <format>` | Required. Output format. |
| `--out <file>` | Write to a file instead of stdout. |
| `--pretty` | Pretty JSON. |
| `--full` | Complete HTML document. |
| `--lossless` | Embed the original Markdown. |

The input format is taken from the file extension (`.md`, `.json`, `.csv`, `.html`, `.yml`, `.js`). Use
`-` to read from stdin.

## Browser renderer

The `@shaonkabir8/zeromd/browser` entry point is a classic script, not an ES module. Load it with a `<script>` tag. It
sets a global, `window.MDRender`, and needs no build step.

```html
<script src="node_modules/@shaonkabir8/zeromd/src/runtime/md-render.zero.js"></script>

<!-- Markdown inline in the attribute -->
<div data-md="# Hello **world**"></div>

<!-- Markdown fetched from a URL -->
<div data-md-src="./notes.md"></div>
```

Elements with `data-md` or `data-md-src` render automatically when the page loads. You can also call the
functions yourself:

| Function | Purpose |
| --- | --- |
| `MDRender.parse(markdown)` | Returns the AST. |
| `MDRender.renderToDom(ast, target)` | Renders an AST into a DOM element. |
| `MDRender.mount(element, { src })` | Fetches the Markdown at `src` and renders it into `element`. |
| `MDRender.autoMount()` | Renders every `data-md` and `data-md-src` element not yet rendered. |

Links are rendered only when their `http:` or `https:` protocol is safe. The renderer builds DOM nodes and
never parses HTML strings, so it does not run markup from the Markdown.
