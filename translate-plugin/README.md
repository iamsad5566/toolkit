# 📖 Kobo Bilingual Reader (translate-plugin)

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

![Kobo Bilingual Reader Banner](assets/thumbnail.jpg)

A Chrome (Manifest V3) extension that adds a real-time bilingual overlay to the **Kobo web reader**, so foreign-language books can be read side by side with a Chinese translation.

No API key and no billing account required. It prefers **Chrome's built-in on-device translation model** — fully offline, no quota — and only falls back to Google's unauthenticated endpoints when no local model can serve the language pair.

## ✨ Features

- **On-device first** — uses Chrome's built-in Translator API. Once the model is downloaded it runs entirely locally: no network call, no quota, nothing to rate limit.
- **Network fallback** — when the local model doesn't cover the pair, falls back to `translate.googleapis.com`, then `clients5.google.com`.
- **Current page only** — Kobo lays a whole chapter out as a track tens of thousands of pixels wide. The script derives each paragraph's position to translate just the visible page plus a screen of lookahead, not the entire chapter.
- **Persistent cache** — network translations are stored in `chrome.storage.local`, keyed by text + target language; the local engine keeps its own in-memory cache.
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
| Engine | auto / local only / Google only | `auto` prefers the on-device model and only goes online if it can't serve. |

The popup shows the local model's status for the selected pair. If it reports "not downloaded", click **Download local model** — Chrome requires a user gesture before it will fetch a model, which a content script cannot provide on its own.

## ⚠️ Known limitations

- **Pagination shift.** Kobo paginates with CSS columns. Inserting translation blocks (`below` mode) pushes text onto later pages, so the page count and progress bar drift. Use `hover` mode if you want Kobo's layout untouched.
- **The local model needs Chrome 138+** and only covers some language pairs. The popup reports the `availability` state; unsupported pairs fall back to the network engine automatically.
- **The network engine will get blocked.** `translate_a/single` is not a supported public API and is not covered by Google's Terms of Service. Under sustained volume Google responds with a 302 to a CAPTCHA wall at `google.com/sorry/` keyed to your IP — note that it is *not* a 429. The extension detects that redirect and **stops calling out entirely for 10 minutes**, because continuing only extends the block. For book-length translation, use the local model.
- **Cross-origin frames.** If Kobo ever serves book content from a frame the manifest doesn't match, the script cannot reach it. Add the origin to `content_scripts.matches` and `host_permissions` if that happens.

## 🔍 Troubleshooting

Two scripts in `tools/` can be pasted straight into the DevTools console:

- `diagnose.js` — walks the frame tree and reports each chapter's paragraph count, translation state (`done` / `failed` / `pending`), which engine served it, and replays every filter `tick()` applies.
- `check-builtin-ai.js` — checks whether Chrome's built-in model is available and translates a sample sentence to prove it.

## 🏗 Structure

```
translate-plugin/
├── manifest.json
├── src/
│   ├── background.js    Service worker: network engine, cache, rate-limit cooldown
│   ├── translator.js    Google endpoint wrappers, fallback chain, block detection
│   ├── content.js       Local engine, frame scheduling, rendering, hover layer
│   ├── popup.html
│   └── popup.js
└── tools/
    ├── diagnose.js          Frame tree and tick-filter diagnostic
    └── check-builtin-ai.js  Local model availability probe
```

The two engines sit at different layers on purpose:

- **The local model lives in the content script.** An MV3 service worker can be torn down at any moment, which would discard the loaded model and strand in-flight requests with no response. The top frame's content script persists.
- **Network calls live in the service worker.** A `fetch` issued from a content script is subject to the host page's CSP, whereas the worker's requests are governed by `host_permissions`.

## 📄 License

MIT — see the repository [LICENSE](../LICENSE).
