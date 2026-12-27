# zeromd

Zero-dependency bidirectional Markdown converter (JSON / CSV / HTML / YML / JS).

## Install

```bash
npm install zeromd
```

## Usage (JS API)

```js
import { convert, parse, toMarkdown } from 'zeromd';

const html = convert('# Hello\n\nWorld **bold**', 'html', { full: true });
const ast = parse('# Hello');
const md = toMarkdown(ast);
```

## Usage (Browser)

```html
<script src="node_modules/zeromd/src/runtime/md-render.zero.js"></script>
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

## Local development

Requires Node.js 18+, npm and Bash. The project has no dependencies to install.
From the repository root, run `bash fix.sh path/to/dashboard.zip` if the dashboard is not already present. Run `npm run dev` and open the printed URL. Use `PORT=8091 npm run dev` for a different port; refresh the browser after editing.

Run `npm run check` before release. The Pages build is written to `.zeromd-pages/site/`, separately from the npm tarball. Only load trusted generated JavaScript via `data-md-src`, and treat exported HTML as untrusted when the source is untrusted.

## GitHub Pages

In Settings → Pages, select **GitHub Actions**. Run the **Deploy Pages** workflow from `main` and verify the default project URL before setting the custom domain to `zeromd.js.org`. Request `zeromd` → `shaonkabir8.github.io/zeromd` in the JS.ORG repository. The build includes a CNAME file, but GitHub Pages uses the repository setting for Actions deployments. Enable **Enforce HTTPS** when available.

## License

MIT
