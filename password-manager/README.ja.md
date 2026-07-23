# 🔐 パスワード生成・管理ツール (Password Generator & Manager)

[日本語](README.ja.md) | [English](README.md) | [繁體中文](README.zh-TW.md)

**Go 言語** と **Fyne v2 GUI フレームワーク** を使用して開発された、クロスプラットフォーム対応のパスワード生成・管理ツールです。

---

## 🌐 対応言語

* 🇺🇸 **英語 (English)** - デフォルト
* 🇹🇼 **繁体字中国語 (Traditional Chinese)**
* 🇯🇵 **日本語 (Japanese)**

設定画面からいつでも表示言語を変更できます。

---

## 💾 ローカルファイルの保存パス

アプリのデータと設定ファイルは実行ディレクトリに保存されます：
* **保管庫データファイル**: `vault.enc` (AES-256 暗号化ファイル)
* **設定ファイル**: `config.json` (言語設定、暗号化キー、DB接続設定)

---

## 🖥️ 対応 OS と事前環境準備

macOS、Linux、Windows に対応しています。Fyne 描画に CGO を使用するため、環境別の事前準備は以下の通りです：

### 🍎 macOS
* **OS要件**: macOS 10.13 以降
* **必要ツール**: Xcode Command Line Tools
  ```bash
  xcode-select --install
  ```

### 🐧 Linux (Ubuntu / Debian / Fedora / Arch)
* **OS要件**: X11 または Wayland 対応 Linux
* **必要ツール**: GCC および OpenGL/X11 開発用ライブラリ
  * **Ubuntu / Debian**:
    ```bash
    sudo apt update && sudo apt install -y build-essential libgl1-mesa-dev xorg-dev
    ```
  * **Fedora**:
    ```bash
    sudo dnf install @development-tools libX11-devel libXcursor-devel libXrandr-devel libXinerama-devel mesa-libGL-devel
    ```
  * **Arch Linux**:
    ```bash
    sudo pacman -S --needed base-devel libx11 libxcursor libxrandr libxinerama mesa
    ```

### 🪟 Windows
* **OS要件**: Windows 10 / 11 (64-bit)
* **必要ツール**: CGO コンパイル用 GCC (MinGW-w64 または TDM-GCC)
  * [MSYS2](https://www.msys2.org/) や [TDM-GCC](https://johannescone.github.io/tdm-gcc/) よりインストール。
  * `gcc.exe` が環境変数 `PATH` に通っていることを確認してください。

---

## 🌟 機能概要

* **パスワード生成**: 長さ指定 (6〜64文字) および文字種指定と強度評価。
* **生成画面からの直接保存**: ワンクリックで保管庫に保存。
* **デュアル保存**: ローカル AES-256 ファイルまたはリモート DB 設定。
* **出力・読み込み**: 暗号化バックアップファイルの保存および復元。

---

## 🚀 ビルドと実行

### 実行

```bash
cd password-manager
go run .
```

### テスト

```bash
go test ./...
```

### ビルド

```bash
go build -o password-manager .
./password-manager
```
