# md-nexus-zero

Zero-dependency bidirectional Markdown converter (JSON / CSV / HTML / YML / JS).

## Install

```bash
npm install md-nexus-zero
```

## Usage (JS API)

```js
import { convert, parse, toMarkdown } from 'md-nexus-zero';

const html = convert('# Hello\n\nWorld **bold**', 'html', { full: true });
const ast = parse('# Hello');
const md = toMarkdown(ast);
```

## Usage (Browser)

```html
<script src="node_modules/md-nexus-zero/src/runtime/md-render.zero.js"></script>
<div data-md="# Inline **markdown**"></div>
```

## Usage (CLI)

```bash
mdcz input.md --to html --full --out page.html
mdcz --demo
```

## Formats

| Format | Serialize | Deserialize |
|--------|-----------|-------------|
| md     | yes       | yes         |
| json   | yes       | yes (lossless with `_meta`) |
| csv    | yes (lossy) | yes (best-effort) |
| html   | yes       | yes (lossless via `MD_SOURCE` comment) |
| yml    | yes       | yes         |
| js     | yes       | yes (lossless via `raw`) |

## Zero dependencies

Built entirely on Node.js core modules. No runtime deps, no dev deps.

## License

MIT
