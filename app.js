const express = require('express');
const helmet = require('helmet');
const path = require('node:path');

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
