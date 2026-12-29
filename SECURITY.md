# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 1.x | Yes |
| Pre-release builds | No |

## Reporting a vulnerability

Please report security problems privately. Do not open a public issue.

1. Go to the **Security** tab of the repository.
2. Choose **Report a vulnerability**.
3. Describe the problem, the affected version, and a minimal reproduction.

You can also open a [private advisory directly](https://github.com/shaonkabir8/zeromd/security/advisories/new).

## What to expect

- An acknowledgment within 7 days.
- An assessment and, if confirmed, a fix plan.
- Credit in the advisory and changelog, unless you prefer to stay anonymous.

## Scope

zeromd converts text. Input handling is where most risk sits, so the following are in scope:

- HTML output that allows script injection, for example through `toHtml` or the browser renderer
- Parser or deserializer inputs that cause excessive memory or CPU use
- Any path that executes or evaluates input it was given

Problems in dependencies of the sites and tools that embed zeromd are out of scope unless zeromd itself
is the cause.
