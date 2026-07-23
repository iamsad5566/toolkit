# 🔐 密碼生成與管理器 (Password Generator & Manager)

[繁體中文](README.zh-TW.md) | [English](README.md) | [日本語](README.ja.md)

這是一個採用 **Go 語言** 與 **Fyne v2 視窗框架** 開發的跨平台密碼生成與管理器。

---

## 🌐 介面支援語言

* 🇺🇸 **英文 (English)** - 預設
* 🇹🇼 **繁體中文 (Traditional Chinese)**
* 🇯🇵 **日文 (Japanese)**

軟體可隨時於「系統設定 (Settings)」頁籤中切換顯示語言。

---

## 💾 地端檔案存放路徑

預設情況下，應用程式的資料與設定檔會存放在專案執行目錄中：
* **密碼庫資料檔**：`vault.enc`（AES-256 加密儲存檔）
* **組態設定檔**：`config.json`（存放語言設定、加密金鑰與資料庫連線參數）

---

## 🖥️ 跨平台作業系統支援與前置需求

本軟體支援 macOS、Linux 與 Windows 三大作業系統。由於 GUI 框架 Fyne 採用 CGO 進行硬體加速繪圖，各平台前置環境說明如下：

### 🍎 macOS
* **作業系統需求**：macOS 10.13 或更新版本。
* **前置工具**：需要安裝 Xcode Command Line Tools。
  ```bash
  xcode-select --install
  ```

### 🐧 Linux (Ubuntu / Debian / Fedora / Arch)
* **作業系統需求**：支援 X11 或 Wayland 的 Linux 發行版。
* **前置工具**：需要安裝 GCC 與 OpenGL/X11 開發庫。
  * **Ubuntu / Debian**：
    ```bash
    sudo apt update && sudo apt install -y build-essential libgl1-mesa-dev xorg-dev
    ```
  * **Fedora**：
    ```bash
    sudo dnf install @development-tools libX11-devel libXcursor-devel libXrandr-devel libXinerama-devel mesa-libGL-devel
    ```
  * **Arch Linux**：
    ```bash
    sudo pacman -S --needed base-devel libx11 libxcursor libxrandr libxinerama mesa
    ```

### 🪟 Windows
* **作業系統需求**：Windows 10 / 11 (64-bit)。
* **前置工具**：編譯需要 GCC 環境（如 MinGW-w64 或 TDM-GCC）。
  * 可透過 [MSYS2](https://www.msys2.org/) 或 [TDM-GCC](https://johannescone.github.io/tdm-gcc/) 安裝。
  * 安裝後請確保 `gcc.exe` 已加入系統環境變數 `PATH` 中。

---

## 🌟 功能概要

* **密碼生成器**：支援自訂長度 (6~64位) 及字元組合，附帶強度評估。
* **生成頁面一鍵儲存**：生成密碼後可直接點擊「儲存至密碼庫」輸入標籤儲存。
* **雙模式儲存**：支援單機 AES-256 加密檔與遠端資料庫驅動設定。
* **匯出與匯入**：提供備份檔匯出與復原載入功能。

---

## 🚀 建置與執行

### 從原始碼執行

```bash
cd password-manager
go run .
```

### 執行測試

```bash
go test ./...
```

### 編譯執行檔

```bash
go build -o password-manager .
./password-manager
```
