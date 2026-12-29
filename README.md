# 🧩 zeromd

> 🪶 Zero-dependency bidirectional Markdown converter (JSON / CSV / HTML / YML / JS).

[![npm version](https://img.shields.io/npm/v/@shaonkabir8/zeromd.svg?style=flat-square&color=cb3837&logo=npm)](https://www.npmjs.com/package/@shaonkabir8/zeromd)
[![npm downloads](https://img.shields.io/npm/dm/@shaonkabir8/zeromd.svg?style=flat-square&color=cb3837&logo=npm)](https://www.npmjs.com/package/@shaonkabir8/zeromd)
[![CI](https://github.com/shaonkabir8/zeromd/actions/workflows/ci.yml/badge.svg)](https://github.com/shaonkabir8/zeromd/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-339933.svg?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg?style=flat-square)](package.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square)](LICENSE)
[![Live site](https://img.shields.io/badge/site-shaonkabir8.github.io%2Fzeromd-222222.svg?style=flat-square&logo=githubpages&logoColor=white)](https://shaonkabir8.github.io/zeromd/)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-ff69b4.svg?style=flat-square)](https://github.com/shaonkabir8/zeromd/pulls)

---

<p align="center">
  <img src="docs/assets/zeromd.gif" alt="zeromd converts Markdown to JSON, CSV, HTML, YAML, and JavaScript, then back to Markdown" width="720">
</p>

## 📚 Table of Contents

- [⚡ Quick start](#-quick-start)
- [📦 Install](#-install)
- [🧪 Examples](#-examples)
- [🧑‍💻 Usage (JS API)](#-usage-js-api)
- [🌐 Usage (Browser)](#-usage-browser)
- [⌨️ Usage (CLI)](#-usage-cli)
- [🔁 Formats](#-formats)
- [🪶 Zero dependencies](#-zero-dependencies)
- [🏗️ Architecture Pattern & System Design](#️-architecture-pattern--system-design)
- [❓ FAQ](#-faq)
- [📄 License](#-license)

---

## ⚡ Quick start

```bash
npm install @shaonkabir8/zeromd
```

```js
import { convert } from '@shaonkabir8/zeromd';

convert('# Hello **world**', 'html', { full: true });  // a complete HTML page
convert('# Hello **world**', 'json');                  // the syntax tree, as JSON
```

## ✨ Why zeromd

- **One tree, six formats.** Markdown is parsed once into an AST, then written as Markdown, JSON, CSV, HTML, YAML, or JavaScript. Any format converts to any other.
- **No dependencies.** The package uses built-in Node.js modules only. The browser runtime is about 2.6 KB gzipped.
- **Tested round trips.** Converting out and back is covered by the test suite. With `lossless`, JSON, YAML, and HTML keep the original source, so the Markdown you get back matches the canonical form.
- **Honest limits.** The [known limits](docs/ARCHITECTURE.md#known-limits) are listed in the architecture guide.

## 📦 Install

```bash
npm install @shaonkabir8/zeromd
```

---

## 🧑‍💻 Usage (JS API)

```js
import { convert, parse, toMarkdown } from '@shaonkabir8/zeromd';

const html = convert('# Hello\n\nWorld **bold**', 'html', { full: true });
const ast = parse('# Hello');
const md = toMarkdown(ast);
```

---

## 🌐 Usage (Browser)

```html
<script src="node_modules/@shaonkabir8/zeromd/src/runtime/md-render.zero.js"></script>
<div data-md="# Inline **markdown**"></div>
```

---

## ⌨️ Usage (CLI)

```bash
mdcz input.md --to html --full --out page.html
mdcz --demo
```

---

## 🔁 Formats

| 📄 Format | 📤 Serialize | 📥 Deserialize |
|-----------|--------------|----------------|
| `md`      | ✅ yes       | ✅ yes         |
| `json`    | ✅ yes       | ✅ yes (lossless with `_meta`) |
| `csv`     | ⚠️ yes (lossy) | ✅ yes (best-effort) |
| `html`    | ✅ yes       | ✅ yes (lossless via `MD_SOURCE` comment) |
| `yml`     | ✅ yes       | ✅ yes         |
| `js`      | ✅ yes       | ✅ yes (lossless via `raw`) |

---

## 🪶 Zero dependencies

Built entirely on **Node.js core modules**. No runtime deps, no dev deps.

---

## 🏗️ Architecture Pattern & System Design

`zeromd` follows a **Pipeline + Adapter** architecture: every input format is parsed into a single canonical **AST**, and every output format is produced by a dedicated **serializer**. This makes round-trips (e.g. `md → json → md`) predictable and keeps each format isolated behind one interface.

> 🎨 **Diagram styling:** All diagrams use `%%{init}%%` theming + `classDef` colorization so they render beautifully on GitHub, VS Code, and Mermaid Live. Motion/animation is preserved by Mermaid in self-hosted builds and the [Mermaid Live Editor](https://mermaid.live); GitHub strips custom CSS so diagrams there appear colorized-static.

### 🔄 Core Pipeline

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#fef3c7','primaryTextColor':'#1f2937','primaryBorderColor':'#f59e0b','lineColor':'#f59e0b','fontFamily':'monospace','fontSize':'14px'}}}%%
flowchart LR
    A["📄 Input<br/>md · json · csv<br/>html · yml · js"] --> B["🔍 Parser"]
    B --> C["🌳 Canonical AST"]
    C --> D{"🔁 Transform<br/><sub>normalize · validate</sub>"}
    D --> E["📤 Serializer"]
    E --> F["🎯 Output"]
    E -.->|"lossless meta"| G["🧷 _meta / raw<br/>MD_SOURCE"]
    classDef inp fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#78350f
    classDef core fill:#dbeafe,stroke:#3b82f6,stroke-width:2px,color:#1e3a8a
    classDef out fill:#dcfce7,stroke:#22c55e,stroke-width:2px,color:#14532d
    classDef meta fill:#fce7f3,stroke:#ec4899,stroke-width:2px,stroke-dasharray:4 3,color:#831843
    class A inp
    class B,C,D core
    class E,F out
    class G meta
```

### 🌐 Bidirectional Format Matrix

Every arrow is a real, tested conversion path. `md` is the hub format.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#ede9fe','primaryBorderColor':'#8b5cf6','lineColor':'#8b5cf6','fontFamily':'monospace'}}}%%
flowchart TB
    MD["📝 Markdown<br/><b>hub</b>"]
    JSON["🔧 JSON"]
    CSV["📊 CSV"]
    HTML["🌐 HTML"]
    YML["📋 YAML"]
    JS["⚡ JS"]

    MD <-->|"lossless + _meta"| JSON
    MD <-->|"⚠️ lossy"| CSV
    MD <-->|"lossless + MD_SOURCE"| HTML
    MD <-->|"lossless"| YML
    MD <-->|"lossless + raw"| JS

    classDef hub fill:#fce7f3,stroke:#ec4899,stroke-width:3px,color:#831843
    classDef fmt fill:#ede9fe,stroke:#8b5cf6,stroke-width:2px,color:#4c1d95
    class MD hub
    class JSON,CSV,HTML,YML,JS fmt
```

### 🚪 Entry Points → Shared Core

The same core powers the CLI, the JS API, and the browser runtime — no duplicated logic.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#d1fae5','primaryBorderColor':'#10b981','lineColor':'#10b981','fontFamily':'monospace'}}}%%
flowchart LR
    subgraph EP["🚪 Entry Points"]
        direction TB
        CLI["⌨️ mdcz CLI"]
        API["🧑‍💻 JS API"]
        BR["🌐 Browser<br/><sub>data-md / data-md-src</sub>"]
    end

    subgraph CORE["⚙️ zeromd Core"]
        direction TB
        P["🔍 Parser"]
        T["🔁 Transformer"]
        S["📤 Serializer"]
        P --> T --> S
    end

    subgraph OUT["🎯 Targets"]
        direction TB
        O1["🌐 HTML"]
        O2["🔧 JSON"]
        O3["📊 CSV"]
        O4["📋 YAML"]
        O5["⚡ JS"]
    end

    CLI --> P
    API --> P
    BR --> P
    S --> O1 & O2 & O3 & O4 & O5

    classDef ep fill:#d1fae5,stroke:#10b981,stroke-width:2px,color:#064e3b
    classDef core fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#78350f
    classDef out fill:#dbeafe,stroke:#3b82f6,stroke-width:2px,color:#1e3a8a
    class CLI,API,BR ep
    class P,T,S core
    class O1,O2,O3,O4,O5 out
```

### 🧩 Design Principles

| Principle | What it means in `zeromd` |
|-----------|----------------------------|
| 🔁 **Bidirectional** | Every format has both `serialize` and `deserialize`. |
| 💾 **Lossless by default** | JSON (`_meta`), HTML (`MD_SOURCE` comment), JS (`raw`) round-trip perfectly. |
| ⚠️ **Honest lossiness** | CSV is documented as lossy — never silently dropping data. |
| 🪶 **Zero dependencies** | Node.js core modules only — no supply-chain surface. |
| 🧱 **Adapter isolation** | Adding a format = adding one adapter; core never changes. |

---

## ❓ FAQ

<details>
<summary><b>🪶 Is it <em>really</em> zero dependencies?</b></summary>

<br/>

Yes — **zero runtime deps and zero dev deps**. Everything is built on Node.js core modules (`fs`, `path`, `url`, etc.). No `node_modules` in the tarball, no transitive dependency tree, no supply-chain risk.
</details>

<details>
<summary><b>💾 Which formats round-trip losslessly?</b></summary>

<br/>

| Format | Round-trip | Mechanism |
|--------|------------|-----------|
| `json` | ✅ lossless | embedded `_meta` field |
| `html` | ✅ lossless | `MD_SOURCE` HTML comment |
| `yml`  | ✅ lossless | structural fidelity |
| `js`   | ✅ lossless | embedded `raw` field |
| `csv`  | ⚠️ lossy    | flat table — no nested structure |

`md` is natively bidirectional. Only `csv` is intentionally lossy.
</details>

<details>
<summary><b>🌐 Can I use it directly in the browser?</b></summary>

<br/>

Yes. Load the runtime and add `data-md` (inline) or `data-md-src` (fetch) attributes:

```html
<script src="node_modules/@shaonkabir8/zeromd/src/runtime/md-render.zero.js"></script>
<div data-md="# Inline **markdown**"></div>
```

> 🔒 Only load **trusted generated JavaScript** via `data-md-src`.
</details>

<details>
<summary><b>🔒 Is exported HTML safe for untrusted input?</b></summary>

<br/>

**No — treat exported HTML as untrusted** when the source content is untrusted. `zeromd` performs structure-preserving conversion, not HTML sanitization. Sanitize downstream before injecting into a page.
</details>

<details>
<summary><b>⚠️ Why is CSV lossy?</b></summary>

<br/>

CSV is a **flat tabular format** — it cannot represent nested lists, block quotes, or rich inline structure without escaping conventions. `zeromd` serializes the representable subset and flags the rest as lossy rather than faking fidelity. Deserialization is **best-effort**.
</details>

<details>
<summary><b>🧑‍💻 Do I need a build step?</b></summary>

<br/>

No. It's plain ES modules — import directly from `zeromd`, or drop the browser runtime in a `<script>` tag. No bundler, transpiler, or install step required.
</details>

<details>
<summary><b>📦 Which Node.js versions are supported?</b></summary>

<br/>

**Node.js 18+** — relies on modern ESM and core module APIs. Earlier versions are not supported.
</details>

<details>
<summary><b>🆕 How do I add a new format?</b></summary>

<br/>

Add **one adapter** implementing `serialize(ast)` and `deserialize(input)`. Register it with the core. The parser, AST, and every other adapter stay untouched — that's the Adapter Pattern doing its job.
</details>

---

## 🧪 Examples

Runnable examples live in [`examples/`](examples):

| File | What it shows |
| --- | --- |
| [`basic.mjs`](examples/basic.mjs) | Every output format, plus a round-trip check. Run `node examples/basic.mjs` after cloning. |
| [`browser.html`](examples/browser.html) | The browser renderer with no build step. Open it through a local web server. |

## 🤝 Contributing & Docs

- [API reference](docs/API.md): functions, options, and the CLI
- [Architecture](docs/ARCHITECTURE.md): how the parser, AST, and serializers fit together
- [Contributing](CONTRIBUTING.md): setup, tests, and commit conventions
- [Changelog](CHANGELOG.md): what changed in each release
- [Security policy](SECURITY.md): how to report a vulnerability privately
- [Code of conduct](CODE_OF_CONDUCT.md)

## 📄 License

[MIT](LICENSE) © zeromd

---

<div align="center">

### 🌟 zeromd

**🪶 Zero-dependency bidirectional Markdown converter**

[![npm](https://img.shields.io/npm/v/@shaonkabir8/zeromd.svg?style=for-the-badge&color=cb3837&logo=npm)](https://www.npmjs.com/package/@shaonkabir8/zeromd)
[![docs](https://img.shields.io/badge/docs-zeromd.js.org-222222.svg?style=for-the-badge&logo=githubpages&logoColor=white)](https://zeromd.js.org)
[![license](https://img.shields.io/badge/license-MIT-blue.svg?style=for-the-badge)](LICENSE)

<sub>🧩 Pure Node.js core · 🔁 Lossless round-trips · 🎯 Six formats · 🪶 Zero deps</sub>

<sub>Made with ❤️ by [shaonkabir8](https://github.com/shaonkabir8)</sub>

**⭐ If `zeromd` saved you a dependency tree, star the repo!**

</div>
