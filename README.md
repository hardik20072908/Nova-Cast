# Nova Cast 🚀

**Nova Cast** is a high-performance Android screen and audio mirroring tool for Windows, based on the proven, low-latency architecture of Genymobile's scrcpy, fully branded as **Nova Cast**.

Nova Cast includes a specialized **HyperOS / Poco X6 Pro Gaming Voice Fix** engineered specifically to resolve the notorious Android audio drop issue during mobile esports (BGMI, PUBG Mobile, Free Fire, Call of Duty Mobile).

---

## 🎮 The Poco X6 Pro Voice Chat Issue & How Nova Cast Fixes It

### The Problem
When playing games on Xiaomi HyperOS (Poco X6 Pro) with original scrcpy:
1. As soon as you unmute your in-game microphone to talk with teammates, Android switches into **`MODE_IN_COMMUNICATION`** (telephony / VoIP mode).
2. Android's audio policy manager immediately revokes the default `REMOTE_SUBMIX` audio capture channel.
3. Default `AudioPlaybackCapture` ignores VoIP channels (`USAGE_VOICE_COMMUNICATION`), cutting off **in-game sound (footsteps/gunshots)**, **teammates' voices**, and muting your PC stream audio.

### The Nova Cast Solution
Nova Cast solves this through a multi-tiered approach:
1. **Dual-Stream Playback Capture (`--audio-source=playback --audio-dup`)**:
   Instead of capturing the unstable global submix, Nova Cast hooks into the audio playback pipeline and maintains local audio on the phone while duplicating it directly to the PC stream.
2. **Poco X6 Pro ADB Privileged Permissions (`RECORD_AUDIO` & `CAPTURE_AUDIO_OUTPUT`)**:
   Nova Cast provides automated shell commands (`fix-poco-audio.bat`) that grant the mirroring server background audio recording and output capture privileges so Xiaomi's permission manager does not silence background capture when the game claims foreground microphone priority.
3. **Poco X6 Pro 120Hz Esports Tuning**:
   Pre-configured 120 FPS high refresh rate with hardware-accelerated H.264/H.265 streaming tuned for the MediaTek Dimensity 8300 Ultra chipset.

---

## ⚡ Quick Start

### 1. Requirements
- **Windows 10 / 11 (64-bit)**
- **Poco X6 Pro** (or any Android 10+ device) with **Developer Options** and **USB Debugging** enabled.
- **Node.js v18+** (for Control Center GUI).

### 2. Launching Nova Cast
Double-click `nova-cast-launcher.bat` in the root folder:

```
[1] Open Nova Cast Control Center (Modern Web Dashboard)
[2] Quick Launch 120Hz Esports Mode (In-Game + Voice Chat)
[3] Apply Poco X6 Pro HyperOS Audio Permission Fix
[4] Quick Launch Standard Mirroring
```

Select **Option 1** to open the Control Center in your browser (`http://localhost:8920`), or **Option 2** for instant 120Hz mirroring.

---

## 📱 Poco X6 Pro Setup Checklist

To guarantee zero audio drops during matches:

1. **Enable USB Debugging & Security Settings**:
   - Go to `Settings` -> `About phone` -> Tap **OS version** 7 times to unlock Developer options.
   - Go to `Additional settings` -> `Developer options`.
   - Enable:
     - **USB debugging**
     - **Install via USB**
     - **USB debugging (Security settings)** (Requires Xiaomi account confirmation)

2. **Disable Game Turbo Voice Changer**:
   - Open your game (e.g. BGMI / PUBG).
   - Swipe out the **Game Turbo** sidebar.
   - Ensure the **Voice Changer** feature is turned **OFF**. (The Xiaomi voice changer creates an exclusive virtual audio sink that intercepts voice chat and blocks PC capture).

3. **Apply Nova Cast Permissions (One Time)**:
   - Run `bin/fix-poco-audio.bat` or click **"⚡ Apply Audio Fix"** in the Control Center.
   - This sets `appops set com.genymobile.scrcpy RECORD_AUDIO allow`.

---

## 🖥️ Nova Cast Control Center GUI

The Control Center provides an esports-oriented dark-mode dashboard:
- **Device Status Indicator**: Automatically detects your connected Poco X6 Pro.
- **HyperOS Gaming Voice Mode Switch**: One-click toggle that engages `--audio-source=playback --audio-dup`.
- **Display Presets**:
  - `120Hz Esports Gaming`: 1080p, 120 FPS, 16 Mbps, Low Latency buffer (50ms).
  - `60Hz Balanced`: 1080p, 60 FPS, 12 Mbps.
  - `Ultra Quality`: Original Res, 60 FPS, 24 Mbps.
- **Activity Console**: Real-time diagnostic and connection log.

---

## 🛠️ CLI Direct Usage

You can also run Nova Cast directly from the command line:

```bash
# 120Hz Gaming Mode with HyperOS Voice Chat Audio Fix
bin\nova-cast.bat --max-fps=120 --video-bit-rate=16M --audio-source=playback --audio-dup --audio-buffer=50

# Standard Mirroring
bin\nova-cast.bat
```

---

## 📄 License
Based on scrcpy by Genymobile, licensed under Apache 2.0.
Nova Cast enhancements and Control Center are provided under Apache 2.0.
