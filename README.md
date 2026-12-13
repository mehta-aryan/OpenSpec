# ⚡ OpenSpec

A Node.js CLI that audits HTML for accessibility violations with **axe-core**, then asks **GPT-OSS 20B** for a corrected version of each failing element.

![Node.js](https://img.shields.io/badge/Node.js-20.19%2B-339933?logo=nodedotjs&logoColor=white)
![axe-core](https://img.shields.io/badge/engine-axe--core-663399)
![License](https://img.shields.io/badge/license-MIT-green)

**[Watch the video demo](https://youtu.be/4YKAK17czUE)** · Built for FOSS 2026

## Features

- Audits a local HTML file or a URL using axe-core inside jsdom, with no real browser.
- Generates fixes with `openai/gpt-oss-20b` through the Groq API, with requests sent concurrently.
- Shows color-coded before/after diffs with each violation's severity.
- Writes a patched copy with `--fix`, leaving the original file unchanged.
- Fails CI with `--strict`, and ships as a composite GitHub Action.

## Setup

**Requirements:** Node.js 20.19+, 22.13+ or 24+, and a [Groq API key](https://console.groq.com).

```bash
git clone https://github.com/mehta-aryan/OpenSpec.git
cd OpenSpec
npm install
cp .env.example .env    # then set GROQ_API_KEY
```

The key is required even for runs that find no violations.

## Usage

```bash
node index.js                                        # audits examples/sample.html
node index.js page.html --max 5                      # fix up to 5 elements
node index.js page.html --max 5 --fix                # also write page.fixed.html
node index.js --url https://example.com --strict
```

| Argument | Description |
|---|---|
| `<file>` | Local HTML file (default: `examples/sample.html`) |
| `--url <url>` | Audit an `http` or `https` URL (15 s load timeout) |
| `--max <n>` | Maximum failing elements to send for fixes (default: `2`) |
| `--fix` | Write `<name>.fixed.<ext>` (file mode only) |
| `--strict` | Exit `1` if the audit finds any violation, even if a fix was generated |

The process also exits `1` on a missing key, invalid input or a failed audit.

Sample output, abridged:

```text
Found 10 broken element(s) across 4 rule(s).
Generating fixes for the first 4 element(s)...

VIOLATION 3  [image-alt]
Impact: CRITICAL
  - <img src="hero.png">
  + <img src="hero.png" alt="Hero image">
```

Generated text varies between runs.

## GitHub Action

Add `GROQ_API_KEY` as a repository secret, then:

```yaml
name: Accessibility Audit
on: [push, pull_request]

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - uses: mehta-aryan/OpenSpec@main
        with:
          target: index.html
          groq_api_key: ${{ secrets.GROQ_API_KEY }}
```

| Input | Required | Default | Description |
|---|---|---|---|
| `target` | Yes | `index.html` | HTML file path, relative to the repository root |
| `groq_api_key` | Yes | none | Groq API key |
| `max` | No | `5` | Maximum elements to process |

The Action always runs with `--strict`.

## Architecture

```mermaid
flowchart LR
    I["HTML file or URL"] --> A["auditor.js<br/>jsdom + axe-core"]
    A --> O["index.js<br/>flatten and limit"]
    O --> F["fixer.js<br/>concurrent Groq requests"]
    F --> D["diff.js<br/>terminal diff"]
    F -->|--fix| W["Patched copy"]
```

| File | Responsibility |
|---|---|
| `index.js` | Argument parsing, orchestration, patching and exit status |
| `auditor.js` | Builds the DOM, injects axe-core and returns violations |
| `fixer.js` | Prompt, Groq call and removal of Markdown fences |
| `diff.js` | ANSI terminal output with no UI dependencies |
| `action.yml` | Composite GitHub Action |

Each request contains only the failing element's HTML, the rule ID and its description. The prompt asks for raw HTML with minimal changes, at temperature `0.2`. Results are collected with `Promise.all` and printed in audit order. A failed request is reported without stopping the others.

## Testing

There is no automated test suite. For a manual end-to-end check:

```bash
node index.js examples/sample.html --max 10 --fix
```

The sample includes a missing `lang` attribute, missing `alt` text, a skipped heading level and content outside landmarks.

## Limitations

- **Trusted input only:** jsdom is configured to run page scripts and load external resources, and it is not a security sandbox.
- **Review every fix:** output is not re-audited, and the model has no surrounding page context.
- **Patching is literal:** `--fix` replaces axe's HTML snippet in the source. Snippets that differ in formatting (such as `<img />`) or are truncated are silently skipped, and the reported count reflects generated fixes.
- Repeated elements, or several rules on one element, can conflict when patched.
- jsdom has no layout engine, so visual checks such as color contrast are not reliable.
- Client-rendered pages may be only partly audited.
- A large `--max` can hit API rate limits.
- Failing element snippets are sent to Groq.

## License

MIT. See [LICENSE](LICENSE).
