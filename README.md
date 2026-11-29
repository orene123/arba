# ארבע כפול ארבע (Arba)

Hebrew literary & linguistic 4×4 word-grouping game for **ביטאון שירה** (`https://games.poetry.co.il/arba/`).

16 Hebrew words hide 4 groups of 4—spanning poetry motifs, collocations, unvocalized homographs, Hebrew roots, plural-only nouns, and literary idioms—with up to 4 mistakes allowed, "one away" hints, spoiler-free 4×4 emoji sharing, and Sunday auto-scheduled weekly puzzles.

## Commands

```powershell
npm test        # validates all boards + Sunday schedule, runs unit tests
npm run dev     # http://localhost:5178 (or /?mode=weekly)
npm run build   # production build for /arba/
npm run og:render
npm run package # builds and writes release/arba-<timestamp>.zip for Hostinger
```

## Deploying to Hostinger (`games.poetry.co.il/arba/`)

1. Run `npm run package` to generate `release/arba-<timestamp>.zip`.
2. In Hostinger File Manager, upload the zip to `public_html` and extract it into folder name `arba`.
3. Upload the updated `games-hub/index.html` to `public_html` so the new card appears on `https://games.poetry.co.il/`.

## Scheduling new Sunday puzzles

Append a new entry to `WEEKLY_BOARDS` in [src/content/weekly.ts](./src/content/weekly.ts) with the next `issueNumber` and Sunday `publishAt` (`YYYY-MM-DD`, Israel time), run `npm test`, and redeploy with `npm run package`.
# arba
