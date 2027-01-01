# Hosting

The site is a Cloudflare Worker named `atlas` that only serves files. No code
runs on the server and it holds no secrets, so there is nothing on it to break
into. Cloudflare builds and publishes it whenever `main` changes.

| Setting (Worker > Settings > Build) | Value |
|---|---|
| Production branch | `main` |
| Build command | `npm test && npm run build:site` (a failing test stops the release) |
| Deploy command | `npx wrangler deploy` (the version `package-lock.json` pins) |
| Preview builds | Off |

- `tools/build-site.mjs` gathers the site into `dist/` from a short list. The
  sculpture's sources, tests and notes never go online.
  There, every script, style and font is named after its contents
  (`js/app.6fa819d9bf.js`), and nothing else about it changes, so a browser keeps
  it for good and a second visit downloads only what a release changed. The pages
  themselves are asked for on every visit.
- `site/_headers` holds the security headers and those keeping times;
  `wrangler.jsonc` the rest.
- To try it as Cloudflare serves it: `npm run build:site`, `npx wrangler dev`.

## Who can open it

While friends test it, **Cloudflare Access** stands in front of the whole
Worker: only the emails on its list get in, with a one-time code sent to them.
To add or remove a friend, edit the policy in Cloudflare (Zero Trust > Access
controls > Policies). Unlock it only for the public release.

Before that release: choose the permanent address first, because saved plans
belong to the address they were made on; use a domain of our own rather than
`workers.dev`; and link the source code from the page, as the AGPL asks.

## When the backend comes

It goes in this same Worker, under `/api/`, so the page's policy
(`connect-src 'self'`) needs no opening and sign-in cookies stay on one site.
`_headers` does not cover answers from code: `/api/` sets its own headers.
Rules it starts from:

- Every request is checked on the server. Nothing the page sends is trusted,
  since anyone can read and change the page.
- Each query is limited to the signed-in person's own rows.
- Sign-in through a proven service or library, never home-made passwords;
  cookies `HttpOnly`, `Secure`, `SameSite`.
- Limits on how often anyone can call it, and on the size of what they send.
- Secrets only in Cloudflare's secret store, never in the repository.
- As little personal data as My Atlas needs, with a way to export and delete it.

**A trap for bots** (Tred's idea) is an extra on top of these, never one of
them: a request is refused first, and only then may it be led somewhere
endless. It must cost us nothing to keep running, hold no real data, and never
catch a real person or someone using a screen reader. Cloudflare's AI Labyrinth
does this for crawlers and needs our own domain.
