# ⚡ OpenSpec

![Node.js](https://img.shields.io/badge/Node.js-20.19%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Engine](https://img.shields.io/badge/Engine-axe--core-663399?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)
[![FOSS Hack 2026](https://img.shields.io/badge/FOSS_Hack-2026-FF6B00?style=for-the-badge)](https://fossunited.org/hack/fosshack26/p/eki4h6pijq)

**Audit HTML for accessibility issues and get AI-suggested fixes right in your terminal.**

## 🚀 Project Overview

OpenSpec is a Node.js command-line tool that checks a page for accessibility violations with **axe-core**, asks an open-weight model to correct the failing elements and shows each change as a before/after diff. It can also run in CI to fail builds that have violations.

Built for [FOSS Hack 2026](https://fossunited.org/hack/fosshack26/p/eki4h6pijq).

## 📺 Demo Video

[![Watch the OpenSpec demo](images/main.png)](https://youtu.be/4YKAK17czUE)

▶️ [Watch the demo on YouTube](https://youtu.be/4YKAK17czUE)

## ✨ Core Features

- **🔎 Accessibility Audit:** Checks a local HTML file or a URL using axe-core inside jsdom, with no real browser.
- **🤖 AI Fix Suggestions:** Sends failing elements to `openai/gpt-oss-20b` through the Groq API, with requests running concurrently.
- **🎨 Terminal Diffs:** Shows color-coded before/after views with each violation's severity.
- **💾 Patched Copy:** `--fix` writes a separate `.fixed` file and leaves the original unchanged.
- **🚦 CI Gate:** `--strict` exits with an error when violations are found.
- **🧩 GitHub Action:** Ships as a composite action for your workflows.

## 📦 Installation

**Requirements:** Node.js 20.19+, 22.13+ or 24+, and a [Groq API key](https://console.groq.com).

```bash
git clone https://github.com/mehta-aryan/OpenSpec.git
cd OpenSpec
npm install
cp .env.example .env    # then set GROQ_API_KEY
```

The key is required even for runs that find no violations. Set `GROQ_MODEL` to use a different Groq model.

## 🎮 Usage

```bash
node index.js                                  # audits examples/sample.html
node index.js page.html --max 5                # fix up to 5 elements
node index.js page.html --max 5 --fix          # also write page.fixed.html
node index.js --url https://example.com --strict
```

| Argument | Description |
|---|---|
| `<file>` | Local HTML file (default: `examples/sample.html`) |
| `--url <url>` | Audit an `http` or `https` URL (15 s load timeout) |
| `--max <n>` | Maximum failing elements to send for fixes (default: `2`) |
| `--fix` | Write `<name>.fixed.<ext>` (file mode only) |
| `--strict` | Exit `1` if the audit finds any violation |

The process also exits with `1` on a missing key, invalid input or a failed audit.

> **⚠️ Audit only files and pages you trust.** jsdom runs their scripts and is not a security sandbox. Review each suggested fix before using it.

### Try the Sample

The included `examples/sample.html` has deliberate issues, such as a missing `lang` attribute, missing `alt` text, a skipped heading level and content outside landmarks.

```bash
node index.js examples/sample.html --max 10 --fix
```

Example of one result (abridged; generated text varies between runs):

```text
VIOLATION 3  [image-alt]
Impact: CRITICAL
  - <img src="hero.png">
  + <img src="hero.png" alt="Hero image">
```

## 🤖 GitHub Action

Add `GROQ_API_KEY` as a repository secret, then create a workflow:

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

## 🧩 Code Overview

Small CommonJS modules with one role each, using `async`/`await`, `Promise.all` for concurrent requests, `Promise.race` for the URL timeout and `fs`/`path` for file handling.

| File | Responsibility |
|---|---|
| `index.js` | Argument parsing, orchestration, patching and exit status |
| `auditor.js` | Builds the DOM, injects axe-core and returns violations |
| `fixer.js` | Prompt, Groq call and removal of Markdown fences |
| `diff.js` | ANSI terminal output with no UI dependencies |
| `action.yml` | Composite GitHub Action |

## 🛠️ Tech Stack

**Node.js** · **axe-core** (audit engine) · **jsdom** (virtual DOM) · **Groq SDK** (model API) · **dotenv** (configuration)

## 📜 License

This project is licensed under the [MIT License](LICENSE).

---

Made by **Aryan Mehta**
