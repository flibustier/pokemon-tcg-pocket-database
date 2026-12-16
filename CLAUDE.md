# Pokemon TCG Pocket database

JSON database of the cards and sets (`dist/`, published on npm), and its website (`site/`, see `site/README.md`).

- To add a set, update the promos or publish a version, follow `RELEASE.md`.
- Pushing to `main` deploys the website. Pushing, tagging, `npm publish`, uploading to the CDN and creating a release all need an explicit go.
- Only edit `dist/cards.json`, `dist/cards.<lang>.json`, `dist/sets.json`, `dist/rarities.json` and `dist/pullRates.json`, then run `bun run build`: it generates `dist/cards/` and the `.min` files. `dist/cards.extra.json` comes from `bun run extra`.
- Translated names come from a source (`scripts/translate.ts`), they are never made up. A name found nowhere stays in English.
- pokemon-zone.com and the host of the set logos refuse scripts: these steps go through the user's browser.
