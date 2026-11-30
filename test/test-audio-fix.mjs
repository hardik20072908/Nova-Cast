import assert from 'node:assert';
import { getGamingAudioArgs, getPocoPermissionCommands } from '../lib/audio-fix.mjs';

export function testAudioFix() {
  const args = getGamingAudioArgs({ mode: 'hyperos-gaming' });
  assert(args.includes('--audio-source=playback'), 'Must use playback audio source');
  assert(args.includes('--audio-dup'), 'Must support audio-dup to maintain local sound');
  
  const perms = getPocoPermissionCommands();
  assert(perms.some(cmd => cmd.includes('RECORD_AUDIO')), 'Must configure RECORD_AUDIO permission');
  assert(perms.some(cmd => cmd.includes('com.android.shell')), 'Must target com.android.shell');
  console.log('✓ Audio Fix module test passed');
}

testAudioFix();
