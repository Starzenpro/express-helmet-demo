# express-helmet-demo
## Run the demo

Use `npm ci` with the checked-in lockfile, then `npm start`. The server binds
to the local loopback address. Open http://127.0.0.1:3000/ and use
`curl -I http://127.0.0.1:3000/` to inspect the enabled headers.
The demo pins the existing Helmet 3 dependency. CI reports dependency advisories
without automatically changing dependencies.
