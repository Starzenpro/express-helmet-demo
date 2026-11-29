# express-helmet-demo
## Run the demo

Use `npm ci` with the checked-in lockfile, then `npm start`. The server binds
to the local loopback address. Open http://127.0.0.1:3000/ and use
`curl -I http://127.0.0.1:3000/` to inspect the enabled headers.
The demo pins Helmet 8.3.0 and uses Node.js 18 or later. The loopback
HTTP demo disables the CSP HTTPS upgrade directive so it can serve its local stylesheet. CI reports dependency advisories
without automatically changing dependencies.

Open /security-controls to inspect the headers actually set by Helmet.
The endpoint accepts five requests per minute per demo process and returns
HTTP 429 with Retry-After when the shared budget is exhausted. The limit
resets on restart. Each response has a generated request ID, including
structured errors for unexpected query parameters. The loopback demo uses
a shared in-memory budget and is unsuitable for distributed enforcement.
