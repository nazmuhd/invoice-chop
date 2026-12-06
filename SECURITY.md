# Security policy

Invoice & Chop is a **client-side web app**. There is no backend, no database and
no user accounts. Everything you type stays in your own browser: text in
`localStorage`, logos and signatures as blobs in IndexedDB.

That means the interesting security surface is small but not zero: the page
itself, the service worker, and the code that parses imported backups.

## Reporting a vulnerability

Please report privately, not in a public issue, if the problem is exploitable by
an attacker rather than by the person using the app.

- GitHub private advisory: <https://github.com/nazmuhd/invoice-chop/security/advisories/new>
- Email: <muhdnazelimohtat@gmail.com>
- Machine-readable contact: <https://invoice-chop.vercel.app/.well-known/security.txt>

Include the browser and version, the steps to reproduce, and what an attacker
gains. I aim to acknowledge reports within 7 days. This is a personal open-source
project with no bounty programme.

## In scope

- Cross-site scripting (XSS) through invoice fields, imported JSON backups,
  uploaded SVG/PNG files, or client-directory entries
- Anything that causes invoice, client or image data to be sent off the device
- Service-worker abuse: serving stale or tampered cached content, cache
  poisoning, scope escalation
- CSP bypasses in the deployed build
- Prototype pollution or denial of service through a crafted backup file
- Supply-chain issues in the shipped dependencies

## Out of scope

- **Compliance with LHDN / MyInvois / SSM.** The app does not submit, sign or
  validate e-Invoices, and the readiness panel is a completeness aid.
- **Security of the user's own device or browser profile.** Anyone with access to
  an unlocked browser profile can read `localStorage` and IndexedDB — that is
  expected for a local-only tool.
- **Data loss after clearing site data.** Use Export backup.
- Missing security headers on a self-hosted copy — configure them yourself, or
  copy this repo's `vercel.json`.
- Findings that require physical access, a rooted device or a compromised
  browser extension.

## Design notes for reviewers

- No runtime network calls: fonts, icons and scripts are served from the same
  origin and precached by a Workbox service worker.
- The production deployment is served with a strict CSP (`default-src 'self'`),
  `frame-ancestors 'none'`, `X-Frame-Options: DENY` and `nosniff`.
- Vercel Web Analytics is the only outbound beacon. It is cookieless, aggregate
  page-view counting. It never receives invoice text, client details or uploaded
  files.
- Backup import reads a JSON file and writes to storage. Uploaded images are
  re-encoded through a canvas before being stored, which strips metadata and
  neutralises SVG script payloads.

## Supported versions

Only the latest commit on `main` and the current production deployment are
supported.
