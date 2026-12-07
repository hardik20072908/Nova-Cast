import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { normalizeWirelessEndpoint, parseWifiIpFromRoute } from '../lib/wireless.mjs';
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

  console.log('✓ Wireless Cast module and API test passed');
}

testWireless();
