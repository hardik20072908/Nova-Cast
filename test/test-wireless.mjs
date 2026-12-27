import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  normalizeWirelessEndpoint,
  parseWifiIpFromRoute,
  disconnectWirelessDevice,
  parseMdnsTlsEndpoint,
  parseMdnsServices
} from '../lib/wireless.mjs';
import { handleApiRequest } from '../ui/server.mjs';

export async function testWireless() {
  // Endpoint normalization & validation
  assert.strictEqual(normalizeWirelessEndpoint('192.168.1.42'), '192.168.1.42:5555');
  assert.strictEqual(normalizeWirelessEndpoint(' 192.168.1.42:37891 '), '192.168.1.42:37891');
  assert.throws(() => normalizeWirelessEndpoint('not-an-ip'), /Invalid IP:port/);
  assert.throws(() => normalizeWirelessEndpoint('192.168.1.999:5555'), /Invalid IPv4/);

  // Wi-Fi IP extraction prefers wlan interface over cellular
  const routeSample = [
    '10.10.0.0/16 dev rmnet_data0 proto kernel scope link src 10.10.4.2',
    '192.168.1.0/24 dev wlan0 proto kernel scope link src 192.168.1.77'
  ].join('\n');
  assert.strictEqual(parseWifiIpFromRoute(routeSample), '192.168.1.77');
  assert.strictEqual(parseWifiIpFromRoute(''), null);

  // UI contains wireless cast controls
  const uiHtml = readFileSync(new URL('../ui/index.html', import.meta.url), 'utf8');
  assert(uiHtml.includes('btnWirelessAuto'), 'UI must include 1-click USB to Wi-Fi button');
  assert(uiHtml.includes('btnWirelessConnect'), 'UI must include wireless IP:port connect button');
  assert(uiHtml.includes('btnWirelessPair'), 'UI must include wireless pairing button');

  // API rejects invalid endpoint cleanly with HTTP 400
  const mockReq = {
    url: '/api/wireless/connect',
    method: 'POST',
    on: (ev, cb) => {
      if (ev === 'data') cb(JSON.stringify({ endpoint: 'bad-host;rm' }));
      if (ev === 'end') cb();
    }
  };
  let statusCode = 0;
  let body = '';
  const mockRes = {
    writeHead: (code) => { statusCode = code; },
    end: (data) => { body = data; }
  };
  await handleApiRequest(mockReq, mockRes);
  assert.strictEqual(statusCode, 400);
  assert(JSON.parse(body).error, 'Invalid wireless endpoint must return error message');

  // disconnectWirelessDevice allows mDNS wireless serials and rejects invalid IP:port
  assert.throws(
    () => disconnectWirelessDevice('nonexistent-adb-bin', 'bad-host;rm'),
    /Invalid IP:port/
  );
  try {
    disconnectWirelessDevice('nonexistent-adb-bin', 'adb-abc123-xyz._adb-tls-connect._tcp');
  } catch (err) {
    assert(!/Invalid IP:port/i.test(err.message), `mDNS serial should not fail IP:port validation: ${err.message}`);
  }

  // mDNS TLS endpoint discovery & full service listing
  const mdnsSample = [
    'adb-WC4TRG6D4LORE6AU-JXUlGR\t_adb-tls-connect._tcp\t192.168.31.156:35987',
    'adb-WC4TRG6D4LORE6AU-JXUlGR\t_adb-tls-pairing._tcp\t192.168.31.156:40213'
  ].join('\n');
  assert.strictEqual(parseMdnsTlsEndpoint(mdnsSample, '192.168.31.156'), '192.168.31.156:35987');
  assert.strictEqual(parseMdnsTlsEndpoint(mdnsSample, '192.168.1.10'), null);
  const discovered = parseMdnsServices(mdnsSample);
  assert.strictEqual(discovered.length, 2);
  assert.strictEqual(discovered[0].needsPair, false);
  assert.strictEqual(discovered[1].needsPair, true);
  assert.strictEqual(parseMdnsServices('').length, 0);

  // Discover endpoint returns JSON array
  const discRes = { writeHead: (c) => { statusCode = c; }, end: (d) => { body = d; } };
  await handleApiRequest({ url: '/api/wireless/discover', method: 'GET' }, discRes);
  assert.strictEqual(statusCode, 200);
  assert(Array.isArray(JSON.parse(body).devices), 'Discover API must return devices array');

  console.log('✓ Wireless Cast module and API test passed');
}

testWireless();
