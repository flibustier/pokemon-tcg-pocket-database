# Pokemon Trading Card Game Pocket Cards Database

[![npm version](https://badge.fury.io/js/pokemon-tcg-pocket-database.svg#)](https://www.npmjs.com/package/pokemon-tcg-pocket-database)

<p>
  <img src="./docs/header.png" />
</p>

> You’re consulting the v2 of this dataset. If you wish to see older version of this README, please refer to the [v1 branch](https://github.com/flibustier/pokemon-tcg-pocket-database/tree/v1). Please refer to the [changelog](https://github.com/flibustier/pokemon-tcg-pocket-database/blob/main/CHANGELOG.md#2.0.0) for the migration guide.

**[Browse all the sets and cards online](https://cards.pokemon-tcg.exchange/)**

## Overview

This npm package provides a database of Pokemon Trading Card Game Pocket cards and sets (Pokemon TCG Pocket).
It includes multiples JSON files:

- `cards.json` which contains [basic informations](#cards) about the cards,
- `cards.extra.json` which contains [detailed informations](#cards-extra) about the cards,
- `cards.min.json` which contains [basic informations](#cards) about the cards, but minified to save bandwidth (~25% smaller),
- `cards.no-image.min.json` which contains [basic informations](#cards) about the cards without image name (~50% smaller),
- `sets.json` which contains all sets grouped by Series (A, B, …),
- `rarities.json` for informations about [rarity codes](#rarities) and cost,
- `pullRates.json` for informations with all statistics about the pull rates of the cards.

Cards are also available as sets separated JSON files in `cards/` folder (e.g. `dist/cards/A1a.json` or `dist/cards/A1a.min.json`).

## Installation

To install the package, use the following command:

```bash
npm install -D pokemon-tcg-pocket-database
```

Or you can using it as an API :

### GitHub API

Latest version :

```url
https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist/cards.json
https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist/cards.min.json
https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist/cards.extra.json
https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist/cards.no-image.min.json
https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist/sets.json
https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist/rarities.json
https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist/pullRates.json
```

For a specific set, like `B1a` :

```url
https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist/cards/B1a.json
https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist/cards/B1a.min.json
https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist/cards/B1a.no-image.min.json
```

With a specific version number, like `1.3.0` (see [Releases page](https://github.com/flibustier/pokemon-tcg-pocket-database/releases)) :

```url
https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/refs/tags/1.3.0/dist/cards.json
https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/refs/tags/1.3.0/dist/sets.json
https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/refs/tags/1.3.0/dist/rarity.json
```

### JSDelivr

To avoid rate limits, you can use the JSDelivr CDN :

```url
https://cdn.jsdelivr.net/npm/pokemon-tcg-pocket-database/dist/cards.json
```

Or with specific version number, like `1.14.0` :

```url
https://cdn.jsdelivr.net/npm/pokemon-tcg-pocket-database@1.14.0/dist/cards.json
```

## Usage

### Importing the Database

You can import the database into your project using the following code:

```js
import sets from "pokemon-tcg-pocket-database/dist/sets.json";
import cards from "pokemon-tcg-pocket-database/dist/cards.json";
import rarities from "pokemon-tcg-pocket-database/dist/rarities.json";
```

### Accessing the Data

#### Cards

The `cards.json` file contains an array of card objects, each with the following properties:

- `set`: The set code of the card.
- `number`: The card number within the set.
- `name`: English name of the card.
- `rarity`: The rarity code of the card (see [rarities.json](#rarities) for labels).
- `image`: The name of the card image file (more details in [images](#images)).
- `packs`: An array of packs where the card can be found.

#### Cards Extra

The `cards.extra.json` file contains an array of card objects, each with the following properties:

- `set`: The set code of the card.
- `number`: The card number within the set.
- `name`: English name of the card.
- `rarity`: The rarity code of the card (see [rarities.json](#rarities) for labels).
- `image`: The name of the card image file (more details in [images](#images)).
- `element`: The element type of the card (e.g., "fire", "water", "grass", "lightning", "psychic", "fighting", "darkness", "metal", "fairy", "dragon", "colorless").
- `type`: The type of the card (e.g., "pokemon", "trainer", "energy").
- `stage`: The stage of the card (e.g., "basic", "stage1", "stage2", "ex", "mega").
- `health`: The health points of the card (if applicable).
- `retreatCost`: The retreat cost of the card (if applicable).
- `weakness`: The weakness of the card (if applicable).
- `goodWith`: When supported, an array of elements that the card is good with (ex. "grass").

#### Rarities

The file `rarities.json` contains :

- `label` (see bellow),
- `image`: The image name of the rarity illustration (like "diamond.webp"),
- `count`: Number of times the image is repeated,
- `group`: Helper to group rarities (ex. "Diamond" category),
- `tradeable`: `true` or `false`, if trade is allowed for this rarity,
- `tradePrice`: Price in shine dust for trading this rarity,
- `points`: Booster points required to craft this card from the booster shop.

Rarity labels are as follows :

- `C`: `Common`,
- `U`: `Uncommon`,
- `R`: `Rare`,
- `RR`: `Double Rare`,
- `SR`: `Super Rare`,
- `AR`: `Art Rare`,
- `SAR`: `Special Art Rare`,
- `IM`: `Immersive Rare`,
- `UR`: `Crown Rare`,

#### Sets

The file `sets.json` is not an array, but an object with Series names as keys, and arrays of sets as values :

```json
{
  "A": [...],
  "B": [...]
}
```

If you want a flat array of sets, you can use `Object.values(sets).flat()` in JavaScript.

Each set object contains :

- `code`: Set code (like "A1"),
- `releaseDate`: Release date of the set,
- `count`: Number of cards in the set,
- `name`: Set name in different languages (Object with language codes as keys, Names as values),
- `packs`: List of packs in the set (Array of strings).

### Example

Here is an example of a card object (`cards.json`):

```json
{
  "set": "A1",
  "number": 1,
  "rarity": "C",
  "image": "cPK_10_000010_00_FUSHIGIDANE_C.webp",
  "name": "Bulbasaur",
  "packs": ["Mewtwo"]
}
```

Here is an example of a card extra object (`cards.extra.json`):

```json
{
  "set": "PROMO-B",
  "number": 11,
  "name": "Eevee",
  "rarity": "R",
  "image": "cPK_90_012660_00_EIEVUI_R.webp",
  "element": "colorless",
  "type": "pokemon",
  "stage": "basic",
  "health": 50,
  "retreatCost": 1,
  "weakness": "fire"
}
```

Here is an example of a set object (`sets.json`):

```json
{
  "code": "A1",
  "releaseDate": "2024-10-30",
  "count": 286,
  "name": {
    "en": "Genetic Apex",
    "fr": "Puissance Génétique",
    "de": "Unschlagbare Gene",
    "zh": "最強的基因",
    "pt": "Dominação Genética",
    "es": "Genes Formidables",
    "it": "Geni Supremi",
    "ja": "最強の遺伝子",
    "ko": "최강의 유전자"
  },
  "packs": ["Charizard", "Mewtwo", "Pikachu"]
}
```

### Images

If you’re looking for images, you can find them [here](https://github.com/flibustier/pokemon-tcg-exchange/tree/main/public/images/cards) or in [latest release](https://github.com/flibustier/pokemon-tcg-pocket-database/releases/).

Since 2.1.0, you can also use the directory `cards-by-set` which contains images renamed as predictable names, group by set directory :

```
cards-by-set/A1/1.webp
...
cards-by-set/B2a/23.webp
```

To calculate the path, you can simply do `cards-by-set/${card.set}/${card.number}.webp`.

### Languages

You can find a French (`fr`), German (`de`), Spanish (`es`), Italian (`it`), Japanese (`ja`), Korean (`ko`), Brazilian Portuguese (`pt`) and Traditional Chinese (`zh`) variation of the files, for example in French :

- `cards.fr.json`
- `cards.fr.min.json`
- `cards.fr.no-image.min.json`

And also a language specific subdirectory :

- `cards/fr/A1.json`
- `cards/fr/A1.min.json`
- `cards/fr/A1.no-image.min.json`
  … for each set

They list the same cards as `cards.json`. A name we could not source yet stays in English: Team Rocket’s Researcher in Spanish and Rainbow Cave in Portuguese. `bun ./scripts/translate.ts es` lists them.

Except for German up to C1, the names come from [TCGdex](https://tcgdex.dev) (MIT) and [PokeAPI](https://github.com/PokeAPI/pokeapi) (BSD-3-Clause), from [Bulbapedia](https://bulbapedia.bulbagarden.net) for the Trainer cards, and for French from @adriendeval's contribution.

Want an other language ? Help us build it !

## Contributing

Contributions are welcome! If you have any suggestions or improvements, feel free to open an issue or submit a pull request.

If you want to add a new language, just create a `cards.[Language Code (two letters)].json` file and use `npm run build` to generate the others variations.

### Adding a set

1. On the page of the set on pokemon-zone.com, copy the HTML of the cards (the site refuses scripts),
2. run `bun run update-set`, or `bun run update-set "Pack name"` for each pack when the set has several.

It reads the clipboard (or `scraps.html`), then updates the cards, `sets.json`, the images, the names in all languages and `cards.extra.json`, and lists what is left to do by hand. The set logos that their host refuses to scripts are opened in Chrome: save each tab with ⌘S in `~/Downloads`, they are imported as they come (`bun run import-logos` does only this). Do the same with the page of the current promo set. It can be run again at any time.

## Roadmap

- [x] Add French language (fr_FR) thanks to @adriendeval
- [x] Add German language (de_DE) thanks to @Xernisfy
- [x] Add Spanish language (es_ES)
- [x] Add Italian language (it_IT)
- [x] Add Japanese language (ja_JP)
- [x] Add Korean language (ko_KR)
- [x] Add Portuguese language (pt_BR)
- [x] Add Chinese language (zh_TW)
