# 📖 Kobo 雙語對照閱讀器 (translate-plugin)

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

![Kobo Bilingual Reader Banner](assets/thumbnail.jpg)

一個 Chrome (Manifest V3) 擴充功能，在 **Kobo 網頁閱讀器**上加入即時雙語對照，讓外文書可以中外文並排閱讀。

提供三種翻譯引擎：**Chrome 內建裝置端模型**（免費離線）、**雲端 LLM**（自備 API key，文學品質最佳）、以及 **Ollama**（本機大模型）。

## ✨ 功能

- **三種引擎** —— Chrome 內建裝置端模型、雲端 LLM（Anthropic / OpenAI / Gemini / OpenAI 相容端點）、Ollama 本機模型。「自動」會先試內建模型，失敗時退回你設定好的 LLM。
- **LLM 批次翻譯** —— LLM 引擎會把畫面上的段落合併成單次請求（雲端 API 每次 2 段，Ollama 每次 6 段），因此模型看得到上下文，代名詞、人名與語氣不會逐段漂移，同時省下重複的 system prompt token。
- **金鑰只存本機** —— API key 存在 `chrome.storage.local`，不會經由 `storage.sync` 同步到 Google 帳號。
- **只翻當前頁** —— Kobo 把一整章鋪成數萬 px 寬的長軌，腳本用段落座標算出它是否在當前畫面，只翻這一頁與前後各一屏，而不是整章。
- **永久快取** —— LLM 譯文以「原文 + 目標語言 + 引擎」為鍵存進 `chrome.storage.local`，上限 4000 筆、最舊的先淘汰，避免讀到一半靜默塞爆 10MB 配額。本機引擎另有記憶體快取。
- **三種對照方式** —— 譯文置於段落下方、滑鼠停留浮層（不動 Kobo 排版）、或直接取代原文。
- **支援 iframe** —— Kobo 把每一章渲染在各自的 blob: iframe 中；腳本從最上層文件遞迴進入同源子框架，並判斷哪一章正顯示在畫面上。
- **不會卡死** —— 逾時的請求與失敗的段落都會被回收重試，服務中斷不會在章節裡留下永久的空洞。

## 📦 安裝與打包

### 1. 開發者載入 (Unpacked)
1. 開啟 `chrome://extensions`。
2. 開啟右上角的**開發人員模式**。
3. 點**載入未封裝項目**，選擇 `translate-plugin` 資料夾。
4. 到 <https://read.kobobooks.com> 打開一本書，再點擴充功能圖示設定語言與對照方式。

### 2. 打包為二進位檔 (.zip / .crx)
- **方法 A：命令行打包成 .zip** (適用於分享壓縮檔或上架 Chrome Web Store)：
  ```bash
  cd translate-plugin
  npm run pack
  # 或使用 zip 指令：zip -r translate-plugin.zip manifest.json src assets
  ```
- **方法 B：Chrome 內建打包成 .crx** (適用於產生離線套件)：
  1. 開啟 `chrome://extensions` 並啟用「開發人員模式」。
  2. 點擊左上方 **打包擴充功能 (Pack extension)**。
  3. 選擇 `translate-plugin` 資料夾，即可生成 `.crx` 檔與 `.pem` 密鑰。

## ⚙️ 設定項目

| 設定 | 可選值 | 說明 |
| :--- | :--- | :--- |
| 啟用 | 開 / 關 | 關閉時會直接清掉已渲染的譯文，不需重新整理。 |
| 譯文語言 | zh-TW / ja / en | 變更後會重載分頁，讓所有段落重新翻譯。 |
| 原文語言 | 自動偵測 + 常見語言 | 一般情況用「自動偵測」即可。 |
| 對照方式 | 下方 / 停留 / 取代 | 請留意下方的限制說明。 |
| 翻譯引擎 | 自動 / 內建模型 / 雲端 LLM / Ollama | 選擇後會展開該引擎的設定區塊；「自動」會展開雲端 LLM 區塊，因為那是它的後備。 |
| 供應商 | Anthropic / OpenAI / Gemini / OpenAI 相容 | 僅「雲端 LLM」時顯示；切換時會自動帶入該供應商的預設模型。 |

彈出視窗會顯示**實際使用中**語言對的本機模型狀態。若顯示「尚未下載」，點**下載本機翻譯模型** —— Chrome 需要一次使用者點擊才允許下載模型，這是內容腳本無法自行完成的。

原文語言設為「自動偵測」時，彈出視窗會向開啟中的閱讀器分頁查詢實際偵測到的語言，因此請**先開啟書本頁面再開彈出視窗**，否則它無從得知該下載哪一組模型。也可以直接指定原文語言來略過偵測。

## 🤖 雲端 LLM 與 Ollama

