# Changelog

All notable changes to this project are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). This project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- Published as `@shaonkabir8/zeromd`. The unscoped name `zeromd` was rejected by npm as too similar to an existing package.

### Added

- Documentation: contributing guide, code of conduct, security policy, API reference, architecture guide.
- Issue and pull request templates.

## [1.0.0]

### Added

- Markdown parser that produces one canonical AST.
- Serializers for JSON, CSV, HTML, YAML, and JavaScript.
- Deserializers that turn each of those formats back into the AST.
- `convert()` with automatic input format detection.
- `mdcz` command-line tool.
- Browser renderer, exported as `@shaonkabir8/zeromd/browser`.
- Zero runtime dependencies.
