# Releasing a new set

From the day a set comes out to the npm package and the two websites. Examples use set `C2` and version `2.15.0`.

You need [bun](https://bun.sh), ImageMagick, `gh`, the `.env` file (see `.env.dist`), an npm account that can publish, and [pokemon-tcg-exchange](https://github.com/flibustier/pokemon-tcg-exchange) cloned next to this repository: its images are links to `dist/images`.

## 1. Cards

1. On pokemon-zone.com, open the page of the set and copy the HTML of the cards (the site refuses scripts).
2. Run `bun run update-set`. When the set has several packs, do this once per pack: `bun run update-set "Pack name"`.
3. Chrome opens the set logos that their host refuses to scripts: save each tab (⌘S) in `~/Downloads`, without renaming it. They are imported as they come. `bun run import-logos` opens again those still missing.
4. Do the same with the page of the current promo set (`PROMO-C`): it often gets new cards on the same day.
5. Save the image of each pack as `dist/images/packs/<Pack name>.webp`, with the name used in `sets.json`, then run `make packs` to crop it to 160x256.
6. Optional: add the pull rates to `dist/pullRates.json`, from the "Offering rates" of the set on Bulbapedia.

`update-set` can be run again at any time, and ends with a list of what is left to do. Expected on the first day:

- **cards not in `cards.extra.json`**: dotgg takes a few days to add them, see [step 6](#6-a-few-days-later). Until then the website shows them without element, HP, stage, weakness and retreat cost.
- **promo cards still in English or without a pack**: not released yet, so not on Bulbapedia.
- **type of a new Trainer unknown**: add it to `TRAINER_TYPES` in `scripts/extra-from-dotgg.ts`.

## 2. Checks

```sh
git diff dist/sets.json             # code, date, count, nine names, packs
cd site && bun run check && bun run build
```

Look at the new Trainer names in `dist/cards.*.json`: they come from Bulbapedia, which has mistakes. Correct them in `wrong`, in `scripts/translate.ts`, not in the JSON files.

## 3. Card images

They are not in git: both websites read them from `cdn.pokemon-tcg.exchange`. Send them **before** pushing, or the new cards have broken images.

```sh
cd ../pokemon-tcg-exchange
pnpm run convert                    # thumbnails of the new cards
pnpm run upload                     # cards, thumbnails, packs and logos
curl -I https://cdn.pokemon-tcg.exchange/images/cards-by-set/C2/1.webp
curl -I https://cdn.pokemon-tcg.exchange/images/thumbnails/C2/1.webp
```

## 4. Publish

A new set is a minor version, a correction is a patch. Set `version` in `package.json`, then:

```sh
git add -A && git status            # read the list before committing
git commit -m "feat(cards): add C2 + update PROMO-C"
git tag 2.15.0                      # no "v"
git push origin main 2.15.0         # main also deploys cards.pokemon-tcg.exchange

npm pack --dry-run                  # what will be published
npm publish

zip -rqX dist.zip dist -x '*.DS_Store' 'dist/*.db'
gh release create 2.15.0 dist.zip --title "2.15.0 - Legend of the Silver Ocean" --notes "- Add C2"
```

Then check:

```sh
npm view pokemon-tcg-pocket-database version
gh run list --workflow pages.yml -L 1
curl -I https://cards.pokemon-tcg.exchange/sets/C2/
```

## 5. pokemon-tcg.exchange

In `../pokemon-tcg-exchange`, once the package is on npm:

1. Set the new version of `pokemon-tcg-pocket-database` in `package.json`, and add it to `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`: pnpm refuses recent packages otherwise.
2. Check in `config.json` the sets and rarities that cannot be traded. A new promo series goes in `UNAUTHORIZED_SETS`.
3. Only for a new rarity: add it to `is_card_invalid` in `server/src/validators.rs`, in `pokemon-tcg-server`, and deploy the server first. New set codes need nothing.
4. `pnpm install`, then `pnpm build`. If the first build fails with `ENOTEMPTY`, run it again: its two commands share a cache, rebuilt when the lockfile changes.
5. Commit, with the new images of `public/images/thumbnails`, then `pnpm run deploy`.
6. Back here, run `gh workflow run pages.yml`: the cards link to the page of their set over there only if it was online at the last build.

## 6. A few days later

1. Run `bun run extra`. When no card of the set is listed any more, publish a patch version ([step 4](#4-publish)).
2. When the next promo pack is out, run `bun run update-set` again with the page of the promo set: it fills in the packs and the names that were missing.
