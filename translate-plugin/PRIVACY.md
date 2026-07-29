# Privacy Policy — Kobo Bilingual Reader

**Last updated: 2026-07-29**

Kobo Bilingual Reader is a browser extension that displays a translation alongside
the book you are reading in the Kobo web reader. It has no server, no account, and
no analytics. The developer never receives your data.

This document describes exactly what the extension stores and what it sends.

## What the extension sends, and where

The extension sends **the text of the paragraphs currently on your screen** in the
Kobo web reader to the translation engine **you** select in its settings. Nothing
else about the page is transmitted — not the book title, not your Kobo account,
not your library, not your reading position.

Which engine receives that text is entirely your choice:

| Engine you select | Where paragraph text goes |
| :--- | :--- |
| Chrome built-in model | **Nowhere.** Translation happens on your device; no network request is made. |
| Ollama | To the Ollama server at the address you configure — by default `http://localhost:11434`, i.e. your own machine. |
| Cloud LLM | To the API provider you select: Anthropic, OpenAI, Google, or a custom OpenAI-compatible endpoint you enter yourself. |
| Auto | Tries the Chrome built-in model first, and falls back to your configured cloud LLM or Ollama only when the built-in model cannot handle the language pair. |

When a cloud provider is used, that provider's own privacy policy and data
retention terms apply to the text it receives:

- Anthropic — <https://www.anthropic.com/legal/privacy>
- OpenAI — <https://openai.com/policies/privacy-policy>
- Google (Gemini API) — <https://policies.google.com/privacy>
- A custom endpoint — whichever terms apply to the service you pointed it at.

The extension makes no other network requests of any kind.

## What the extension stores, and where

Everything is stored locally by the browser. There is no remote storage.

**API keys — `chrome.storage.local`.** Your API key is stored only on this device.
It is deliberately kept out of `chrome.storage.sync`, so it is **never replicated
to your Google account** or to your other computers. The key is transmitted only
as the authentication header of a request to the provider it belongs to.

**Translation cache — `chrome.storage.local`.** Translated paragraphs are cached
so that re-reading a page does not repeat the work. The cache holds at most 4000
entries, evicting the oldest first, and you can erase it at any time with the
**Clear translation cache** button in the extension popup.

**Preferences — `chrome.storage.sync`.** Target language, source language,
display mode, selected engine, provider, model name, and custom endpoint address.
Because this is `sync` storage, Chrome replicates these settings across the
browsers where you are signed in. **API keys are not included.**

Uninstalling the extension deletes all of it.

## What the extension never does

- It does not collect, transmit, or sell personal information.
- It does not use analytics, telemetry, tracking pixels, or advertising.
- It does not read pages outside the Kobo web reader domains listed in its
  manifest (`read.kobobooks.com`, `reader.kobo.com`, `readnow.kobo.com`).
- It does not load or execute any remotely hosted code.

## Host permissions

The extension requests access to a translation endpoint only at the moment you
choose one, via a button in the popup. If you use a custom OpenAI-compatible
endpoint, it requests access to **that specific address only** — the broad
`https://*/*` entry in the manifest exists solely because a custom address cannot
be known in advance, and is never granted in full.

## Contact

Questions about this policy: chen3210g@gmail.com

Source code: https://github.com/iamsad5566/toolkit/tree/main/translate-plugin
