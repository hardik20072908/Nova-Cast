import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { handleApiRequest, startServer } from '../ui/server.mjs';

export async function testUiServer() {
  const mockReq = { url: '/api/status', method: 'GET' };
  let responseData = '';
  let statusCode = 0;
  const mockRes = {
    writeHead: (code, headers) => { statusCode = code; },
    end: (data) => { responseData = data; }
  };
  
  await handleApiRequest(mockReq, mockRes);
  assert.strictEqual(statusCode, 200, 'Status endpoint must return HTTP 200');
  
  const status = JSON.parse(responseData);
  assert.strictEqual(status.app, 'Nova Cast', 'API must return Nova Cast app branding');
  assert('gamingAudioFix' in status, 'API must report gamingAudioFix status');

  const html = readFileSync(new URL('../ui/index.html', import.meta.url), 'utf8');
  assert(html.includes('An App By Hardik'), 'UI must include footer credit');
  assert(html.includes('wirelessGuideModal'), 'UI must include Wireless Guide modal');
  assert(html.includes('themeToggleBtn'), 'UI must include Light/Dark mode toggle');
  assert(html.includes('audioEnabledToggle'), 'UI must include Send Sound On/Off toggle');
  assert(html.includes('Method 1: USB to Wi-Fi'), 'Wireless guide instructions must be in English');

  // Verify static file allowlist rejects path traversal
  const srv = startServer(8935);
  try {
    const res = await fetch('http://127.0.0.1:8935/../package.json');
    assert.strictEqual(res.status, 404, 'Path outside static allowlist must return 404');
  } finally {
    srv.close();
  }
  console.log('✓ UI Server API and frontend checks passed');
}

testUiServer();