| 供應商 | 預設模型 | 備註 |
| :--- | :--- | :--- |
| Anthropic | `claude-sonnet-5` | 自動加上 `anthropic-dangerous-direct-browser-access` 標頭 —— 少了它會在 CORS 階段就被擋下。 |
| OpenAI | `gpt-4o-mini` | 使用 `response_format` 的 json_schema 模式。 |
| Gemini | `gemini-2.0-flash` | 使用 `responseSchema`。 |
| OpenAI 相容 | （自填） | 填入 `baseUrl` 即可接 DeepSeek、Groq、vLLM 等。 |
| Ollama | 由清單選擇 | 免金鑰。模型清單由 `/api/tags` 讀取，不需自行輸入。需設定 `OLLAMA_ORIGINS`（見下）。 |

**權限**：自訂端點無法事先寫進 manifest，因此改用 `optional_host_permissions` 在執行期請求。選好引擎後，若彈出視窗顯示「尚未取得存取權限」，點**授予網路存取權限** —— Chrome 要求這個請求必須由點擊觸發。接著點**測試連線**確認金鑰與模型都正確。

**Ollama 的 CORS 設定**：Ollama 預設只接受本機來源，擴充功能的 `chrome-extension://` 來源會被拒。啟動前設定：

```bash
OLLAMA_ORIGINS='chrome-extension://*' ollama serve
```

（macOS 以 app 形式執行時：`launchctl setenv OLLAMA_ORIGINS 'chrome-extension://*'` 後重啟 Ollama。）

## ⚠️ 已知限制

- **會影響分頁。** Kobo 用 CSS 多欄排版分頁，而且頁數是章節載入時量一次就記住。在段落下方插入譯文（`below` 模式）會把章節撐長，多出來的欄位確實存在，卻落在閱讀器認知的最後一頁之外 —— 章節後段因此讀不到。目前有兩層緩解：載入中的佔位會先預留譯文大概需要的高度，讓每段只重排一次而不是兩次；欄數一旦跨過整頁邊界，就請閱讀器重新量一次（實際改動章節 frame 的尺寸，再補一個 `resize` 事件）。若你的閱讀器版本兩個訊號都不理會，可在彈出視窗按**重新計算章節頁數**，或改用完全不動版面的 `hover` 模式。
- **本機模型需要 Chrome 138 以上**，且僅支援部分語言對。彈出視窗會顯示 `availability` 狀態；在「自動」模式下，不支援的語言對會退回你設定好的 LLM。
- **LLM 引擎會產生費用。** 批次翻譯已大幅降低 token 用量，但整本書仍是實際成本 —— 開始前請先用「測試連線」確認模型名稱正確，避免因打錯字而反覆失敗重試。
- **LLM 引擎較慢。** 每批約需數秒，因此譯文是一批一批出現，而非逐段即時浮現。
- **小型 Ollama 模型做不了這件事。** 3B 模型要同時維持 JSON 結構又要產出文學散文；`llama3.2:3b` 尤其嚴重，多數呼叫會回傳空白譯文。實測 `qwen2.5:3b` 是最小可穩定運作的選擇。開始讀之前請先按「測試連線」。
- **跨來源框架。** 若 Kobo 日後改用 manifest 未涵蓋的跨來源框架提供書本內容，腳本將無法進入。屆時把該網域加進 `content_scripts.matches` 與 `host_permissions` 即可。

## 🔍 疑難排解

`tools/` 內有三個可直接貼進 DevTools console 的診斷腳本：

- `diagnose.js` —— 走遍整個 frame 樹，回報每一章的段落數、翻譯狀態（`done` / `failed` / `pending`）、使用的引擎，並重播 tick 的每一層過濾條件。
- `check-builtin-ai.js` —— 檢查 Chrome 內建翻譯模型是否可用，並實際翻一句話驗證。
- `pagination-probe.js` —— 回報每個顯示中的章節實際佔了幾欄，並提供 `kbrNudge()` 手動要求閱讀器重新分頁。`below` 模式下章節後段消失時用它。

## 🏗 專案結構

```
translate-plugin/
├── manifest.json
├── src/
│   ├── background.js    Service worker：引擎選擇、快取、訊息路由
│   ├── llm.js           雲端 LLM 與 Ollama 的供應商轉接層
│   ├── batcher.js       將逐段請求合併成單次 LLM 呼叫
│   ├── content.js       本機翻譯引擎、frame 排程、譯文渲染、浮層
│   ├── popup.html
│   └── popup.js
└── tools/
    ├── diagnose.js          frame 樹與 tick 過濾診斷
    ├── check-builtin-ai.js  本機模型可用性檢查
    └── pagination-probe.js  實際欄數 vs. 閱讀器記住的頁數
```

兩個引擎刻意放在不同層級：

- **本機模型放在 content script。** MV3 的 service worker 隨時會被回收，那會丟掉已載入的模型，也會讓進行中的請求永遠得不到回應。頂層 frame 的內容腳本則長駐。
- **網路請求放在 service worker。** 從 content script 發出的 `fetch` 會受宿主頁面的 CSP 限制，而 service worker 的請求由 `host_permissions` 管轄。這也讓 API 金鑰完全不會進入網頁所在的行程。
- **批次層放在 service worker。** content script 維持「每段一個請求」的介面不變；合併與分派都在背景完成，因此各引擎共用同一條呼叫路徑。

## 📄 授權

MIT —— 見專案根目錄的 [LICENSE](../LICENSE)。
