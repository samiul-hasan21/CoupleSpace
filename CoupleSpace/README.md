# CoupleSpace

This is a local development copy of the private web app, including the expanded pet room, animated postcards and Watch Together. The app source comes from release 4, commit `15dbae14b25ad93023a5b319b14b2da5a628b6cb`. This package adds a Windows launcher and a local database setup script. It omits the private hosting ID, dependencies, credentials, and live user data.

## Start on Windows

1. Install [Node.js 24](https://nodejs.org/) with npm and extract the entire ZIP to a short path such as `C:\Projects\CoupleSpace`.
2. Open `Start-CoupleSpace.bat` inside the extracted project. The first run downloads the dependencies, builds the app, and prepares an empty local database. Leave the terminal open.
3. Once the server is ready, open [the local test sign-in](http://127.0.0.1:5173/signin-with-chatgpt?return_to=/). If a different port appears in the terminal, substitute that port in the link.
4. Enter both nicknames on the welcome screen. Your anniversary date is optional.
5. Choose **Our pet** to explore the room. Tap the rug, window, tent, trampoline or ball. The expand icon opens a larger view.

Press Ctrl+C in the terminal to stop the app. Use the same launcher to start it again.

## Start from a terminal

Run these commands in the extracted folder on Windows, Linux or macOS. In PowerShell, use `npm.cmd` in place of `npm` if the shell blocks npm.ps1.

```sh
npm ci --include=dev --include=optional
node scripts/prepare-local.mjs
npm run dev -- --hostname 127.0.0.1
```

Open [the local test sign-in](http://127.0.0.1:5173/signin-with-chatgpt?return_to=/). The first two commands are only needed for setup. If the dependency installation was interrupted, rerun the commands in order. After changing storage bindings run `npm run build` before preparing the database again.

## Try the new features

- **Send a little love** on Home opens a personalized morning, night, hug or voice postcard. Edit the message and save it. Open a saved hug on a compatible phone to feel its vibration.
- **Voice postcards** ask for microphone access when you start recording. Stop within 60 seconds, listen back and retake or save. Recordings need a browser with MediaRecorder support and microphone permission on localhost or HTTPS.
- **Watch Together** works with your own MP4 and WebM clips up to 50 MB each. Open the same video in two visible windows. Play, pause and seek from either window. Tap to join if the browser blocks autoplay. Sync is approximate and depends on network latency. Photos, recordings and videos share 250 MB.
- **On this day** automatically appears on Home when an older photo or timeline milestone matches today’s month and day in Dhaka. To test, add a milestone dated exactly one year ago.

## Testing and privacy

The local preview simulates a single signed-in user on this computer. Try **Love Touch → One screen** and **Messages → Only me**. The hosted app handles two-account pairing. The local test sign-in does not open your hosted data. Local photos, recordings, clips and entries stay under `.wrangler/state`. Keep that folder private and back it up separately if you need your test data.

The app uses React, TypeScript, Vinext, Cloudflare Workers, a D1 database and R2 object storage. The dev tools emulate these services locally. Production deployment needs a trusted authentication layer and provisioned bindings. Keep the development server on loopback. The ZIP contains the web project and does not include an Android installer.

## Project map

| Files | Purpose |
| --- | --- |
| app/page.tsx, app/layout.tsx | Screens, navigation, and forms |
| app/pet.tsx, app/pet-room.tsx, app/roam.ts | Pet controls, scenery, paths and animations |
| app/moments.tsx, app/watch.tsx, app/moments.css | Setup, postcards, memories and synchronized video |
| app/live.tsx, app/shared.ts | Canvas, Love Touch, and shared helpers |
| app/api/route.ts, app/chatgpt-auth.ts | API, account checks, storage and timed delivery |
| app/globals.css, app/together.css | Layout, themes and animations |
| public/ | Illustrations, sample images, icons, fonts and font licenses |
| db/, drizzle/ | Schema and database migrations |
| worker/, scripts/, vite.config.ts | Runtime and development tools |

The local bootstrap covers the two included migrations. For future schema changes, generate and apply additional migrations separately.
