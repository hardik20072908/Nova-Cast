import { existsSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');
const engineDir = join(rootDir, 'engine');

export function setupEngine() {
  console.log('[Nova Cast] Checking engine configuration...');
  if (!existsSync(engineDir)) {
    mkdirSync(engineDir, { recursive: true });
  }

  // Check if system has scrcpy or adb already
  const candidates = [
    'C:\\ProgramData\\chocolatey\\bin\\scrcpy.exe',
    'C:\\scrcpy\\scrcpy.exe',
    'C:\\tools\\scrcpy\\scrcpy.exe',
    join(process.env.LOCALAPPDATA || '', 'scrcpy', 'scrcpy.exe'),
    join(process.env.USERPROFILE || '', 'Downloads', 'scrcpy-win64', 'scrcpy.exe')
  ];

  let foundSourceDir = null;
  for (const c of candidates) {
    if (existsSync(c)) {
      foundSourceDir = dirname(c);
      console.log(`[Nova Cast] Found existing scrcpy source at: ${foundSourceDir}`);
      break;
    }
  }

  if (foundSourceDir) {
    console.log(`[Nova Cast] Linking binaries from ${foundSourceDir} to ${engineDir}...`);
    const files = readdirSync(foundSourceDir);
    for (const f of files) {
      const src = join(foundSourceDir, f);
      const dest = join(engineDir, f);
      if (!existsSync(dest)) {
        try {
          copyFileSync(src, dest);
        } catch (e) {
          console.warn(`[Nova Cast] Note: Could not copy ${f}: ${e.message}`);
        }
      }
    }
  }

  // Create branded nova-cast.exe from scrcpy.exe
  const scrcpyExe = join(engineDir, 'scrcpy.exe');
  const novaExe = join(engineDir, 'nova-cast.exe');
  if (existsSync(scrcpyExe) && !existsSync(novaExe)) {
    copyFileSync(scrcpyExe, novaExe);
    console.log('[Nova Cast] Created branded nova-cast.exe');
  }

  // Check server jar
  const scrcpyServer = join(engineDir, 'scrcpy-server');
  const novaServer = join(engineDir, 'nova-cast-server.jar');
  if (existsSync(scrcpyServer) && !existsSync(novaServer)) {
    copyFileSync(scrcpyServer, novaServer);
    console.log('[Nova Cast] Created branded nova-cast-server.jar');
  }

  console.log('[Nova Cast] Setup engine check complete.');
  return {
    engineDir,
    ready: existsSync(novaExe) || existsSync(scrcpyExe)
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  setupEngine();
}
