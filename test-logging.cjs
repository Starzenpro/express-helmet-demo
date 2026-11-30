const { once } = require('node:events');
const { spawn } = require('node:child_process');
const { createServer } = require('node:net');
const assert = require('node:assert/strict');
const test = require('node:test');

test('HTTP responses correlate with sanitized request logs', { timeout: 10000 }, async () => {
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const { port } = socket.address();
  await new Promise(resolve => socket.close(resolve));
  const child = spawn(process.execPath, ['app.js'], { env: { ...process.env, PORT: String(port) } });
  const logs = [];
  const lines = require('node:readline').createInterface({ input: child.stdout });
  lines.on('line', line => logs.push(JSON.parse(line)));
  try {
    const [startup] = await once(lines, 'line');
    assert.equal(JSON.parse(startup).event, 'server_started');
    const base = `http://127.0.0.1:${port}`;
    const secret = 'synthetic-redaction-sentinel';
    const expected = [];
    for (const [path, status, category] of [
      ['/security-controls', 200, null],
      [`/security-controls?unexpected=${secret}`, 400, 'unexpected_query_parameters'],
      [`/${secret}`, 404, 'not_found'],
    ]) {
      const response = await fetch(base + path, { headers: { Authorization: `Bearer ${secret}` } });
      const body = await response.json();
      assert.equal(response.status, status);
      assert.equal(response.headers.get('x-request-id'), body.requestId);
      expected.push({ requestId: body.requestId, status, category });
    }
    while (logs.length < expected.length + 1) await once(lines, 'line');
    for (const { requestId, status, category } of expected) {
      const log = logs.find(entry => entry.requestId === requestId);
      assert.equal(log.event, 'http_request');
      assert.equal(log.status, status);
      assert.equal(log.error, category);
      assert.ok(Number.isFinite(log.durationMs) && log.durationMs >= 0);
    }
    assert.ok(!JSON.stringify(logs).includes(secret));
  } finally {
    child.kill();
  }
});
