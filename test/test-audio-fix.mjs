import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { getGamingAudioArgs, getPocoPermissionCommands, validateAdbSerial } from '../lib/audio-fix.mjs';

export function testAudioFix() {
  const args = getGamingAudioArgs({ mode: 'hyperos-gaming' });
  assert(args.includes('--max-fps=60'), 'Default FPS must be 60 to reduce device heat');
  assert(args.includes('--video-bit-rate=8M'), 'Default bitrate must be 8M to reduce device heat');
  assert(args.includes('--max-size=1280'), 'Default max-size must cap resolution at 1280 to reduce heat');
  assert(args.includes('--audio-source=playback'), 'Must use playback audio source');
  assert(args.includes('--audio-dup'), 'Must support audio-dup to maintain local sound');
  assert(!args.includes('--no-audio-playback=false'), 'Must not pass invalid boolean value flag');

  const minBitrateArgs = getGamingAudioArgs({ bitrate: '6K' });
  assert(minBitrateArgs.includes('--video-bit-rate=6K'), 'Must pass 6K minimum video bitrate');

  const noAudioArgs = getGamingAudioArgs({ audioEnabled: false });
  assert(noAudioArgs.includes('--no-audio'), 'Must pass --no-audio when sound sending is off');
  assert(!noAudioArgs.some(a => a.startsWith('--audio-source=')), 'Must not pass --audio-source when sound is off');

  const uiHtml = readFileSync(new URL('../ui/index.html', import.meta.url), 'utf8');
  assert(uiHtml.includes('value="6K"'), 'UI must include 6 kbps (6K) minimum video bitrate option');
  
  const perms = getPocoPermissionCommands();
  assert(perms.some(cmd => cmd.includes('RECORD_AUDIO')), 'Must configure RECORD_AUDIO permission');
  assert(perms.some(cmd => cmd.includes('com.android.shell')), 'Must target com.android.shell');
  assert.strictEqual(validateAdbSerial('192.168.1.42:5555'), '192.168.1.42:5555');
  assert.throws(() => validateAdbSerial('abc;calc.exe'), /Invalid ADB device serial/);
  console.log('✓ Audio Fix module test passed');
}

testAudioFix();
