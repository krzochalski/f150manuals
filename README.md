# F-150 Manual

Mobile-first interactive owner's manual **locked to one truck**:

| | |
|---|---|
| **VIN** | `1FTFW1E53PKF20002` |
| **Vehicle** | 2023 Ford F-150 XLT Sport SuperCrew 4×4 |
| **Engine** | 5.0L Ti-VCT V8 (VIN engine code `5`) + aftermarket LPG |
| **Trans** | 10R80 10-speed · MERCON ULV |
| **Bed / WB** | 6.5 ft · 157″ |
| **Plant** | Kansas City, MO (NHTSA) |

Defaults hide other engines, Raptor and Police Responder pages. Profile lives in [`data/vehicle.ts`](data/vehicle.ts).

## Stack (Firebase Spark only)

- Next.js App Router, static export (`output: 'export'`) → classic **Firebase Hosting**
- Firebase **Auth** (Google) + **Firestore** (notes, bookmarks, service log)
- **Serwist** service worker (`public/sw.js`) for shell precache + offline navigations
- **No** App Hosting, Cloud Functions, or Cloud Storage (those need Blaze)

### Enable in Firebase console (`f150-manual`)

1. Authentication → Google provider
2. Cloud Firestore
3. Hosting (classic)

Do **not** upgrade to Blaze and do **not** enable App Hosting / Functions / Storage.

## Setup

```bash
pnpm install
cp .env.example .env.local
```

Fill `.env.local`:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase web API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `{project}.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project id |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Optional; unused on Spark |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Firebase sender id |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase app id |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | Optional Analytics |

Generate PWA icons (amber on dark):

```bash
node scripts/generate-icons.mjs
```

Put the three PDFs in `content/pdfs/` (gitignored):

- `2023-f-150.pdf`
- `2023_Ford F-150_Towing Info_r2_Jun23.pdf`
- `f150-2023-spec-sheet-publishable-file.pdf`

## Ingest

```bash
pnpm ingest -- --only=owners --skip-images   # tree + text only
pnpm ingest                                   # all PDFs + WebP pages
```

Outputs under `public/content/` (gitignored) and `content/tree-preview.txt`.

## Build

```bash
pnpm ingest          # if content changed
pnpm build           # next export → out/, then Serwist injects sw.js
```

`pnpm build` runs `next build && serwist build && cp public/sw.js out/sw.js` so Hosting serves the latest worker from `out/`.

## Deploy (classic Hosting)

```bash
pnpm ingest
pnpm build
firebase deploy --only hosting,firestore
```

Never run a bare `firebase deploy` that might include Functions/App Hosting.

## Offline acceptance test

1. `pnpm build` && serve `out/` locally (`npx serve out` or Firebase preview).
2. Open `/offline` → **Download for offline**; confirm progress reaches 100% and **Available offline** badge.
3. DevTools → Application → Cache Storage → `f150-offline-v1` contains JSON + PDFs.
4. Turn on **Offline** in DevTools → reload `/`, `/map`, `/content/manual.json` still load.
5. Install PWA (Chrome → Install app); airplane mode → open installed app → browse a bookmarked section.

Large WebP page stacks are cached on first view or via Serwist runtime caching; full 700+ owner pages are intentionally not in the default precache manifest.

## Lighthouse PWA

Run Lighthouse (Chrome DevTools) against the **deployed** HTTPS origin or `localhost` with `pnpm build` output:

- Manifest: `public/manifest.webmanifest`
- Service worker: `/sw.js` (registered in production builds only)
- Icons: `public/icons/icon-192.png`, `icon-512.png`

Expect **Installable** when served over HTTPS with a valid SW + manifest. Use the offline test above before scoring **PWA** category on a cold install.