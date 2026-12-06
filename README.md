# Invoice & Chop

[![Live app](https://img.shields.io/badge/live-invoice--chop.vercel.app-1e3a8a)](https://invoice-chop.vercel.app)
[![License: AGPL v3](https://img.shields.io/badge/license-AGPL--3.0--only-blue)](LICENSE)
[![PWA](https://img.shields.io/badge/PWA-offline--ready-0f766e)](https://invoice-chop.vercel.app)
[![Built with Vite + React + Tailwind](https://img.shields.io/badge/Vite%207-React%2019-Tailwind%204-646cff)](package.json)

**A free Malaysian invoice & company stamp (chop) generator.** It combines the
two standalone HTML tools in [`legacy/`](legacy) into one Vite + React + Tailwind
CSS workspace, with accessible Headless UI dialogs, switches, radio groups,
comboboxes, listboxes, disclosures and calendar popovers.

Make a professional A4 invoice, add your company stamp, and print or save as PDF.
No login, no watermark, no limits, no uploads. **No data leaves your computer.**
The production app is an installable PWA and works offline after the first load.

**Live:** <https://invoice-chop.vercel.app> — nothing to sign up for, no server
side; every byte you type stays in your own browser.

![Invoice & Chop — a Malaysian A4 invoice with a company chop](public/og.png)

## What it does

**Company chop studio — step 1**

- Sdn Bhd and Enterprise (sole prop / PLT) formats
- Rectangular invoice chop, round seal or oval seal
- Three physical sizes per shape, with 300 DPI transparent PNG export
- Six ink colours, single/double/no border, ink distress and tilt
- Curved text, side icons, centre SSM number or custom text
- No logo inside the chop — just the registered business details
- Copy the finished chop straight to the clipboard
- **Continue to invoice** or **create an invoice without a chop**

**Invoice studio — step 2**

- Invoice, tax invoice, proforma, quotation, official receipt or delivery order
- SSM / Co. Reg. no., LHDN TIN, SST registration and MSIC code fields
- Structured supplier and buyer addresses (city, postcode, state, country code)
- Per-line LHDN classification codes and tax types
- SST at 0 / 6 / 8 / 10%, discounts, shipping and automatic per-line tax totals
- Amount in words (Ringgit Malaysia, SGD, USD, EUR, GBP)
- A4 live preview with zoom and one-click Print / Save as PDF
- Bank remittance block, notes, PO/reference, attention-to line
- Optional company chop toggle and optional authorised signature
- Typed signature with free handwriting fonts, or upload a signature image
- Client directory — save and reuse buyer details, including TIN / BRN / SST
- Payment status (unpaid / partial / paid), amount paid, date and balance due
- New blank invoice without losing your business profile
- Save, load, duplicate, convert a quotation to an invoice, and browse saved documents
- Unlimited line items and no app-side limit on saved invoices (storage is
  bounded by your browser's localStorage)

**LHDN e-Invoice helper**

- Readiness checklist based on LHDN's 55 e-Invoice data fields
- Supplier TIN, 12-digit BRN, MSIC, business activity, SST and structured address checks
- Buyer type, TIN, registration / ID, SST and structured address fields
- Consolidated B2C mode using General Public / `EI00000000010`
- Credit note / debit note / refund note type and original invoice reference
- Foreign-currency exchange rate, billing period and payment mode
- 45 LHDN classification codes and the 01 / 02 / 03 / 04 / 05 / 06 / E tax types
- Export a JSON data pack and line-item CSV for manual MyInvois entry
- Optional MyInvois tracking (status, IRN/UUID, validation link, validated date)
- Adds a QR for the validation link you paste from MyInvois
- 2026 notes: RM3m exemption, 7-day consolidated B2C deadline, RM10,000 rule

The e-Invoice helper does **not** submit to MyInvois, sign documents, or check
TINs against LHDN. It is a preparation and record-keeping aid. Submit through the
MyInvois Portal or API and always check the latest LHDN guideline.

The business profile — name, SSM number, TIN, SST, MSIC, address and contacts —
is shared between both steps. Edit it once.

## Getting started

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually <http://localhost:5173>).

Production build:

```bash
npm run build
npm run preview
```

## Printing tips

Use **Print / PDF**, then in the browser print dialog:

- **Margins:** None
- **Headers and footers:** off
- **Background graphics:** on (keeps the invoice accent colour)

The page is already sized to A4 with a 14 mm / 16 mm content margin, so it prints
at real scale. The invoice number, dates, totals and chop are all included in the
printout.

## Install & offline

The production build is an installable PWA.

```bash
npm run build
npm run preview
```

- The first online visit installs a service worker that precaches the app,
  self-hosted fonts, icons and the lazy invoice studio.
- PWA installation and offline caching require **HTTPS** (or `localhost`).
- After that, the app launches and reloads offline. The footer shows an
  **Install app** button when the browser offers installation.
- Fonts are bundled in `public/fonts` — there are no Google Fonts or font CDN
  requests, so the typography also works offline.
- `npm run dev` does not enable the service worker; use `build + preview` to
  test offline behaviour.

## Deploy your own

Any static host works — the build is plain files, no backend, no environment
variables, no database.

| Host | Build command | Output |
| --- | --- | --- |
| Vercel | `npm run build` | `dist` |
| Netlify | `npm run build` | `dist` |
| Cloudflare Pages | `npm run build` | `dist` |
| GitHub Pages | `npm run build` | `dist` (set `base` to your repo path) |

```bash
npx vercel --prod
```

Serve the app from the **domain root**: `vite.config.ts` uses `base: "/"` and
the manifest uses `start_url: "/"`. Routing is hash-based, so no rewrite rules
are needed. Keep `sw.js` and `workbox-*.js` cacheable only briefly so clients
pick up updates; the hashed `assets/*` files can be cached forever.

## SEO, security and privacy

| Endpoint | Purpose |
| --- | --- |
| `/robots.txt` | Crawl rules and sitemap pointer |
| `/sitemap.xml` | Single-page sitemap |
| `/.well-known/security.txt` | RFC 9116 vulnerability contact |
| `SECURITY.md` | Scope, threat model and reporting channels |

- `index.html` carries a canonical URL, `index, follow` robots meta, Open Graph
  and Twitter cards, and a JSON-LD `WebApplication` + `WebSite` graph.
- The deployed build sends these headers: `Content-Security-Policy`
  (`default-src 'self'`, no inline scripts, `frame-ancestors 'none'`),
  `Strict-Transport-Security`, `X-Frame-Options: DENY`,
  `X-Content-Type-Options: nosniff`, `Cross-Origin-Opener-Policy: same-origin`,
  `Referrer-Policy` and a restrictive `Permissions-Policy`.
- Hashed `/assets/*` and `/fonts/*` are cached for a year; `sw.js`, `workbox-*.js`
  and the manifest always revalidate.
- No analytics script is bundled into the app logic — only the public Vercel
  deployment includes `@vercel/analytics`. It is cookieless and aggregate.

## Your data

- Text data (profile, invoice fields, settings, saved documents) is stored in
  **localStorage** under the `invoice-and-chop.*` keys.
- Uploaded logos and signatures are stored as Blobs in **IndexedDB**
  (`invoice-and-chop` → `images`); localStorage keeps only the references.
- **Document library → Export backup** writes a JSON file with text data and
  embedded image assets. Import restores both the text and the images.
- The public deployment counts **anonymous page views** with Vercel Web
  Analytics: no cookies, no fingerprinting, no cross-site tracking, and it never
  receives invoice text, client details or uploaded files. Self-hosted copies
  send nothing at all.
- Clearing site data also clears saved invoices, clients and images, so keep a
  backup if the records matter. Browser storage is not a substitute for your
  LHDN record-keeping obligations — export backups regularly.
- The first visit starts with the company chop and clearly marked sample data.
  **Start blank** keeps saved documents and clients but blanks the profile and draft.
- Uploaded logos and signatures are downscaled before being stored.
- If you used the original standalone invoice generator, its saved profile is
  imported automatically the first time the new app opens.

## Project layout

```
src/
  App.tsx                    app shell, tabs, dialogs, toasts
  store.tsx                  shared state, persistence, backups, clients
  types.ts                   profile / chop / invoice / e-Invoice types
  lib/
    stamp.ts                 canvas chop renderer + 300 DPI export
    format.ts                money, dates, addresses, line taxes, amount in words
    einvoice.ts              LHDN codes, checks, data pack, CSV
    imageStore.ts            IndexedDB blobs for logos/signatures
    storage.ts, image.ts     localStorage and upload helpers
    hooks.ts, download.ts    images, fonts, QR, downloads
  components/
    StampStudio.tsx          chop designer, preview and continue flow
    InvoiceStudio.tsx        invoice editor
    InvoicePaper.tsx         A4 document markup + chop + signature + QR
    InvoicePreview.tsx       scaled live preview, zoom, print
    SignatureControls.tsx    typed (free font) or uploaded signature
    DatePicker.tsx           Headless UI calendar popover
    EInvoicePanel.tsx        readiness checklist and MyInvois data pack
    ClassificationCombobox.tsx  searchable LHDN code picker
    Select.tsx               Headless UI listbox select
    StructuredAddressFields.tsx Headless UI address disclosure
    SavedInvoices.tsx        document library, duplicate, convert, backup
    AboutDialog.tsx          independent-tool disclaimer
    Header.tsx, ui.tsx, ...  shell and UI primitives
public/
  logo.svg                   source mark
  pwa-*.png, favicon.ico     generated PWA icons
  fonts/                     self-hosted Latin font files
  og.png                     1200×630 social card
  robots.txt, sitemap.xml    crawler hints
  .well-known/security.txt   RFC 9116 contact
legacy/                      original two standalone HTML tools
```

## Notes

This is a document-formatting assistant, not tax or legal advice. Check the
finished invoice against current LHDN / SSM requirements and your own SST
treatment before issuing it.

The e-Invoice readiness score is a completeness check only. It does not confirm
that a TIN exists, that a classification code is correct for your activity, or
that MyInvois will accept the document.

Invoice & Chop is an independent tool. It is not affiliated with, endorsed by, or
certified by LHDN, MyInvois or SSM. It does not submit, sign or validate
e-Invoices. Use the official MyInvois Portal or API for submission.

The software is provided as-is under the [GNU Affero General Public License
v3.0](LICENSE), without warranty. If you deploy it publicly, add your own terms
of use and privacy notice, and have them reviewed by a Malaysian lawyer if you
need certainty.

AGPL-3.0 means you are free to use, modify and self-host this app. If you run a
modified version as a public network service, the licence requires you to make
the corresponding source available to those users. Selling printed invoices is
not distribution; hosting a modified fork is.

The original single-file generators are kept in `legacy/` for reference.
