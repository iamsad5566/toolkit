# 📖 Kobo Bilingual Reader (translate-plugin)

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

![Kobo Bilingual Reader Banner](assets/thumbnail.jpg)

A Chrome (Manifest V3) extension that adds a real-time bilingual overlay to the **Kobo web reader**, so foreign-language books can be read side by side with a Chinese translation.

Three translation engines: **Chrome's built-in on-device model** (free, offline), a **cloud LLM** of your choice (bring your own API key — best literary quality), and **Ollama** (local large models).

## ✨ Features

- **Three engines** — Chrome's on-device model, a cloud LLM (Anthropic / OpenAI / Gemini / any OpenAI-compatible endpoint), or Ollama. `auto` tries the on-device model first and falls back to whichever LLM you have configured.
- **Batched LLM translation** — the LLM engine coalesces the paragraphs currently on screen into a single request (2 paragraphs per call for cloud APIs, 6 for Ollama). The model sees surrounding context, so pronouns, names, and register stay consistent instead of drifting paragraph to paragraph — and the system prompt isn't re-billed on every passage.
- **Keys stay local** — API keys live in `chrome.storage.local`, never `storage.sync`, so they are not replicated to your Google account.
- **Current page only** — Kobo lays a whole chapter out as a track tens of thousands of pixels wide. The script derives each paragraph's position to translate just the visible page plus a screen of lookahead, not the entire chapter.
- **Persistent cache** — LLM translations are stored in `chrome.storage.local`, keyed by text + target language + engine, capped at 4000 entries and evicted oldest-first so it can't silently exhaust the 10MB quota mid-book. The local engine keeps its own in-memory cache.
- **Three display modes** — translation below each paragraph, hover bubble (leaves Kobo's pagination untouched), or replace the original.
- **Frame-aware** — Kobo renders each chapter into its own `blob:` iframe. The script walks into same-origin child frames from the top document and works out which chapter is actually on screen.
- **Nothing gets stuck** — timed-out requests and failed paragraphs are both reclaimed and retried, so an outage never leaves permanent holes in a chapter.

## 📦 Installation

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `translate-plugin` directory.
4. Open a book in the Kobo web reader, then click the extension icon to choose language and display mode.

## ⚙️ Settings

| Setting | Values | Notes |
| :--- | :--- | :--- |
| Enable | on / off | Turning it off clears rendered translations without a reload. |
| Target language | zh-TW / ja / en | Changing it reloads the tab so every paragraph re-renders. |
| Source language | auto + common languages | `auto` is fine for most books. |
| Display mode | below / hover / replace | See the caveat below. |
| Engine | auto / on-device / cloud LLM / Ollama | Selecting one reveals that engine's settings panel. `auto` shows the cloud LLM panel, since that is its fallback. |
| Provider | Anthropic / OpenAI / Gemini / OpenAI-compatible | Cloud LLM only; switching fills in that provider's default model. |

The popup shows the local model's status for the pair **actually in use**. If it reports "not downloaded", click **Download local model** — Chrome requires a user gesture before it will fetch a model, which a content script cannot provide on its own.

When the source language is `auto`, the popup asks the open reader tab which language it detected, so **open the book first, then the popup** — otherwise it has no way to know which model to fetch. Selecting an explicit source language skips detection entirely.

## 🤖 Cloud LLM and Ollama

| Provider | Default model | Notes |
| :--- | :--- | :--- |
| Anthropic | `claude-sonnet-5` | Sends `anthropic-dangerous-direct-browser-access` — without it the request is rejected at the CORS stage. |
| OpenAI | `gpt-4o-mini` | Uses `response_format` json_schema mode. |
| Gemini | `gemini-2.0-flash` | Uses `responseSchema`. |
| OpenAI-compatible | (yours) | Set `baseUrl` to reach DeepSeek, Groq, vLLM, and similar. |
| Ollama | picked from a list | No key needed. Models are read from `/api/tags`, so there's no tag to type by hand. Requires `OLLAMA_ORIGINS` — see below. |

**Permissions.** Custom endpoints can't be declared in the manifest ahead of time, so hosts are requested at runtime via `optional_host_permissions`. If the popup reports that access hasn't been granted, click **Grant network access** — Chrome requires that request to originate from a click. Then use **Test connection** to confirm the key and model are right.

**Ollama CORS.** Ollama only accepts requests from allowed origins, and an extension's `chrome-extension://` origin isn't one by default:

```bash
OLLAMA_ORIGINS='chrome-extension://*' ollama serve
```

(Running Ollama as a macOS app: `launchctl setenv OLLAMA_ORIGINS 'chrome-extension://*'`, then restart it.)

## ⚠️ Known limitations

- **Pagination shift.** Kobo paginates with CSS columns and caches the page count it measured when the chapter loaded. Inserting translation blocks (`below` mode) makes the chapter longer, so the extra columns exist but sit past the last page the reader knows about — the tail of the chapter becomes unreachable. Two mitigations: the loading placeholder reserves roughly the height the translation will need, so each paragraph reflows once instead of twice, and whenever the column count crosses a page boundary the extension asks the reader to re-measure (a real size change on the chapter frame plus a `resize` on the window). If your build of the reader ignores both signals, hit **重新計算章節頁數 / Recount chapter pages** in the popup, or use `hover` mode, which never changes the layout.
- **The local model needs Chrome 138+** and only covers some language pairs. The popup reports the `availability` state; under `auto`, unsupported pairs fall back to the configured LLM.
- **The LLM engine costs money.** Batching cuts token use substantially, but a whole book is still a real bill — run **Test connection** first so a typo'd model name fails once in the popup instead of repeatedly mid-read.
- **The LLM engine is slower.** Each batch takes a few seconds, so translations appear a batch at a time rather than paragraph by paragraph.
- **Small Ollama models fail at this task.** A 3B model has to hold a JSON envelope and produce literary prose at the same time; `llama3.2:3b` in particular returns blank translations on most calls. `qwen2.5:3b` is the smallest one that works reliably. Run **Test connection** before starting a book.
- **Cross-origin frames.** If Kobo ever serves book content from a frame the manifest doesn't match, the script cannot reach it. Add the origin to `content_scripts.matches` and `host_permissions` if that happens.

## 🔍 Troubleshooting

Three scripts in `tools/` can be pasted straight into the DevTools console:

- `diagnose.js` — walks the frame tree and reports each chapter's paragraph count, translation state (`done` / `failed` / `pending`), which engine served it, and replays every filter `tick()` applies.
- `check-builtin-ai.js` — checks whether Chrome's built-in model is available and translates a sample sentence to prove it.
- `pagination-probe.js` — reports how many columns each visible chapter really occupies, and offers `kbrNudge()` to fire the re-measure request by hand. Use it when the end of a chapter goes missing in `below` mode.

## 🏗 Structure

```
translate-plugin/
├── manifest.json
├── src/
│   ├── background.js    Service worker: engine selection, cache, message routing
│   ├── llm.js           Provider adapters for cloud LLMs and Ollama
│   ├── batcher.js       Coalesces per-paragraph requests into single LLM calls
│   ├── content.js       Local engine, frame scheduling, rendering, hover layer
│   ├── popup.html
│   └── popup.js
└── tools/
    ├── diagnose.js          Frame tree and tick-filter diagnostic
    ├── check-builtin-ai.js  Local model availability probe
    └── pagination-probe.js  Column count vs. the reader's cached page count
```

The two engines sit at different layers on purpose:

- **The local model lives in the content script.** An MV3 service worker can be torn down at any moment, which would discard the loaded model and strand in-flight requests with no response. The top frame's content script persists.
- **Network calls live in the service worker.** A `fetch` issued from a content script is subject to the host page's CSP, whereas the worker's requests are governed by `host_permissions`. It also keeps API keys out of the process hosting the web page.
- **Batching lives in the service worker.** The content script keeps its one-request-per-paragraph interface; coalescing and fan-out happen behind it, so all four engines share a single call path.

## 📄 License

MIT — see the repository [LICENSE](../LICENSE).
