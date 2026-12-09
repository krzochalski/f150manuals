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
# Fill NEXT_PUBLIC_FIREBASE_* and NEXT_PUBLIC_ALLOWED_EMAIL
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

## Deploy (classic Hosting)

```bash
pnpm ingest
pnpm build
firebase deploy --only hosting,firestore
```

Never run a bare `firebase deploy` that might include Functions/App Hosting.
