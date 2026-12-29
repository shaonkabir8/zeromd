# Contributing to zeromd

Thanks for helping. zeromd is small on purpose: one AST, six formats, no runtime dependencies.
Changes that keep it that way are easiest to merge.

## Ground rules

- **No runtime dependencies.** `dependencies` in `package.json` stays empty.
- **Node.js 18 or newer.** Use only built-in modules.
- **Tests come with behavior changes.** A bug fix gets a regression test. A new feature gets tests for
  the happy path and at least one edge case.
- **Format changes are breaking until proven otherwise.** If you change the output of a serializer,
  say so in the pull request and update `CHANGELOG.md`.

## Set up

```bash
git clone https://github.com/shaonkabir8/zeromd.git
cd zeromd
npm test              # node --test, 25+ tests
npm run build:pages   # stages the GitHub Pages site into .zeromd-pages/
npm run check         # tests, Pages build, and a dry-run pack
```

## Where code lives

| Path | What it is |
| --- | --- |
| `src/parser/` | Markdown to AST (block and inline parsers) |
| `src/serializers/` | AST to JSON, CSV, HTML, YAML, JavaScript |
| `src/deserializers/` | JSON, CSV, HTML, YAML, JavaScript back to AST |
| `src/runtime/` | Browser renderer, exported as `@shaonkabir8/zeromd/browser` |
| `src/utils/` | Shared escaping and mini YAML and DOM helpers |
| `bin/mdcz.js` | Command-line tool |
| `web/` | Browser tool pages |
| `site/` | Landing page, deployed to GitHub Pages |
| `tests/` | `node --test` suites |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the pieces connect.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/). Pick the type that matches the
change, and use a scope when it helps:

- `feat(parser): support footnote definitions`
- `fix(serializer): escape pipes inside table cells`
- `docs(api): document the lossless option`
- `test(roundtrip): cover nested lists`
- `build(npm): ship the changelog in the tarball`
- `chore(github): update the bug report template`
- `refactor(site): move styles into a stylesheet`

Keep one logical change per commit. A file that changes for two reasons gets two commits.

## Pull requests

1. Fork the repository and create a branch from `main`.
2. Make the change with tests and docs.
3. Run `npm test` and confirm it passes.
4. Open a pull request. Fill in the template, and link the issue it closes.

A maintainer reviews every pull request. Expect questions about scope before style.

## Reporting bugs and ideas

Use the issue templates. For security problems, follow [SECURITY.md](SECURITY.md) instead of opening a
public issue.

## Code of conduct

Everyone who takes part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
