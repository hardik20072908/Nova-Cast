import { execFileSync } from 'node:child_process';

const SERIAL_RE = /^[a-zA-Z0-9._:-]{1,128}$/;

export function validateAdbSerial(serial) {
  if (!serial) return '';
  const trimmed = String(serial).trim();
  if (!SERIAL_RE.test(trimmed)) {
    throw new Error('Invalid ADB device serial');
  }
  return trimmed;
}

/**
 * Returns command-line flags for Nova Cast tailored for mobile gaming audio.
 * @param {Object} options
 * @param {string} [options.mode='hyperos-gaming'] - Audio mode: 'hyperos-gaming' | 'playback-dup' | 'mic-forward' | 'standard'
 * @param {number} [options.fps=120] - Poco X6 Pro high refresh rate (120Hz)
 * @param {string} [options.bitrate='16M'] - Video bitrate
 * @returns {string[]} Array of CLI arguments
 */
export function getGamingAudioArgs(options = {}) {
  const mode = options.mode || 'hyperos-gaming';
  const fps = options.fps || 60;
  const bitrate = options.bitrate || '8M';
  const maxSize = options.maxSize === undefined ? 1280 : Number(options.maxSize);
  const audioEnabled = options.audioEnabled !== false;

  const baseArgs = [
    `--max-fps=${fps}`,
    `--video-bit-rate=${bitrate}`
  ];
  if (maxSize > 0) {
    baseArgs.push(`--max-size=${maxSize}`);
  }

  if (!audioEnabled || mode === 'no-audio') {
    return [...baseArgs, '--no-audio'];
  }

  switch (mode) {
    case 'hyperos-gaming':
    case 'playback-dup':
      return [
        ...baseArgs,
        '--audio-source=playback',
        '--audio-dup',
        '--audio-buffer=50',
        '--audio-bit-rate=128K'
      ];
    case 'mic-forward':
      return [
        ...baseArgs,
        '--audio-source=mic',
        '--audio-buffer=50'
      ];
    case 'standard':
    default:
      return [
        ...baseArgs,
        '--audio-source=output',
        '--audio-buffer=50'
      ];
  }
}

/**
 * Returns shell commands to grant necessary permissions on Xiaomi HyperOS / Poco X6 Pro
 * for background internal audio capture and concurrent microphone usage.
 * @param {string} [serial] - Optional ADB device serial
 * @returns {string[]} Array of adb shell command strings
 */
export function getPocoPermissionCommands(serial) {
  const safeSerial = validateAdbSerial(serial);
  const target = safeSerial ? `-s ${safeSerial} ` : '';
  return [
    `adb ${target}shell cmd appops set com.android.shell RECORD_AUDIO allow`,
    `adb ${target}shell pm grant com.android.shell android.permission.RECORD_AUDIO`,
    `adb ${target}shell cmd appops set 2000 RECORD_AUDIO allow`,
    `adb ${target}shell settings put global op_voice_recording_half_second 0`
  ];
}

export function applyPocoAudioFix(adbPath = 'adb', serial = '') {
  const safeSerial = validateAdbSerial(serial);
  const targetArgs = safeSerial ? ['-s', safeSerial] : [];
  const argSets = [
    [...targetArgs, 'shell', 'cmd', 'appops', 'set', 'com.android.shell', 'RECORD_AUDIO', 'allow'],
    [...targetArgs, 'shell', 'pm', 'grant', 'com.android.shell', 'android.permission.RECORD_AUDIO'],
    [...targetArgs, 'shell', 'cmd', 'appops', 'set', '2000', 'RECORD_AUDIO', 'allow'],
    [...targetArgs, 'shell', 'settings', 'put', 'global', 'op_voice_recording_half_second', '0']
  ];
  const results = [];

  for (const args of argSets) {
    const cmd = `adb ${args.join(' ')}`;
    try {
      const output = execFileSync(adbPath, args, { encoding: 'utf8', timeout: 5000, windowsHide: true });
      results.push({ cmd, output: output.trim(), success: true });
    } catch (err) {
      results.push({ cmd, output: '', error: err.message, success: false });
    }
  }

  const success = results.some(r => r.success);
  return { success, results };
}

/**
 * Returns human-readable guide for Xiaomi HyperOS / Game Turbo audio configuration.
 */
export function getHyperOSChecklist() {
  return [
    {
      step: 1,
      title: "Disable Game Turbo Voice Changer Conflict",
      detail: "Open Game Turbo sidebar in BGMI/PUBG -> Ensure 'Voice Changer' is turned OFF. Voice changer creates an exclusive virtual sink that mutes submix capture."
    },
    {
      step: 2,
      title: "Enable USB Debugging (Security settings)",
      detail: "Settings -> Additional Settings -> Developer Options -> Enable 'USB Debugging (Security settings)' for simulated input and audio permissions."
    },
    {
      step: 3,
      title: "Audio Routing Profile",
      detail: "Launch Nova Cast with HyperOS Gaming Voice Mode (--audio-source=playback --audio-dup) to keep sound live on device and streamed to PC."
    }
  ];
}
