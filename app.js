const express = require('express');
const helmet = require('helmet');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const app = express();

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
  const requestId = randomUUID();
  res.set('X-Request-ID', requestId).set('Cache-Control', 'no-store');

  const now = Date.now();
  if (now >= windowEnds) {
    windowEnds = now + windowMs;
    remaining = requestLimit;
  }
  if (remaining === 0) {
    res.set('Retry-After', String(Math.ceil((windowEnds - now) / 1000)));
    return res.status(429).json({ error: 'rate_limit_exceeded', requestId });
  }
  remaining -= 1;
  if (Object.keys(req.query).length > 0) {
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

app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Express Security Demo</title>
        <link rel="stylesheet" href="/styles.css">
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
      
      <p><a href="/security-controls">Inspect actual response headers and the remaining request budget</a></p>
      <h3>Verify headers with:</h3>
      <code>curl -I http://localhost:3000/</code>
    </body>
    </html>
  `);
});

const PORT = 3000;
app.listen(PORT, '127.0.0.1', () => {
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`🔒 Security headers enabled via Helmet`);
});
