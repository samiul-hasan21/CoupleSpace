# CoupleSpace v5

A private journal for two with Google sign-in, partner invitations, animated postcards, voice notes, Watch Together, a shared pet and calendar memories.

## Windows quick start

Install Node.js 24 with npm, extract the full project, and open **Start-CoupleSpace.bat**. The first start installs dependencies and prepares the local database. Visit [localhost](http://localhost:5173/).

**[Read GOOGLE-SETUP.md](GOOGLE-SETUP.md)** for the two local demo accounts, Google client setup, Gmail invitations and production notes.

## PowerShell

From the folder containing package.json, run the following commands.

```powershell
npm.cmd ci --include=dev --include=optional
node scripts/prepare-local.mjs
npm.cmd run dev -- --hostname localhost
```

Press Ctrl+C to stop. Local data lives in `.wrangler/state`. Back up that folder privately before upgrading an existing installation. Keep private data, secrets, dependencies and generated build folders out of source control.

## Tests

```powershell
node tests/google.mjs
node tests/pairing.mjs
npm.cmd run build
```

These use a temporary key pair, in-memory SQLite and local fixtures. Live Google sign-in requires your Web client ID. Demo accounts are local only.

## Project map

| File | Role |
| --- | --- |
| google.config.ts | Public Web client ID |
| app/provider.tsx | Google sign-in and local test accounts |
| app/auth/route.ts and app/identity.ts | Token checks, session cookies and sign-out |
| app/partner.tsx | Invite, review, cancel, decline, accept, and switch spaces |
| app/api/route.ts | Access checks, invitations and per-space storage |
| db/schema.ts and drizzle/ | Database schema and migration history |
| app/page.tsx, app/moments.tsx and app/watch.tsx | Journal, greeting cards, recordings and synchronized video |
| app/live.tsx, app/pet.tsx and app/pet-room.tsx | Canvas, Love Touch and pet interactions |

This is a standalone project with separate storage from the ChatGPT-hosted app. It contains no account data or production keys.
