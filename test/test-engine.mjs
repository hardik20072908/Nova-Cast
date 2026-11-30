import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');

export function testCoreEngine() {
  const launcherPath = join(rootDir, 'bin', 'nova-cast.bat');
  assert(existsSync(launcherPath), 'nova-cast.bat launcher must exist');
  
  const batContent = readFileSync(launcherPath, 'utf8');
  assert(batContent.includes('Nova Cast'), 'Launcher must contain Nova Cast branding');
  assert(batContent.includes('--window-title'), 'Launcher must configure Nova Cast window title');
  console.log('✓ Core engine branding test passed');
}

testCoreEngine();
