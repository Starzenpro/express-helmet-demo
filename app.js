const express = require('express');
const helmet = require('helmet');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const app = express();

app.use((req, res, next) => {
  const requestId = randomUUID();
  const startedAt = process.hrtime.bigint();
  res.locals.requestId = requestId;
  res.set('X-Request-ID', requestId);
  res.once('close', () => {
    const completed = res.writableFinished;
    console.log(JSON.stringify({
      event: 'http_request',
      requestId,
      status: res.headersSent ? res.statusCode : null,
      durationMs: Number(process.hrtime.bigint() - startedAt) / 1e6,
      error: completed ? res.locals.errorCategory ?? null : 'client_disconnected',
    }));
  });
  next();
});

app.use(helmet({
  xFrameOptions: { action: "deny" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: null,
    },
  },
}));

const windowMs = 60_000;
const requestLimit = 5;
let windowEnds = 0;
let remaining = 0;

app.get('/security-controls', (req, res) => {
  const { requestId } = res.locals;
  res.set('Cache-Control', 'no-store');

  const now = Date.now();
  if (now >= windowEnds) {
    windowEnds = now + windowMs;
    remaining = requestLimit;
  }
  if (remaining === 0) {
    res.locals.errorCategory = 'rate_limit_exceeded';
    res.set('Retry-After', String(Math.ceil((windowEnds - now) / 1000)));
    return res.status(429).json({ error: 'rate_limit_exceeded', requestId });
  }
  remaining -= 1;
  if (Object.keys(req.query).length > 0) {
    res.locals.errorCategory = 'unexpected_query_parameters';
    return res.status(400).json({ error: 'unexpected_query_parameters', requestId });
  }
  const names = [
    'Content-Security-Policy', 'X-Frame-Options', 'X-Content-Type-Options', 'Referrer-Policy',
  ];
  const headers = Object.fromEntries(names.map(name => [name, res.get(name)]));
  return res.json({ requestId, headers, remaining, limit: requestLimit });
});

app.get('/styles.css', (_req, res) => {
  res.sendFile(path.join(__dirname, 'styles.css'));
});

app.get('/demo.js', (_req, res) => {
  res.sendFile(path.join(__dirname, 'demo.js'));
});

app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Express Security Demo</title>
      <link rel="stylesheet" href="/styles.css">
      <script src="/demo.js" defer></script>
    </head>
    <body>
      <h1>Express Security Headers Demo</h1>
      <p>Helmet is actively protecting this application with security headers</p>
      
      <h2>Enabled Security Features:</h2>
      <ul>
        <li>Content Security Policy (CSP)</li>
        <li>X-Frame-Options (Clickjacking protection)</li>
        <li>Strict-Transport-Security (HSTS)</li>
        <li>X-Content-Type-Options (MIME sniffing prevention)</li>
        <li>X-XSS-Protection (legacy filter disabled)</li>
        <li>Referrer-Policy</li>
      </ul>
      
      <h2>Inspect an HTTP response</h2>
      <p>The demonstration endpoint permits five requests per minute. All visitors to this process share that budget.</p>
      <button type="button" data-path="/security-controls">Inspect controls</button>
      <button type="button" data-path="/security-controls?unexpected=1">Inspect validation error</button>
      <p id="response-status" role="status">Choose a request to inspect its response.</p>
      <pre id="response-body"></pre>
    </body>
    </html>
  `);
});

app.use((_req, res) => {
  res.locals.errorCategory = 'not_found';
  res.status(404).json({ error: 'not_found', requestId: res.locals.requestId });
});

app.use((_error, _req, res, _next) => {
  res.locals.errorCategory = 'request_failed';
  if (res.headersSent) return res.destroy();
  res.status(500).json({ error: 'request_failed', requestId: res.locals.requestId });
});

const configuredPort = process.env.PORT ?? '3000';
const PORT = Number(configuredPort);
if (!/^[0-9]{1,5}$/.test(configuredPort) || PORT < 1 || PORT > 65_535) {
  throw new Error('PORT must be an integer from 1 to 65535');
}
app.listen(PORT, '127.0.0.1', () => {
  console.log(JSON.stringify({ event: 'server_started', port: PORT }));
});
