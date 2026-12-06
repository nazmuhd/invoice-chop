# Contributing

Thanks for looking. This is a small, deliberately low-tech app: static files, no
backend, no accounts. Keep it that way.

## Ground rules

- **No network calls at runtime.** No analytics, no telemetry, no CDN fonts, no
  remote APIs. The app must work with the network switched off.
- **No backend, no login, no database.** All state lives in the user's browser.
  Text goes to `localStorage`, binary assets (logos, signatures) go to IndexedDB
  via `src/lib/imageStore.ts`. Never store base64 images in `localStorage`.
- **Tailwind + Headless UI** for UI. No component library, no CSS-in-JS.
- Keep the A4 print output on one page. Check `Print / PDF` after layout changes.
- TypeScript must stay clean: `npm run build` runs `tsc --noEmit` before Vite.

## Development

```bash
npm install
npm run dev      # http://localhost:5173 — no service worker
npm run build    # type-check + production build (PWA generated here)
npm run preview  # serve dist/ with the service worker
```

Test offline behaviour with `build` + `preview` only, since `dev` intentionally
skips the service worker.

## Scope

The e-Invoice panel is a **preparation aid**. It must never claim to validate a
TIN, confirm a classification code, or submit to MyInvois. Keep the disclaimer in
`AboutDialog.tsx` and the README accurate.

## Pull requests

- One focused change per PR, with a short explanation of the user-visible effect.
- If you touch persistence, say what happens to data stored by the previous
  version — existing users must not lose saved invoices or images.
- Screenshots or a one-line "how to check" are welcome; there is no automated
  runtime test suite.

By contributing you agree your work is licensed under
[AGPL-3.0-only](LICENSE).
