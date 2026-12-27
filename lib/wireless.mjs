import { execFileSync } from 'node:child_process';

const ENDPOINT_RE = /^(\d{1,3}(?:\.\d{1,3}){3})(?::(\d{1,5}))?$/;
const PAIR_CODE_RE = /^\d{4,8}$/;
const MDNS_SERIAL_RE = /^[a-zA-Z0-9._-]+_adb-tls-connect\._tcp$/i;

/**
 * Normalizes and validates an IP[:port] endpoint for ADB wireless connection.
 * Defaults port to 5555 when omitted (standard `adb tcpip 5555` port).
 */
export function normalizeWirelessEndpoint(rawEndpoint, defaultPort = 5555) {
  const trimmed = String(rawEndpoint || '').trim();
  const match = trimmed.match(ENDPOINT_RE);
  if (!match) {
    throw new Error('Invalid IP:port format (expected e.g. 192.168.1.50 or 192.168.1.50:5555)');
  }

  const octets = match[1].split('.').map(Number);
  if (octets.some(n => n > 255)) {
    throw new Error('Invalid IPv4 address');
  }

  const port = match[2] ? Number(match[2]) : defaultPort;
  if (port < 1 || port > 65535) {
    throw new Error('Port must be between 1 and 65535');
  }

  return `${match[1]}:${port}`;
}

/**
 * Extracts the device's Wi-Fi IPv4 address from `adb shell ip route` output.
 */
