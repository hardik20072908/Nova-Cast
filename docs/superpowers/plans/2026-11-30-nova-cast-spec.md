# Nova Cast (scrcpy Replica + HyperOS Audio Fix) Specification

## 1. Overview & Objective
"Nova Cast" is a high-performance Android screen and audio mirroring tool for Windows, based on the open-source scrcpy technology, branded as **Nova Cast**.

In addition to full visual rebranding and an intuitive Control Center UI, Nova Cast specifically resolves the notorious Android 14 / Xiaomi HyperOS limitation on the **Poco X6 Pro** where opening an in-game microphone (e.g. BGMI, PUBG Mobile, Free Fire, COD Mobile) completely halts the sharing of:
1. In-game audio (sound effects, footsteps, gunshots)
2. Teammate incoming voice communication
3. Player outgoing microphone audio

## 2. Root Cause Analysis (Poco X6 Pro / Xiaomi HyperOS)
- **Audio Routing Mode Switch:** When a game turns on mic communication, Android activates `AudioManager.MODE_IN_COMMUNICATION`.
- **Submix Muting:** Under standard Android audio policy, `REMOTE_SUBMIX` (used by scrcpy's default `output` audio capture) is revoked or redirected to hardware earpiece/speaker, resulting in total silence on the mirrored PC stream.
- **AudioPlaybackCapture Usage Filter:** The default `AudioPlaybackCaptureConfiguration` in standard Android only matches `USAGE_MEDIA` and `USAGE_GAME`. When voice chat starts, the game audio and incoming voice stream shift to `USAGE_VOICE_COMMUNICATION`, which gets filtered out.
- **Concurrent Recording Conflict:** MIUI / HyperOS Game Turbo aggressively blocks simultaneous microphone access between background ADB services and the foreground game.

## 3. The Nova Cast Solution Architecture
### Component A: Core Rebranding
- Binary renamed to `nova-cast.exe` and `nova-cast-server.jar`.
- Default window title set to `Nova Cast - [Device Name]`.
- Custom CLI wrapper (`nova-cast.bat` / `nova-cast-cli.exe`) with preset flags optimized for mobile gaming.

### Component B: HyperOS Gaming Audio Fix Engine
1. **Audio Source Profile Switching:**
   - **Mode 1 (Patched Playback + Communication Capture):** Captures both media and `USAGE_VOICE_COMMUNICATION` with dual-playback (`--audio-source=playback --audio-dup`).
   - **Mode 2 (AOA / Hardware Direct Audio):** Uses USB Android Open Accessory protocol for direct PCM hardware streaming, unaffected by Android submix policy.
   - **Mode 3 (Integrated Teammate & Mic Bridge):** PC microphone passthrough + phone dual playback routing, giving players seamless communication with teammates while OBS / stream captures full game audio + voice chat.
2. **Poco X6 Pro ADB Privileged Permissions:**
   - Scripted ADB permission granting:
     `adb shell cmd appops set com.genymobile.scrcpy RECORD_AUDIO allow`
     `adb shell pm grant com.genymobile.scrcpy android.permission.RECORD_AUDIO`
   - Xiaomi Game Turbo conflict detection: automatically alerts and disables conflicting Game Turbo voice effects that hijack the audio submix.

### Component C: Nova Cast Control Center UI
- Built with modern responsive UI tokens (dark mode, cyberpunk / gaming aesthetic, high contrast, WCAG accessible).
- One-click launch and real-time device discovery for Poco X6 Pro.
- Presets:
  - **Esports Gaming (1080p, 120 FPS for Poco X6 Pro 120Hz display, 16 Mbps, Low Latency, Gaming Audio Fix enabled)**
  - **Ultra Quality (Original Res, 60 FPS, 24 Mbps)**
  - **Battery Saver (720p, 60 FPS, 8 Mbps)**
- Interactive audio diagnostics testing tool to verify game audio, teammate voice, and microphone before entering matches.
