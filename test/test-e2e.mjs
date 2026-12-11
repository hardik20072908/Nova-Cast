import assert from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');

export function testE2E() {
  const launcherPath = join(rootDir, 'nova-cast-launcher.bat');
  assert(existsSync(launcherPath), 'Main launcher must exist');
  
  const launcher = readFileSync(launcherPath, 'utf8');
  assert(launcher.includes('Nova Cast'), 'Launcher must contain Nova Cast title');
  
  const readmePath = join(rootDir, 'README.md');
  assert(existsSync(readmePath), 'Documentation must exist');

  assert(existsSync(join(rootDir, 'LICENSE')), 'Apache-2.0 LICENSE must exist');
  assert(existsSync(join(rootDir, 'ui', 'logo.png')), 'App logo PNG must exist');
  assert(existsSync(join(rootDir, 'ui', 'logo.ico')), 'Desktop icon ICO must exist');
  assert(existsSync(join(rootDir, 'Install-Desktop-Shortcut.bat')), 'Desktop shortcut installer must exist');
  assert(existsSync(join(rootDir, 'bin', 'nova-cast-app.vbs')), 'Zero-terminal VBS launcher must exist');
  assert(existsSync(join(rootDir, 'bin', 'launch-app.ps1')), 'Desktop app PowerShell launcher must exist');
  
  const readme = readFileSync(readmePath, 'utf8');
  assert(readme.includes('Poco X6 Pro'), 'README must provide Poco X6 Pro setup instructions');
  assert(readme.includes('An App By Hardik'), 'README must include attribution');

  for (const rel of ['bin/download-engine.ps1', 'bin/update-shortcut.ps1', 'bin/launch-app.ps1', 'ui/server.mjs', 'README.md']) {
    const content = readFileSync(join(rootDir, rel), 'utf8');
    assert(!content.includes('C:\\Users\\nova'), `${rel} must not contain hardcoded local user paths`);
  }
  
  console.log('✓ E2E launcher and documentation verification passed');
}

testE2E();
