import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { getGamingAudioArgs, applyPocoAudioFix, getHyperOSChecklist } from '../lib/audio-fix.mjs';
import {
  enableWirelessFromUsb,
  connectWirelessDevice,
  pairWirelessDevice,
  disconnectWirelessDevice
} from '../lib/wireless.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');
const uiDir = __dirname;
const engineDir = join(rootDir, 'engine');

let activeMirrorProcess = null;

function getAdbBin() {
  return existsSync(join(engineDir, 'adb.exe')) ? join(engineDir, 'adb.exe') : 'adb';
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('Invalid JSON request body'));
      }
    });
    req.on('error', reject);
  });
}

export function getAdbDevices() {
  const adbBin = getAdbBin();
  try {
    const raw = execSync(`"${adbBin}" devices -l`, { encoding: 'utf8', timeout: 4000, windowsHide: true });
    const lines = raw.trim().split('\n').slice(1);
    const devices = [];
    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      if (parts.length >= 2 && parts[1] === 'device') {
        const serial = parts[0];
        const modelMatch = line.match(/model:(\S+)/);
        const deviceMatch = line.match(/device:(\S+)/);
        const model = modelMatch ? modelMatch[1].replace(/_/g, ' ') : (deviceMatch ? deviceMatch[1] : 'Android Device');
        const isPoco = /poco|2311drk|xiaomi/i.test(line);
        const isWireless = /^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(serial);
        devices.push({
          serial,
          model,
          isPoco,
          isWireless,
          raw: line
        });
      }
    }
    return devices;
  } catch (err) {
    return [];
  }
}

export async function handleApiRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers?.host || 'localhost'}`);
  const method = req.method;

  if (url.pathname === '/api/status' && method === 'GET') {
    const devices = getAdbDevices();
    const hasPoco = devices.some(d => d.isPoco);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      app: 'Nova Cast',
      version: '1.0.0',
      running: activeMirrorProcess !== null && !activeMirrorProcess.killed,
      devices,
      detectedPoco: hasPoco,
      gamingAudioFix: true,
      checklist: getHyperOSChecklist()
    }));
    return true;
  }

  if (url.pathname === '/api/devices' && method === 'GET') {
    const devices = getAdbDevices();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ devices }));
    return true;
  }

  if (url.pathname === '/api/fix-poco' && method === 'POST') {
    try {
      const parsed = await readJsonBody(req);
      const result = applyPocoAudioFix(getAdbBin(), parsed.serial || '');
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 500, { error: err.message });
    }
    return true;
  }

  if (url.pathname === '/api/launch' && method === 'POST') {
    try {
      const config = await readJsonBody(req);
      const devices = getAdbDevices();
      if (!config.serial && devices.length === 0) {
        sendJson(res, 400, { success: false, error: 'No device connected. Connect USB or Wi-Fi first.' });
        return true;
      }

      const engineDir2 = join(rootDir, 'engine');
      const exePath = existsSync(join(engineDir2, 'nova-cast.exe'))
        ? join(engineDir2, 'nova-cast.exe')
        : join(engineDir2, 'scrcpy.exe');

      const customArgs = getGamingAudioArgs({
        mode: config.mode || 'hyperos-gaming',
        fps: config.fps || 120,
        bitrate: config.bitrate || '16M',
        audioEnabled: config.audioEnabled !== false
      });

      const finalArgs = [
        '--window-title=Nova Cast',
        '--window-width=720',
        '--window-x=50',
        '--window-y=50',
        '--always-on-top',
        ...customArgs
      ];

      if (config.serial) {
        finalArgs.push('-s', config.serial);
      }

      if (activeMirrorProcess && !activeMirrorProcess.killed) {
        try { activeMirrorProcess.kill(); } catch {}
        await new Promise(r => setTimeout(r, 300));
      }

      let stderrBuf = '';
      const proc = spawn(exePath, finalArgs, {
        cwd: engineDir2,
        detached: false,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true
      });
      activeMirrorProcess = proc;

      proc.stderr.on('data', (chunk) => {
        if (stderrBuf.length < 2000) stderrBuf += chunk.toString();
      });

      proc.on('error', (err) => {
        stderrBuf += err.message;
        if (activeMirrorProcess === proc) activeMirrorProcess = null;
      });

      proc.on('exit', () => {
        if (activeMirrorProcess === proc) activeMirrorProcess = null;
      });

      // Wait briefly to catch immediate launch errors (bad flag, offline device, etc.)
      const earlyFailure = await new Promise((resolve) => {
        const timer = setTimeout(() => resolve(null), 700);
        proc.once('exit', (code) => {
          clearTimeout(timer);
          resolve({ code, stderr: stderrBuf.trim() });
        });
      });

      if (earlyFailure) {
        sendJson(res, 400, {
          success: false,
          error: earlyFailure.stderr || `Mirror process exited (code ${earlyFailure.code})`
        });
        return true;
      }

      sendJson(res, 200, { success: true, message: 'Nova Cast launched', args: finalArgs });
    } catch (err) {
      sendJson(res, 500, { success: false, error: err.message });
    }
    return true;
  }

  if (url.pathname === '/api/stop' && method === 'POST') {
    if (activeMirrorProcess && !activeMirrorProcess.killed) {
      try {
        activeMirrorProcess.kill();
      } catch (e) {}
      activeMirrorProcess = null;
    }
    sendJson(res, 200, { success: true, message: 'Nova Cast stopped' });
    return true;
  }

  if (url.pathname === '/api/wireless/connect' && method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const adbBin = getAdbBin();
      const result = body.endpoint
        ? connectWirelessDevice(adbBin, body.endpoint)
        : await enableWirelessFromUsb(adbBin, body.serial || '');
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { success: false, error: err.message });
    }
    return true;
  }

  if (url.pathname === '/api/wireless/pair' && method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const result = pairWirelessDevice(getAdbBin(), body.endpoint, body.code);
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { success: false, error: err.message });
    }
    return true;
  }

  if (url.pathname === '/api/wireless/disconnect' && method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const result = disconnectWirelessDevice(getAdbBin(), body.endpoint);
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { success: false, error: err.message });
    }
    return true;
  }

  return false;
}

export function startServer(port = 8920) {
  const server = createServer(async (req, res) => {
    // Handle API
    if (req.url.startsWith('/api/')) {
      const handled = await handleApiRequest(req, res);
      if (handled) return;
    }

    // Static files
    let filePath = join(uiDir, req.url === '/' ? 'index.html' : req.url);
    if (!existsSync(filePath)) {
      filePath = join(uiDir, 'index.html');
    }

    const ext = filePath.split('.').pop();
    const mimeTypes = {
      html: 'text/html; charset=utf-8',
      js: 'text/javascript; charset=utf-8',
      css: 'text/css; charset=utf-8',
      json: 'application/json'
    };

    try {
      const content = readFileSync(filePath);
      res.writeHead(200, {
        'Content-Type': mimeTypes[ext] || 'text/plain',
        'Cache-Control': 'no-store'
      });
      res.end(content);
    } catch (err) {
      res.writeHead(404);
      res.end('Not found');
    }
  });

  server.listen(port, () => {
    console.log(`[Nova Cast Control Center] Ready at http://localhost:${port}`);
  });

  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  startServer();
}
