# 📖 Kobo 雙語對照閱讀器 (translate-plugin)

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

![Kobo Bilingual Reader Banner](assets/thumbnail.jpg)

一個 Chrome (Manifest V3) 擴充功能，在 **Kobo 網頁閱讀器**上加入即時雙語對照，讓外文書可以中外文並排閱讀。

不需要 API 金鑰、不需要開通付費帳戶。優先使用 **Chrome 內建的裝置端翻譯模型**（完全離線、無配額），僅在模型不可用時才退回 Google 的免驗證端點。

## ✨ 功能

- **裝置端翻譯優先** —— 使用 Chrome 內建的 Translator API，模型下載後完全在本機執行：不連網、沒有配額、不會被限流。
- **網路備援** —— 本機模型不支援該語言對時，自動改用 `translate.googleapis.com`（再失敗則用 `clients5.google.com`）。
- **只翻當前頁** —— Kobo 把一整章鋪成數萬 px 寬的長軌，腳本用段落座標算出它是否在當前畫面，只翻這一頁與前後各一屏，而不是整章。
- **永久快取** —— 網路引擎的譯文以「原文 + 目標語言」為鍵存進 `chrome.storage.local`；本機引擎另有記憶體快取。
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
| 翻譯引擎 | 自動 / 僅本機 / 僅 Google | 「自動」會優先用本機模型，不可用時才連網。 |

彈出視窗會顯示目前語言對的本機模型狀態。若顯示「尚未下載」，點**下載本機翻譯模型** —— Chrome 需要一次使用者點擊才允許下載模型，這是內容腳本無法自行完成的。

## ⚠️ 已知限制

- **會影響分頁。** Kobo 用 CSS 多欄排版分頁，在段落下方插入譯文（`below` 模式）會把文字擠到後面的頁面，頁數與閱讀進度會偏移。若希望完全不動 Kobo 的版面，請改用 `hover` 模式。
- **本機模型需要 Chrome 138 以上**，且僅支援部分語言對。彈出視窗會顯示 `availability` 狀態；不支援時會自動退回網路引擎。
- **網路引擎會被封鎖。** `translate_a/single` 並非官方公開 API，不在 Google 服務條款的許可範圍內。請求量一大，Google 會以 302 導向 `google.com/sorry/` 的圖形驗證頁封鎖該 IP（注意：不是 429）。擴充功能會辨識這個重導向並**全域停止連網 10 分鐘**，因為繼續請求只會延長封鎖。整本書規模的翻譯請務必使用本機模型。
- **跨來源框架。** 若 Kobo 日後改用 manifest 未涵蓋的跨來源框架提供書本內容，腳本將無法進入。屆時把該網域加進 `content_scripts.matches` 與 `host_permissions` 即可。

## 🔍 疑難排解

`tools/` 內有兩個可直接貼進 DevTools console 的診斷腳本：

- `diagnose.js` —— 走遍整個 frame 樹，回報每一章的段落數、翻譯狀態（`done` / `failed` / `pending`）、使用的引擎，並重播 tick 的每一層過濾條件。
- `check-builtin-ai.js` —— 檢查 Chrome 內建翻譯模型是否可用，並實際翻一句話驗證。

## 🏗 專案結構

```
translate-plugin/
├── manifest.json
├── src/
│   ├── background.js    Service worker：網路引擎、快取、限流冷卻
│   ├── translator.js    Google 端點封裝、備援串接、封鎖偵測
│   ├── content.js       本機翻譯引擎、frame 排程、譯文渲染、浮層
│   ├── popup.html
│   └── popup.js
└── tools/
    ├── diagnose.js          frame 樹與 tick 過濾診斷
    └── check-builtin-ai.js  本機模型可用性檢查
```

兩個引擎刻意放在不同層級：

- **本機模型放在 content script。** MV3 的 service worker 隨時會被回收，那會丟掉已載入的模型，也會讓進行中的請求永遠得不到回應。頂層 frame 的內容腳本則長駐。
- **網路請求放在 service worker。** 從 content script 發出的 `fetch` 會受宿主頁面的 CSP 限制，而 service worker 的請求由 `host_permissions` 管轄。

## 📄 授權

MIT —— 見專案根目錄的 [LICENSE](../LICENSE)。
