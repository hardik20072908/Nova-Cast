# Nova Cast

**An App By Hardik**

Nova Cast is a zero-terminal Windows desktop app for high-FPS Android screen mirroring and audio streaming, built on top of [Genymobile scrcpy](https://github.com/Genymobile/scrcpy) with a redesigned Light/Dark control deck, 1-click Wireless Cast, Sound On/Off toggle, and an automated **Xiaomi HyperOS / Poco X6 Pro In-Game Voice Chat Audio Fix**.

---

## Features

- **Zero-Terminal Desktop App:** Opens directly as a standalone Windows app window (no CMD popup).
- **Dribbble-Inspired Light & Dark Mode:** Clean flat UI with theme switching saved across sessions.
- **USB & Wireless Wi-Fi Casting:**
  - 1-click **Switch USB to Wi-Fi** (`adb tcpip 5555`).
  - Direct **IP:Port** connection and **Android 11+ Wireless Debugging Pairing**.
  - Built-in `?` **Step-by-Step Setup Guide** inside the app.
- **Poco X6 Pro / HyperOS Gaming Voice Fix:**
  - Uses dual-stream playback capture (`--audio-source=playback --audio-dup`) + ADB shell permissions so **game audio**, **teammate voice**, and **microphone** stay active in BGMI, PUBG Mobile, Free Fire, and CODM.
- **Flexible Quality & Sound Controls:**
  - **60 / 90 / 120 FPS** refresh rates.
  - **6 kbps (`6K`) to 24 Mbps (`24M`)** video bitrates.
  - **Send Sound to PC (On/Off)** live toggle (`--no-audio` screen-only mode).

---

## Quick Start (Release ZIP — No Setup Needed)

1. Download **`NovaCast-v2.0-Win64.zip`** from Releases and extract it anywhere (e.g. `D:\NovaCast`).
2. *(Optional)* Double-click **`Install-Desktop-Shortcut.bat`** to place a **Nova Cast** icon on your Desktop.
3. Double-click **`nova-cast-launcher.bat`** (or the Desktop **Nova Cast** shortcut) to open the app.
4. Connect your phone via USB (with **USB Debugging** enabled) or use the **Wireless Wi-Fi** tab (`?` for step-by-step instructions), then click **Start Mirroring**.

---

## Running from Source (GitHub Clone)

1. Install **Node.js 18+** on Windows 10/11 (with Microsoft Edge or Chrome installed).
2. Clone this repository:
   ```powershell
   git clone https://github.com/<your-username>/nova-cast.git
   cd nova-cast
   ```
3. Double-click **`nova-cast-launcher.bat`** (or run `bin\download-engine.ps1` once) — on first launch it automatically downloads the official `scrcpy-win64` + `adb` runtime into `engine/`.

---

## Poco X6 Pro / Xiaomi HyperOS Checklist

1. Enable **USB debugging**, **Install via USB**, and **USB debugging (Security settings)** in **Developer options**.
2. In-game **Game Turbo** sidebar → turn **Voice Changer OFF** (it hijacks the audio submix).
3. Click **Apply Audio Fix** inside Nova Cast once after plugging in via USB.

---

## License & Attribution

Licensed under the **Apache License 2.0** — see [LICENSE](LICENSE).
Built using [Genymobile/scrcpy](https://github.com/Genymobile/scrcpy) (Apache-2.0).
