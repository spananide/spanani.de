# spanani.de

Static site (plain HTML, CSS, vanilla JS, made by a small generator in `_src/`) on GitHub Pages from `main`. Work directly on `main`, no feature branches. `/pausenklau` has a backend in `workers/pausenklau-api` (Cloudflare Worker + D1 + Workers AI).

`/t-7yhbbwj4/` (waste-collection reminders) and `/f-jft9sz2y13/` (family app "Zuhause": shopping list, tasks, calendar, pinboard, waste dates) are private apps with their own look (not the spanani design system), both backed by `workers/tonne-push` (family routes under `/f/`). Never link them from the site or add them to the sitemap; design rules, data model and yearly update steps are in `workers/tonne-push/README.md`.

`/c-r8kq2wv5zn/` ("Stand": the owner's Claude Code usage limits) is a third private app, backed by `workers/claude-stand`. Same rules: no link, no sitemap, `noindex`. The repo is public, so these paths are not secret: data must be protected by the worker (Zuhause: member tokens; Stand is open without a key on purpose), never by the URL. Its design rules ("Zählerstand"), API, reset pushes and setup are in `workers/claude-stand/README.md`.

`/k-869252wz46/` (Kosher-Scanner) is a private joke page: barcode via camera (native `BarcodeDetector`, else the self-hosted `vendor/` zxing-wasm reader) or typed text, then an animated "Kosher" / "Nicht kosher" verdict. Barcodes go to Open Food Facts (only a kosher label counts), everything else is a deterministic oracle. Own look, dark only, no link, no sitemap, `noindex`, no changelog entry.

## Languages, tools and third parties

- `/`, `/projects`, `/services`, `/contact` and `/clock` have German twins at `/de/`, `/de/projekte/`, `/de/leistungen/`, `/de/kontakt/`, `/de/uhr/`. Any copy change goes into both. German marketing copy says "du"; the legal pages stay "Sie". Each pair links the other via `hreflang` alternates and a language link at the end of the nav.
- `/tools/` (timestamp, permissions, embed, MOTD) is English only and runs client-side. Each tool page keeps its script inline. The Discord embed preview and the Minecraft MOTD preview use Discord's and Minecraft's own colors as page tokens: that's their job, not a site color.
- `site.js` picks German UI strings when `<html lang="de">`. The Discord status (`[data-discord-status]`) uses Lanyard and stays hidden unless the account is in discord.gg/lanyard.
- `/changelog/` (English only, linked from every footer) lists visible changes, newest first, grouped by month. Add an entry with each change a visitor can see. Big visual changes get a 1280x800 screenshot (WebP in `assets/img/changelog/`, `.change-shots`, one or two per entry). Never mention the private apps, hidden features or Daumenduell's assist there.
- Every new request to a third-party server must be listed in `/datenschutz` section 6 before it ships.

## Design rules

Direction: **Plakat** (since 2026-12-26). Poster type that fills the width, flat violet areas, square corners. No cards, shadows, gradients, glow, blur, capitals for labels, monospace labels, middle dots or em dashes.

**These pages are generated. Never edit them here:** `/`, `/projects`, `/services`, `/contact`, their German twins, `/clock`, `/de/uhr`, `/rust`, `/tennis`, `/tiktok-wrapped`, `/pausenklau/index.html`, `/tools/*`, `/changelog`, `/bot/*`, `/impressum`, `/datenschutz`, `404.html`, `assets/site/`, `assets/img/og/`. Source: `_src/` in this repo (GitHub Pages does not serve folders with an underscore): words in `_src/site/content.mjs`, app pages in `_src/site/pages/*.html`, clock in `_src/site/clock.mjs` + `_src/site/src/clock.*`. Then run `node _src/publish.mjs`: it builds, checks and copies everything to its place, and commit source and result together. Tests: `for t in _src/site/*.test.mjs; do node $t; done`, browser tests are in `_src/tools/`.

- Color: violet `#8a3fe0`, lavender `#cdb4f5`, deep `#2b0f52`; dark mode swaps their jobs through `light-dark()`.
- Type: Anybody (variable width, headlines and big numbers), Atkinson Hyperlegible Next (text). Self-hosted in `assets/site/fonts`, no Google Fonts requests.
- `/clock` and `/de/uhr` are the exception: a dark 3D block hall in both themes (picture plus muted loop film), rendered 3D digits and dial, tools in a bar at the bottom. Gradients are allowed only there, for readable text and the day bar. The owner rejected digits filling flat bands, never bring them back. Pictures come from `blender/clock.py` and `blender/hall.py` in the redesign repo.
- Never size anything by measuring text in a script: some iPhones report wrong widths. Word widths are known at build time.
- Nothing may stay hidden while a script or stylesheet is missing. Everything respects `prefers-reduced-motion`.
- `/pausenklau`: after a change to its page run `node pausenklau/check.mjs`; bump the cache name in `pausenklau/sw.js` when that file changes. `/clock`: `node clock/check.mjs`. `/flags`: bump `sw.js`, run `node flags/check.mjs && node --test flags/engine.test.mjs`.
- `assets/css/design-system.css`, `assets/js/` and `assets/fonts/` are the old look; only `/bwinf` (css) and `/party` (fonts) still need them.
- `/party` (Daumenduell) is a standalone game app, not a site page: no site nav, no `design-system.css`, dark only, louder on purpose but flat: bright solid player colors, app-icon game tiles, confetti, shake, sound, vibration; no glows, no gradients, no text shadows. Its tokens live once in the page `:root`: `--bg`/`--surface`, player colors `--p1`…`--p4` with `--p1-deep`…`--p4-deep` zone grounds (lila, orange, türkis, gelb; they also are the Farbfalle word colors, keep names and order), `--c-*` category colors, `--go`/`--run`/`--stop`. It keeps Impressum and Datenschutz links on its home screen and is an installable PWA (`manifest.webmanifest`, `sw.js`; bump the cache name in `sw.js` when cached files change). The game arena is fullscreen; top zones are rotated 180° in portrait so players across the table can read them. Player 1 has a hidden assist (`S.edge`, `g.edge(p)`, `g.tell()`): every new game needs a subtle hook for it, and it must never show up in the UI, copy or docs beyond this line. One-button input only: a tap (or hold, for Mutprobe) in the zone or Q/P/C/M. Every game lists the player counts it makes sense for in `players`; check new games against 1, 2, 3 and 4 players, give each round an end (time cap or elimination) and never award points when everyone scored zero.

### Copy
- Plain, specific, first person. Buttons say exactly what happens: "Open in Discord" is the main action everywhere (links to discord.com/users/723110232263491635); "Copy Discord handle" is only a secondary option next to the visible @spanani. Also "Email about a bot", "Open the clock".
- Never invent numbers, testimonials or claims. Availability and reply-time statements need the owner's confirmation.