export function parseWifiIpFromRoute(routeOutput) {
  const lines = String(routeOutput || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const wlanLine = lines.find(l => /wlan/i.test(l) && /\bsrc\s+\d/.test(l));
  const candidate = wlanLine || lines.find(l => /\bsrc\s+\d/.test(l));
  if (!candidate) return null;
  const match = candidate.match(/\bsrc\s+(\d{1,3}(?:\.\d{1,3}){3})\b/);
  return match ? match[1] : null;
}

function runAdb(adbPath, args, timeout = 8000) {
  return execFileSync(adbPath, args, { encoding: 'utf8', timeout, windowsHide: true }).trim();
}

/**
 * Enables TCP/IP mode on a USB-connected device and connects over Wi-Fi.
 */
export async function enableWirelessFromUsb(adbPath = 'adb', serial = '') {
  const targetArgs = serial ? ['-s', serial] : [];
  const routeOut = runAdb(adbPath, [...targetArgs, 'shell', 'ip', 'route']);
  const ip = parseWifiIpFromRoute(routeOut);
  if (!ip) {
    throw new Error('Could not detect phone Wi-Fi IP. Ensure Wi-Fi is ON and connected to the same network.');
  }

  const tcpipOut = runAdb(adbPath, [...targetArgs, 'tcpip', '5555']);
  // Give Android adbd a moment to restart in TCP/IP mode before connecting
  await new Promise(resolve => setTimeout(resolve, 1200));

  const endpoint = `${ip}:5555`;
  const connectOut = runAdb(adbPath, ['connect', endpoint]);
  const success = /connected to/i.test(connectOut) || /already connected/i.test(connectOut);

  return { success, endpoint, ip, output: `${tcpipOut}\n${connectOut}`.trim() };
}

/**
 * Parses `adb mdns services` output into discovered wireless devices on the local Wi-Fi.
 */
export function parseMdnsServices(mdnsOutput) {
  const results = [];
  const seen = new Set();
  for (const rawLine of String(mdnsOutput || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    const match = line.match(/^(\S+)\s+(_adb-tls-(?:connect|pairing)\._tcp)\s+(\d{1,3}(?:\.\d{1,3}){3}:\d+)$/i);
    if (!match) continue;
    const [, name, service, endpoint] = match;
    if (seen.has(endpoint)) continue;
    seen.add(endpoint);
    const needsPair = /pairing/i.test(service);
    results.push({ name, service, endpoint, needsPair });
  }
  return results;
}

/**
 * Discovers phones on the same Wi-Fi with Wireless Debugging enabled via ADB mDNS.
 */
export function discoverWirelessDevices(adbPath = 'adb') {
  try {
    const out = runAdb(adbPath, ['mdns', 'services'], 4000);
    return parseMdnsServices(out);
  } catch {
    return [];
  }
}

/**
 * Restarts the ADB daemon and clears stale mDNS/socket state (e.g. after a Windows update).
 */
export async function healAdb(adbPath = 'adb') {
  try { runAdb(adbPath, ['kill-server'], 4000); } catch {}
  await new Promise(resolve => setTimeout(resolve, 600));
  const startOut = runAdb(adbPath, ['start-server'], 6000);
  await new Promise(resolve => setTimeout(resolve, 400));
  const discovered = discoverWirelessDevices(adbPath);
  return {
    success: true,
    output: startOut,
    discovered,
    message: discovered.length
      ? `ADB restarted. Found ${discovered.length} device(s) on Wi-Fi.`
      : 'ADB restarted. If still blocked after a Windows update, allow adb.exe in Windows Firewall (Private network).'
  };
}

/**
 * Finds an active `_adb-tls-connect._tcp` IP:port for the given IP from `adb mdns services`.
 */
export function parseMdnsTlsEndpoint(mdnsOutput, targetIp) {
  const found = parseMdnsServices(mdnsOutput).find(
    d => !d.needsPair && d.endpoint.startsWith(`${targetIp}:`)
  );
  return found ? found.endpoint : null;
}

/**
 * Connects ADB to a wireless endpoint (IP, IP:port, or mDNS serial).
 * Falls back to mDNS-discovered TLS port, clears stale offline state,
 * and auto-heals ADB daemon once if still failing.
 */
export async function connectWirelessDevice(adbPath = 'adb', rawEndpoint) {
  const trimmed = String(rawEndpoint || '').trim();
  const isMdns = MDNS_SERIAL_RE.test(trimmed);
  let endpoint = isMdns ? trimmed : normalizeWirelessEndpoint(trimmed, 5555);
  let output = runAdb(adbPath, ['connect', endpoint]);
  let success = /connected to/i.test(output) || /already connected/i.test(output);

  if (!success && !isMdns) {
    const targetIp = endpoint.split(':')[0];
    try { runAdb(adbPath, ['disconnect', endpoint], 3000); } catch {}
    const mdnsFound = discoverWirelessDevices(adbPath).find(
      d => !d.needsPair && d.endpoint.startsWith(`${targetIp}:`)
    );
    if (mdnsFound) endpoint = mdnsFound.endpoint;
    output = runAdb(adbPath, ['connect', endpoint]);
    success = /connected to/i.test(output) || /already connected/i.test(output);

    if (!success) {
      // Auto-heal once (handles stale daemon / post-Windows-update mDNS hiccups)
      const healed = await healAdb(adbPath);
      const retryFound = healed.discovered.find(
        d => !d.needsPair && d.endpoint.startsWith(`${targetIp}:`)
      );
      if (retryFound) endpoint = retryFound.endpoint;
      output = runAdb(adbPath, ['connect', endpoint]);
      success = /connected to/i.test(output) || /already connected/i.test(output);
      return { success, endpoint, output, healed: true };
    }
  }

  return { success, endpoint, output };
}

/**
 * Pairs ADB with Android 11+ Wireless Debugging using a pairing code.
 */
export function pairWirelessDevice(adbPath = 'adb', rawEndpoint, code) {
  const endpoint = normalizeWirelessEndpoint(rawEndpoint);
  if (!rawEndpoint.includes(':')) {
    throw new Error('Pairing requires explicit port (IP:Port shown in Wireless Debugging)');
  }
  const cleanCode = String(code || '').trim();
  if (!PAIR_CODE_RE.test(cleanCode)) {
    throw new Error('Pairing code must be 4-8 digits');
  }

  const output = runAdb(adbPath, ['pair', endpoint, cleanCode], 10000);
  const success = /successfully paired/i.test(output);
  return { success, endpoint, output };
}

/**
 * Disconnects a wireless ADB device.
 */
export function disconnectWirelessDevice(adbPath = 'adb', rawEndpoint) {
  const trimmed = String(rawEndpoint || '').trim();
  const endpoint = MDNS_SERIAL_RE.test(trimmed)
    ? trimmed
    : normalizeWirelessEndpoint(trimmed, 5555);
  const output = runAdb(adbPath, ['disconnect', endpoint]);
  return { success: true, endpoint, output };
}
