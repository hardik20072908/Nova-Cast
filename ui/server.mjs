import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execFileSync } from 'node:child_process';
import { getGamingAudioArgs, applyPocoAudioFix, getHyperOSChecklist, validateAdbSerial } from '../lib/audio-fix.mjs';
import {
  enableWirelessFromUsb,
  connectWirelessDevice,
  pairWirelessDevice,
  disconnectWirelessDevice,
  discoverWirelessDevices,
  healAdb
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

const deviceNameCache = new Map();

function getDeviceDisplayName(adbBin, serial, fallbackModel) {
  if (deviceNameCache.has(serial)) return deviceNameCache.get(serial);
  let name = fallbackModel;
  try {
    const out = execFileSync(
      adbBin,
      ['-s', serial, 'shell', 'getprop', 'ro.product.marketname'],
      { encoding: 'utf8', timeout: 1200, windowsHide: true }
    ).trim();
    if (out) name = out;
  } catch {
    // Keep fallback model name if getprop times out
  }
  deviceNameCache.set(serial, name);
  return name;
}

export function getAdbDevices() {
  const adbBin = getAdbBin();
  try {
    const raw = execFileSync(adbBin, ['devices', '-l'], { encoding: 'utf8', timeout: 4000, windowsHide: true });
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
        const isWireless = /^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(serial) || /_adb-tls-connect\._tcp/i.test(serial);
        devices.push({
          serial,
          model,
          name: getDeviceDisplayName(adbBin, serial, model),
          isPoco,
          isWireless,
          raw: line
        });
      }
    }
    const mdnsSerialsToDrop = new Set();
    for (const dev of devices) {
      if (!/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(dev.serial)) continue;
      const mdnsMatches = devices.filter(
        d => d.model === dev.model && /_adb-tls-connect\._tcp/i.test(d.serial)
      );
      if (mdnsMatches.length === 0) continue;
      try {
        const serialno = execFileSync(
          adbBin,
          ['-s', dev.serial, 'shell', 'getprop', 'ro.serialno'],
          { encoding: 'utf8', timeout: 1500, windowsHide: true }
        ).trim();
        if (serialno) {
          for (const m of mdnsMatches) {
            if (m.serial.startsWith(`adb-${serialno}-`)) {
              mdnsSerialsToDrop.add(m.serial);
            }
          }
        }
      } catch {
        // Ignore timeout/offline errors and keep raw list
      }
    }
    return mdnsSerialsToDrop.size > 0
      ? devices.filter(d => !mdnsSerialsToDrop.has(d.serial))
      : devices;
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
      const safeSerial = validateAdbSerial(parsed.serial || '');
      const result = applyPocoAudioFix(getAdbBin(), safeSerial);
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { success: false, error: err.message });
    }
    return true;
  }

  if (url.pathname === '/api/launch' && method === 'POST') {
    try {
      const config = await readJsonBody(req);
      const safeSerial = validateAdbSerial(config.serial || '');
      const fps = Number(config.fps || 60);
      if (!Number.isInteger(fps) || fps < 1 || fps > 240) {
        sendJson(res, 400, { success: false, error: 'FPS must be between 1 and 240' });
        return true;
      }
      const bitrate = String(config.bitrate || '8M').trim();
      if (!/^\d{1,5}[KM]$/i.test(bitrate)) {
        sendJson(res, 400, { success: false, error: 'Invalid bitrate format' });
        return true;
      }
      const maxSize = config.maxSize === undefined ? 1280 : Number(config.maxSize);
      if (!Number.isInteger(maxSize) || maxSize < 0 || maxSize > 4096) {
        sendJson(res, 400, { success: false, error: 'Invalid maxSize value' });
        return true;
      }

      const devices = getAdbDevices();
      if (!safeSerial && devices.length === 0) {
        sendJson(res, 400, { success: false, error: 'No device connected. Connect USB or Wi-Fi first.' });
        return true;
      }

      const engineDir2 = join(rootDir, 'engine');
      const exePath = existsSync(join(engineDir2, 'nova-cast.exe'))
        ? join(engineDir2, 'nova-cast.exe')
        : join(engineDir2, 'scrcpy.exe');

      const customArgs = getGamingAudioArgs({
        mode: config.mode || 'hyperos-gaming',
        fps,
        bitrate,
        maxSize,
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

      const targetSerial = safeSerial || devices[0]?.serial;
      if (targetSerial) {
        finalArgs.push('-s', targetSerial);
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
      proc.stdout.resume();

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
        let settled = false;
        const finish = (val) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(val);
        };
        const timer = setTimeout(() => finish(null), 700);
        proc.once('exit', (code) => finish({ code, stderr: stderrBuf.trim() }));
        proc.once('error', (err) => finish({ code: 1, stderr: (stderrBuf || err.message).trim() }));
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
        ? await connectWirelessDevice(adbBin, body.endpoint)
        : await enableWirelessFromUsb(adbBin, body.serial || '');
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { success: false, error: err.message });
    }
    return true;
  }

  if (url.pathname === '/api/wireless/discover' && method === 'GET') {
    const connected = new Set(getAdbDevices().map(d => d.serial));
    const devices = discoverWirelessDevices(getAdbBin()).map(d => ({
      ...d,
      connected: connected.has(d.endpoint)
    }));
    sendJson(res, 200, { devices });
    return true;
  }

  if (url.pathname === '/api/wireless/heal' && method === 'POST') {
    try {
      const result = await healAdb(getAdbBin());
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 500, { success: false, error: err.message });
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

const ALLOWED_STATIC = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/app.js': 'app.js',
  '/logo.png': 'logo.png'
};

export function startServer(port = 8920) {
  const server = createServer(async (req, res) => {
    const reqUrl = new URL(req.url, 'http://127.0.0.1');
    const origin = req.headers.origin;
    if (origin && !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin)) {
      res.writeHead(403);
      res.end('Forbidden origin');
      return;
    }

    // Handle API
    if (reqUrl.pathname.startsWith('/api/')) {
      const handled = await handleApiRequest(req, res);
      if (handled) return;
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    // Static files (allowlist prevents path traversal)
    const staticName = ALLOWED_STATIC[reqUrl.pathname];
    if (!staticName) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const filePath = join(uiDir, staticName);
    const ext = staticName.split('.').pop();
    const mimeTypes = {
      html: 'text/html; charset=utf-8',
      js: 'text/javascript; charset=utf-8',
      png: 'image/png'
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

  server.listen(port, '127.0.0.1', () => {
    console.log(`[Nova Cast Control Center] Ready at http://127.0.0.1:${port}`);
  });

  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  startServer();
}
