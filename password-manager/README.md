# 🔐 Password Generator & Manager

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

A cross-platform password generator and vault manager written in **Go** using the **Fyne v2 GUI framework**.

---

## 🌐 Supported Languages

* 🇺🇸 **English** (Default)
* 🇹🇼 **Traditional Chinese (繁體中文)**
* 🇯🇵 **Japanese (日本語)**

Language selection can be changed anytime under the **Settings** tab.

---

## 💾 Local Storage & Config Paths

By default, the application stores data and configuration in the working directory:
* **Vault Data File**: `vault.enc` (AES-256 encrypted password database)
* **Config File**: `config.json` (Stores language, encryption key, and storage settings)

---

## 🖥️ Cross-Platform Compatibility & OS Prerequisites

This application runs natively on macOS, Linux, and Windows. Fyne uses CGO for hardware-accelerated GUI graphics rendering.

### 🍎 macOS
* **System Requirements**: macOS 10.13 or newer.
* **Prerequisites**: Xcode Command Line Tools.
  ```bash
  xcode-select --install
  ```

### 🐧 Linux (Ubuntu / Debian / Fedora / Arch)
* **System Requirements**: Any modern Linux distribution with X11 or Wayland.
* **Prerequisites**: GCC and OpenGL/X11 development headers.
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
* **System Requirements**: Windows 10 / 11 (64-bit).
* **Prerequisites**: GCC compiler for CGO (e.g., MinGW-w64 or TDM-GCC).
  * Download and install MinGW-w64 from [MSYS2](https://www.msys2.org/) or [TDM-GCC](https://johannescone.github.io/tdm-gcc/).
  * Ensure `gcc.exe` is added to your system `PATH`.

---

## 🌟 Functional Overview

* **Password Generator**: Custom length (6–64 characters) and character sets (uppercase, lowercase, digits, symbols) with rating indicator.
* **Direct Save**: Instant save button on generator tab to add generated passwords directly to the vault.
* **Vault Storage**: AES-256 encrypted local file storage or remote database driver options.
* **Export / Import**: Manual backup export and import functionality.

---

## 🚀 Build & Execution

### Run from Source

```bash
cd password-manager
go run .
```

### Run Tests

```bash
go test ./...
```

### Build Binary

```bash
go build -o password-manager .
./password-manager
```
