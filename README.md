# Cadence

Cadence is an RSVP (Rapid Serial Visual Presentation) speed reading app: it shows one word at a time, with a red focus letter that keeps your eyes in the same place.

**Open it:** https://lockhartstudios.github.io/cadence/

- Reads DRM-free EPUB, PDF and TXT files, or any text you paste.
- Highlights, chapters, adjustable speed and pauses, light and dark themes.
- Works without a connection.
- Private: books and progress stay on your device. There is no account and no server.

## Use it on iPhone

1. Open the link in Safari.
2. Tap **Share**, then **Add to Home Screen**.
3. Open Cadence from its icon, and add your books there.

Add it to the Home Screen before adding books: Safari and the app keep separate libraries. To move your progress to another phone, use **Settings → Save backup** while reading. Backups do not include the books themselves.

## Development

Needs Node 24 (`nvm use`).

```sh
npm install
npm run dev        # http://localhost:5173/cadence/
npm run lint
npm test           # unit tests
npm run test:e2e   # browser tests; first run: npx playwright install webkit
npm run build
```

Built with React, TypeScript, Vite and Tailwind. Browser tests run on the Safari engine and on Google Chrome.

Every push is tested. What reaches `main` is published automatically once the tests pass.

`legacy/index.html` is the original single-file version, kept as a reference for the tests. Design decisions and progress are in [docs/PLAN.md](docs/PLAN.md) (in Spanish).
