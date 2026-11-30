import assert from 'node:assert';
import { handleApiRequest } from '../ui/server.mjs';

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
  console.log('✓ UI Server API test passed');
}

testUiServer();
